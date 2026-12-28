# SlateLab

**Live: [slatelab.nexdark.com](https://slatelab.nexdark.com)**

**Ask about a topic and watch it taught on a live chalkboard: drawings build and change in time with the voice, in English, Hinglish or an Indian language.**

Built solo for the **Sarvam Year-End Hackathon (Dec 25–30, 2026)** · **Track 4: Learn a New Skill**.

![SlateLab Interactive Studio](docs/design/preview.png)

---

## How it works

- **One board that stays alive.** The model sends small drawing commands (add, change, link, mark). Code decides positions, so it never picks pixels.
- **Code does the maths.** Binary search steps, compound interest and graph points are calculated, not guessed.
- **A story that fits the topic.** A puzzle, a journey, a face-off, a history or a build-up, with timelines, comparisons, cycles, trees, flows and waves.
- **Pictures for what you name.** Animals, foods, tools and more are looked up and drawn in chalk, in scenes, trees, timelines and flows. With no drawing, the board writes the word.
- **Diagrams that build up.** Heart, cells, CPU, neuron, eye, ear, digestion and circuit, part by part.
- **Languages.** English, Hinglish, Hindi, Malayalam, Tamil, Telugu, Kannada, Bengali, Marathi, Gujarati and Punjabi.
- **Then you try it.** Put a timeline in order, run a binary search or match a note by ear, using what the board just drew. Then a quiz graded by Sarvam Prism.
- **Snap a textbook page** and the lesson teaches that page.
- **Share** a finished lesson as a link that plays with voice, no sign-in needed.
- **Raise Hand** at any moment to ask a question. The answer is drawn on a clean board while it is spoken, then the lesson board returns.
- **Download notes** at the end of a lesson: a PDF revision sheet with the drawings, your doubts and the question you got wrong.
- **Six recorded starter lessons** in English and Hinglish that play at once, without an account.

---

## Credits

Pictures looked up by name are from [OpenMoji](https://openmoji.org), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). SlateLab redraws them in chalk, and those redrawn pictures are shared under the same license.

Photos are free-licensed pictures: the Wikipedia article's own, or else a search on [Openverse](https://openverse.org) (needs `OPENVERSE_CLIENT_ID` and `OPENVERSE_CLIENT_SECRET`), or else a Wikimedia Commons file whose name matches. Each is checked by Sarvam Clef (except portraits of people) and credited on the board.

---

## Sarvam AI Stack

| Role | Product | Model / Endpoint |
| :--- | :--- | :--- |
| Lesson and quiz | Token Factory | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`, `reasoning_effort: "none"`), streamed JSON |
| Reading a photographed page | DeepSeek V4.1 Flash (vision) | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`) |
| Raise Hand drawn answer | DeepSeek V4.1 Flash | `deepseekv4.1-flash-1017-interactive` (`/v2/chat/completions`) |
| Raise Hand backup, in words | Sarvam 105B | `sarvam-105b-conversations` (`/v1/chat/completions`) |
| Teacher voice | Bulbul TTS | `bulbul:v4-flash` (`/text-to-speech`) |
| Quiz grading | Sarvam Prism | `sarvam-prism` (`POST /v2/systemone`), typed decisions with probabilities |
| Language switch | Mayura | `mayura:v1` (`/translate`) |

---

## Architecture

```mermaid
flowchart LR
  U["Learner"] --> S["BoardStudio (Astro + React)"]
  S --> B["/api/board (DeepSeek, streamed commands)"]
  B --> E["Layout + computed steps + SVG chalk renderer"]
  S --> T["/api/tts (Bulbul)"]
  S --> L["/api/scene (quiz)"]
  S --> R["/api/raise-hand (DeepSeek draws, Sarvam 105B backup)"]
  S --> C["/api/check (Sarvam Prism)"]
  S --> M["/api/translate-lesson (Mayura)"]
```

Model output is validated with Zod and drawn as SVG/React. No model HTML, no `eval()`. `SARVAM_API_KEY` stays on the server, with Google sign-in (Better Auth) and daily limits (15 lessons per account). The six starter lessons are recorded, so they play without an account.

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

### 4. Production
The `Dockerfile` builds for x86 and ARM64. It listens on port 4321 and reports health at `/api/health`.

```bash
docker build -t slatelab .
docker run -p 4321:4321 -e SARVAM_API_KEY=... slatelab
```

| Variable | Needed | Use |
| :--- | :--- | :--- |
| `SARVAM_API_KEY` | yes | Read when the server runs, never at build time |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | yes | Google sign-in. Redirect URI: `<site>/api/auth/callback/google` |
| `BETTER_AUTH_SECRET` | yes | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | if not slatelab.nexdark.com | The public address |
| `ADMIN_EMAILS` | for `/admin` | Comma-separated Google addresses |

Accounts and usage are kept in SQLite under `/data`: mount a volume there.

Run it behind a proxy that sets `x-real-ip` (Coolify's Traefik does), so limits apply per visitor.

---

## Project Documentation
- [`AGENTS.md`](AGENTS.md): engineering and design rules
- [`HANDOFF.md`](HANDOFF.md): current state and next steps
