# HANDOFF.md — SlateLab Live Project State

- **Repo:** `https://github.com/MohammedSafwan10/slatelab`
- **Hackathon:** Sarvam Year-End Hackathon (Dec 25–30, 2026), solo, Track 4: Learn a New Skill

## What works

- One live chalkboard: DeepSeek streams drawing commands, code lays them out, Bulbul speaks each step and the drawing follows the voice.
- Binary search and compound interest are computed and narrated by code.
- Drawing kinds: box, circle, note, formula, array, bars, axes (with tangent), triangle, verdict, timeline, compare, cycle, tree, flow, wave, layers, pie/fraction, number line, picture scenes (hand-drawn actors that move, multiply and act on each other) and labelled diagrams (heart, plant cell, animal cell, CPU, neuron, eye, ear, digestive system, circuit), with icons and arrows. Diagrams are drawn by code; the model only picks one and names its parts.
- Story shape follows the topic: mystery, journey, versus, story or build.
- Chapter timeline, subtitles, voice speed and full screen, Raise Hand (Sarvam 105B, with quick questions and one follow-up of memory), "Your turn" activities on the board, chalk and duster sounds, quiz (Sarvam Prism), language switch (Mayura), 10 Indian languages + English + Hinglish.

## Known gaps

- Free-text remarks on the board are model-written and can be wrong.
- Topics without a matching drawing kind fall back to boxes and arrows.
- In picture scenes the model sometimes picks a poor stand-in for a thing that has no drawing.
- Voices were checked by speech-to-text, not by ear.
- Upright phones get vertical figure layouts (screenshot-tested, not tried on a real device).
- The quiz, hint and Raise Hand reply are in the lesson language; board text and activity labels are English.
- Photo upload and the preset lessons were removed with the old engine.

## Next

1. Check voices by ear and try a real phone.
2. Deploy (standalone Node: `HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs`).
3. Record the demo video.
