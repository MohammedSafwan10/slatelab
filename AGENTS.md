# AGENTS.md — Engineering & Design Rules for SlateLab

Any AI coding agent (Antigravity, Claude Code, Cursor, Codex, etc.) working in this repository MUST read this file and [`HANDOFF.md`](HANDOFF.md) before making changes.

---

## 1. Visual Craft & Anti-Slop Mandate (NON-NEGOTIABLE)

- **Reference:** [`docs/design/preview.png`](docs/design/preview.png) shows the current look.
- **Tactile Matte Aesthetic:** Dieter Rams × Teenage Engineering × 3Blue1Brown.
  - Matte dark charcoal-slate board (`#171A1C`) with subtle procedural grain and overhead lighting falloff.
  - Recessed flat matte panels (`#1E2225`, `1px solid #2E3439`).
  - Inline dark matte **Raise Hand** strip (`#171B1E`, `1px solid #2B3136`) docked below the walnut chalk rail (0% board overlap, zero bright white popups).
  - Direct **On-Slate Chalk Prompt** (`OnSlatePrompt.tsx`) for `+ New Topic` / `⌘K` — zero modals, zero sparkle icons.
  - Walnut chalk rail along the bottom of the board (`.walnut-rail`).
- **STRICTLY FORBIDDEN:**
  - NO glassmorphism (`backdrop-filter: blur(...)` frosted glass cards).
  - NO neon purple/cyan/pink AI gradients or glowing bloom halos.
  - NO sparkle (`✨`) icons or AI-marketing copy inside the UI.
  - NO generic ChatGPT-style scrolling chat sidebar or floating popups that cover the chalkboard.
  - NO fixed per-topic scene templates. A lesson is one live board driven by drawing commands (see section 2).
- Scene actors and tree `pics` are free nouns. `pictures.ts` finds an OpenMoji drawing on the server; with no match the board writes the word. Never show a stand-in picture.
- The model NEVER outputs coordinates, HTML or code. It names objects and relations; `src/lib/liveboard/scene.ts` places them.
- Anything that can be calculated (algorithm steps, sums, graph points) is calculated by code, never trusted from the model.
- Always use `deepseekv4.1-flash-1017-interactive` with `reasoning_effort: "none"` and `response_format: { type: "json_object" }` for `/api/board` and `/api/scene`.
- Chalk strokes use `rough.js` plus an SVG turbulence filter.

---

## 2. Architecture & Modern Web Standards (Dec 2026)

- **Framework:** Astro `7.5.3` (`output: 'server'`, `@astrojs/node`) + React 19 + TypeScript + Tailwind CSS v4.
- **Live board engine:**
  - `/api/board` streams one lesson as NDJSON steps (`say` + `ops`).
  - `src/lib/liveboard/types.ts` validates ops, `facts.ts` computes search and interest steps, `scene.ts` does layout and camera.
  - `src/components/liveboard/` draws the board and plays it in time with the voice.
  - `/api/scene` builds the quiz (and a sorting game if the board drew nothing playable).
  - `src/lib/liveboard/play.ts` turns drawn figures into activities; code holds every answer and number.
- **New visual kind:** add it to `KINDS` (`types.ts`), give it a size (`scene.ts`), a renderer (`figures.tsx`, or `BoardCanvas.tsx` for basic shapes) and one line in the prompt (`prompt.ts`).
- **Modern Web Guidance Policy:**
  - Always check `npx -y modern-web-guidance@latest search "<pattern>"` before building custom popovers, range sliders, view transitions, or sanitization logic.
  - **Browser Support:** Target Baseline Widely Available features; allow Newly Available features (like CSS Anchor Positioning / Popover API / View Transitions) with lightweight progressive enhancement (≤ 20 lines, zero extra polyfill bloat).
  - Style native `<input type="range">` for activity sliders (preserve keyboard & screen-reader accessibility — never build fake div sliders).
  - Respect `prefers-reduced-motion: reduce` on chalk-draw and wipe animations.

---

## 3. Sarvam AI SDK (`sarvamai@>=1.1.25`) Critical Gotchas

Local official Sarvam skills live in `.agents/skills/` (gitignored). Always follow these live-verified rules:

1. **Authentication:** Always use `api-subscription-key` via `new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY })`. Never hardcode keys, never expose keys to the browser (`PUBLIC_*` forbidden).
2. **Chat Completions (`/v2` vs `/v1`):**
   - There is **no `.create()`** on `sarvamai` chat methods.
   - `/api/board` and `/api/scene`: `client.chat.completionsV2(...)` with `deepseekv4.1-flash-1017-interactive`, `reasoning_effort: "none"` and `response_format: { type: "json_object" }`.
   - `/api/raise-hand`: `client.chat.completions(...)` with `sarvam-105b-conversations`.
   - **Null-content guard:** Always check `choice.message.content`, and give `max_tokens` room (Indian scripts take several tokens a word).
   - Never use deprecated `sarvam-30b` or `sarvam-m` (hard `400` error).
3. **Bulbul TTS (`bulbul:v4-flash`):**
   - Always set `model: "bulbul:v4-flash"` explicitly (omitting falls back to `bulbul:v3`).
   - Speaker IDs MUST use `voice_language_style` format (e.g., `shubh_enhi_ads`, `aparna_hi_customer`, `simran_en_customer`, `gokul_ta_narration`, `kavitha_te_conversation`, `roopa_bn_conversational`, `chaitra_kn_conversation`, `ishita_mr_conversational`, `bhavik_gu_conversation`, `anand_pa_conversation`). v3 short names (`shubh`, `priya`) return `400`.
   - For `ml-IN` (Malayalam) and `od-IN` (Odia), any valid v4-flash persona works when `language_code` is set to `"ml-IN"` / `"od-IN"`.
   - Use `language_code` (not `target_language_code`) on `sarvamai@>=1.1.8` REST/HTTP-stream.
   - **Native script rule:** Send Indic words in native script with English loanwords in Latin (`enable_preprocessing: true`). Do NOT send romanized Hindi/Tamil/Malayalam to Bulbul.
   - **No SSML:** Bulbul does not support SSML tags.
4. **Sarvam Prism (`sarvam-prism`):**
   - Endpoint is `POST /v2/systemone` via `client.decisions.create({ model: "sarvam-prism", state, questions })` — never send `sarvam-prism` to `chat.completions`.
   - Question types are strictly lowercase: `noul`, `choice` (dict criteria, always include an `other` option), `score` (ordered list, **lowest first**).
   - Gate decisions on `answer.noul` or `answer.probabilities[answer.choice]` — never on rescaled `answer.confidence`.
   - Batch all questions for a single evaluation into ONE request (state is billed once, output is ₹0).
5. **Saaras STT (`saaras:v4`):**
   - Always use `saaras:v4`, never legacy `saaras:v3`. Use `timestamp_granularity`, not `with_timestamps`.

---

## 4. Security & Code Quality Rules

- **Never use `eval()` or `new Function()`** for math expressions. Always use `src/lib/math/safeEval.ts`.
- **Validate every API route input with `zod`** and enforce text length limits + per-IP rate limiting.
- **Never render raw LLM HTML** with `dangerouslySetInnerHTML`. Use escaped React nodes and SVG primitives. The one exception is KaTeX output with `trust: false` (`ChalkMath.tsx`).
- **Keep `.env`, `.agents/`, `.claude/`, and `skills-lock.json` gitignored** so the public hackathon repository stays clean and secret-free.
- **Verify before finishing any task:** Run `npm run typecheck` and `npm run build`, and test modified API endpoints/UI in a real browser before marking work complete.
