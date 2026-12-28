import type { APIRoute } from "astro";
import { z } from "zod";
import { LanguageCodeSchema, LevelSchema } from "@/lib/schemas/lesson";
import { keep, linkFor, signed, type SharedLesson } from "@/lib/share";
import { checkRateLimit } from "@/lib/security/rateLimit";
import { spend } from "@/lib/usage";

const sig = z.string().max(64);
/** What the browser kept from the lesson stream. The signatures, not this shape, vouch for the content. */
const RequestSchema = z.object({
  topic: z.string().min(1).max(200),
  language: LanguageCodeSchema,
  level: LevelSchema,
  seal: z.object({
    lid: z.string().max(24),
    sig,
    steps: z.array(sig).min(1).max(60),
    art: z.record(z.string(), sig),
    photos: z.record(z.string(), sig),
  }),
  steps: z.array(z.record(z.string(), z.unknown())).min(1).max(60),
  art: z.record(z.string(), z.unknown()).default({}),
  photos: z.record(z.string(), z.unknown()).default({}),
});

export const POST: APIRoute = async ({ request, locals }) => {
  const limit = checkRateLimit(`share:${locals.user!.id}`, 10, 60_000, locals.user!.admin);
  if (!limit.allowed) return Response.json({ error: "Please wait a moment." }, { status: 429 });

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "This lesson cannot be shared." }, { status: 400 });
  const { topic, language, level, seal, steps, art, photos } = parsed.data;
  const { lid } = seal;

  const genuine =
    steps.length === seal.steps.length &&
    signed(seal.sig, lid, "lesson", topic, language, level) &&
    steps.every((step, i) => signed(seal.steps[i], lid, "step", i, step)) &&
    Object.entries(art).every(([name, value]) => signed(seal.art[name], lid, "art", name, value)) &&
    Object.entries(photos).every(([title, value]) => signed(seal.photos[title], lid, "photo", title, value));
  if (!genuine) return Response.json({ error: "This lesson cannot be shared. Teach it again, then share." }, { status: 400 });

  const existing = linkFor(locals.user!.id, lid);
  if (existing) return Response.json({ id: existing });

  const over = spend(locals.user!, "share", { text: topic, language });
  if (over) return Response.json({ error: over }, { status: 429 });
  return Response.json({ id: keep(locals.user!.id, lid, { topic, language, level, steps, art, photos } as unknown as SharedLesson) });
};
