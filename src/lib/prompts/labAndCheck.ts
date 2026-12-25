import type { LanguageCode, LessonLevel, SceneType } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

const LEVELS: Record<LessonLevel, string> = {
  eli5: "a curious 10 year old: concrete objects, no jargon, no scary formulas",
  college: "a college student: intuition first, then the real mechanism",
  deep: "an experienced engineer: exact mechanics, trade-offs and edge cases",
};

export function buildScenePrompt(type: SceneType, language: LanguageCode, level: LessonLevel): string {
  const voice = VOICE_PROFILES[language];
  const base = `You are SlateLab's teacher. Audience: ${LEVELS[level]}.
- ${voice.promptInstruction}
- ${
    type === "mastery_check"
      ? `Write the question, quickChoices, hint, expectedConcept and narration in ${voice.label}, exactly as described above, so the learner reads the quiz in the language of the lesson. Keep each choice under 120 characters.`
      : `All text shown on screen is clean English. Use ${voice.label} only in "beats[].narration", which is spoken aloud.`
  }
- Narration: 2 short spoken sentences. No markdown, emojis or SSML.
OUTPUT STRICT RAW JSON ONLY.`;

  if (type === "sort_game") {
    return `${base}

Make a sorting activity from the lesson: two clearly different groups and 6 cards, 3 for each. Every card must belong to exactly one group, beyond argument. Use only well-established facts.

RETURN:
{"beats": [{"id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7}],
 "game": {"columns": ["Group A", "Group B"], "cards": [{"text": "max 6 words", "column": 0}, {"text": "...", "column": 1}]}}`;
  }

  return `${base}

Write 1 sharp conceptual question (not trivia) with 3 plausible quickChoices (1 right, 2 real misconceptions). The narration introduces the question.

RETURN:
{"beats": [{"id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7}],
 "check": {"id": "q1", "prompt": "...", "expectedConcept": "...", "quickChoices": ["...", "...", "..."], "hint": "..."}}`;
}
