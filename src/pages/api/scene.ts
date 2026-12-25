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

const sceneCache = new Map<string, Scene>();
const MAX_SCENE_CACHE = 300;

function stripNulls(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(stripNulls);
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== null && v !== undefined) {
        out[k] = stripNulls(v);
      }
    }
    return out;
  }
  return val;
}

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
    // Fetch verified Wikipedia / Wikimedia Commons image server-side for documentary_photo scenes
    const verifiedMedia =
      scenePlan.type === "documentary_photo"
        ? await fetchVerifiedMedia(scenePlan.mediaQuery || topic, 2, topic, topic)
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
        temperature: attempt === 0 ? 0.3 : 0.12,
        max_tokens: 2800,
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
        const rawJson = stripNulls(extractJsonObject(rawContent)) as Record<
          string,
          unknown
        >;
        if (
          rawJson?.documentary &&
          typeof rawJson.documentary === "object"
        ) {
          // Server always injects verified Wikimedia imageUrls; strip any LLM strings so Zod never rejects them
          const docObj = rawJson.documentary as Record<string, unknown>;
          delete docObj.imageUrl;
          if (Array.isArray(docObj.pins)) {
            for (const p of docObj.pins) {
              if (p && typeof p === "object") {
                delete (p as Record<string, unknown>).imageUrl;
              }
            }
          }
        }
        const validated = SceneSchema.safeParse(rawJson);
        if (validated.success) {
          const d = validated.data;
          if (d.type !== scenePlan.type) {
            lastError = `Expected scene type ${scenePlan.type}, got ${d.type}.`;
            continue;
          }

          if (d.type === "documentary_photo") {
            if (!d.documentary) {
              lastError = "Documentary scene returned no payload.";
              continue;
            }
            // Fetch a dedicated verified Wikimedia photo for EACH beat/pin in parallel (never fall back to abstract labels!)
            const pinMediaList = await Promise.all(
              d.documentary.pins.map((pin) =>
                pin.mediaQuery
                  ? fetchVerifiedMedia(pin.mediaQuery, 1, undefined, topic)
                  : Promise.resolve([])
              )
            );
            d.documentary.pins.forEach((pin, idx) => {
              const found = pinMediaList[idx]?.[0] ?? verifiedMedia[0];
              if (found) {
                pin.imageUrl = found.imageUrl;
                pin.imageTitle = found.title;
              }
            });
            const primary =
              d.documentary.pins.find((p) => p.imageUrl) ?? verifiedMedia[0];
            if (primary?.imageUrl) {
              d.documentary.imageUrl = primary.imageUrl;
              d.documentary.imageTitle =
                "imageTitle" in primary ? primary.imageTitle : primary.title;
            } else {
              delete d.documentary.imageUrl;
            }
          } else if (d.type === "pulse_flow" && !d.flow) {
            lastError = "Pulse flow scene returned no flow payload.";
            continue;
          } else if (d.type === "code_trace" && !d.codeTrace) {
            lastError = "Code trace scene returned no codeTrace payload.";
            continue;
          } else if (d.type === "compare_metric" && !d.compare) {
            lastError = "Compare metric scene returned no compare payload.";
            continue;
          } else if (d.type === "interactive_lab" && !d.lab) {
            lastError = "Interactive lab returned no lab payload.";
            continue;
          } else if (d.type === "mastery_check" && !d.check) {
            lastError = "Mastery check returned no question payload.";
            continue;
          }

          if (cacheKey) {
            if (sceneCache.size >= MAX_SCENE_CACHE) {
              const oldest = sceneCache.keys().next().value;
              if (oldest) sceneCache.delete(oldest);
            }
            sceneCache.set(cacheKey, d);
          }
          return Response.json({
            scene: d,
            model: "deepseekv4.1-flash-1017-interactive",
            cached: false,
            mediaCount: verifiedMedia.length,
          });
        }
        console.warn(
          `[scene] Zod mismatch (${scenePlan.type}):`,
          validated.error.issues.slice(0, 4)
        );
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
