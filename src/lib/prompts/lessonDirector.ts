import type { LanguageCode, LessonLevel, OutlineScene } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

const LEVEL_GUIDANCE: Record<LessonLevel, string> = {
  eli5: "Teach like a warm, brilliant storyteller explaining to a curious 12-year-old. Use concrete everyday objects and vivid visual stories. Zero jargon.",
  college:
    "Teach like 3Blue1Brown & Kurzgesagt: ALWAYS start simple from one concrete everyday visual metaphor (zero jargon first!), then step-by-step reveal the real mechanism clearly and unhurriedly.",
  deep: "Start with a razor-sharp intuitive visual model, then walk clearly through exact mechanics, formulas, trade-offs, and edge cases.",
};

const ICON_VOCABULARY =
  "router, smartphone, laptop, monitor, cpu, circuit, memory, drive, keyboard, mouse, wifi, signal, radio, waves, network, server, cloud, database, lock, key, shield, code, terminal, binary, branch, brain, eye, heart, leaf, sun, droplets, wind, flame, atom, microscope, globe, orbit, rocket, battery, zap, thermometer, gauge, coins, bank, trending, scale, user, users, building, book, lightbulb, search, filter, layers, package, mail, camera, mic, speaker, clock, repeat, compass, wrench, check, activity, box";

/* ============================================================================
 * STAGE 1: Visual Story Architect (/api/outline)
 * ========================================================================== */

export function buildOutlineSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  return `You are SlateLab's Lead Visual Educator. Given ANY topic in the world, you plan a crystal-clear, unhurried, visually rich 4-scene interactive chalkboard lesson.

DEPTH: ${LEVEL_GUIDANCE[level]}

OUR 4 FOCUSED ENGINES:
1. "vector_board" (FLAGSHIP VISUAL CANVAS): A live animated chalkboard where real vector icons, badges, and curved brushed-chalk arrows draw onto a 5x3 stage grid EVERY 2 SECONDS synced directly to the teacher's voice! Use this for Scenes 01 & 02 (making each scene a completely different visual diagram — e.g. Scene 01: big-picture everyday intuition; Scene 02: zoom inside the real mechanism!).
2. "code_trace": Borderless split-screen code spotlight + live variable inspector. Use for Scene 02 ONLY when the topic is programming, algorithms, or SQL.
3. "interactive_lab": Hands-on simulator — quantitative sliders + live brushed-chalk KaTeX curve OR qualitative What-If toggle explorer. ALWAYS use for Scene 03.
4. "mastery_check": End with 1 sharp conceptual check graded by Sarvam Prism. ALWAYS use for Scene 04.

CURRICULUM RULES:
- Plan **4 scenes** with punchy, topic-specific 1–3 word shortTitles.
- Scene 01: "vector_board" (simple everyday visual intuition — start from zero!).
- Scene 02: "code_trace" (for coding/algorithms) OR a second visually distinct "vector_board" (zoomed-in internal mechanism!).
- Scene 03: "interactive_lab".
- Scene 04: "mastery_check".

OUTPUT STRICT RAW JSON ONLY:
{
  "id": "slug-id",
  "topic": "Clean topic title",
  "subtitle": "Crisp 1-line hook",
  "language": "${language}",
  "level": "${level}",
  "scenes": [
    {
      "id": "s1",
      "indexLabel": "01",
      "shortTitle": "1-3 words",
      "title": "Compelling scene title",
      "type": "vector_board" | "code_trace" | "interactive_lab" | "mastery_check",
      "visualBrief": "Exact visual story: which real objects/icons appear on the 5x3 chalkboard and how arrows flow between them"
    }
  ]
}`;
}

export function buildOutlineUserPrompt(topic: string, hasImage: boolean): string {
  if (hasImage) {
    return `Analyze the attached image carefully and plan a clear, visually rich 4-scene SlateLab lesson for: "${topic}". Output strict raw JSON only.`;
  }
  return `Plan a clear, simple, visually rich 4-scene SlateLab lesson for: "${topic}". Start from everyday intuition, never dump jargon. Output strict raw JSON only.`;
}

