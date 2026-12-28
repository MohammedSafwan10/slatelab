import type { APIRoute } from "astro";
import { synthesize } from "@/lib/sarvam/speak";
import { keepVoice, keptVoice, sharedLesson } from "@/lib/share";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";

const making = new Map<string, Promise<Uint8Array | undefined>>();

/**
 * The voice for one sentence of a shared lesson. It is made the first time anyone plays it and kept,
 * so a link costs its voice once however many people open it. Only the lesson's own sentences.
 */
export const GET: APIRoute = async ({ params, request }) => {
  const id = params.id ?? "";
  const step = Number(params.step);
  const ip = request.headers.get("x-real-ip") ?? "local";
  if (!checkRateLimit(`shared-voice:${ip}`, 90, 60_000).allowed) return new Response(null, { status: 429 });
  const lesson = sharedLesson(id);
  const text = Number.isInteger(step) ? lesson?.steps[step]?.say : undefined;
  if (!lesson || !text) return new Response(null, { status: 404 });

  let audio = keptVoice(id, step);
  if (!audio) {
    const key = `${id}:${step}`;
    let job = making.get(key);
    if (!job) {
      job = (async () => {
        // Counted against the person who shared it, within the same daily limits as their lessons.
        if (spend({ id: lesson.owner, admin: false }, "tts", { language: lesson.language })) return;
        const made = await synthesize(text.slice(0, 2500), lesson.language);
        if (!made) return;
        const bytes = Buffer.from(made, "base64");
        keepVoice(id, step, bytes);
        return bytes;
      })().finally(() => making.delete(key));
      making.set(key, job);
    }
    audio = await job.catch(() => undefined);
  }
  if (!audio) return new Response(null, { status: 502 });
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/wav", "Content-Length": String(audio.length), "Cache-Control": "public, max-age=86400" } });
};
