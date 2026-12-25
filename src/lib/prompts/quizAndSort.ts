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
OUTPUT STRICT RAW JSON ONLY.`;

  if (type === "sort_game") {
    return `${base}
All text is clean English.

Make a sorting activity from the lesson: two clearly different groups and 6 cards, 3 for each. Every card must belong to exactly one group, beyond argument. Use what the lesson taught, or one step beyond it. Use only well-established facts. No card repeats its group name.
If the lesson is one simple fact or sum, or any card could fairly go in either group, do not force it: return {"skip": true}.

RETURN:
{"game": {"columns": ["Group A", "Group B"], "cards": [{"text": "max 6 words", "column": 0}, {"text": "...", "column": 1}]}}`;
  }

  return `${base}
- ${voice.promptInstruction}
- Write the question, quickChoices, hint, expectedConcept and narration in ${voice.label}, exactly as described above, so the learner reads the quiz in the language of the lesson. Keep each choice under 120 characters.
- Narration: 2 short spoken sentences. No markdown, emojis or SSML.

Write 1 sharp conceptual question (not trivia) with 3 plausible quickChoices (1 right, 2 real misconceptions). The narration introduces the question.
- The question applies the lesson's idea to a new case, and can be answered from what the lesson taught.
- Exactly one choice is right. The three are similar in length, with no "all of the above".
- The hint points to the idea without giving the answer away.

RETURN:
{"beats": [{"id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7}],
 "check": {"id": "q1", "prompt": "...", "expectedConcept": "...", "quickChoices": ["...", "...", "..."], "hint": "..."}}`;
}
