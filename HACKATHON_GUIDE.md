# Sarvam Year-End Hackathon — Playbook & Reference

> **Status:** Registered (Solo) · API key saved & verified in `.env` · **Project Track:** TBD (not confirmed yet)

---

## 1. Event Overview & Timeline

- **Format:** 5-day async online build sprint (no live pitching or mandatory live calls)
- **Participation:** Solo (or team up to 4) — we are going **solo**
- **Prizes:** **8 tracks, 8 winners** (no overall 1st/2nd/3rd). Each track has **1 single winner** and a **Mystery Reward**. You pick **1 main track** when submitting.
- **Core Rule:** Build something interesting using **at least 1 Sarvam AI product**, hosted in a **public GitHub repo**.

| Date | Milestone |
| :--- | :--- |
| **Now (Dec 23–24)** | Registration done, Discord joined, Indus logged in, API key ready. Lock in track, architecture & design. **Hold first GitHub commits until Dec 25.** |
| **Dec 25, 12:00 AM IST** | **Official Kickoff** — Start building & pushing daily commits. Live leaderboard opens. |
| **Dec 25 – Dec 30** | **Build Sprint** — Commit daily, log progress on the leaderboard form, post build updates on X/LinkedIn, submit product feedback. |
| **Dec 30** | **Submissions Close** — Final submission details shared on Discord before deadline (public GitHub repo + live link + demo video). |
| **After Dec 30** | **Winners Announced** on Discord and via email. |

---

## 2. Scoring & How to Max Out the Leaderboard (100/100)

- **90% — Judges' Review:** Full review of every submission by Sarvam AI judges, who pick each track's winner.
- **10% — Live Leaderboard:** Publicly tracked during build week.

### Exact Leaderboard Points Formula (Target: 100/100)

| Category | Points | Cap / Max | How to Max It Out |
| :--- | :---: | :---: | :--- |
| **Sarvam Products Verified** | 10 pts / product | **30 pts** (3 products) | Use **3+ distinct Sarvam products** in our public GitHub repo (auto-scanned). |
| **Progress Stage** | 5 / 15 / 25 pts | **25 pts** (Shipped) | Submit updates as we move from Started → Building → **Shipped** (working live link + demo video). |
| **Social Posts** | 10 pts / post | **20 pts** (2 posts) | Share **2 build-in-public posts** (X/LinkedIn/etc.) tagging `@SarvamAI` & `@SarvamForDevs`, then add links via the leaderboard form. |
| **Build Streak** | 3 pts / day | **15 pts** (5 days) | Push at least **1 real commit per day** from Dec 25 to Dec 29. |
| **Community / Feedback** | 5 pts / submission | **10 pts** (2 items) | Submit **2 detailed Sarvam product feedback forms** (bugs, DX notes, or suggestions). |
| **Total** | | **100 pts** | |

---

## 3. The 8 Tracks (Pick 1 Main Track)

1. **Resolution 01 — Read More Books:** Build something that helps people read more and remember it.
2. **Resolution 02 — Hit the Gym:** Build a fitness or health habit app.
3. **Resolution 03 — Save More Money:** Build a tool that helps people spend smarter and save more.
4. **Resolution 04 — Learn a New Skill:** Build a tutor or practice app for learning something new.
5. **Resolution 05 — Stop Procrastinating:** Build an agent that gets everyday tasks done for you.
6. **Resolution 06 — Call Family More:** Build something that keeps people close to family and friends.
7. **Resolution 07 — Post More Online:** Share your hackathon build journey in the most engaging social post.
8. **Special Track — Beta Testers (Bulbul v4 Pro):** Exclusive early access to `Bulbul v4 Pro` (upcoming expressive TTS model). Build creative voice apps or stress-test harnesses and share hands-on product feedback with the Sarvam team (access details & guide shared on Discord).

---

## 4. All 11 Sarvam AI Products (Scanner-Recognized)

These are the exact 11 products the hackathon's GitHub scanner detects:

| # | Product | What It Does | Recommended Model / API |
| :-: | :--- | :--- | :--- |
| 1 | **Sarvam 105B** | Flagship Indian-first LLM for chat, reasoning & tool calling | `sarvam-105b`, `sarvam-105b-conversations` |
| 2 | **Token Factory** | Open-weight LLMs & embeddings (OpenAI-compatible `/v2`) | `gemma4`, `deepseekv4`, `kimi-k3`, `qwen38`, `embeddinggemma` (`GET /v2/models`) |
| 3 | **Sarvam Prism** | Decisions API — fast yes/no, choices & probability scores | `sarvam-prism` / `decisions.create` |
| 4 | **Saaras** | Speech-to-Text (22 Indian languages + code-switching) | `saaras:v4` (REST, Batch, Realtime WS) |
| 5 | **Bulbul** | Expressive Indian Text-to-Speech | `bulbul:v4-flash` (REST, HTTP stream, WS) / `bulbul:v4-pro` (beta) |
| 6 | **Dictate** | Voice clips or live audio → clean finished text or **structured JSON** | Dictate Clip / Job / WS API |
| 7 | **Mayura / Sarvam Translate** | Translation, transliteration & language ID (22 Indian languages + English) | `/translate`, `/transliterate`, `/text-lid` |
| 8 | **Document AI** | Parse, extract, split, classify & translate PDFs, images, Office docs | `/doc-ai/v1`, Sarvam Vision, Document Translation |
| 9 | **Voice Agents (Samvaad)** | Full AI phone-calling agents on real phone numbers | Indus Voice Agents platform |
| 10 | **Content Studio** | Instant Voice Cloning & video dubbing via API | `voices/clone`, `dubbing` |
| 11 | **Cowork** | Build & deploy managed AI agents | Managed Agents API |

### Key Developer Notes (from `docs.sarvam.ai`)
- **Base URL:** `https://api.sarvam.ai`
- **Auth Header:** Always send `api-subscription-key: $SARVAM_API_KEY` (works across **every** endpoint; `Bearer` does not work on Document AI, Dubbing, or Voice Cloning).
- **Official SDKs:** `sarvamai` on both **npm** and **PyPI** (always check latest version).
- **Avoid legacy/deprecated models:** Do **not** use `saaras:v3`, `sarvam-m`, or `sarvam-30b`. Always set `model` explicitly.
- **Credits:** 1 credit = ₹1. Standard Indus account starts with ~1,000 free credits (₹1,000), plus extra hackathon credits allocated by Sarvam before Dec 25.

---

## 5. Checklist

- [x] Register on Luma (Solo)
- [x] Join Sarvam Discord
- [x] Log in to Indus (same email as Luma)
- [x] Create Sarvam API key & verify in `.env`
- [ ] Drop intro in `#introductions` on Discord & watch for hackathon credits / Bulbul v4 Pro guide
- [x] **Confirm final track & project idea** — **SlateLab** (Track 4: *Learn a New Skill*)
- [x] **Dec 25 (Day 1):** Build Astro 7.5.3 + React 19 app with 4 live-verified Sarvam products (`Token Factory`, `Sarvam 105B`, `Bulbul`, `Sarvam Prism`), composable `ChalkStage` + 2-stage streaming (`/api/outline` + `/api/scene`), and matte chalkboard UI
- [ ] **Dec 25 (Today before midnight):** Create public GitHub repo `slatelab`, push Day 1 commit, submit Leaderboard Update #1
- [ ] **Dec 26–29:** Ship core features, deploy live URL (Coolify), post 2 build-in-public updates on X (`@SarvamAI` `@SarvamForDevs`), submit 2 product feedback forms
- [ ] **Dec 30:** Record punchy 60–90s demo video & submit final entry