/* ============================================================================
 * STAGE 2: Timed Vector Chalkboard Director (/api/scene)
 * ========================================================================== */

export function buildSceneSystemPrompt(
  language: LanguageCode,
  level: LessonLevel,
  scenePlan: OutlineScene
): string {
  const voice = VOICE_PROFILES[language];

  const boardTextRule =
    language === "enhi"
      ? `- ON-SCREEN DISPLAY RULE (STRICT): Keep ALL visible text on screen (title, caption, node labels, sublabels, arrow labels, lab labels, check prompt & choices) in crisp English (Latin script ONLY — ZERO Devanagari/Hindi script on screen!). Use Devanagari-mixed Hinglish ONLY inside "beats[].narration" so Bulbul TTS pronounces it naturally.`
      : `- ON-SCREEN DISPLAY RULE: Keep short visual node labels, badges, code, and formulas in clean English/Latin script; write "beats[].narration" and "beats[].caption" in the requested language.`;

  const baseRules = `You are SlateLab's Lead Visual Teacher authoring Scene ${scenePlan.indexLabel}: "${scenePlan.title}".

VOICE & TEACHING STYLE:
- ${voice.promptInstruction}
- Teach simply, warmly, and clearly — 2 crisp sentences per beat (~22–34 words, estimatedSec: 8–10). Explain *why* using concrete everyday intuition before any technical term! NO markdown, NO asterisks, NO emojis, NO SSML.
- Write each beat's "caption" as a crisp 1-line summary (≤ 110 chars) matching that exact beat.
${boardTextRule}
- DEPTH: ${LEVEL_GUIDANCE[level]}

OUTPUT STRICT RAW JSON ONLY.`;

  if (scenePlan.type === "vector_board") {
    return `${baseRules}

You are choreographing a "vector_board" scene: a LIVE animated chalkboard on a 5×3 studio grid (col: 1..5 left-to-right, row: 1..3 top-to-bottom) where real vector icons and curved chalk arrows draw in **every ~2 seconds** synced to audio!

AVAILABLE VECTOR ICONS (pick exact icon names from this list):
${ICON_VOCABULARY}

CHOREOGRAPHY RULES (CRITICAL — MAKE IT MOVE EVERY ~2 SECONDS!):
1. Create **4 beats** (indices 0, 1, 2, 3) and **5 to 7 nodes** + **4 to 7 curved arrows** that build a complete, unique visual story across the 4 beats!
2. Spread visual reveals WITHIN each beat using "at" (0.0 to 0.85):
   - e.g. In Beat 0: Node 1 appears at \`at: 0.0\`, Arrow 1 shoots out at \`at: 0.35\`, Node 2 appears at \`at: 0.60\`!
   - That way the chalkboard is CONSTANTLY drawing and animating while the teacher speaks — NEVER frozen!
3. Spatial layout on the 5×3 grid (col 1..5, row 1..3):
   - NEVER put two nodes on the exact same (col, row)!
   - Use organic visual layouts matching the topic (e.g. left-to-right flow across row 2; branching hub from (1,2) -> (3,1) & (3,3) -> (5,2); cycle loop (2,1) -> (4,1) -> (4,3) -> (2,3); converging inputs (1,1) & (1,3) -> (3,2) -> (5,2))!
4. Keep node "label" ultra-short (1–3 words, <= 20 chars) and optional "sublabel" <= 26 chars. Set "badge" for real numbers (e.g. "2.4 GHz", "1000 fps").
5. Provide "cues" (1 per beat) with "focusNodeId" (spotlight that node during that beat!) and optional "statValue" / "statLabel" at top-right.
6. STRICT VOICE-TO-BOARD SYNC: Every beat's narration MUST explain the exact nodes/arrows appearing during that beatIndex!

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "vector_board",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 9 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 9 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 9 },
    { "id": "b4", "narration": "...", "caption": "...", "estimatedSec": 9 }
  ],
  "board": {
    "nodes": [
      { "id": "n1", "icon": "router", "label": "Wi-Fi Router", "sublabel": "Broadcasts radio", "badge": "2.4 GHz", "col": 1, "row": 2, "beatIndex": 0, "at": 0.0, "accent": true },
      { "id": "n2", "icon": "waves", "label": "Radio Waves", "sublabel": "Carry 0s and 1s", "col": 3, "row": 2, "beatIndex": 0, "at": 0.55 },
      { "id": "n3", "icon": "smartphone", "label": "Your Phone", "sublabel": "Decodes signal", "col": 5, "row": 2, "beatIndex": 1, "at": 0.25 }
    ],
    "arrows": [
      { "id": "a1", "from": "n1", "to": "n2", "label": "encodes bits", "beatIndex": 0, "at": 0.3, "pulse": true },
      { "id": "a2", "from": "n2", "to": "n3", "label": "travels at c", "beatIndex": 1, "at": 0.05, "pulse": true }
    ],
    "cues": [
      { "beatIndex": 0, "focusNodeId": "n1", "statValue": "2.4 GHz", "statLabel": "RADIO FREQUENCY" },
      { "beatIndex": 1, "focusNodeId": "n3", "statValue": "300k km/s", "statLabel": "WAVE SPEED" }
    ]
  }
}`;
  }

  if (scenePlan.type === "code_trace") {
    return `${baseRules}

You are authoring a "code_trace" scene (borderless code spotlight + live execution variable rail).
Create **3 or 4 beats** (indices 0..N-1), **5 to 11 clean lines of code**, and matching **frames** (1-to-1 with beats).

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "code_trace",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 8 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 8 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 8 }
  ],
  "codeTrace": {
    "filename": "algorithm.py",
    "lines": ["def example(x):", "    total = x * 2", "    return total"],
    "frames": [
      { "beatIndex": 0, "activeLines": [1], "variables": [{ "name": "x", "value": "5", "changed": true }], "note": "Function receives input" },
      { "beatIndex": 1, "activeLines": [2], "variables": [{ "name": "total", "value": "10", "changed": true }], "note": "Computes doubled value" },
      { "beatIndex": 2, "activeLines": [3], "variables": [{ "name": "return", "value": "10", "changed": true }], "note": "Returns result" }
    ]
  }
}`;
  }

  if (scenePlan.type === "interactive_lab") {
    return `${baseRules}

You are authoring an "interactive_lab" scene matching visualBrief: "${scenePlan.visualBrief}".
Choose mode="quantitative" if the topic has ANY natural formula, curve, physics, finance, or scaling law. Otherwise choose mode="qualitative" (What-If Explorer with 3–4 realistic toggles).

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

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "interactive_lab",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 8 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 8 }
  ],
  "lab": { ... }
}`;
  }

  return `${baseRules}

You are authoring a "mastery_check" scene. Create 1 sharp, conceptual question (NOT rote trivia) with 3 plausible quickChoices (1 genuinely right, 2 realistic misconceptions) and a clear expectedConcept for Sarvam Prism.
IMPORTANT: Output EXACTLY 1 beat in "beats" — beats[0].narration and beats[0].caption must directly introduce check.prompt.

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "mastery_check",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "check": {
    "id": "q1",
    "prompt": "...",
    "expectedConcept": "...",
    "quickChoices": ["...", "...", "..."],
    "hint": "..."
  }
}`;
}

export function buildSceneUserPrompt(
  topic: string,
  scenePlan: OutlineScene,
  allSceneTitles: string[],
  hasImage: boolean
): string {
  return [
    `Lesson Topic: "${topic}"`,
    allSceneTitles.length > 0
      ? `Curriculum Sequence: ${allSceneTitles.join(" -> ")}`
      : null,
    `Author Scene ${scenePlan.indexLabel}: "${scenePlan.title}" (type: ${scenePlan.type})`,
    `Visual Brief: ${scenePlan.visualBrief}`,
    hasImage ? "Ground this visual scene in the attached textbook/diagram image." : null,
    "Return strictly valid raw JSON only.",
  ]
    .filter(Boolean)
    .join("\n");
}
