import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { refund, spend } from "@/lib/usage";
import { LanguageCodeSchema, LevelSchema, type LanguageCode } from "@/lib/schemas/lesson";
import { buildBoardPrompt } from "@/lib/liveboard/prompt";
import { createStepExtractor } from "@/lib/liveboard/stepStream";
import { parseStep, type Step } from "@/lib/liveboard/types";
import { createFacts } from "@/lib/liveboard/facts";
import { findPhoto } from "@/lib/liveboard/photos";
import { createPictures } from "@/lib/liveboard/pictures";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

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

const RequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  language: LanguageCodeSchema,
  level: LevelSchema,
});

/** "top 5 jails" must show five: the model tends to stop at four. */
function howMany(topic: string): string {
  const n = Number(/\btop\s*(\d{1,2})(?!\d)/i.exec(topic)?.[1] ?? 0);
  return n >= 2 && n <= 8 ? `\nThe topic asks for ${n}: the main drawing must name exactly ${n} items, and the lesson must cover each one.` : "";
}

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`board:${locals.user!.id}`, 12, 60_000, locals.user!.admin);
  if (!limit.allowed) {
    return Response.json({ error: "Too many lessons. Please wait a moment." }, { status: 429 });
  }
  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid lesson request." }, { status: 400 });

  const over = spend(locals.user!, "board", { text: parsed.data.topic, language: parsed.data.language });
  if (over) return Response.json({ error: over }, { status: 429 });

  const { topic, language, level } = parsed.data;
  const started = Date.now();
  let cancelled = false;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (msg: object) => {
        if (!cancelled) controller.enqueue(encoder.encode(`${JSON.stringify(msg)}\n`));
      };
      let count = 0;
      try {
        const stream = (await getSarvamClient().chat.completionsV2({
          model: "deepseekv4.1-flash-1017-interactive" as never,
          messages: [
            { role: "system", content: buildBoardPrompt(language, level) },
            {
              role: "user",
              content: `Teach: ${topic}\nWrite every "say" in this language, whatever language the topic is typed in: ${VOICE_PROFILES[language].promptInstruction}\nEverything written on the board (chapter, labels, sub, notes) stays short English.${/compound(ed|ing)?\b.*interest|compound interest/i.test(topic) ? "\nThis is compound interest: the main drawing must be the \"grow\" op, with the principal, rate and years from the topic." : ""}${/\bvs\.?\b|\bversus\b|difference between/i.test(topic) ? "\nThis is a comparison: the main drawing must be a \"compare\" figure." : ""}${howMany(topic)}`,
            },
          ],
          temperature: 0.4,
          max_tokens: 4096,
          reasoning_effort: "none" as never,
          response_format: { type: "json_object" } as never,
          stream: true,
        })) as unknown as AsyncIterable<{ choices?: Array<{ delta?: { content?: string } }> }>;

        const extract = createStepExtractor();
        const expand = createFacts();
        const pictures = createPictures();
        // Photos arrive on their own, so a slow one never holds up the lesson.
        const photos = new Map<string, Promise<void>>();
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
        for await (const chunk of stream) {
          if (cancelled) break;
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
        // A lesson that drew nothing does not count against the day.
        if (!count) refund(locals.user!.id, "board");
        await Promise.race([Promise.all(photos.values()), new Promise((done) => setTimeout(done, 12_000))]);
        send(count ? { type: "done", ms: Date.now() - started } : { type: "error", error: "The model drew nothing." });
      } catch (err) {
        if (!count) refund(locals.user!.id, "board");
        send({ type: "error", error: normalizeSarvamError(err).message });
      }
      if (!cancelled) controller.close();
      // A photo that arrives after this has nowhere to go.
      cancelled = true;
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" },
  });
};
