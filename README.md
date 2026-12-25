# SlateLab

**Ask about a topic and watch it taught on a live chalkboard: drawings build and change in time with the voice, in English, Hinglish or an Indian language.**

Built solo for the **Sarvam Year-End Hackathon (Dec 25–30, 2026)** · **Track 4: Learn a New Skill**.

![SlateLab Interactive Studio](docs/design/preview.png)

---

## How it works

- **One board that stays alive.** The model sends small drawing commands (add, change, link, mark). Code decides positions, so it never picks pixels.
- **Code does the maths.** Binary search steps, compound interest and graph points are calculated, not guessed.
- **A story that fits the topic.** A puzzle, a journey, a face-off, a history or a build-up, with timelines, comparisons, cycles, trees, flows and waves.
- **Pictures that move.** Hand-drawn actors multiply and act on each other, and labelled diagrams (heart, cell, eye, circuit and more) build up part by part.
- **Then you try it.** Put a timeline in order, sort cards, run a binary search or match a note by ear, using what the board just drew. Then a quiz graded by Sarvam Prism.
- **Raise Hand** at any moment to ask a question.

---

## Credits

Pictures looked up by name are from [OpenMoji](https://openmoji.org), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). SlateLab redraws them in chalk, and those redrawn pictures are shared under the same license.

---

## Sarvam AI Stack (5 Integrated Products)

| Role | Sarvam AI Product | Model / Endpoint | Why We Chose It |
| :--- | :--- | :--- | :--- |
| **Lesson director and quiz** | **Token Factory** | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`, `reasoning_effort: "none"`) | >200 tok/s interactive speed, strict JSON mode, streamed lessons |
| **Instant "Raise Hand" Tutor** | **Sarvam 105B** | `sarvam-105b-conversations` (`/v1/chat/completions`) | Zero reasoning delay (<1s) for natural Indian-language & Hinglish Q&A |
| **Beat-Synced Teacher Voice** | **Bulbul TTS** | `bulbul:v4-flash` (`/text-to-speech`) | Expressive Indian persona voices (`voice_language_style`) with native script preprocessing |
| **Mastery Check Evaluator** | **Sarvam Prism** | `sarvam-prism` (`POST /v2/systemone`) | Batched typed decisions (`noul`, `score`, `choice`) with calibrated probabilities and ₹0 output tokens |
| **Live Mid-Lesson Translation** | **Mayura Translate** | `mayura:v1` (`/translate`) | Instant `code-mixed` / `modern-colloquial` narration & caption switching across 11 languages |

---

## Architecture

```mermaid
flowchart LR
  U["Learner"] --> S["BoardStudio (Astro + React)"]
  S --> B["/api/board (DeepSeek, streamed commands)"]
  B --> E["Layout + computed steps + SVG chalk renderer"]
  S --> T["/api/tts (Bulbul)"]
  S --> L["/api/scene (quiz)"]
  S --> R["/api/raise-hand (Sarvam 105B)"]
  S --> C["/api/check (Sarvam Prism)"]
  S --> M["/api/translate-lesson (Mayura)"]
```

Model output is validated with Zod and drawn as SVG/React. No model HTML, no `eval()`. `SARVAM_API_KEY` stays on the server, with rate limits on the API routes.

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
- [`AGENTS.md`](AGENTS.md): engineering and design rules
- [`HANDOFF.md`](HANDOFF.md): current state and next steps
