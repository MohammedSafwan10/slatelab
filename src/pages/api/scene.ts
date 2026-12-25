import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkGlobalBudget, checkRateLimit, getClientIp } from "@/lib/security/rateLimit";
import { SceneRequestSchema, SceneSchema, type SceneType } from "@/lib/schemas/lesson";
import { buildScenePrompt } from "@/lib/prompts/quizAndSort";

const LABELS: Record<SceneType, { id: string; indexLabel: string; shortTitle: string; title: string }> = {
  sort_game: { id: "lab", indexLabel: "L", shortTitle: "Try it", title: "Try it yourself" },
  mastery_check: { id: "check", indexLabel: "Q", shortTitle: "Check", title: "Check your understanding" },
};

const stripNulls = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(stripNulls)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null).map(([k, v]) => [k, stripNulls(v)]))
      : value;

/** The quiz that follows a board lesson, and a sorting activity when one is needed. */
export const POST: APIRoute = async ({ request }) => {
  const limit = checkRateLimit(`scene:${getClientIp(request)}`, 30, 60_000);
  if (!limit.allowed) return Response.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  const parsed = SceneRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid scene request." }, { status: 400 });
  if (!checkGlobalBudget("scene", 600).allowed) return Response.json({ error: "Hourly capacity reached." }, { status: 429 });

  const { topic, language, level, type, taught } = parsed.data;
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await getSarvamClient().chat.completionsV2({
        model: "deepseekv4.1-flash-1017-interactive" as never,
        messages: [
          { role: "system", content: buildScenePrompt(type, language, level) },
          { role: "user", content: `Topic: ${topic}\nThe lesson just taught: ${taught}` },
        ],
        temperature: attempt === 0 ? 0.3 : 0.12,
        max_tokens: 2800,
        reasoning_effort: "none" as never,
        response_format: { type: "json_object" } as never,
      });
      let json: unknown;
      try {
        json = stripNulls(JSON.parse(response.choices?.[0]?.message?.content ?? ""));
      } catch {
        continue;
      }
      // No honest two groups: the lesson goes straight to the quiz.
      if (type === "sort_game" && (json as { skip?: unknown } | null)?.skip === true) return Response.json({});
      const scene = SceneSchema.safeParse({ ...(json as object), ...LABELS[type], type });
      if (scene.success && (type === "sort_game" ? scene.data.game : scene.data.check)) {
        // The model tends to put the right answer second, so the order is shuffled here.
        const choices = scene.data.check?.quickChoices;
        for (let i = (choices?.length ?? 0) - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [choices![i], choices![j]] = [choices![j], choices![i]];
        }
        return Response.json({ scene: scene.data });
      }
    }
    return Response.json({ error: "Could not build this screen." }, { status: 502 });
  } catch (err) {
    const normalized = normalizeSarvamError(err);
    return Response.json({ error: normalized.message, code: normalized.code }, { status: normalized.status });
  }
};
