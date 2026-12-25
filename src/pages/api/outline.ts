import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import {
  checkGlobalBudget,
  checkRateLimit,
  getClientIp,
} from "@/lib/security/rateLimit";
import {
  LessonOutlineSchema,
  LessonRequestSchema,
  type LessonOutline,
} from "@/lib/schemas/lesson";
import {
  buildOutlineSystemPrompt,
  buildOutlineUserPrompt,
} from "@/lib/prompts/lessonDirector";

const outlineCache = new Map<string, LessonOutline>();
const MAX_OUTLINE_CACHE = 80;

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
    throw new Error("Outline response did not contain a valid JSON object.");
  }
  const slice = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(slice);
  } catch {
    // Repair common trailing commas before } or ]
    const repaired = slice.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(repaired);
  }
}

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`outline:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many topic requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 6_000_000) {
    return Response.json(
      { error: "Payload too large. Keep images under 3.8 MB." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = LessonRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid topic request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { topic, language, level, imageBase64 } = parsed.data;
  const cacheKey = !imageBase64
    ? `${topic.toLowerCase().replace(/\s+/g, " ")}|${language}|${level}`
    : null;

  if (cacheKey) {
    const cached = outlineCache.get(cacheKey);
    if (cached) {
      return Response.json({
        outline: cached,
        model: "deepseekv4.1-flash-1017-interactive",
        cached: true,
      });
    }
  }

  const globalLimit = checkGlobalBudget("outline", 200);
  if (!globalLimit.allowed) {
    return Response.json(
      { error: "Hourly capacity reached. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(globalLimit.retryAfterSec) } }
    );
  }

  try {
    const client = getSarvamClient();
    const systemPrompt = buildOutlineSystemPrompt(language, level);
    const userText = buildOutlineUserPrompt(topic, Boolean(imageBase64));

    const userContent = imageBase64
      ? [
          { type: "text" as const, text: userText },
          { type: "image_url" as const, image_url: { url: imageBase64 } },
        ]
      : userText;

    let lastError = "Curriculum planner returned invalid JSON.";
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await client.chat.completionsV2({
        model: "deepseekv4.1-flash-1017-interactive" as never,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent as never },
        ],
        temperature: attempt === 0 ? 0.35 : 0.15,
        max_tokens: 1800,
        reasoning_effort: "none" as never,
        response_format: { type: "json_object" } as never,
      });

      const rawContent = response.choices?.[0]?.message?.content ?? "";
      if (!rawContent) {
        lastError = "Curriculum planner returned empty output.";
        continue;
      }

      try {
        const json = stripNulls(extractJsonObject(rawContent));
        const validated = LessonOutlineSchema.safeParse(json);
        if (validated.success) {
          if (cacheKey) {
            if (outlineCache.size >= MAX_OUTLINE_CACHE) {
              const oldest = outlineCache.keys().next().value;
              if (oldest) outlineCache.delete(oldest);
            }
            outlineCache.set(cacheKey, validated.data);
          }
          return Response.json({
            outline: validated.data,
            model: "deepseekv4.1-flash-1017-interactive",
            cached: false,
          });
        }
        console.warn("[outline] Zod mismatch:", validated.error.issues.slice(0, 4));
        lastError = "Outline schema validation failed.";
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
