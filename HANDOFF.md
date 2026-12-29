# HANDOFF.md: SlateLab Project State

- **Repo:** `https://github.com/MohammedSafwan10/slatelab`
- **Hackathon:** Sarvam Year-End Hackathon (Dec 25–30, 2026), solo, Track 4: Learn a New Skill

## What works

- One live chalkboard: DeepSeek streams drawing commands, code lays them out, Bulbul speaks each step and the drawing follows the voice.
- Binary search and compound interest are computed and narrated by code.
- Drawing kinds: box, circle, note, formula, array, bars, axes (with tangent), triangle, verdict, timeline, compare, cycle, tree, flow, wave, layers, pie/fraction, number line, picture scenes and labelled diagrams (heart, plant cell, animal cell, CPU, neuron, eye, ear, digestive system, circuit).
- Scenes, trees, timelines and flows draw any noun that OpenMoji has. An item with no drawing of its own gets one for its kind (game, movie, person and so on).
- Trees, timelines, flows, a large single "photo" figure and named scene actors show free Wikipedia photos, or else Openverse ones (not for people; keys `OPENVERSE_CLIENT_ID`/`SECRET`), or else a Wikimedia Commons file named like the thing, checked by Clef and credited on the board.
- Chapter timeline, subtitles, voice speed, full screen, chalk and duster sounds.
- Hosted from the `Dockerfile`: health route, security headers, icons, share card, 404 page.
- Google sign-in (Better Auth, SQLite in `DATA_DIR`), daily limits per account, `/admin`, `/privacy`, `/terms`.
- Six recorded starter lessons (English and Hinglish) that need no account or API call to play.
- Textbook page to lesson: the home board takes a photo, `/api/page` reads it, `/api/board` teaches from the words (15 pages a day per account). The photo is not kept; its words stay in the browser with the lesson.
- Share: a finished lesson becomes `/l/<id>`, watchable without sign-in. The server signs each streamed piece and stores a lesson only when its owner shares it (20 links a day). Voice is made on first play, kept, and counted against the owner. Starters, translated lessons and lessons made before this have no Share button. Admin can remove links; deleting the account removes them.
- Raise Hand (the answer is drawn in up to 3 steps with the lesson's commands, words only if drawing fails; one follow-up of memory), "Your turn" activities, quiz graded by Sarvam Prism.
- "Download notes" after a lesson (`LessonNotes.tsx`): the browser saves a PDF of the drawings, sentences, doubts and the missed quiz question. Checked in Chromium only.
- English, Hinglish and 9 Indian languages, switchable mid-lesson.

## Known gaps

- Board facts and remarks are model-written and can be wrong.
- The model can still pick an odd picture, or none, for an abstract item.
- Deep trees (4 levels) draw small.
- Voices pass a speech-to-text round trip on one sentence per language. Nobody has judged them by ear.
- Upright phones are screenshot-tested, not tried on a real device.
- The quiz, hint and Raise Hand reply are in the lesson language; board text and activity labels are English.
- Daily limits are stored in SQLite (`src/lib/usage.ts`: per account and in total; 30 lessons per account). A deleted account's counts stay for 24 hours under a fingerprint of its email, so deleting does not reset them. The burst limiter (`src/lib/security/rateLimit.ts`) and caches live in memory. Run one instance.
- The iPhone voice fix (one shared audio element, unlocked by a tap) has not been tried on a real iPhone.
- A quiz tap is graded by Prism, which is not told which choice is right.
- `npm audit` lists issues in Astro's SVG optimiser, which only runs at build time.

## Next

1. Redeploy on Coolify, then check on the live site: a textbook photo from a phone, a share link in a private tab (and again after another redeploy, so `/data` persists), `/admin`, and Raise Hand with sound.
2. Listen to the voices and try a real phone.
3. Upload the demo video (`docs/demo.mp4`), put its link in the project form and write the posts. The README pictures are in `docs/screens/`.
