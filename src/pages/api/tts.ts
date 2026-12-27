import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";
import { TtsRequestSchema } from "@/lib/schemas/lesson";

// Lightweight in-memory audio cache so replaying beats costs ₹0 extra
const audioCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 120;

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`tts:${locals.user!.id}`, 45, 60_000, locals.user!.admin);
  if (!limit.allowed) {
    return Response.json(
      { error: "Rate limit reached for voice synthesis." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = TtsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid TTS parameters."},
      { status: 400 }
    );
  }

  const { text, language, pace } = parsed.data;
  const profile = VOICE_PROFILES[language];
  const cacheKey = `${language}:${pace}:${text}`;

  const cached = audioCache.get(cacheKey);
  if (cached) {
    return Response.json({
      audioBase64: cached,
      mimeType: "audio/wav",
      speaker: profile.speaker,
      model: "bulbul:v4-flash",
      cached: true,
    });
  }


  const over = spend(locals.user!, "tts", { language });
  if (over) return Response.json({ error: over }, { status: 429 });

  try {
    const client = getSarvamClient();
    const res = await client.textToSpeech.convert({
      // Bulbul spells "Chandrayaan-1" letter by letter. A space in place of the hyphen reads it as a name.
      text: text.replace(/([A-Za-z]{2,})-(?=\d)/g, "$1 "),
      language_code: profile.ttsLanguageCode as never,
      model: "bulbul:v4-flash" as never,
      speaker: profile.speaker as never,
      pace,
      enable_preprocessing: true,
    });

    const audioBase64 = res.audios?.[0];
    if (!audioBase64) {
      return Response.json(
        { error: "Bulbul TTS returned no audio." },
        { status: 502 }
      );
    }

    if (audioCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey) audioCache.delete(oldestKey);
    }
    audioCache.set(cacheKey, audioBase64);

    return Response.json({
      audioBase64,
      mimeType: "audio/wav",
      speaker: profile.speaker,
      model: "bulbul:v4-flash",
      cached: false,
    });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
