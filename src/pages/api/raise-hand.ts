import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";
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

  const { topic, language, level, sceneTitle, clickedElement, recentNarration, question, previous } =
    parsed.data;


  const over = spend(locals.user!, "raise-hand", { text: question, language });
  if (over) return Response.json({ error: over }, { status: 429 });

  try {
    const client = getSarvamClient();
    // Sarvam 105B Conversations — zero reasoning latency (<1s) for live interruption Q&A
    const response = await client.chat.completions({
      model: "sarvam-105b-conversations" as never,
      messages: [
        { role: "system", content: buildRaiseHandSystemPrompt(language, level) },
        {
          role: "user",
          content: buildRaiseHandUserPrompt({
            topic,
            sceneTitle,
            clickedElement,
            recentNarration,
            question,
            previous,
          }),
        },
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
      if (!cleaned || cleaned.startsWith("{")) {
        return Response.json({ error: "Your teacher could not answer. Try again." }, { status: 502 });
      }
      // The model sometimes writes the two fields as labelled lines. The labels must not be read out.
      const [text = "", note] = cleaned.split(/\s*\bmarginNote\s*:\s*/i);
      answer = { answer: text.replace(/^answer\s*:\s*/i, "").slice(0, 700), marginNote: note?.trim().slice(0, 60) };
    }
    const reply = { ...answer, marginNote: answer.marginNote ?? "" };

    return Response.json({
      reply,
      model: "sarvam-105b-conversations",
    });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json(
      { error: normalized.message, code: normalized.code },
      { status: normalized.status }
    );
  }
};
