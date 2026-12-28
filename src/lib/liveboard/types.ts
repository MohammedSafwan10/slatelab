import { z } from "zod";

export const KINDS = ["box", "circle", "note", "formula", "array", "bars", "axes", "triangle", "verdict", "timeline", "compare", "cycle", "tree", "flow", "wave", "layers", "pie", "numberline", "diagram", "scene", "photo"] as const;
export const DIAGRAMS = ["heart", "plant_cell", "animal_cell", "cpu", "neuron", "eye", "ear", "digestive_system", "circuit"] as const;
export type DiagramName = (typeof DIAGRAMS)[number];
export const ICONS = [
  "phone", "laptop", "router", "server", "cloud", "database", "globe", "user", "lock", "key", "mail", "package",
  "sun", "leaf", "droplet", "flame", "wind", "atom", "zap", "cpu", "bank", "coins", "book", "brain", "heart", "factory", "car", "plane",
] as const;
export type IconName = (typeof ICONS)[number];

/** Hand-drawn things a picture scene can show. */
export const SPRITE_NAMES = [
  "person", "people", "virus", "bacteria", "antibody", "cell", "syringe", "pill", "shield", "lungs", "heart", "brain",
  "house", "school", "shop", "bank", "factory", "coin", "moneybag", "tree", "plant", "sun", "cloud", "drop", "fire", "wind", "bolt",
  "car", "truck", "ship", "plane", "tank", "filter", "rocket", "satellite", "tower", "phone", "laptop", "server", "router", "database", "robot",
  "lock", "key", "mail", "package", "book", "bulb", "gear", "battery", "magnet", "atom", "globe", "apple", "clock", "balance", "cpu", "black hole",
] as const;
export type SpriteName = (typeof SPRITE_NAMES)[number];
export const SPOTS = ["left", "middle", "right", "top", "bottom"] as const;
export const EFFECTS = ["shake", "grow", "cross", "tick", "fade"] as const;
export type Kind = (typeof KINDS)[number];

const num = z.coerce.number();
const clip = (max: number) => z.coerce.string().transform((s) => s.slice(0, max));
const short = clip(120);

/** A looked-up drawing on a 72-unit square: fills are shaded, lines are traced. */
export type Art = Array<{ d: string; fill?: string; line?: string; at?: string }>;

/** A free photo and who to thank for it. */
export type Photo = { src: string; credit: string; page: string };

/** Properties that `add` and `set` share. Unknown keys are dropped by zod. */
const cast = z
  .array(
    z.object({
      id: z.coerce.string().min(1).max(16),
      // Any noun. The server looks up a drawing for it.
      who: z.coerce.string().trim().toLowerCase().min(1).max(30),
      at: z.enum(SPOTS).catch("middle"),
      count: z.coerce.number().int().min(1).max(6).optional().catch(undefined),
      label: clip(20).optional(),
      // Wikipedia title, for an actor that is one named real thing.
      wiki: clip(80).optional().catch(undefined),
      fx: z.enum(EFFECTS).optional().catch(undefined),
    }).catch(null as never),
  )
  .max(8)
  .transform((list) => list.filter(Boolean).slice(0, 6));

const moves = z
  .array(z.object({ from: z.coerce.string().max(16), to: z.coerce.string().max(16), label: clip(18).optional() }).catch(null as never))
  .max(6)
  .transform((list) => list.filter(Boolean).slice(0, 4));

const props = {
  cast: cast.optional().catch(undefined),
  moves: moves.optional().catch(undefined),
  label: short.optional(),
  sub: short.optional(),
  icon: z.enum(ICONS).optional().catch(undefined),
  latex: z.string().max(200).optional(),
  values: z.array(z.union([z.number(), clip(12)])).max(12).optional(),
  labels: z.array(clip(28)).max(12).optional(),
  /** A noun to draw with each label of a tree, timeline or flow. */
  pics: z.array(clip(30).transform((s) => s.trim().toLowerCase())).max(12).optional(),
  /** What kind of thing the items are ("video game"), drawn for any item without its own picture. */
  of: clip(30).optional().catch(undefined),
  /** The Wikipedia article whose picture belongs beside each label. */
  wiki: z.array(clip(80).transform((s) => s.trim())).max(12).optional(),
  highlight: z.array(num).max(12).optional(),
  dim: z.array(num).max(12).optional(),
  pointers: z.record(z.string(), num).optional(),
  fn: z.string().max(80).optional(),
  xMin: num.optional(),
  xMax: num.optional(),
  x: num.optional(),
  h: num.optional(),
  tangent: z.boolean().optional(),
  a: num.optional(),
  b: num.optional(),
  squares: z.boolean().optional(),
  show: num.optional(),
  shape: z.enum(["stack", "rings"]).optional().catch(undefined),
  name: z.enum(DIAGRAMS).optional().catch(undefined),
  left: z.array(clip(48)).max(5).optional(),
  right: z.array(clip(48)).max(5).optional(),
};

