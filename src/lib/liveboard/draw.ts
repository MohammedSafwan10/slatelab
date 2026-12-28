/**
 * Streams a drawn explanation: DeepSeek writes spoken steps and drawing commands, and each step is
 * sent on as soon as it is complete, with its drawings and then its photos. Server only.
 */
import { getSarvamClient } from "@/lib/sarvam/client";
import type { LanguageCode } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import { createStepExtractor } from "./stepStream";
import { parseStep, type Step } from "./types";
import { createFacts } from "./facts";
import { findPhoto } from "./photos";
import { createPictures } from "./pictures";

/** Code-written narration is English; translate it for the other voices. */
async function localise(say: string, language: LanguageCode): Promise<string> {
  if (language === "en-IN") return say;
  try {
    const res = await getSarvamClient().text.translate({
      input: say,
      source_language_code: "en-IN",
      target_language_code: VOICE_PROFILES[language].ttsLanguageCode as never,
      model: "mayura:v1",
      mode: (language === "enhi" ? "code-mixed" : "modern-colloquial") as never,
    });
    return res.translated_text?.trim() || say;
  } catch {
    return say;
  }
}

export async function draw({ system, user, topic, language, maxTokens, maxSteps = 40, send, cancelled }: {
  system: string;
  user: string;
  topic: string;
  language: LanguageCode;
  maxTokens: number;
  maxSteps?: number;
  send: (msg: object) => void;
  cancelled: () => boolean;
}): Promise<{ photos: Promise<unknown> }> {
  let count = 0;
  // Photos arrive on their own, so a slow one never holds up the lesson.
  const photos = new Map<string, Promise<void>>();
  const stream = (await getSarvamClient().chat.completionsV2({
    model: "deepseekv4.1-flash-1017-interactive" as never,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.4,
    max_tokens: maxTokens,
    reasoning_effort: "none" as never,
    response_format: { type: "json_object" } as never,
    stream: true,
  })) as unknown as AsyncIterable<{ choices?: Array<{ delta?: { content?: string } }> }>;

  const extract = createStepExtractor();
  const expand = createFacts();
  const pictures = createPictures();
  const kinds = new Map<string, string>();
  const shown = new Set<string>();
  const want = (title: string, person: boolean) => {
    if (!title || photos.has(title) || photos.size >= 10) return;
    photos.set(title, findPhoto(title, topic, person).then((photo) => {
      // Two names can lead to one picture. Showing it twice says they are the same thing.
      if (!photo || shown.has(photo.page)) return;
      shown.add(photo.page);
      send({ type: "photo", photos: { [title]: photo } });
    }));
  };
  const wantPhotos = (step: Step) => {
    for (const op of step.ops) {
      if (op.op !== "add" && op.op !== "set") continue;
      if (op.of) kinds.set(op.id, op.of.toLowerCase());
      for (const title of op.wiki ?? []) want(title, kinds.get(op.id) === "person");
      for (const actor of op.cast ?? []) want(actor.wiki ?? "", /^(person|man|woman|king|queen|leader)$/.test(actor.who));
    }
  };
  const started = Date.now();
  for await (const chunk of stream) {
    if (cancelled() || count >= maxSteps) break;
    const text = chunk.choices?.[0]?.delta?.content;
    if (!text) continue;
    for (const raw of extract(text)) {
      const result = parseStep(raw);
      if (!result) continue;
      let dropped = result.dropped;
      for (const { step, computed } of expand(result.step)) {
        if (computed) step.say = await localise(step.say, language);
        count++;
        const art = pictures(step);
        if (Object.keys(art).length) send({ type: "art", art });
        send({ type: "step", step, dropped, ms: Date.now() - started });
        wantPhotos(step);
        dropped = 0;
      }
    }
  }
  const all = Promise.all(photos.values());
  return { photos: Promise.race([all, new Promise((done) => setTimeout(done, 12_000))]) };
}
