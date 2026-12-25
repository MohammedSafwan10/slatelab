# SlateLab — Master Architecture & Execution Plan

> **Product:** **SlateLab** — Interactive AI Chalkboard Learning Studio (any topic in the world, any Indian language or English, real-time animated chalk visuals + synchronized voice + interactive live lab + click-to-interrupt "Raise Hand").
> **Hackathon Track:** Sarvam Year-End Hackathon (Dec 25–30, 2026) — **Track 4: Resolution 04 (`Learn a New Skill`)**
> **Design Reference:** [`docs/design/mockup-main-board.jpg`](docs/design/mockup-main-board.jpg) — **strictly match this tactile matte-slate aesthetic.**

---

## 1. Framework Decision (Dec 2026): Astro 7.5.3 vs Next.js 16.5.3

**Selected Stack: Astro `7.5.3` (`output: 'server'` with `@astrojs/node` standalone) + React 19 Island + TypeScript + Tailwind CSS v4**

Why **Astro 7.5.3** wins for SlateLab (both for the hackathon AND as a future global product):
1. **Zero-bloat interactive island architecture:** The landing page, public showcase lessons, and future SEO lesson library ship near-zero JS, while the interactive studio mounts cleanly as `<SlateStudio client:load />`.
2. **Web-standard SSE Streaming API routes:** `src/pages/api/*.ts` uses standard Web `Request` / `Response` + `ReadableStream` without Next.js App Router caching/RSC hydration quirks.
3. **Blazing fast dev & Coolify Docker builds:** Cold builds finish in a few seconds with a tiny standalone Node server (`node ./dist/server/entry.mjs`).
4. **Global scalability:** When SlateLab expands beyond the hackathon into a public library of shareable interactive chalkboard lessons (`/learn/compound-interest`, `/learn/attention-mechanism`), Astro renders instant, SEO-indexed lesson shells with zero friction.

### Core Packages (Verified Dec 2026 Versions)
- `astro@7.5.3`, `@astrojs/node`, `@astrojs/react`, `react@19`, `tailwindcss@4`
- `sarvamai@1.1.25` (official Sarvam AI SDK — supports `completionsV2`, `textToSpeech`, `decisions.create`, `speechToText`)
- `roughjs@4.6.6` (authentic hand-drawn chalk boxes, curved arrows, axes, double underlines)
- `katex@0.19.1` (razor-sharp math equations styled in warm chalk-white)
- `zod` (strict runtime validation of all streamed LLM scene JSON & API requests)
- `expr-eval` or custom safe AST math evaluator (for Interactive Lab formulas — **never `eval()` or `new Function()`**)

---

## 2. Visual Design System (Pixel-Faithful to `mockup-main-board.jpg`)

**Aesthetic Philosophy:** Dieter Rams × Teenage Engineering × 3Blue1Brown. Tactile physical craft — **zero glassmorphism, zero frosted blur, zero neon purple AI gradients, zero cluttered chat sidebars.**

### Color Tokens
- **Slate Blackboard Base:** `#171A1C` (layered with procedural fine matte slate grain + subtle erased-chalk memory + soft overhead tungsten vignette)
- **Recessed Lab Panel Surface:** `#1E2225` with crisp `1px solid #2E3439` hairline border (flat matte, no backdrop blur)
- **Chalk White (Primary Ink):** `#F2EFE6`
- **Warm Ochre / Amber Chalk (Accent & Active Focus):** `#D99B3E` / `#E09F3E`
- **Muted Stone (Secondary Labels / Dimmed Nodes):** `#8E959B`
- **Walnut Chalk Rail:** Matte wood gradient along the bottom board edge with two minimal white chalk sticks
- **Raise Hand Interruption Strip:** Inline dark matte command strip (`#171B1E`, `1px solid #2B3136`) docked directly below the walnut chalk rail (replaces the subtitle strip while paused — **0% chalkboard overlap, zero white glare**).
- **New Topic Launcher:** Pure **On-Slate Chalk Prompt** (`+ New Topic` / `⌘K`) that wipes the slate directly into a large handwritten chalk input (`"What shall we learn?"`) with quiet photo attach and 3 inline presets — **zero modals, zero sparkles**.

### Typography
- **Handwritten Board Equations & Chalk Notes:** `Caveat` (English) + `Kalam` (authentic handwritten Devanagari/Hindi + Latin) + `KaTeX` math styled in `#F2EFE6`
- **Precision UI, Axes, Sliders & Timers:** `Inter` + `JetBrains Mono` (`tabular-nums` for live timers and lab values)

