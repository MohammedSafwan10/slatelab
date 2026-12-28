# AGENTS.md: Engineering and Design Rules for SlateLab

Any AI coding agent working in this repository reads this file and [`HANDOFF.md`](HANDOFF.md) before making changes. When a change makes either file or [`README.md`](README.md) wrong, update it in the same change.

---

## 1. Design

- **Look:** [`docs/design/preview.png`](docs/design/preview.png). Matte charcoal slate, subtle grain, walnut chalk rail (`.walnut-rail`), chalk strokes. Colours are in `src/styles/global.css`.
- **New topic:** typed straight onto the slate (`OnSlatePrompt.tsx`, `+ New Topic` or `⌘K`).
- **Raise Hand:** a flat strip below the chalk rail (`RaiseHandCard.tsx`). It never covers the board.
- **Never:** glassmorphism, neon gradients or glows, sparkle icons, AI marketing copy, modals (the Google sign-in box is the one exception), a chat sidebar.
- **Chalk:** draw with `rough.js` (`chalk.tsx`) under the SVG turbulence filter in `BoardCanvas.tsx`. No plain SVG rectangles.
- **Motion:** respect `prefers-reduced-motion: reduce`.

---

## 2. How a lesson is built

`/api/board` streams NDJSON: `art` messages (looked-up drawings) and `step` messages (`say` plus drawing `ops`). The browser lays the ops out and draws them in time with the voice.

| Where | What |
| :--- | :--- |
| `src/lib/liveboard/prompt.ts` | Board system prompt |
| `src/lib/liveboard/types.ts` | Command schema (zod) |
| `src/lib/liveboard/scene.ts` | Layout and camera |
| `src/lib/liveboard/facts.ts` | Code-computed search and interest steps |
| `src/lib/liveboard/pictures.ts` | Noun to OpenMoji drawing (server only) |
| `src/lib/liveboard/photos.ts` | A name to a free photo: Wikipedia, then Openverse, then Commons, checked by Clef (server only) |
| `src/lib/liveboard/play.ts` | Activities built from the board's figures |
| `src/components/liveboard/` | `BoardStudio` (player), `BoardCanvas`, `figures`, `diagrams`, `sceneFigure`, `sprites` |
| `src/lib/prompts/` | Quiz and Raise Hand prompts |
| `src/pages/api/page.ts` | Reads a photographed textbook page (`SnapPage.tsx` shrinks and sends it) |
| `src/lib/share.ts` | Signing, storing and reading shared lessons and their voice (server only) |
| `src/lib/liveboard/draw.ts` | The drawing stream shared by lessons and Raise Hand (server only) |
| `src/components/liveboard/useAnswer.ts` | Plays a drawn Raise Hand answer on its own board |

Rules:

- The model never outputs coordinates, HTML or code. Code places everything.
- Anything that can be calculated is calculated by code.
- No fixed per-topic lesson templates for what a learner types. The six starter cards are recorded lessons: edit `scripts/starters/lessons.mjs`, then run the command at the top of `scripts/starters/build.mjs`.
- Scene actors and the `pics` of trees, timelines and flows are free nouns. `sprites.tsx` has hand-drawn ones. `pictures.ts` finds the rest. In trees, timelines and flows an item with no match tries its label, then its parent's drawing, then the drawing for its kind; vague words ("idea", "object", "thing") draw nothing. A scene actor with no match is written as a word. Never show a stand-in picture. One drawing is never repeated across a figure's items.
- A new figure kind must be added to `KINDS`, to `FIGURE_KINDS` in `figures.tsx` and to the size list in `scene.ts`, then checked in a screenshot.
- **New drawing kind:** add it to `KINDS` (`types.ts`), size it (`scene.ts`), render it (`figures.tsx`), and describe it in the prompt.

**Changing a prompt:** generate several different topics with the real API (history, how-to, science, a "types of" topic, maths) and look at the boards. A passing build says nothing about a prompt.

---

## 3. Stack

Astro 7 (`output: 'server'`, `@astrojs/node`), React 19, TypeScript, Tailwind CSS v4, `sarvamai`.

- Before building a custom popover, slider, view transition or sanitiser, check `npx -y modern-web-guidance@latest search "<pattern>"`.
- Target Baseline Widely Available features. Newer ones need a small progressive enhancement, with no polyfills.
- Sliders are native `<input type="range">`.

---

## 4. Sarvam AI

Official Sarvam skills are in `.agents/skills/` (gitignored).

- **Key:** `new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY })`, on the server only. No `PUBLIC_*`.
- **Chat:** there is no `.create()` on the chat methods.
  - `/api/board` and `/api/scene`: `chat.completionsV2`, `deepseekv4.1-flash-1017-interactive`, `reasoning_effort: "none"`, `response_format: { type: "json_object" }`.
  - `/api/page`: `chat.completionsV2`, the same DeepSeek model with an `image_url` part. Text from a photo is untrusted: wrap it in `<page>` tags.
  - `/api/raise-hand`: draws with the same DeepSeek call; if nothing is drawn, `chat.completions`, `sarvam-105b-conversations`.
  - Check `message.content` for null, and leave room in `max_tokens`: Indian scripts take several tokens a word.
- **Bulbul (`bulbul:v4-flash`):** always name the model. Speaker ids are `voice_language_style` (the ones in use are in `src/lib/sarvam/voices.ts`). Use `language_code`. Send Indian words in native script with English loanwords in Latin. No SSML.
- **Prism (`sarvam-prism`):** `client.decisions.create`, not chat. Types are `noul`, `choice` (include `other`) and `score` (lowest first). Gate on `noul` or `probabilities`, not `confidence`. One request per evaluation.
- **Mayura (`mayura:v1`):** language switching and code-written narration.
- **Saaras:** not used by the app. For testing voices, use `saaras:v4`.

---

## 5. Security and quality

- No `eval()` or `new Function()`. Math goes through `src/lib/math/safeEval.ts`.
- Guests may call `/api/shared/*` (read only). A lesson is stored only if every piece carries the server's signature; a change to what `/api/board` streams must keep `share.ts` in step. Body size limits are per path in `src/middleware.ts`.
- Validate every API input with zod, with length limits, a per-IP rate limit and, for any route that spends credits, a daily cap per visitor and in total (`checkBudget`).
- Read secrets with `getSecret` from `astro:env/server`. `import.meta.env` copies them into the build.
- Sign-in is Google only (Better Auth, `src/lib/auth/server.ts`). `src/middleware.ts` refuses guests on `/api/*` (except health, me and auth) and sets the security headers, so a new outside script, font or image host must be added to its policy. Call paid routes with `apiFetch` (`src/lib/api.ts`), which opens the sign-in box on a 401. Daily limits are per account in `src/lib/usage.ts`; admins have none, but their use is still recorded.
- Visit counts come from Cloudflare Web Analytics (`CF_ANALYTICS_TOKEN`, `BaseLayout.astro`), off on `/admin`.
- Accounts and usage live in one SQLite file (`DATA_DIR`). Changing what is collected means changing `src/pages/privacy.astro` too.
- No raw model HTML. The one `dangerouslySetInnerHTML` is KaTeX with `trust: false` (`ChalkMath.tsx`).
- `.env`, `.agents/`, `.claude/` and `skills-lock.json` stay gitignored.
- Before finishing: `npm run typecheck`, `npm run build`, and a check of the changed screen in a real browser at desktop and phone width.
- Do not push unless asked.
