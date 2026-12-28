/**
 * Records the starter lessons into public/starters/. It calls Sarvam, so it costs credits, and only
 * what changed is recorded again.
 *
 *   node --env-file=.env node_modules/.bin/vite-node -c scripts/starters/vite.config.mjs scripts/starters/build.mjs
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createFacts } from "@/lib/liveboard/facts";
import { findPhoto } from "@/lib/liveboard/photos";
import { createPictures } from "@/lib/liveboard/pictures";
import { INVITE, buildPlays } from "@/lib/liveboard/play";
import { applyStep, EMPTY } from "@/lib/liveboard/scene";
import { parseStep } from "@/lib/liveboard/types";
import { getSarvamClient } from "@/lib/sarvam/client";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import { LESSONS } from "./lessons.mjs";

const OUT = new URL("../../public/starters/", import.meta.url);
const LANGUAGES = ["en-IN", "enhi"];
const client = getSarvamClient();

async function record(slug, language, text, keep) {
  const profile = VOICE_PROFILES[language];
  const name = `${createHash("sha1").update(`${profile.speaker}:${text}`).digest("hex").slice(0, 12)}.mp3`;
  const file = new URL(`${slug}/${name}`, OUT);
  keep.add(name);
  if (!existsSync(file)) {
    const res = await client.textToSpeech.convert({
      text,
      language_code: profile.ttsLanguageCode,
      model: "bulbul:v4-flash",
      speaker: profile.speaker,
      output_audio_codec: "mp3",
      enable_preprocessing: true,
    });
    if (!res.audios?.[0]) throw new Error(`no voice for: ${text}`);
    writeFileSync(file, Buffer.from(res.audios[0], "base64"));
  }
  return `/starters/${slug}/${name}`;
}

async function translate(text, language) {
  if (language === "en-IN") return text;
  const res = await client.text.translate({ input: text, source_language_code: "en-IN", target_language_code: VOICE_PROFILES[language].ttsLanguageCode, model: "mayura:v1", mode: "code-mixed" });
  return res.translated_text.trim();
}

const only = process.argv.slice(2).filter((a) => !a.includes("build.mjs"));
for (const lesson of LESSONS) {
  if (only.length && !only.includes(lesson.slug)) continue;
  mkdirSync(new URL(`${lesson.slug}/`, OUT), { recursive: true });
  const keep = new Set();
  for (const [li, language] of LANGUAGES.entries()) {
    const pictures = createPictures();
    const steps = [];
    const art = {};
    const wanted = new Map();
    const kinds = new Map();
    for (const row of lesson.steps) {
      const searching = row.length === 1;
      const raw = searching ? { say: "search", ops: row } : { say: row[li], ops: row[2], chapter: row[3] };
      // Written by hand, so a dropped op is a mistake to fix, not something to skip.
      const parsed = parseStep(structuredClone(raw));
      if (!parsed || parsed.dropped) throw new Error(`${lesson.slug}: bad step ${JSON.stringify(raw)}`);
      let made = [parsed.step];
      if (searching) {
        // The real search, so the pointers cannot disagree with the numbers. It runs on its own here,
        // because a live lesson ends after a search and this one carries on.
        const facts = createFacts();
        steps.forEach((step) => facts(step));
        made = facts(parsed.step).slice(1, -1).map((x) => x.step);
        const lines = lesson.search[language];
        if (made.length !== lines.length) throw new Error(`${lesson.slug}: the search made ${made.length} steps`);
        made.forEach((step, i) => (step.say = lines[i]));
      }
      for (const step of made) {
        Object.assign(art, pictures(step));
        for (const op of step.ops) {
          if (op.of) kinds.set(op.id, op.of);
          for (const title of op.wiki ?? []) if (title) wanted.set(title, kinds.get(op.id) === "person");
        }
        steps.push(step);
      }
    }
    const photos = {};
    for (const [title, person] of wanted) {
      const photo = await findPhoto(title, lesson.topic, person);
      if (photo) photos[title] = photo;
      else console.log("  no photo:", title);
    }
    const quiz = lesson.quiz[language];
    const check = {
      id: "check",
      indexLabel: "Q",
      shortTitle: "Check",
      title: "Check your understanding",
      type: "mastery_check",
      beats: [{ id: "b1", narration: quiz.intro, caption: quiz.intro, estimatedSec: 7 }],
      check: { id: "q", prompt: quiz.prompt, expectedConcept: quiz.explain, quickChoices: quiz.choices, hint: quiz.hint, correct: quiz.choices[lesson.quiz.answer] },
    };
    let board = EMPTY;
    const plays = buildPlays(steps.map((step) => (board = applyStep(board, step))));
    const invite = plays.length ? await translate(INVITE[plays[0].type], language) : undefined;
    const voice = {};
    for (const text of [...steps.map((s) => s.say), quiz.intro, ...(invite ? [invite] : [])]) voice[text] = await record(lesson.slug, language, text, keep);
    const saved = { id: `starter-${lesson.slug}`, topic: lesson.topic, language, level: "college", steps, art, photos, check, voice, invite };
    writeFileSync(new URL(`${lesson.slug}.${language}.json`, OUT), JSON.stringify(saved));
    console.log(lesson.slug, language, "steps", steps.length, "photos", Object.keys(photos).length, "activity", plays.map((p) => p.type).join(",") || "none");
  }
  // Voices for lines that no longer exist.
  for (const name of readdirSync(new URL(`${lesson.slug}/`, OUT))) if (!keep.has(name)) rmSync(new URL(`${lesson.slug}/${name}`, OUT));
}
