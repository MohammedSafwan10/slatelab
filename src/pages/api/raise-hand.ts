import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { refund, spend } from "@/lib/usage";
import { draw } from "@/lib/liveboard/draw";
import { buildAnswerRequest } from "@/lib/prompts/raiseHandDraw";
import { buildBoardPrompt } from "@/lib/liveboard/prompt";
import { RaiseHandRequestSchema } from "@/lib/schemas/lesson";
import {
  buildRaiseHandSystemPrompt,
  buildRaiseHandUserPrompt,
} from "@/lib/prompts/raiseHandTutor";

// Long fields are cut, not rejected: a rejected reply used to reach the learner as raw JSON.
const clip = (max: number) => z.string().trim().transform((s) => s.slice(0, max));
const TutorReplySchema = z.object({
  answer: clip(700).pipe(z.string().min(1)),
  marginNote: clip(60).optional().catch(undefined),
});

/** The spoken and written answer, for when no drawing comes. */
async function textAnswer(doubt: z.infer<typeof RaiseHandRequestSchema>): Promise<{ answer: string; marginNote: string } | null> {
  const { language, level } = doubt;
  // Sarvam 105B Conversations: no reasoning delay, so it suits a live interruption.
  const response = await getSarvamClient().chat.completions({
    model: "sarvam-105b-conversations" as never,
    messages: [
      { role: "system", content: buildRaiseHandSystemPrompt(language, level) },
      { role: "user", content: buildRaiseHandUserPrompt(doubt) },
    ],
    temperature: 0.4,
    // Indian scripts take several tokens a word.
    max_tokens: 1200,
  });

  const raw = response.choices?.[0]?.message?.content?.trim() ?? "";
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let answer: z.infer<typeof TutorReplySchema>;
  try {
    answer = TutorReplySchema.parse(JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1)));
  } catch {
    // Plain prose is a usable answer. Broken JSON and empty replies are not.
    if (!cleaned || cleaned.startsWith("{")) return null;
    // The model sometimes writes the two fields as labelled lines. The labels must not be read out.
    const [text = "", note] = cleaned.split(/\s*\bmarginNote\s*:\s*/i);
    answer = { answer: text.replace(/^answer\s*:\s*/i, "").slice(0, 700), marginNote: note?.trim().slice(0, 60) };
  }
  return { ...answer, marginNote: answer.marginNote ?? "" };
}

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`raise:${locals.user!.id}`, 25, 60_000, locals.user!.admin);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many questions in a short window. Please wait a few seconds." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = RaiseHandRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid question payload."},
      { status: 400 }
    );
  }

  const doubt = parsed.data;
  const { topic, language, level, question } = doubt;

  const over = spend(locals.user!, "raise-hand", { text: question, language });
  if (over) return Response.json({ error: over }, { status: 429 });

  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      let drawn = 0;
      const send = (msg: object) => {
        if ((msg as { type?: string }).type === "step") drawn++;
        if (!cancelled) controller.enqueue(encoder.encode(`${JSON.stringify(msg)}\n`));
      };
      let photos: Promise<unknown> = Promise.resolve();
      try {
        ({ photos } = await draw({
          system: buildBoardPrompt(language, level),
          user: buildAnswerRequest(doubt),
          topic,
          language,
          maxTokens: 1800,
          maxSteps: 3,
          send,
          cancelled: () => cancelled,
        }));
      } catch (err) {
        console.warn("raise-hand drawing", err instanceof Error ? err.message : err);
      }
      try {
        // Nothing drawn: answer in words, so a raised hand is never left hanging.
        if (!drawn && !cancelled) {
          const reply = await textAnswer(doubt);
          if (reply) send({ type: "reply", reply });
          else {
            refund(locals.user!.id, "raise-hand");
            send({ type: "error", error: "Your teacher could not answer. Try again." });
          }
        }
        // The answer is complete before its last photos are in.
        send({ type: "answered" });
        await photos;
      } catch (err) {
        refund(locals.user!.id, "raise-hand");
        send({ type: "error", error: normalizeSarvamError(err).message });
      }
      if (!cancelled) controller.close();
      cancelled = true;
    },
    cancel() {
      cancelled = true;
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" },
  });
};
