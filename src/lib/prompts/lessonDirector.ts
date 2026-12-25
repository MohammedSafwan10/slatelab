import type { LanguageCode, LessonLevel, OutlineScene } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import type { VerifiedMedia } from "@/lib/media/wikimedia";

const LEVEL_GUIDANCE: Record<LessonLevel, string> = {
  eli5: "Teach like a brilliant, warm mentor explaining to a curious 12-year-old. Vivid everyday analogies, crystal-clear visual intuition, zero intimidating jargon.",
  college:
    "Teach like 3Blue1Brown, Veritasium, or Fireship: sharp intuition first, authentic mechanics/math/code, and memorable visual mental models.",
  deep: "Teach at senior engineer / research-seminar depth: exact mechanics, mathematical rigor, trade-offs, and subtle edge cases.",
};

/* ============================================================================
 * STAGE 1: Bespoke Curriculum Architect (/api/outline)
 * Chooses 3–5 custom scenes using our 6 engineered visual stages.
 * ========================================================================== */

export function buildOutlineSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  return `You are SlateLab's Executive Creative Director & Curriculum Architect. Given ANY topic in the world (science, hardware, coding, math, finance, history, biology, geography, philosophy, or an uploaded textbook photo), you plan a bespoke, studio-quality interactive visual explainer.

DEPTH: ${LEVEL_GUIDANCE[level]}

OUR 6 VISUAL ENGINES (pick the best engine for each scene — NEVER repeat the same type on two consecutive scenes!):
1. "documentary_photo": Veritasium / Apple Keynote visual breakdown over a real Wikimedia photograph with numbered callout pins and a key spec/stat. BEST for physical objects, hardware, biology, space, history, architecture, geography, nature. ALWAYS set "mediaQuery" to a clean 2–4 word Wikipedia search term (e.g. "Computer mouse hardware", "Turbofan jet engine", "Human heart anatomy", "Roman Forum ruins").
2. "pulse_flow": Stripe / 3Blue1Brown animated system architecture with 3–5 connected nodes and live traveling signal pulses. BEST for step-by-step mechanisms, pipelines, neural networks, biological pathways, supply chains, how hardware/software signals flow.
3. "code_trace": Fireship split-screen code spotlight + live execution variable inspector. BEST for programming, algorithms, data structures, SQL, compilers, or step-by-step logic pseudocode.
4. "compare_metric": Editorial A-vs-B comparison split with animated horizontal metric bars. BEST for contrasting two approaches, eras, technologies, simple vs compound, optical vs laser, mitosis vs meiosis, HTTP vs WebSockets.
5. "interactive_lab": Interactive hands-on simulator — either quantitative sliders + live parametric KaTeX curve (for math/physics/finance/engineering formulas) OR qualitative What-If toggle explorer (for history/biology/systems/policy). Include 1 per lesson.
6. "mastery_check": End with 1 conceptual mastery check graded by Sarvam Prism.

CURRICULUM DESIGN RULES:
1. Choose **4 scenes** (or 5 for deep multi-part topics). Every scene must have a punchy, topic-specific 1–3 word shortTitle (NEVER generic "Intuition / Formula / Lab").
2. ALWAYS include **1 "interactive_lab" scene** (typically Scene 03) and end with **1 "mastery_check" scene** (final scene).
3. Visually vary the lesson — NEVER use the same type twice in a row:
   - Hardware / Biology / History topic: documentary_photo -> pulse_flow -> interactive_lab -> mastery_check
   - Coding / Algorithm topic: code_trace -> pulse_flow -> interactive_lab (or compare_metric) -> mastery_check
   - Math / Finance / Physics topic: compare_metric -> pulse_flow -> interactive_lab -> mastery_check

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
      "type": "documentary_photo" | "pulse_flow" | "code_trace" | "compare_metric" | "interactive_lab" | "mastery_check",
      "visualBrief": "Specific teaching plan for this stage (what pins/nodes/code/metrics/sliders to show across beats 0, 1, 2)",
      "mediaQuery": "Required 2-4 word Wikipedia query when type is documentary_photo; omit otherwise"
    }
  ]
}`;
}

export function buildOutlineUserPrompt(topic: string, hasImage: boolean): string {
  if (hasImage) {
    return `Analyze the attached image carefully and design a bespoke 4-scene SlateLab interactive visual explainer for: "${topic}". Pick distinct visual engines for each scene. Output strict raw JSON only.`;
  }
  return `Design a bespoke 4-scene SlateLab interactive visual explainer for: "${topic}". Pick distinct visual engines for each scene. Output strict raw JSON only.`;
}

