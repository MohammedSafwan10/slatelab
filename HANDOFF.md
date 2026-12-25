# HANDOFF.md — SlateLab Live Project State

> **Last Updated:** 2026-12-25 (Hackathon Day 1)
> **Workspace Path:** `/Users/admin/hackthon/slatelab`
> **Project Name:** **SlateLab**
> **Public Repo:** `https://github.com/MohammedSafwan10/slatelab`
> **Hackathon:** Sarvam Year-End Hackathon (Dec 25–30, 2026) — Solo entry, **Track 4: Learn a New Skill**

---

## 1. Current Architecture (6 Structured Visual Engines + 5 Sarvam Products)

- **Stack:** Astro `7.5.3` (`@astrojs/node` standalone) + React 19 + TypeScript + Tailwind CSS v4 + `katex@0.19.1` + `sarvamai@1.1.25` + `zod` + `lucide-react`.
- **6 Engineered Visual Stages** (`src/components/stages/*`, `src/components/lab/*`, `src/components/board/MasteryCheckScene.tsx`):
  1. `DocumentaryPhotoStage` — server-injected verified Wikimedia photo/diagram + numbered beat-synced callout pins (auto-flip left on right half) + editorial breakdown card.
  2. `PulseFlowStage` — deterministic zero-overlap architecture nodes + animated traveling warm-ochre `<animateMotion>` pulses.
  3. `CodeTraceStage` — split-screen code spotlight + live execution variable state panel.
  4. `CompareMetricStage` — editorial A-vs-B split + animated head-to-head metric bars.
  5. `InteractiveLabPanel` + `ParametricGraph` — quantitative sliders + brushed-chalk KaTeX curve (`safeEval.ts`, adaptive decimal/nice-tick formatting) OR qualitative What-If toggle board.
  6. `MasteryCheckScene` — borderless on-slate conceptual check graded by `sarvam-prism`.
- **5 Live-Verified Sarvam AI Products:**
  1. **Token Factory:** `deepseekv4.1-flash-1017-interactive` (`/api/outline`, `/api/scene`) — 1.3s–4.7s/scene, 100% schema pass rate.
  2. **Sarvam 105B:** `sarvam-105b-conversations` (`/api/raise-hand`).
  3. **Bulbul TTS:** `bulbul:v4-flash` (`/api/tts` + server cache + client next-beat prefetch).
  4. **Sarvam Prism:** `sarvam-prism` (`/api/check`).
  5. **Mayura Translate:** `mayura:v1` (`/api/translate-lesson` — live mid-lesson language switch across 11 Indian languages + Hinglish).

---

## 2. Verified Live Tests & Visual QA

- **Live API Suite:** 12/12 scenes passed across 3 domains (`What Is a Mouse?` `enhi/college`, `Binary Search Algorithm` `en-IN/college`, `How Photosynthesis Works` `hi-IN/eli5`).
- **Architecture Review + Visual Browser QA:** Audited via subagents across all 4 live scenes at `1440×900`; fixed right-side pin clipping, Wikimedia `.svg.png` diagram fallback, `PulseFlow` card/edge spacing, `ParametricGraph` nice Y-ticks & decimal precision, `TopBar` select caret wrapping, and `BottomDock` tooltip placement.

---

## 3. Next Steps (Day 2 → Day 5)

1. Deploy live production URL on Coolify via standalone Node `Dockerfile` (`HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs`).
2. Add optional `Saaras v4` voice input in `RaiseHandCard` (+5 pts for 6th Sarvam product).
3. Record crisp 60s demo video showcasing all 6 engines + live Hinglish→Malayalam switch + Raise Hand.
4. Keep daily GitHub pushes + X posts (`@SarvamAI` `@SarvamForDevs` `#SarvamYearEndHackathon`) for streak & leaderboard points.
