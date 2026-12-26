import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";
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

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`translate:${locals.user!.id}`, 40, 60_000, locals.user!.admin);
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
      { error: "Invalid translation payload."},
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

  // Spend is counted per sentence, and one request cannot carry more than a long lesson.
  if (items.reduce((sum, it) => sum + it.text.length, 0) > 14_000) {
    return Response.json({ error: "That is too much to translate at once." }, { status: 400 });
  }
  const over = uncached.length > 0 ? spend(locals.user!, "translate", { language: targetLanguage }, uncached.length) : null;
  if (over) return Response.json({ error: over }, { status: 429 });

  try {
    const client = getSarvamClient();

    const translate = async (item: (typeof items)[number]): Promise<{ id: string; text: string }> => {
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
    };

    // A few at a time, with one more try each: a whole lesson at once trips the rate limit.
    const translated: { id: string; text: string }[] = [];
    for (let i = 0; i < items.length; i += 4) {
      translated.push(...(await Promise.all(items.slice(i, i + 4).map((item) => translate(item).catch(() => new Promise((done) => setTimeout(done, 800)).then(() => translate(item)))))));
    }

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
