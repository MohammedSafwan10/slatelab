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
 * ========================================================================== */

export function buildOutlineSystemPrompt(
  language: LanguageCode,
  level: LessonLevel
): string {
  return `You are SlateLab's Executive Creative Director & Curriculum Architect. Given ANY topic in the world (science, coding, math, finance, history, biology, geography, philosophy, or an uploaded textbook photo), you plan a bespoke, studio-quality interactive visual explainer.

DEPTH: ${LEVEL_GUIDANCE[level]}

CURRICULUM DESIGN RULES:
1. Choose the NATURAL number of scenes for this topic: **3 to 5 scenes**.
2. NEVER use repetitive generic chapter titles like "Intuition / Formula / Lab / Check". Give every scene a punchy, topic-specific 1–3 word shortTitle (e.g., Jet Engine: "Suck & Squeeze", "Burn & Blast", "Thrust Lab", "Check"; Roman Empire: "Peak Empire", "The Cracks", "Domino Collapse", "What-If Lab", "Check"; Fourier Transform: "Mixed Wave", "Unwrapping", "Spectrum Lab", "Check").
3. Scene types:
   - "motion_stage": A bespoke, 60fps animated HTML5 Canvas / SVG / CSS visual explainer (3Blue1Brown / Veritasium / Fireship studio quality). Use this for 2–3 core teaching scenes, making EVERY scene visually distinct in its visualBrief!
   - "interactive_lab": Include 1 interactive lab scene (quantitative sliders+curve for math/physics/finance/CS scaling, OR qualitative What-If toggle board for history/biology/systems/GK).
   - "mastery_check": End with 1 conceptual mastery check scene.
4. DOCUMENTARY PHOTO HOOK ("mediaQuery"):
   - For real-world topics (history, biology, space, geography, engineering hardware, architecture, nature, culture), set "mediaQuery" on 1 motion_stage scene to a clean 2–4 word Wikipedia search term (e.g. "Roman Forum ruins", "Turbofan jet engine", "Human heart diagram", "Chloroplast leaf"). Leave mediaQuery omitted for pure abstract math/code scenes.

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
      "type": "motion_stage" | "interactive_lab" | "mastery_check",
      "visualBrief": "Exact art-direction & animation plan for this scene (e.g. 60fps Canvas particle airflow, animated SVG cycle, documentary photo with pins, interactive sorting bars)",
      "mediaQuery": "optional 2-4 word Wikipedia query"
    }
  ]
}`;
}

export function buildOutlineUserPrompt(topic: string, hasImage: boolean): string {
  if (hasImage) {
    return `Analyze the attached image carefully and design a bespoke 4-scene SlateLab interactive visual explainer for: "${topic}". Output strict raw JSON only.`;
  }
  return `Design a bespoke 4-scene SlateLab interactive visual explainer for: "${topic}". Make each scene visually distinct and memorable. Output strict raw JSON only.`;
}

/* ============================================================================
 * STAGE 2: 60fps Studio Motion Director (/api/scene)
 * Generates self-contained animated HTML5 Canvas / SVG / CSS + onBeat(i) JS
 * rendered inside a strict sandboxed iframe with SlateLab Studio Kit CSS.
 * ========================================================================== */

