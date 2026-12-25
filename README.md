# SlateLab

**Learn anything on a live 60fps interactive visual stage — narrated in 11 Indian languages & English, with real-time voice-synced animations, interactive labs, and instant "Raise Hand" tutoring.**

Built solo for the **Sarvam Year-End Hackathon (Dec 25–30, 2026)** · **Track 4: Learn a New Skill**.

![SlateLab Interactive Chalkboard Studio](docs/design/mockup-main-board.jpg)

---

## Why SlateLab?

Most AI tutors dump walls of text in a scrolling chat box. **SlateLab** turns any topic in the world — or a photo of your textbook — into a **multi-scene interactive explainer** inspired by *3Blue1Brown*, *Veritasium*, and *Dieter Rams*:

- **60fps Sandboxed Motion Stage:** Generates bespoke animated HTML5 Canvas, SVG, and CSS scenes synced beat-by-beat to spoken narration (`window.onBeat(i)`), plus verified open-licensed Wikipedia/Wikimedia documentary imagery for real-world topics.
- **Interactive Labs & What-If Explorers:** Drag precision sliders to bend real-time mathematical/scientific curves (zero `eval()`, safe AST math evaluator) or toggle cause-and-effect conditions for non-math subjects.
- **Click Anything → "Raise Hand":** Click any element on the stage or hit **Raise Hand** to pause voice playback and ask a doubt in an inline dark matte bar (0% board overlap). **Sarvam 105B Conversations** answers in under a second and pins a chalk margin note to the board.
- **YouTube-Style Chapter Scrubber:** Drag or click any second on the segmented timeline to jump smoothly across scenes and beats, with next-beat audio prefetching and `localStorage` persistence.
- **On-Slate Mastery Check:** Borderless chalk questions graded live with calibrated probability scores by **Sarvam Prism** (`₹0` output cost).
- **11 Indian Languages + Hinglish:** Speaks naturally in native script across **Hinglish, English (IN), Hindi, Malayalam, Tamil, Telugu, Kannada, Bengali, Marathi, Gujarati, and Punjabi**.

---

## Sarvam AI Stack (4 Integrated Products)

| Role | Sarvam AI Product | Model / Endpoint | Why We Chose It |
| :--- | :--- | :--- | :--- |
| **Curriculum & 60fps Motion Director + Native Vision** | **Token Factory** | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`, `reasoning_effort: "none"`) | >200 tok/s interactive speed, strict JSON mode, native textbook image vision |
| **Instant "Raise Hand" Tutor** | **Sarvam 105B** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Zero reasoning delay (<1s) for natural Indian-language & Hinglish Q&A |
| **Beat-Synced Teacher Voice** | **Bulbul TTS** | `bulbul:v4-flash` (`/text-to-speech`) | Expressive Indian persona voices (`voice_language_style`) with native script preprocessing |
| **Mastery Check Evaluator** | **Sarvam Prism** | `sarvam-prism` (`POST /v2/systemone`) | Batched typed decisions (`noul`, `score`, `choice`) with calibrated probabilities and ₹0 output tokens |

---

## Architecture

```mermaid
flowchart LR
  U["Learner (Topic / Photo / Click)"] --> S["SlateStudio (Astro 7.5 + React 19)"]
  S --> O["/api/outline (DeepSeek Interactive)"]
  O --> SC["/api/scene + Wikimedia Media"]
  SC --> MS["Sandboxed 60fps MotionStage (CSP + allow-scripts)"]
  S --> TTS["/api/tts (Bulbul v4 Flash + Cache)"]
  S --> RH["/api/raise-hand (Sarvam 105B Conversations)"]
  S --> PR["/api/check (Sarvam Prism Decisions)"]
```

### Security & Craft Guardrails
- **Strict Iframe Isolation:** Generated motion scenes run inside `<iframe sandbox="allow-scripts">` (never `allow-same-origin`) with a strict `Content-Security-Policy` (`default-src 'none'; connect-src 'none'; img-src https://upload.wikimedia.org data: blob:`).
- **Zero `eval()`:** Interactive Lab formulas execute through a custom recursive-descent parser ([`src/lib/math/safeEval.ts`](src/lib/math/safeEval.ts)).
- **Server-Only Secrets & Credit Protection:** `SARVAM_API_KEY` stays strictly server-side, paired with per-IP + global hourly rate limits, payload caps, and multi-layer caching (`/api/outline`, `/api/scene`, `/api/tts`, and `localStorage`).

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