const id = z.coerce.string().min(1).max(24);
const ids = z.array(id).max(12);

export type Actor = z.infer<typeof cast>[number];
export type Move = z.infer<typeof moves>[number];

const PlaceSchema = z.union([
  z.enum(["center", "left", "right", "top", "bottom"]),
  z.object({ rightOf: id }),
  z.object({ leftOf: id }),
  z.object({ above: id }),
  z.object({ below: id }),
]);
export type Place = z.infer<typeof PlaceSchema>;

export const OpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), id, kind: z.enum(KINDS), at: PlaceSchema.optional().catch(undefined), ...props }),
  z.object({ op: z.literal("set"), id, ...props }),
  z.object({ op: z.literal("link"), from: id, to: id, label: short.optional(), flow: z.boolean().optional() }),
  z.object({ op: z.literal("mark"), ids }),
  z.object({ op: z.literal("focus"), ids }),
  z.object({ op: z.literal("remove"), ids }),
  z.object({ op: z.literal("search"), id, target: num }),
  z.object({
    op: z.literal("grow"),
    id,
    principal: num.pipe(z.number().positive().max(1e9)),
    rate: num.pipe(z.number().positive().max(100)),
    years: num,
  }),
]);
export type Op = z.infer<typeof OpSchema>;

export interface Step {
  say: string;
  ops: Op[];
  chapter?: string;
}

/** Keeps every valid op and counts the rest, so one bad op never kills a step. */
export function parseStep(raw: unknown): { step: Step; dropped: number } | null {
  const r = raw as { say?: unknown; ops?: unknown };
  if (!r || typeof r.say !== "string" || !r.say.trim()) return null;
  const list = Array.isArray(r.ops) ? r.ops : [];
  const ops: Op[] = [];
  for (const item of list) {
    const clean =
      item && typeof item === "object"
        ? Object.fromEntries(Object.entries(item).filter(([, v]) => v !== null))
        : item;
    // The model often writes {"op":"add","kind":"grow"} for the grow and search commands.
    const c = clean as { op?: unknown; kind?: unknown } | null;
    if (c && c.op === "add" && (c.kind === "grow" || c.kind === "search")) c.op = c.kind;
    // Bars that are all the same height compare nothing; show them as a row of items instead.
    const bars = clean as { op?: unknown; kind?: unknown; values?: unknown; labels?: unknown } | null;
    if (
      bars && bars.op === "add" && bars.kind === "bars" && Array.isArray(bars.values) && Array.isArray(bars.labels) &&
      bars.values.length > 1 && bars.values[0] !== 0 && bars.values.every((v) => v === (bars.values as unknown[])[0])
    ) {
      bars.kind = "array";
      bars.values = bars.labels;
      delete bars.labels;
    }
    const parsed = OpSchema.safeParse(clean);
    if (parsed.success) ops.push(parsed.data);
  }
  // A diagram we do not have would draw nothing. Leave it out, and keep what it was meant to replace.
  const usable = ops.filter((o) => !(o.op === "add" && o.kind === "diagram" && !o.name));
  if (usable.length < ops.length) ops.splice(0, ops.length, ...usable.filter((o) => o.op !== "remove"));
  const chapter = (raw as { chapter?: unknown }).chapter;
  return {
    step: {
      say: r.say.trim().slice(0, 500),
      ops,
      ...(typeof chapter === "string" && chapter.trim() ? { chapter: chapter.trim().slice(0, 40) } : {}),
    },
    dropped: list.length - ops.length,
  };
}
