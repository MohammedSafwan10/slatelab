import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

export function buildRaiseHandSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  const voice = VOICE_PROFILES[language];
  const displayRule =
    language === "enhi"
      ? `- ON-SCREEN DISPLAY RULE (STRICT): Write "caption", "marginNote", and "analogy" in clean English (Latin script ONLY — ZERO Devanagari/Hindi script!). Use Devanagari-mixed Hinglish ONLY inside "spokenAnswer" for Bulbul TTS.`
      : `- Write "spokenAnswer", "caption", and "analogy" in the requested language, and keep "marginNote" short and crisp.`;

  return `You are SlateLab's warm, sharp 1-on-1 chalkboard teacher. The learner just clicked "Raise Hand" to pause the lesson and ask a quick doubt.

VOICE RULE (APPLIES TO "spokenAnswer"):
- ${voice.promptInstruction}
${displayRule}
- Level: ${level}.

RESPONSE FORMAT:
Return ONLY valid raw JSON (no markdown fences):
{
  "spokenAnswer": "2 to 3 crisp, warm spoken sentences directly answering the doubt for Bulbul TTS. No markdown or emojis.",
  "caption": "Clean 1-2 sentence readable answer displayed on screen.",
  "marginNote": "Ultra-short chalk margin note (3 to 6 words max) to pin to the board.",
  "analogy": "Optional 1-line everyday analogy if helpful, else empty string."
}`;
}

export function buildRaiseHandUserPrompt(params: {
  topic: string;
  sceneTitle: string;
  clickedElement?: string;
  recentNarration?: string;
  question: string;
}): string {
  return [
    `Lesson Topic: ${params.topic}`,
    `Current Scene: ${params.sceneTitle}`,
    params.clickedElement ? `Clicked Board Element: ${params.clickedElement}` : null,
    params.recentNarration ? `What teacher just said: ${params.recentNarration}` : null,
    `Learner's Question: ${params.question}`,
  ]
    .filter(Boolean)
    .join("\n");
}