/* ============================================================================
 * STAGE 2: Structured Visual Stage Director (/api/scene)
 * Outputs clean, validated JSON for our 6 engineered React stages.
 * Zero raw HTML, zero coordinate overlaps, ~2s generation latency.
 * ========================================================================== */

export function buildSceneSystemPrompt(
  language: LanguageCode,
  level: LessonLevel,
  scenePlan: OutlineScene,
  verifiedMedia: VerifiedMedia[] = []
): string {
  const voice = VOICE_PROFILES[language];

  const baseRules = `You are SlateLab's Lead Visual Educator authoring Scene ${scenePlan.indexLabel}: "${scenePlan.title}".

VOICE & LANGUAGE RULE (CRITICAL FOR BULBUL v4 TTS):
- ${voice.promptInstruction}
- Write each beat's "narration" as natural, engaging spoken narration (1–2 crisp sentences, ~14–26 words). NO markdown, NO asterisks, NO emojis, NO SSML.
- Write each beat's "caption" as a clean 1-line subtitle (≤ 120 chars).
- DEPTH: ${LEVEL_GUIDANCE[level]}

OUTPUT STRICT RAW JSON ONLY.`;

  if (scenePlan.type === "documentary_photo") {
    const mediaNote =
      verifiedMedia.length > 0
        ? `A verified real photograph ("${verifiedMedia[0].title}") is attached automatically by the server. Do NOT invent imageUrl; focus on placing 3–4 sharp, insightful callout pins.`
        : `Focus on placing 3–4 sharp, insightful callout pins that break down the subject clearly.`;

    return `${baseRules}

You are authoring a "documentary_photo" scene (Veritasium / Apple Keynote visual breakdown).
${mediaNote}

DESIGN RULES:
- Create **3 progressive beats** (indices 0, 1, 2) and **3 or 4 pins** spread cleanly across the frame (xPct between 20 and 82, yPct between 22 and 78 — keep pins at least 18% apart so badges never touch!).
- Keep every pin "label" crisp and short (1–3 words, <= 18 chars, NO parentheticals — put extra detail in "detail").
- Assign each pin a "beatIndex" (0, 1, or 2) so the active pin pulses and highlights in sync with the teacher's voice!
- Provide a crisp "statValue" (e.g. "1000 Hz", "2400 RPM", "1.4 kg") and "statLabel" (e.g. "Polling Rate") for the top editorial metric.

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "documentary_photo",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "documentary": {
    "kicker": "2-3 WORD UPPERCASE KICKER",
    "statValue": "Short stat",
    "statLabel": "Stat label",
    "pins": [
      { "id": "p1", "number": "01", "label": "Component Name", "detail": "Crisp 1-sentence explanation", "xPct": 28, "yPct": 38, "beatIndex": 0 },
      { "id": "p2", "number": "02", "label": "Component Name", "detail": "Crisp 1-sentence explanation", "xPct": 58, "yPct": 54, "beatIndex": 1 },
      { "id": "p3", "number": "03", "label": "Component Name", "detail": "Crisp 1-sentence explanation", "xPct": 74, "yPct": 30, "beatIndex": 2 }
    ]
  }
}`;
  }

  if (scenePlan.type === "pulse_flow") {
    return `${baseRules}

You are authoring a "pulse_flow" scene (Stripe / 3Blue1Brown animated architecture diagram).
Create **3 progressive beats** (indices 0, 1, 2) and **3 to 5 sequential nodes** showing how signals, energy, data, or events move through the system.

DESIGN RULES:
- Assign each node a "beatIndex" (0, 1, or 2) so nodes illuminate in sequence as the teacher speaks.
- Set "accent": true on the 1–2 most critical bottleneck/transformation nodes.
- Provide "edgeLabels" (length = nodes.length - 1) with ultra-crisp 1–2 word action verbs (<= 18 chars, e.g. "reflects light", "Δx, Δy packets", "USB report").
- Include a crisp 1-sentence "takeaway" summarizing the full mechanism.

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "pulse_flow",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "flow": {
    "subtitle": "Crisp 1-line mechanism overview",
    "nodes": [
      { "id": "n1", "stepLabel": "01", "title": "Stage Name", "subtitle": "What happens here", "metric": "Short badge", "accent": false, "beatIndex": 0 },
      { "id": "n2", "stepLabel": "02", "title": "Stage Name", "subtitle": "What happens here", "metric": "Short badge", "accent": true, "beatIndex": 1 },
      { "id": "n3", "stepLabel": "03", "title": "Stage Name", "subtitle": "What happens here", "metric": "Short badge", "accent": false, "beatIndex": 2 }
    ],
    "edgeLabels": ["step 1->2", "step 2->3"],
    "takeaway": "One memorable architectural insight."
  }
}`;
  }

  if (scenePlan.type === "code_trace") {
    return `${baseRules}

You are authoring a "code_trace" scene (Fireship split-screen code spotlight + live execution state).
Create **3 progressive beats** (indices 0, 1, 2), **5 to 11 clean lines of code** (or readable pseudocode), and **3 matching frames** (beatIndex 0, 1, 2).

DESIGN RULES:
- Each line in "lines" must be concise (≤ 72 chars) with clean indentation.
- Each frame highlights 1–3 "activeLines" (1-indexed line numbers!), shows 2–5 live "variables" with "changed": true on variables updated in that step, and a crisp "note".

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "code_trace",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "codeTrace": {
    "filename": "algorithm.py",
    "lines": [
      "def example(x):",
      "    total = 0",
      "    return total"
    ],
    "frames": [
      {
        "beatIndex": 0,
        "activeLines": [1],
        "variables": [{ "name": "x", "value": "10", "changed": true }],
        "note": "What happens on this line"
      },
      {
        "beatIndex": 1,
        "activeLines": [2],
        "variables": [{ "name": "total", "value": "10", "changed": true }],
        "note": "Next execution step"
      },
      {
        "beatIndex": 2,
        "activeLines": [3],
        "variables": [{ "name": "return", "value": "10", "changed": true }],
        "note": "Final output returned"
      }
    ]
  }
}`;
  }

  if (scenePlan.type === "compare_metric") {
    return `${baseRules}

You are authoring a "compare_metric" scene (Editorial A-vs-B split + animated horizontal metric bars).
Create **3 progressive beats** (indices 0, 1, 2), two contrasting sides ("left" and "right" with 3 crisp bullet points each), and **3 quantitative metric bars** (0–100 normalized values + human-readable display strings).

DESIGN RULES:
- Set "accent": true on the stronger/modern/featured side ("right" or "left").
- Assign each metric bar a "beatIndex" (0, 1, 2) so each bar highlights in sync with the teacher's narration.

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "compare_metric",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "compare": {
    "left": {
      "title": "Option A",
      "tag": "Baseline",
      "accent": false,
      "points": ["Point 1", "Point 2", "Point 3"]
    },
    "right": {
      "title": "Option B",
      "tag": "Modern",
      "accent": true,
      "points": ["Point 1", "Point 2", "Point 3"]
    },
    "metrics": [
      { "label": "Metric 1", "leftValue": 30, "rightValue": 90, "leftDisplay": "125 Hz", "rightDisplay": "1000 Hz", "beatIndex": 0 },
      { "label": "Metric 2", "leftValue": 45, "rightValue": 88, "leftDisplay": "400 DPI", "rightDisplay": "3200 DPI", "beatIndex": 1 },
      { "label": "Metric 3", "leftValue": 80, "rightValue": 25, "leftDisplay": "High wear", "rightDisplay": "Zero contact", "beatIndex": 2 }
    ]
  }
}`;
  }

  if (scenePlan.type === "interactive_lab") {
    return `${baseRules}

You are authoring an "interactive_lab" scene matching visualBrief: "${scenePlan.visualBrief}".
Choose mode="quantitative" if the topic has ANY natural formula, curve, physics, finance, or scaling law. Otherwise choose mode="qualitative" (What-If Explorer with 3–4 realistic toggles).

IMPORTANT FORMULA RULES (for mode="quantitative"):
- In "formulaTerms", use simple clean symbols like "P", "DPI", "d" (NO raw LaTeX like "\\text{DPI}" unless needed).
- In "curveExpression" and "resultExpression", ONLY use xVar, slider IDs, numbers, and safe math operators (+ - * / ^ sin cos sqrt log ln exp).

For mode="quantitative", return this EXACT lab shape:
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

OR for mode="qualitative", return this EXACT lab shape:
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
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 6 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 6 }
  ],
  "lab": { ... }
}`;
  }

  return `${baseRules}

You are authoring a "mastery_check" scene. Create 1 sharp, conceptual question (NOT rote trivia) with 3 plausible quickChoices (1 genuinely right, 2 realistic misconceptions) and a clear expectedConcept for Sarvam Prism to grade open-text answers.
IMPORTANT: Have beats[0].narration and beats[0].caption directly introduce and frame check.prompt (never repeat an earlier scene's summary).

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "mastery_check",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 6 }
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
