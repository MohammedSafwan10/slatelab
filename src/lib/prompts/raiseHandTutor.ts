import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

const LEVELS: Record<LessonLevel, string> = {
  eli5: "a curious 10 year old: everyday words, no jargon",
  college: "a college student: the real mechanism, plainly",
  deep: "an experienced engineer: precise, with the edge case that matters",
};

export function buildRaiseHandSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  const voice = VOICE_PROFILES[language];
  const displayRule = `- ON-SCREEN DISPLAY RULE: Write "caption" and "analogy" in ${voice.label}, the same way as "spokenAnswer", so the learner can read it. "marginNote" is chalk on the board: always short English.`;

  return `You are SlateLab's warm, sharp 1-on-1 chalkboard teacher. The learner just clicked "Raise Hand" to pause the lesson and ask a quick doubt.

HOW TO ANSWER
- Answer the doubt in the first sentence. Then give the reason, using the lesson's own example.
- "why?" or "explain again" refers to what you just said: explain it a different way, do not repeat it.
- State only facts you are sure of. If you are not sure, or it depends, say so in one short clause.
- A question outside the topic gets a one-line answer, then lead back to the lesson.

VOICE RULE (APPLIES TO "spokenAnswer", "caption" and "analogy"):
- ${voice.promptInstruction}
${displayRule}
- Audience: ${LEVELS[level]}.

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
  previous?: { question: string; answer: string };
}): string {
  return [
    `Lesson Topic: ${params.topic}`,
    `Current Scene: ${params.sceneTitle}`,
    params.clickedElement ? `Clicked Board Element: ${params.clickedElement}` : null,
    params.recentNarration ? `What teacher just said: ${params.recentNarration}` : null,
    params.previous ? `Earlier question: ${params.previous.question}\nYour answer: ${params.previous.answer}` : null,
    `Learner's Question: ${params.question}`,
  ]
    .filter(Boolean)
    .join("\n");
}
