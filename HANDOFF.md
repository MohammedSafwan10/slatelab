# HANDOFF.md — SlateLab Live Project State

- **Repo:** `https://github.com/MohammedSafwan10/slatelab`
- **Hackathon:** Sarvam Year-End Hackathon (Dec 25–30, 2026), solo, Track 4: Learn a New Skill

## What works

- One live chalkboard: DeepSeek streams drawing commands, code lays them out, Bulbul speaks each step and the drawing follows the voice.
- Binary search and compound interest are computed and narrated by code.
- Drawing kinds: box, circle, note, formula, array, bars, axes (with tangent), triangle, verdict, timeline, compare, cycle, tree, flow, wave, with icons and arrows.
- Story shape follows the topic: mystery, journey, versus, story or build.
- Chapter timeline, Raise Hand (Sarvam 105B), interactive lab, quiz (Sarvam Prism), language switch (Mayura), 10 Indian languages + English + Hinglish.

## Known gaps

- Free-text remarks on the board are model-written and can be wrong.
- Topics without a matching drawing kind fall back to boxes and arrows.
- Phone screens are untested. Voices were checked by speech-to-text, not by ear.
- Photo upload and the preset lessons were removed with the old engine.
- `tsc` reports type errors in `api/check.ts` and `api/translate-lesson.ts` (the build passes).

## Next

1. Check voices by ear, phone screens, and quiz / Raise Hand answers.
2. Deploy (standalone Node: `HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs`).
3. Record the demo video.
