import type { APIRoute } from "astro";
import { z } from "zod";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { RaiseHandRequestSchema } from "@/lib/schemas/lesson";
import {
  buildRaiseHandSystemPrompt,
  buildRaiseHandUserPrompt,
} from "@/lib/prompts/raiseHandTutor";

const TutorReplySchema = z.object({
  spokenAnswer: z.string().min(1).max(700),
  caption: z.string().min(1).max(400),
  marginNote: z.string().min(1).max(60),
  analogy: z.string().max(220).optional().default(""),
});

export const POST: APIRoute = async ({ request }) => {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`raise:${ip}`, 25, 60_000);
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
      { error: "Invalid question payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { topic, language, level, sceneTitle, clickedElement, recentNarration, question } =
    parsed.data;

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
          }),
        },
      ],
      temperature: 0.4,
      max_tokens: 450,
    });

    const raw = response.choices?.[0]?.message?.content?.trim() ?? "";
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let reply: z.infer<typeof TutorReplySchema>;
    try {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      const obj = JSON.parse(cleaned.slice(start, end + 1));
      reply = TutorReplySchema.parse(obj);
    } catch {
      reply = {
        spokenAnswer: cleaned.slice(0, 500) || "Good question! Let's look closer at this step.",
        caption: cleaned.slice(0, 320) || "Good question! Let's look closer at this step.",
        marginNote: "Key concept check",
        analogy: "",
      };
    }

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