### Real Chalk-on-Slate Rendering Engine (`src/lib/chalk/`)
1. **SVG Chalk Grain Filter (`#chalk-filter`):** `<feTurbulence>` + `<feDisplacementMap>` applied to chalk curves, arrows, and double underlines so vector strokes look like real dusty chalk at 60fps.
2. **`rough.js` Primitives:** Hand-sketched organic curves, arrows, boxes, and double-underlines under key equation terms.
3. **Beat-by-Beat Voice-Synced Drawing:** Each scene contains 3–4 timed **Beats**. As `bulbul:v4-flash` narrates Beat `i`, only Beat `i`'s elements animate in (`stroke-dashoffset`) while the caption strip displays the synced subtitle.
4. **Chalk-Dust Wipe Transition:** Smooth horizontal eraser sweep when transitioning from Scene `N` → Scene `N+1`.

---

## 3. Live 60fps Motion Stage Engine (Zero Hardcoded Templates)

Every topic (physics, CS, math, finance, history, biology, geography, engineering, or an uploaded textbook photo) runs through a **2-stage streaming pipeline**:

1. **Stage 1 — Bespoke Curriculum Architect (`/api/outline`, ~2–4s):** `deepseekv4.1-flash-1017-interactive` (`>200 tok/s`, `reasoning_effort: "none"`) chooses 3–5 custom scenes with topic-specific chapter names and optional `mediaQuery` terms for real documentary photography.
2. **Stage 2 — 60fps Motion Stage + Wikimedia Media (`/api/scene`, ~3–4s):**
   - When `mediaQuery` is set, `src/lib/media/wikimedia.ts` fetches verified, open-licensed Wikipedia / Wikimedia Commons photos (free, zero hallucinated URLs).
   - DeepSeek generates a self-contained **HTML5 Canvas / SVG / CSS / JS motion stage** (`stageHtml`) pre-wired with our SlateLab Studio Kit (`#181c1f`, `#f2efe6`, `#d99b3e`, `Inter`/`Caveat`/`JetBrains Mono`), rendered inside a strict **`<iframe sandbox="allow-scripts">`** (no `allow-same-origin`).
   - **True Beat-by-Beat Voice Sync (`postMessage`):** Parent player sends `{ type: "BEAT", beatIndex }` to `window.onBeat(i)` inside the stage in sync with `bulbul:v4-flash` audio. Clicking elements inside the stage calls `window.slateRaiseHand(label)` to pause and open the inline dark matte doubt strip!
3. **Interactive Labs & Mastery Check:**
   - `interactive_lab`: Quantitative recessed matte sliders + live brushed-chalk curve (`safeEval.ts`, zero `eval()`), OR Qualitative **What-If Explorer** toggles.
   - `mastery_check`: Borderless on-slate chalk check graded live by **`sarvam-prism`** (`₹0` output cost).
4. **YouTube-Style Draggable Chapter Scrubber + Multi-Layer Caching:**
   - Drag or click any second on the segmented chapter bar to jump smoothly to any scene/beat (₹0 extra API cost!).
   - Server caches `/api/outline`, `/api/scene`, and `/api/tts` in memory; browser caches active lesson + Recent Boards in `localStorage` and prefetches next-beat audio.

---

## 4. Sarvam AI Model Routing & Cost Budget (~₹1.50–₹2.50 / Lesson)

| Role | Sarvam Product | Exact Model ID | Reasoning / Mode | Approx Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Lesson Director + Native Image Vision** | Token Factory | `deepseekv4.1-flash-1214` | `reasoning_effort: "low"`, SSE streaming, native `base64` image input | ₹14/1M in · ₹55/1M out |
| **Instant "Raise Hand" Tutor** | Sarvam 105B | `sarvam-105b-conversations` | Zero reasoning delay (<1s latency), Indic + English fluent | ₹10/1M in · ₹25/1M out |
| **Expressive Teacher Voice** | Bulbul TTS | `bulbul:v4-flash` | `enable_preprocessing: true`, native script per language, `voice_language_style` speaker IDs | ₹2.00 / 1,000 chars |
| **Mastery Check Evaluator** | Sarvam Prism | `sarvam-prism` (`POST /v2/systemone`) | Batched `score` + `noul` + `choice` in 1 call | ₹4/1M in · **₹0 out** |
| **Optional Voice Doubt Input** | Saaras STT | `saaras:v4` | REST transcription for optional mic button | ₹0.49 / min |

> **Leaderboard Verification:** Uses **4–5 distinct scanner-verified Sarvam products** (`Token Factory`, `Sarvam 105B`, `Bulbul`, `Sarvam Prism`, + optional `Saaras`), automatically earning **30/30 product points**.

---

## 5. Model-Specific System Prompt Design (`src/lib/prompts/`)

Each model receives a tailored prompt engineered for its exact strengths and Sarvam API constraints:

