import { getSarvamClient } from "./client";
import { VOICE_PROFILES } from "./voices";
import type { LanguageCode } from "@/lib/schemas/lesson";

/** One sentence in the lesson's voice, as base64 WAV. Server only. */
export async function synthesize(text: string, language: LanguageCode, pace = 1): Promise<string | undefined> {
  const profile = VOICE_PROFILES[language];
  const res = await getSarvamClient().textToSpeech.convert({
    // Bulbul spells "Chandrayaan-1" letter by letter. A space in place of the hyphen reads it as a name.
    text: text.replace(/([A-Za-z]{2,})-(?=\d)/g, "$1 "),
    language_code: profile.ttsLanguageCode as never,
    model: "bulbul:v4-flash" as never,
    speaker: profile.speaker as never,
    pace,
    enable_preprocessing: true,
  });
  return res.audios?.[0];
}
