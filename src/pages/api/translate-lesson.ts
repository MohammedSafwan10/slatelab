import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import {
  checkGlobalBudget,
  checkRateLimit,
  getClientIp,
} from "@/lib/security/rateLimit";
import { LanguageCodeSchema } from "@/lib/schemas/lesson";

const TranslateRequestSchema = z.object({
  targetLanguage: LanguageCodeSchema,
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        text: z.string().min(1).max(950),
      })
    )
    .min(1)
    .max(32),
});

const translateCache = new Map<string, string>();
const MAX_TRANSLATE_CACHE = 800;

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`translate:${ip}`, 40, 60_000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many translation requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = TranslateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid translation payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { targetLanguage, items } = parsed.data;
  const profile = VOICE_PROFILES[targetLanguage];
  const mode = targetLanguage === "enhi" ? "code-mixed" : "modern-colloquial";

  // Check if all items are already cached before charging global budget
  const uncached = items.filter(
    (it) => !translateCache.has(`${targetLanguage}:${it.text}`)
  );

  if (uncached.length > 0) {
    const globalLimit = checkGlobalBudget("translate", 600);
    if (!globalLimit.allowed) {
      return Response.json(
        { error: "Hourly translation capacity reached." },
        { status: 429, headers: { "Retry-After": String(globalLimit.retryAfterSec) } }
      );
    }
  }

  try {
    const client = getSarvamClient();

    const translated = await Promise.all(
      items.map(async (item) => {
        const cacheKey = `${targetLanguage}:${item.text}`;
        const hit = translateCache.get(cacheKey);
        if (hit) return { id: item.id, text: hit };

        // Sarvam Mayura v1 (POST /translate) — supports auto-detect + code-mixed / modern-colloquial
        const res = await client.text.translate({
          input: item.text,
          source_language_code: "auto",
          target_language_code: profile.ttsLanguageCode as never,
          model: "mayura:v1",
          mode: mode as never,
          enable_preprocessing: true,
        } as Parameters<typeof client.text.translate>[0]);

        const out = res.translated_text?.trim() || item.text;
        if (translateCache.size >= MAX_TRANSLATE_CACHE) {
          const oldest = translateCache.keys().next().value;
          if (oldest) translateCache.delete(oldest);
        }
        translateCache.set(cacheKey, out);
        return { id: item.id, text: out };
      })
    );

    const map: Record<string, string> = {};
    for (const row of translated) map[row.id] = row.text;

    return Response.json({
      translations: map,
      model: "mayura:v1",
      targetLanguage,
    });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