1. **`lessonDirector.ts` (`deepseekv4.1-flash-1214`, `reasoning_effort: "low"`):**
   - Outputs strict JSON matching our Zod `LessonSchema` (no markdown fences, no prose outside JSON).
   - Enforces **spaciousness**: max 4–5 nodes per scene, short chalk labels (≤ 5 words), 3–4 timed beats per scene, 1–2 crisp sentences per beat narration.
   - **Critical Bulbul TTS Script Rule:** Narration text MUST use **native script for Indic words** while keeping English technical terms in Latin (e.g., Hinglish: `"ध्यान दो कि Year 10 के बाद curve कितनी तेजी से ऊपर जाता है"` — never broken romanized Hindi, which degrades Bulbul v4 quality).
   - **Safe Interactive Lab Formulas:** For quantitative labs, outputs only safe algebraic expressions (variables + `+ - * / ^ ()` + `Math.sin/cos/log/sqrt/exp/pow`) with explicit slider min/max/step/unit/default and expected sample output.
   - **Image Vision Mode:** When an image is attached, extracts the core concept from the textbook/diagram photo first, then builds a full 4-scene board lesson around it.

2. **`raiseHandTutor.ts` (`sarvam-105b-conversations`):**
   - Receives compact lesson context: `{ topic, language, level, activeSceneTitle, clickedNodeLabel, recentNarration, userQuestion }`.
   - Returns compact JSON: `{ spokenAnswer (2–3 warm, crystal-clear sentences in target language/native script), marginNote (≤ 6 words for the chalk margin arrow), analogy (optional 1-line Indian real-world analogy) }`.
   - Zero fluff, zero markdown walls, instant conversational clarity.

3. **`masteryEvaluator.ts` (`sarvam-prism`):**
   - Single batched `client.decisions.create` call with `state: { topic, question, expectedConcept, userAnswer }` and 3 typed questions:
     - `understood` (`noul`): Does the answer demonstrate genuine conceptual understanding?
     - `mastery_level` (`score`, ascending): `["no_grasp", "surface_recall", "partial_understanding", "solid_grasp", "deep_mastery"]`
     - `next_action` (`choice` with explicit `other`): `{"advance": "...", "clarify_gap": "...", "redraw_formula": "...", "other": "..."}`
   - Gates on `probabilities[choice]` / `noul` (never rescaled `confidence`).

---

## 6. Scalable Folder Structure

```text
slatelab/
├── docs/
│   └── design/
│       └── mockup-main-board.jpg      # Approved pixel-reference UI mockup
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro           # Fonts, CSP meta, matte theme shell
│   ├── pages/
│   │   ├── index.astro                # Landing + SlateStudio island
│   │   └── api/
│   │       ├── lesson.ts              # POST: DeepSeek v4.1 Flash lesson generator (text + image)
│   │       ├── tts.ts                 # POST: Bulbul v4-flash audio synthesis (cached per beat)
│   │       ├── raise-hand.ts          # POST: Sarvam 105B Conversations instant doubt tutor
│   │       ├── check.ts               # POST: Sarvam Prism mastery evaluation
│   │       └── stt.ts                 # POST: Optional Saaras v4 voice input
│   ├── lib/
│   │   ├── sarvam/
│   │   │   ├── client.ts              # Singleton SarvamAIClient (server-only env key)
│   │   │   ├── voices.ts              # Verified Bulbul v4-flash speaker map by language
│   │   │   └── errors.ts              # Unified 402/403/429/5xx error normalizer
│   │   ├── prompts/
│   │   │   ├── lessonDirector.ts      # DeepSeek v4.1 Flash prompt builder
│   │   │   ├── raiseHandTutor.ts      # Sarvam 105B Conversations prompt builder
│   │   │   └── masteryEvaluator.ts    # Sarvam Prism decision schema builder
│   │   ├── schemas/
│   │   │   └── lesson.ts              # Strict Zod schemas + TypeScript types
│   │   ├── math/
│   │   │   └── safeEval.ts            # Zero-eval safe algebraic formula parser for Lab
│   │   ├── security/
│   │   │   └── rateLimit.ts           # In-memory sliding-window rate limiter + input guards
│   │   └── presets/
│   │       └── showcaseLessons.ts     # 3 instant 1-click showcase lessons (zero wait for judges)
│   ├── components/
│   │   ├── studio/
│   │   │   ├── SlateStudio.tsx        # Top-level state machine (scenes, beats, audio clock, pause)
│   │   │   ├── TopBar.tsx             # SlateLab wordmark + Language & Level selectors + New Topic
│   │   │   ├── TopicPromptModal.tsx   # Clean matte topic + image dropzone launcher
│   │   │   └── BottomDock.tsx         # Play/Pause, live timer, 01–04 segments, audio bars, Raise Hand
│   │   ├── board/
│   │   │   ├── ChalkCanvas.tsx        # Matte slate grain, SVG chalk filter, walnut chalk rail
│   │   │   ├── ConceptMapScene.tsx    # rough.js animated nodes & arrows
│   │   │   ├── FormulaScene.tsx       # KaTeX + double ochre chalk underlines + term highlights
│   │   │   ├── TimelineScene.tsx      # Step trace & comparison split renderer
│   │   │   ├── MasteryCheckScene.tsx  # Interactive board check + Sarvam Prism live feedback
│   │   │   └── RaiseHandCard.tsx      # Matte archival-paper spotlight card + chalk margin note
│   │   └── lab/
│   │       ├── InteractiveLabPanel.tsx # Recessed matte right-hand panel (sliders + live readout)
│   │       ├── ParametricGraph.tsx     # Animated brushed-chalk curve + highlight point + axes
│   │       └── WhatIfExplorer.tsx      # Qualitative toggle lab for non-math topics
│   └── styles/
│       └── global.css                 # Matte tokens, chalk animations, native range slider CSS
├── .env                               # Server-only SARVAM_API_KEY (gitignored, chmod 600)
├── .env.example
├── .gitignore
├── AGENTS.md                          # Rules & gotchas for all AI coding agents
├── HANDOFF.md                         # Live status & next-step handoff log
├── HACKATHON_GUIDE.md                 # Hackathon rules, timeline & 100/100 checklist
└── PLAN.md                            # This file
```

