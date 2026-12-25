import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import {
  checkGlobalBudget,
  checkRateLimit,
  getClientIp,
} from "@/lib/security/rateLimit";
import {
  SceneGenerateRequestSchema,
  SceneSchema,
  type Scene,
} from "@/lib/schemas/lesson";
import {
  buildSceneSystemPrompt,
  buildSceneUserPrompt,
} from "@/lib/prompts/lessonDirector";
import { fetchVerifiedMedia } from "@/lib/media/wikimedia";
import { normalizeStageHtml } from "@/lib/stage/normalizeStageHtml";

const sceneCache = new Map<string, Scene>();
const MAX_SCENE_CACHE = 300;

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Scene response did not contain a valid JSON object.");
  }
  const slice = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    const repaired = slice.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(repaired);
  }
}

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`scene:${ip}`, 50, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many scene requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 6_000_000) {
    return Response.json({ error: "Payload too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = SceneGenerateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid scene request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    topic,
    language,
    level,
    scenePlan,
    allSceneTitles,
    skipCache,
    imageBase64,
  } = parsed.data;

  const cacheKey =
    !imageBase64 && !skipCache
      ? `${topic.toLowerCase().replace(/\s+/g, " ")}|${language}|${level}|${scenePlan.id}|${scenePlan.type}|${scenePlan.title}|${scenePlan.mediaQuery ?? ""}|${scenePlan.visualBrief.slice(0, 80)}`
      : null;

  if (cacheKey) {
    const cached = sceneCache.get(cacheKey);
    if (cached) {
      return Response.json({
        scene: cached,
        model: "deepseekv4.1-flash-1017-interactive",
        cached: true,
      });
    }
  }

  const globalLimit = checkGlobalBudget("scene", 600);
  if (!globalLimit.allowed) {
    return Response.json(
      { error: "Hourly capacity reached. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(globalLimit.retryAfterSec) } }
    );
  }

  try {
    // Fetch verified Wikipedia / Wikimedia Commons images if this motion_stage requested documentary media
    const verifiedMedia =
      scenePlan.type === "motion_stage" && scenePlan.mediaQuery
        ? await fetchVerifiedMedia(scenePlan.mediaQuery, 2)
        : [];

    const client = getSarvamClient();
    const systemPrompt = buildSceneSystemPrompt(
      language,
      level,
      scenePlan,
      verifiedMedia
    );
    const userText = buildSceneUserPrompt(
      topic,
      scenePlan,
      allSceneTitles,
      Boolean(imageBase64)
    );

    const userContent = imageBase64
      ? [
          { type: "text" as const, text: userText },
          { type: "image_url" as const, image_url: { url: imageBase64 } },
        ]
      : userText;

    let lastError = "Could not generate valid scene.";
    for (let attempt = 0; attempt < 2; attempt++) {
      const t0 = Date.now();
      const response = await client.chat.completionsV2({
        model: "deepseekv4.1-flash-1017-interactive" as never,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent as never },
        ],
        temperature: attempt === 0 ? 0.35 : 0.15,
        max_tokens: 4500,
        reasoning_effort: "none" as never,
        response_format: { type: "json_object" } as never,
      });
      console.log(
        `[scene] ${scenePlan.indexLabel} (${scenePlan.type}) attempt=${attempt + 1} ${Date.now() - t0}ms`
      );

      const choice = response.choices?.[0];
      if (choice?.finish_reason === "length" && !choice?.message?.content) {
        lastError = "Scene generation ran long.";
        continue;
      }
      const rawContent = choice?.message?.content ?? "";
      if (!rawContent) {
        lastError = "Scene generator returned empty content.";
        continue;
      }

      try {
        const json = extractJsonObject(rawContent);
        const validated = SceneSchema.safeParse(json);
        if (validated.success) {
          const d = validated.data;
          if (d.type !== scenePlan.type) {
            lastError = `Expected scene type ${scenePlan.type}, got ${d.type}.`;
            continue;
          }
          if (d.type === "motion_stage") {
            if (!d.stageHtml) {
              lastError = "Motion stage returned no HTML visual.";
              continue;
            }
            d.stageHtml = normalizeStageHtml(d.stageHtml);
          }
          if (d.type === "interactive_lab" && !d.lab) {
            lastError = "Interactive lab returned no lab payload.";
            continue;
          }
          if (d.type === "mastery_check" && !d.check) {
            lastError = "Mastery check returned no question payload.";
            continue;
          }
          if (cacheKey) {
            if (sceneCache.size >= MAX_SCENE_CACHE) {
              const oldest = sceneCache.keys().next().value;
              if (oldest) sceneCache.delete(oldest);
            }
            sceneCache.set(cacheKey, validated.data);
          }
          return Response.json({
            scene: validated.data,
            model: "deepseekv4.1-flash-1017-interactive",
            cached: false,
            mediaCount: verifiedMedia.length,
          });
        }
        lastError = "Generated scene did not match expected schema.";
      } catch (parseErr) {
        lastError =
          parseErr instanceof Error ? parseErr.message : "Invalid JSON output.";
      }
    }

    return Response.json({ error: lastError }, { status: 502 });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
