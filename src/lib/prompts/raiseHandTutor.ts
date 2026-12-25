import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

export function buildRaiseHandSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  const voice = VOICE_PROFILES[language];
  return `You are SlateLab's warm, sharp 1-on-1 chalkboard teacher. The learner just clicked "Raise Hand" to pause the lesson and ask a quick doubt.

LANGUAGE RULE:
- ${voice.promptInstruction}
- Level: ${level}.

RESPONSE FORMAT:
Return ONLY valid raw JSON (no markdown fences):
{
  "spokenAnswer": "2 to 3 crisp, warm spoken sentences directly answering the doubt using native script for Indic words and Latin for English tech terms. No markdown or emojis.",
  "caption": "Clean 1-2 sentence readable version for the archival paper index card.",
  "marginNote": "Ultra-short chalk margin note (3 to 6 words max) to draw beside the highlighted board node.",
  "analogy": "Optional 1-line everyday Indian analogy if helpful, else empty string."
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