---

## 7. Security & Production Guardrails

1. **Server-Only Secrets:** `SARVAM_API_KEY` is read strictly inside `src/pages/api/*.ts` and `src/lib/sarvam/client.ts` — never exposed to client bundles (`PUBLIC_` prefix forbidden).
2. **Zero `eval()` / `new Function()`:** Interactive Lab math formulas run through a strict whitelisted recursive-descent parser (`safeEval.ts`) supporting only numbers, declared slider variables, basic operators, and whitelisted `Math` functions.
3. **Strict Input Validation & Size Caps:** Every API route validates payloads with `zod`, caps prompt length (≤ 2,000 chars) and image upload size (≤ 4 MB, MIME-checked `png/jpeg/webp`), and enforces per-IP rate limiting to protect your ₹1,999 credit balance on the public Coolify URL.
4. **XSS & Sanitization:** KaTeX runs with `trust: false` and `strict: "warn"`. All AI-generated strings render as escaped React text or safe SVG `<text>` — never raw `dangerouslySetInnerHTML` on LLM output.
5. **Graceful Degradation:** If `429` or `402` occurs, the UI surfaces a clean non-intrusive notice and still allows full interactive exploration of the board and sliders.

---

## 8. 5-Day Execution Roadmap (Dec 25–30, 2026)

| Day | Date | Shipped Deliverable | Hackathon Leaderboard Action |
| :--- | :--- | :--- | :--- |
| **Day 1** | Dec 25 | Astro 7.5.3 + React 19 scaffold, pixel-faithful matte slate board + walnut rail + recessed Lab panel + bottom dock, live `deepseekv4.1-flash-1214` + `bulbul:v4-flash` lesson generation + 3 instant showcase lessons (*Compound Interest*, *AI Attention*, *How UPI Works*). | Create public GitHub repo, push Day 1 commits, submit **Leaderboard Update #1**. |
| **Day 2** | Dec 26 | All 5 visual renderers (`ConceptMap`, `Formula`, `Timeline/Comparison`, `InteractiveLab` + `WhatIfExplorer`, `MasteryCheck`), chalk-wipe transitions, beat-by-beat voice-to-drawing sync, live `MM:SS / MM:SS` clock. | Push Day 2 commits + **X Post #1** (`@SarvamAI` `@SarvamForDevs`) + add post URL. |
| **Day 3** | Dec 27 | **"✋ Raise Hand"** click-any-node archival-paper spotlight (`sarvam-105b-conversations` + `bulbul:v4-flash` + chalk margin note), **Image Upload** (DeepSeek native vision), **04 Check** (`sarvam-prism`). | Push Day 3 commits + **Product Feedback #1** (+5 pts). |
| **Day 4** | Dec 28 | Live **Coolify** deployment (Dockerfile + health check), optional `Saaras` mic + 1-click sample voice test, responsive mobile layout polish, board PNG export / shareable state. | Push Day 4 commits + **Product Feedback #2** (+5 pts) + update live link. |
| **Day 5** | Dec 29–30 | Final polish & QA pass, record 60–90s demo video, **X Post #2**, mark **Shipped (100/100 leaderboard pts)**, submit final hackathon form on Discord. | Final submission + **100/100 leaderboard**. |
