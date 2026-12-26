import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkGlobalBudget, checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { CheckAnswerRequestSchema } from "@/lib/schemas/lesson";

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`check:${ip}`, 30, 60_000);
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

  const { topic, question, expectedConcept, userAnswer } = parsed.data;

  if (!checkGlobalBudget("check", 300).allowed) {
    return Response.json({ error: "This demo is very busy. Try again later." }, { status: 429 });
  }

  try {
    const client = getSarvamClient();
    // Sarvam Prism (POST /v2/systemone) — batched typed decisions, ₹0 output tokens
    const decision = await client.decisions.create({
      model: "sarvam-prism",
      state: {
        topic,
        question,
        expected_concept: expectedConcept,
        learner_answer: userAnswer,
      } as never,
      questions: {
        understood: {
          type: "noul",
          instructions:
            "Does the learner_answer demonstrate genuine conceptual understanding of the expected_concept?",
          criteria: {
            true: "Correctly captures the core reasoning or key mechanism in expected_concept.",
            false: "Incorrect, vague, off-topic, or misses the core mechanism.",
          },
        },
        mastery_level: {
          type: "score",
          instructions:
            "Rate how accurately learner_answer captures the core concept in expected_concept. If learner_answer is concise (e.g. a 1-line multiple choice selection) yet completely accurate, rate 3 (Solid grasp) or 4 (Deep mastery) — NEVER penalize brevity.",
          criteria: [
            "No grasp",
            "Surface recall",
            "Partial understanding",
            "Solid grasp",
            "Deep mastery",
          ],
        },
        next_action: {
          type: "choice",
          instructions: "Choose the best pedagogical next step for this learner.",
          criteria: {
            advance: "Learner understood clearly — celebrate and move forward.",
            clarify_gap: "Learner is close but missed one nuance — clarify briefly.",
            review_scene: "Learner misunderstood the core idea — suggest replaying the board.",
            other: "None of the above or off-topic input.",
          },
        },
      },
    });

    const a = decision.answers as unknown as Record<string, Record<string, unknown>>;
    const understoodProb = Number(a.understood?.noul ?? 0);
    const masteryScore = Number(a.mastery_level?.score ?? 0);
    const masteryLegend = (a.mastery_level?.legend ?? {}) as Record<string, string>;
    const masteryLabel =
      masteryLegend[String(Math.round(masteryScore))] ?? "Evaluated";
    const nextAction = String(a.next_action?.choice ?? "clarify_gap");
    const nextActionProbs = (a.next_action?.probabilities ?? {}) as Record<
      string,
      number
    >;

    return Response.json({
      model: "sarvam-prism",
      understood: understoodProb >= 0.55,
      understoodProbability: Math.round(understoodProb * 100),
      masteryScore: Number(masteryScore.toFixed(2)),
      masteryLabel,
      nextAction,
      nextActionProbability: Math.round(
        Number(nextActionProbs[nextAction] ?? 0) * 100
      ),
    });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
