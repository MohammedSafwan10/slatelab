# SlateLab

**Learn anything on a live interactive visual stage — narrated in 11 Indian languages & English, with 6 structured visual engines, interactive labs, live mid-lesson translation, and instant "Raise Hand" tutoring.**

Built solo for the **Sarvam Year-End Hackathon (Dec 25–30, 2026)** · **Track 4: Learn a New Skill**.

![SlateLab Interactive Studio](docs/design/preview.png)

---

## Why SlateLab?

Most AI tutors dump walls of text in a scrolling chat box. **SlateLab** turns any topic in the world — or a photo of your textbook — into a **multi-scene interactive explainer** inspired by *3Blue1Brown*, *Veritasium*, *Fireship*, and *Dieter Rams*:

- **7 Native Matte-Slate Visual Engines (Zero External Scraping, Zero Nested Cards):** DeepSeek directs 7 hand-crafted, zero-overlap SVG/Canvas React engines via strict Zod JSON:
  1. **Layered Stack Stage** — hand-drawn brushed-chalk SVG concentric rings (`AI ⊃ ML ⊃ DL`) or exploded isometric cross-section layers (`Keycap → Stem → Spring → PCB`).
  2. **Live Simulation Stage** — 5 parameterized 60fps SVG/Canvas primitives (`neural_net`, `particle_stream`, `wave_field`, `cycle_loop`, `distribution_bars`) synced to every beat.
  3. **Pulse Flow Stage** — open vertical chalk signal spine with animated traveling warm-ochre pulses.
  4. **Code Trace Stage** — borderless code spotlight with live execution variable rail.
  5. **Compare Metric Stage** — zero-card editorial A-vs-B split with animated head-to-head metric bars.
  6. **Interactive Lab** — precision sliders + live parametric KaTeX curves (zero `eval()`, safe AST math evaluator) or qualitative What-If toggle boards.
  7. **Mastery Check** — borderless on-slate conceptual checks graded live by **Sarvam Prism** (`₹0` output cost).
- **Live Mid-Lesson Language Switch:** Switch between **11 Indian languages + Hinglish** mid-lesson via **Sarvam Mayura v1** without losing your board or rebuilding scenes.
- **Click Anything → "Raise Hand":** Click any element on the stage or hit **Raise Hand** to pause playback and ask a doubt in an inline dark matte bar (0% board overlap). **Sarvam 105B Conversations** answers in under a second and pins a chalk margin note.
- **YouTube-Style Chapter Scrubber:** Drag or click any second on the segmented timeline to jump smoothly across scenes and beats, with next-beat audio prefetching and `localStorage` persistence.

---

## Sarvam AI Stack (5 Integrated Products)

| Role | Sarvam AI Product | Model / Endpoint | Why We Chose It |
| :--- | :--- | :--- | :--- |
| **Curriculum & Stage Director + Native Vision** | **Token Factory** | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`, `reasoning_effort: "none"`) | >200 tok/s interactive speed, strict JSON mode, native textbook image vision |
| **Instant "Raise Hand" Tutor** | **Sarvam 105B** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Zero reasoning delay (<1s) for natural Indian-language & Hinglish Q&A |
| **Beat-Synced Teacher Voice** | **Bulbul TTS** | `bulbul:v4-flash` (`/text-to-speech`) | Expressive Indian persona voices (`voice_language_style`) with native script preprocessing |
| **Mastery Check Evaluator** | **Sarvam Prism** | `sarvam-prism` (`POST /v2/systemone`) | Batched typed decisions (`noul`, `score`, `choice`) with calibrated probabilities and ₹0 output tokens |
| **Live Mid-Lesson Translation** | **Mayura Translate** | `mayura:v1` (`/translate`) | Instant `code-mixed` / `modern-colloquial` narration & caption switching across 11 languages |

---

## Architecture

```mermaid
flowchart LR
  U["Learner (Topic / Photo / Click)"] --> S["SlateStudio (Astro 7.5 + React 19)"]
  S --> O["/api/outline (DeepSeek Interactive)"]
  O --> SC["/api/scene (DeepSeek Structured JSON)"]
  SC --> ST["7 Native SVG/60fps Visual Engines (Zod-Validated)"]
  S --> TTS["/api/tts (Bulbul v4 Flash + Cache)"]
  S --> TR["/api/translate-lesson (Mayura v1)"]
  S --> RH["/api/raise-hand (Sarvam 105B Conversations)"]
  S --> PR["/api/check (Sarvam Prism Decisions)"]
```

### Security & Craft Guardrails
- **Strict Structured Output (Zero Raw LLM HTML, Zero External Image Scraping):** Every visual stage renders typed, Zod-validated React/SVG/Canvas components — zero `dangerouslySetInnerHTML`, zero `eval()`, zero broken third-party images.
- **Safe Math Evaluator:** Interactive Lab formulas execute through a custom recursive-descent parser ([`src/lib/math/safeEval.ts`](src/lib/math/safeEval.ts)).
- **Server-Only Secrets & Credit Protection:** `SARVAM_API_KEY` stays strictly server-side, paired with per-IP + global hourly rate limits, payload caps, and multi-layer caching (`/api/outline`, `/api/scene`, `/api/tts`, `/api/translate-lesson`, and `localStorage`).

---

## Quick Start

### 1. Prerequisites
- Node.js `>= 22`
- A Sarvam AI API key from [Indus](https://indus.sarvam.ai)

### 2. Install & Configure
```bash
git clone https://github.com/MohammedSafwan10/slatelab.git
cd slatelab
npm install
cp .env.example .env
# Add your SARVAM_API_KEY to .env
```

### 3. Run Locally
```bash
npm run dev
# Open http://localhost:4321
```

### 4. Production Build (Coolify / Node Standalone)
```bash
npm run build
HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs
```

---

## Project Documentation
- [`PLAN.md`](PLAN.md) — Full architecture, visual design tokens, model routing & 5-day roadmap
- [`AGENTS.md`](AGENTS.md) — Engineering conventions, anti-slop rules & Sarvam SDK gotchas
- [`HANDOFF.md`](HANDOFF.md) — Live session status & next milestones
