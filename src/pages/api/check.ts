import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";
import { CheckAnswerRequestSchema } from "@/lib/schemas/lesson";

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`check:${locals.user!.id}`, 30, 60_000, locals.user!.admin);
  if (!limit.allowed) {
    return Response.json(
      { error: "Rate limit reached. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = CheckAnswerRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid answer payload."},
      { status: 400 }
    );
  }

  const { topic, question, expectedConcept, userAnswer, correct } = parsed.data;


  const over = spend(locals.user!, "check", { text: userAnswer });
  if (over) return Response.json({ error: over }, { status: 429 });

  try {
    const client = getSarvamClient();
    // Sarvam Prism: one request, two typed decisions. It is told the right answer, so it compares instead of guessing.
    const decision = await client.decisions.create({
      model: "sarvam-prism",
      state: { topic, question, ...(correct ? { correct_answer: correct } : {}), why_it_is_correct: expectedConcept, learner_answer: userAnswer } as never,
      questions: {
        understood: {
          type: "noul",
          instructions: "Is the learner_answer right? It may be in any language or script, very short, or worded differently. Judge the meaning only.",
          criteria: {
            true: "It gives the same answer as correct_answer or why_it_is_correct, or a correct reason for it.",
            false: "It gives a different answer, is off-topic, says they do not know, or only repeats the question.",
          },
        },
        closeness: {
          type: "score",
          instructions: "How close is learner_answer to being right?",
          criteria: ["Unrelated", "Wrong", "Partly right", "Right"],
        },
      },
    });

    const a = decision.answers as unknown as Record<string, Record<string, unknown>>;
    return Response.json({
      understood: Number(a.understood?.noul ?? 0) >= 0.5,
      close: Number(a.closeness?.score ?? 0) >= 1.5,
    });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
