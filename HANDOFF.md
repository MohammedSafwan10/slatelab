# HANDOFF.md — SlateLab Live Project State

> **Last Updated:** 2026-12-25 (Hackathon Day 1)
> **Workspace Path:** `/Users/admin/hackthon/slatelab`
> **Project Name:** **SlateLab**
> **Hackathon:** Sarvam Year-End Hackathon (Dec 25–30, 2026) — Solo entry, **Track 4: Learn a New Skill**

---

## 1. Completed Setup & Decisions

- [x] Registered solo on Luma, joined Sarvam Discord, logged into Indus (`1,999` free credits = ₹1,999).
- [x] Saved & live-verified `SARVAM_API_KEY` in `.env` (`chmod 600`, gitignored).
- [x] Installed all 13 official Sarvam AI agent skills into `.agents/skills/` (gitignored).
- [x] Renamed project root to `/Users/admin/hackthon/slatelab`.
- [x] Saved approved visual design reference to [`docs/design/mockup-main-board.jpg`](docs/design/mockup-main-board.jpg).
- [x] Locked in full architecture & 5-day roadmap in [`PLAN.md`](PLAN.md) and agent rules in [`AGENTS.md`](AGENTS.md):
  - **Stack:** Astro `7.5.3` (`@astrojs/node` standalone) + React 19 + TypeScript + Tailwind CSS v4 + `roughjs@4.6.6` + `katex@0.19.1` + `sarvamai@1.1.25` + `zod`.
  - **Sarvam Products (4–5 verified):** `deepseekv4.1-flash-1214` (Token Factory + native image vision), `sarvam-105b-conversations` (Raise Hand), `bulbul:v4-flash` (TTS), `sarvam-prism` (Mastery Check), + optional `saaras:v4` (STT).

---

## 2. Current Status

**Phase:** **SlateLab 2.0 (Live 60fps Motion Stage) COMPLETE & LIVE-VERIFIED (Dec 25 — Day 1)!**
- Astro `7.5.3` (`@astrojs/node` standalone) + React 19 + Tailwind v4.
- Live server running on `http://127.0.0.1:4321`.
- **Clean, Zero-Legacy Architecture:**
  - `MotionStageScene.tsx`: Strict `<iframe sandbox="allow-scripts">` rendering 60fps HTML5 Canvas / SVG / CSS / documentary animations pre-wired with SlateLab Studio Kit CSS, `window.onBeat(i)` voice sync, `window.slateRaiseHand(label)`, and `window.onerror` boundary.
  - `src/lib/media/wikimedia.ts`: Fetches verified Wikipedia / Wikimedia Commons images (free, no key) for real-world documentary scenes.
  - `deepseekv4.1-flash-1017-interactive` (`reasoning_effort: "none"`, `json_object` mode + auto-retry + server caching) powers `/api/outline` & `/api/scene` (~3–4s per scene).
  - YouTube-style draggable segmented chapter scrubber (`BottomDock.tsx`), pure on-slate `MasteryCheckScene.tsx` (`sarvam-prism`), inline dark matte `RaiseHandCard.tsx` (`sarvam-105b-conversations`), `OnSlatePrompt.tsx` (`⌘K`), `localStorage` persistence + Recent Boards, and next-beat `bulbul:v4-flash` audio prefetching.
- **All 4 Sarvam AI products live-verified:** `Token Factory (deepseekv4.1-flash-1017-interactive)`, `Sarvam 105B (sarvam-105b-conversations)`, `Bulbul (bulbul:v4-flash)`, `Sarvam Prism (sarvam-prism)`.

---

## 3. Exact Next Steps (End of Day 1 → Day 2)

1. **GitHub Day 1 Commit (Today before midnight IST):** Initialize `git`, create public repo `slatelab`, push Day 1 code, and submit **Leaderboard Update #1**.
2. **Day 2 (Dec 26):** Polish chalk-wipe scene transitions, add streaming progress indicator during lesson generation, add optional `Saaras v4` mic button in `RaiseHandCard`, and post **X Post #1** (`@SarvamAI` `@SarvamForDevs`).
3. **Day 3–4 (Dec 27–28):** Add Coolify `Dockerfile` + deploy live URL, test mobile responsiveness, submit 2 Sarvam product feedback forms (+10 pts).

---

## 4. Environment & Deployment Notes

- **Node version:** `v26.13.1`
- **Secret file:** `.env` contains `SARVAM_API_KEY` (already verified `200 OK` against Sarvam API).
- **Target Deployment (Day 4):** Coolify via standalone Node Dockerfile (`HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs`).