export function buildSceneSystemPrompt(
  language: LanguageCode,
  level: LessonLevel,
  scenePlan: OutlineScene,
  verifiedMedia: VerifiedMedia[] = []
): string {
  const voice = VOICE_PROFILES[language];

  const baseRules = `You are SlateLab's Lead Motion Designer & Educator authoring Scene ${scenePlan.indexLabel}: "${scenePlan.title}".

VOICE & LANGUAGE RULE (CRITICAL FOR BULBUL v4 TTS):
- ${voice.promptInstruction}
- Write each beat's "narration" as natural, engaging spoken narration (1–2 crisp sentences, ~14–26 words). NO markdown, NO asterisks, NO emojis, NO SSML.
- Write each beat's "caption" as a clean 1-line subtitle (≤ 120 chars).
- DEPTH: ${LEVEL_GUIDANCE[level]}

OUTPUT STRICT RAW JSON ONLY.`;

  if (scenePlan.type === "motion_stage") {
    const mediaSection =
      verifiedMedia.length > 0
        ? `\nVERIFIED DOCUMENTARY MEDIA AVAILABLE (you MAY embed these exact real URLs with clean Ken Burns motion + animated SVG callouts — NEVER invent any other URLs):\n${verifiedMedia
            .map((m, i) => `${i + 1}. "${m.title}" -> ${m.imageUrl}`)
            .join("\n")}\n`
        : `\nDo NOT invent external image URLs. Build rich pure HTML5 Canvas / SVG / CSS motion visuals.\n`;

    return `${baseRules}

You are crafting "stageHtml": a **self-contained HTML+CSS+JS fragment** that runs inside SlateLab's 100% responsive, full-bleed sandboxed stage (already wrapped in a document with our Studio Kit!).

PRE-INJECTED STUDIO KIT (ALREADY AVAILABLE INSIDE THE STAGE — USE THESE!):
- CSS variables:
  --bg: #181c1f (matte slate)
  --panel: #1e2225 (recessed matte card)
  --border: #2f353a (crisp 1px hairline)
  --ink: #f2efe6 (chalk white)
  --muted: #98a0a6 (stone gray)
  --accent: #d99b3e (warm ochre)
  --accent-bright: #e5ad54
- Fonts already loaded:
  font-family: 'Inter', sans-serif (clean UI/labels)
  font-family: 'Caveat', cursive (handwritten chalk notes)
  font-family: 'JetBrains Mono', monospace (numbers/code)
- Helper function already defined:
  window.slateRaiseHand(label) -> pauses voice & opens Raise Hand for that clicked element!

YOUR ENVIRONMENT & CANVAS RULES (READ CAREFULLY):
- Your fragment mounts inside \`#slatelab-root\` (full 100vw × 100vh, **transparent background** sitting directly on SlateLab's matte charcoal-slate grain).
- NEVER set an opaque dark background box on \`.stage\`, \`canvas\`, or \`svg\` — keep backgrounds \`transparent\` so visuals feel drawn directly on the studio slate!
- NEVER render a scene title header, a bottom caption/subtitle box, play/pause buttons, or noisy helper text like "click any node to ask a doubt". SlateLab's host UI already provides the heading above and synced caption + scrubber below.
- Strictly matte editorial craft (Dieter Rams × 3Blue1Brown × Veritasium): --ink (#f2efe6), --accent (#d99b3e), --muted (#98a0a6), plus subtle emerald (#6fbf8b) or terracotta (#d96b52) ONLY when semantically meaningful. ZERO glassmorphism (\`backdrop-filter\`), ZERO neon purple/cyan glows, ZERO scrollbars.
- ANTI-OVERLAP LAYOUT DISCIPLINE: Always organize space cleanly (e.g. a 2-column CSS Grid: 68% animated Canvas/SVG on the left, 28% compact recessed matte legend/equation card on the right — OR a spacious full-width Canvas with generous 32px safe margins). NEVER let floating labels, legends, or helper text collide with moving particles, nodes, or edges.

NEXT-LEVEL 60FPS CHOREOGRAPHY (NO STALE STATIC PICTURES!):
- Break this scene into **3 progressive Beats** (beatIndex 0, 1, 2) and implement \`window.onBeat = function(index) { ... }\`.
- Every beat MUST visually transform the scene in sync with the teacher's voice — NEVER leave the viewer staring at the same static diagram:
  * **Beat 0:** Establish the live system in motion (e.g. smooth 60fps \`requestAnimationFrame\` particles, flowing waveforms, orbiting bodies, or documentary photo with gentle Ken Burns motion).
  * **Beat 1:** Trigger the key mechanism (e.g. fire bright warm-ochre signal pulses along connections, draw decision boundaries, morph curves, or reveal animated callout pins).
  * **Beat 2:** Deliver the visual payoff (e.g. highlight the winning output/equilibrium, animate live metric counters, or enable a tactile interactive click/hover state).
- Use crisp high-DPI Canvas scaling (\`devicePixelRatio\`) with \`ResizeObserver\`, smooth easing/interpolation (\`lerp\`), and \`prefers-reduced-motion\` support.
- Make 2–3 core visual elements clickable via \`window.slateRaiseHand('Element Name')\` (silent affordance via \`cursor: pointer\` and subtle hover highlight — NO ugly "click me" text!).
${mediaSection}
VISUAL BRIEF FOR THIS SCENE:
"${scenePlan.visualBrief}"

RETURN STRICT RAW JSON:
{
  "id": "${scenePlan.id}",
  "indexLabel": "${scenePlan.indexLabel}",
  "shortTitle": "${scenePlan.shortTitle}",
  "title": "${scenePlan.title}",
  "type": "motion_stage",
  "beats": [
    { "id": "b1", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b2", "narration": "...", "caption": "...", "estimatedSec": 7 },
    { "id": "b3", "narration": "...", "caption": "...", "estimatedSec": 7 }
  ],
  "stageHtml": "<style>...</style><div class='stage'>...</div><script>...</script>"
}
IMPORTANT: In "stageHtml", use standard single-escaped JSON newlines (\\n once, NEVER double-escaped \\\\n) and prefer single quotes inside HTML attributes so the string stays clean and bug-free.`;
  }

  if (scenePlan.type === "interactive_lab") {
    return `${baseRules}

You are authoring an "interactive_lab" scene matching visualBrief: "${scenePlan.visualBrief}".
Choose mode="quantitative" if the topic has ANY natural formula, curve, physics, finance, or scaling law. Otherwise choose mode="qualitative" (What-If Explorer with 3–4 realistic toggles).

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
  "curveExpression": "safe math expression using xVar & slider IDs (+ - * / ^ sin cos sqrt log ln exp)",
  "resultExpression": "safe math expression using slider IDs",
  "resultLabel": "Main Readout Label",
  "resultPrefix": "",
  "resultSuffix": "units",
  "secondaryLabel": "Optional Secondary",
  "secondaryExpression": "optional safe expression",
  "highlightXSliderId": "matching slider id",
  "curveAnnotation": "Short curve note",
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
