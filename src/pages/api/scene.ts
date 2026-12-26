import type { APIRoute } from "astro";
import { getSarvamClient } from "@/lib/sarvam/client";
import { normalizeSarvamError } from "@/lib/sarvam/errors";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";
import { SceneRequestSchema, SceneSchema, type SceneType } from "@/lib/schemas/lesson";
import { buildScenePrompt } from "@/lib/prompts/quiz";

const LABELS: Record<SceneType, { id: string; indexLabel: string; shortTitle: string; title: string }> = {
  mastery_check: { id: "check", indexLabel: "Q", shortTitle: "Check", title: "Check your understanding" },
};

const stripNulls = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(stripNulls)
    : value && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).filter(([, v]) => v !== null).map(([k, v]) => [k, stripNulls(v)]))
      : value;

/** The quiz that follows a board lesson. */
export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`scene:${locals.user!.id}`, 30, 60_000, locals.user!.admin);
  if (!limit.allowed) return Response.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  const parsed = SceneRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid scene request." }, { status: 400 });

  const over = spend(locals.user!, "scene", { text: parsed.data.topic, language: parsed.data.language });
  if (over) return Response.json({ error: over }, { status: 429 });

  const { topic, language, level, type, taught } = parsed.data;
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await getSarvamClient().chat.completionsV2({
        model: "deepseekv4.1-flash-1017-interactive" as never,
        messages: [
          { role: "system", content: buildScenePrompt(language, level) },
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
      const scene = SceneSchema.safeParse({ ...(json as object), ...LABELS[type], type });
      if (scene.success && scene.data.check) {
        // The model tends to put the right answer second, so the order is shuffled here.
        const choices = scene.data.check?.quickChoices;
        // A "correct" that matches no choice is useless; Prism grades those taps instead.
        if (scene.data.check && !choices?.includes(scene.data.check.correct ?? "")) delete scene.data.check.correct;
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
