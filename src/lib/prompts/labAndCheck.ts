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

  if (type === "interactive_lab") {
    const hint =
      level === "eli5"
        ? 'Prefer mode="qualitative" unless there is a very easy formula.'
        : 'Choose mode="quantitative" if the topic has a natural formula or scaling law; otherwise mode="qualitative".';
    return `${base}

Write an interactive lab that continues the lesson's example. ${hint}

IMPORTANT FORMULA RULES (for mode="quantitative"):
- In "formulaTerms", use clean symbols like "P", "DPI", "d".
- In "curveExpression" and "resultExpression", ONLY use xVar, slider IDs, numbers, and safe math operators (+ - * / ^ sin cos sqrt log ln exp).
- Ensure "highlightXSliderId" matches the slider representing the X axis!

For mode="quantitative", return:
"lab": {
  "mode": "quantitative",
  "title": "INTERACTIVE LAB",
  "formulaLatex": "KaTeX formula string",
  "formulaTerms": [{ "id": "t1", "symbol": "x", "meaning": "Short meaning", "accent": true }],
  "xAxisLabel": "X Axis (unit)",
  "yAxisLabel": "Y Axis (unit)",
  "xVar": "x",
  "xMin": 0,
  "xMax": 20,
  "curveExpression": "safe math expression using xVar & slider IDs",
  "resultExpression": "safe math expression using slider IDs",
  "resultLabel": "Main Readout Label",
  "resultPrefix": "",
  "resultSuffix": "units",
  "secondaryLabel": "Optional Secondary",
  "secondaryExpression": "optional safe expression",
  "highlightXSliderId": "matching slider id",
  "curveAnnotation": "Short 2-4 word curve note",
  "sliders": [
    { "id": "v", "label": "Velocity", "min": 5, "max": 50, "step": 1, "defaultValue": 20, "prefix": "", "unit": " m/s" }
  ]
}

OR for mode="qualitative", return:
"lab": {
  "mode": "qualitative",
  "title": "WHAT-IF EXPLORER",
  "centralQuestion": "Core system question?",
  "factors": [
    { "id": "f1", "label": "Factor Name", "defaultOn": true, "effectWhenOn": "What happens when active", "effectWhenOff": "What breaks when off", "impactMetric": "2-3 word badge" }
  ]
}

RETURN:
{"beats": [{"id": "b1", "narration": "...", "caption": "...", "estimatedSec": 8}], "lab": { ... }}`;
  }

  return `${base}

Write 1 sharp conceptual question (not trivia) with 3 plausible quickChoices (1 right, 2 real misconceptions). The narration introduces the question.

RETURN:
{"beats": [{"id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7}],
 "check": {"id": "q1", "prompt": "...", "expectedConcept": "...", "quickChoices": ["...", "...", "..."], "hint": "..."}}`;
}
