/** Pure board state: applies ops and decides where everything goes. The model never picks pixels. */
import type { Actor, DiagramName, IconName, Kind, Move, Op, Place, Step } from "./types";

export interface Obj {
  id: string;
  kind: Kind;
  cx: number;
  cy: number;
  w: number;
  h_: number; // height (`h` is the secant gap)
  label?: string;
  sub?: string;
  icon?: IconName;
  latex?: string;
  values?: Array<number | string>;
  labels?: string[];
  highlight?: number[];
  dim?: number[];
  pointers?: Record<string, number>;
  fn?: string;
  xMin?: number;
  xMax?: number;
  x?: number;
  h?: number;
  tangent?: boolean;
  a?: number;
  b?: number;
  squares?: boolean;
  show?: number;
  shape?: "stack" | "rings";
  name?: DiagramName;
  cast?: Actor[];
  pics?: string[];
  wiki?: string[];
  of?: string;
  moves?: Move[];
  /** Where each actor stands while gliding between spots, and how far it has drawn. */
  spots?: Record<string, Stand>;
  /** Actors on their way out. */
  ghosts?: Actor[];
  /** How far each part has drawn, when the voice sets the pace. */
  cued?: number[];
  left?: string[];
  right?: string[];
}

export interface Link {
  id: string;
  from: string;
  to: string;
  label?: string;
  flow?: boolean;
}

export interface BoardState {
  objects: Obj[];
  links: Link[];
  marks: string[];
  focus: string[];
  chapter: string;
  /** The part the camera moves to for this sentence. */
  zoom?: { id: string; parts: number[] };
}

export const EMPTY: BoardState = { objects: [], links: [], marks: [], focus: [], chapter: "" };

export type { Kind };
const FIGURES: Kind[] = ["array", "bars", "axes", "triangle", "timeline", "compare", "cycle", "tree", "flow", "wave", "layers", "pie", "numberline", "diagram", "scene", "photo"];
const NODES: Kind[] = ["box", "circle"];
/** These explain their own parts, so only one extra shape may sit beside them. */
const STORY: Kind[] = ["timeline", "compare", "cycle", "tree", "flow", "wave", "layers", "pie", "numberline", "diagram", "scene", "photo"];

const GAP = 150;
const WIDE = 16 / 9;
const TALL = 0.65;

/** Array cells stretch to fit their longest value. */
export const cellWidth = (values: Array<number | string> = []) =>
  Math.max(74, Math.max(0, ...values.map((v) => String(v).length)) * 17 + 20);

export interface Stand {
  x: number;
  y: number;
  size: number;
  p: number;
}

const ORDER = { left: 0, top: 0, middle: 1, bottom: 2, right: 0 };

/**
 * Code decides where every actor stands: three columns, with top, middle and bottom sharing the centre one,
 * so nothing can overlap. A phone turns the stage on its side and the columns become rows.
 */
export function stage(cast: Actor[], tall: boolean): Record<string, Stand> {
  const columns = [
    cast.filter((a) => a.at === "left"),
    cast.filter((a) => a.at !== "left" && a.at !== "right").sort((a, b) => ORDER[a.at] - ORDER[b.at]),
    cast.filter((a) => a.at === "right"),
  ];
  const out: Record<string, Stand> = {};
  columns.forEach((here, c) => {
    const n = here.length;
    if (!n) return;
    // A crowded centre column on a wide board becomes two side by side, so the actors stay readable.
    const lanes = !tall && c === 1 && n > 3 ? 2 : 1;
    const rows = Math.ceil(n / lanes);
    // Each actor gets an equal slot; a wide column also leaves room for the label below.
    const size = tall ? Math.min(175, 570 / n - 34) : Math.min(lanes > 1 ? 170 : 230, 620 / rows - 74);
    here.forEach((a, i) => {
      const off = (Math.floor(i / lanes) - (rows - 1) / 2) * (size + (tall ? 34 : 74));
      const aside = lanes > 1 ? ((i % lanes) - 0.5) * 220 : 0;
      // A lone actor asked to be high or low goes there.
      const lean = n === 1 && a.at === "top" ? -1 : n === 1 && a.at === "bottom" ? 1 : 0;
      out[a.id] = tall
        ? { x: off + lean * 185, y: (c - 1) * 300, size, p: 1 }
        : { x: (c - 1) * 400 + aside, y: off + lean * 190, size, p: 1 };
    });
  });
  // Whatever is on stage sits in the middle of the board.
  const all = Object.values(out);
  if (all.length) {
    const mid = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
    const dx = mid(all.map((s) => s.x));
    const dy = mid(all.map((s) => s.y));
    for (const spot of all) {
      spot.x -= dx;
      spot.y -= dy;
    }
  }
  return out;
}

/** Room is kept for a drawing or a photo beside each name. */
const pictured = (o: { pics?: string[]; wiki?: string[] }) => Boolean(o.pics?.some(Boolean) || o.wiki?.some(Boolean));

/** `tall` is an upright phone: figures stack downward so their text stays readable. */
function size(o: Partial<Obj> & { kind: Kind }, tall: boolean): { w: number; h_: number } {
  const text = Math.max(o.label?.length ?? 0, (o.sub?.length ?? 0) * 0.7);
  switch (o.kind) {
    case "box":
      return { w: Math.max(200, text * 17 + 56), h_: (o.sub ? 116 : 90) + (o.icon ? 70 : 0) };
    case "circle": {
      const d = Math.max(150, Math.min(230, text * 14 + 60)) + (o.icon ? 40 : 0);
      return { w: d, h_: d };
    }
    case "note": {
      const lines = wrap(o.label ?? "").length;
      return { w: Math.max(160, Math.min(26, o.label?.length ?? 0) * 17 + 20), h_: lines * 44 + 10 };
    }
    case "verdict":
      return { w: Math.max(260, (o.label?.length ?? 0) * 26 + 60), h_: 90 };
    case "formula": {
      // Size by what is seen: commands like \frac and \sqrt take far less room than their source.
      const seen = (o.latex ?? "").replace(/\\(frac|sqrt|left|right|text|mathrm)/g, "").replace(/\\[a-z]+/gi, "x").replace(/[{}^_\s]/g, "").length;
      return { w: Math.max(300, Math.min(720, seen * 26 + 80)), h_: o.latex?.includes("\\frac") ? 140 : 96 };
    }
    case "array":
    {
      // A phone wraps long arrays into rows of four, so the numbers stay readable.
      const n = Math.max(1, o.values?.length ?? 1);
      const per = tall ? Math.min(4, n) : n;
      return { w: per * (cellWidth(o.values) + 8) + 8, h_: 190 + (Math.ceil(n / per) - 1) * 180 };
    }
    case "bars":
      if (tall && (o.values?.length ?? 0) > 6) return { w: 560, h_: o.values!.length * 62 + 40 };
      return { w: Math.max(2, o.values?.length ?? 2) * 110 + 20, h_: 330 };
    case "axes":
      return { w: 640, h_: 440 };
    case "triangle":
      return { w: 560, h_: 520 };
    case "timeline":
      return tall
        ? { w: 560, h_: Math.max(3, o.labels?.length ?? 3) * 150 + 40 }
        : { w: Math.max(3, o.labels?.length ?? 3) * 200 + 60, h_: pictured(o) ? 390 : 300 };
    case "compare":
      return { w: tall ? 620 : 1000, h_: Math.max(o.left?.length ?? 2, o.right?.length ?? 2) * (tall ? 130 : 82) + 160 };
    case "cycle":
      return tall ? { w: 600, h_: 640 } : { w: 800, h_: 490 };
    case "tree": {
      // Width follows the most crowded row.
      const parents = (o.values ?? []).map(Number);
      const rows: number[] = [];
      parents.forEach((_, i) => {
        let d = 0;
        for (let j = parents[i]; j >= 0 && j < i && d < 4; j = parents[j]) d++;
        rows[d] = (rows[d] ?? 0) + 1;
      });
      const extra = pictured(o) ? 130 : 0;
      // A phone puts one wide family in two columns instead of one tiny row.
      if (tall && rows[0] === 1 && rows.length === 2 && rows[1] > 3) return { w: 520, h_: (Math.ceil(rows[1] / 2) + 1) * (extra ? 200 : 130) };
      // Every level needs its own band, or a deep family piles up on itself.
      return { w: Math.max(3, ...rows.filter(Boolean)) * (tall ? 190 : 280), h_: Math.max((tall ? 520 : 440) + extra, rows.length * (extra ? 215 : 135)) };
    }
    case "flow":
      return tall
        ? { w: 440, h_: Math.max(2, o.labels?.length ?? 2) * 230 }
        : { w: Math.max(2, o.labels?.length ?? 2) * 320, h_: pictured(o) ? 320 : 250 };
    case "wave":
      return { w: tall ? 560 : 900, h_: 400 };
    case "layers": {
      const n = Math.max(2, o.labels?.length ?? 3);
      if (o.shape === "rings") return tall ? { w: 520, h_: 480 + Math.ceil(n / 2) * 56 } : { w: 860, h_: 480 };
      // A phone writes each fact inside its layer, so those layers are taller.
      return { w: tall ? 560 : 860, h_: n * (tall && o.values?.length ? 114 : 92) + 30 };
    }
    case "pie": {
      const n = o.values?.length ?? 2;
      return tall ? { w: 520, h_: 440 + n * 62 } : { w: 860, h_: 440 };
    }
    case "numberline":
      return { w: tall ? 620 : 1100, h_: 300 };
    case "scene":
      return tall ? { w: 580, h_: 840 } : { w: 1060, h_: 610 };
    case "photo":
      return tall ? { w: 560, h_: 540 } : { w: 760, h_: 520 };
    case "diagram":
      // Wide boards label around the drawing; phones number the parts and list them below.
      return tall ? { w: 540, h_: 800 } : { w: 940, h_: 500 };
  }
}

export function wrap(text: string, max = 26): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

const overlaps = (a: Obj, b: Obj) =>
  Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 + 36 && Math.abs(a.cy - b.cy) < (a.h_ + b.h_) / 2 + 36;

/** Start at one spot, then walk outward until nothing overlaps. */
function tryPlace(o: Obj, at: Place | undefined, others: Obj[]): void {
  let x = 0;
  let y = 0;
  let dirX = 1;
  let dirY = 0;
  // Connectable shapes need room for an arrow and its label.
  const rowGap = o.kind === "box" || o.kind === "circle" ? 130 : 60;
  if (others.length) {
    const left = Math.min(...others.map((n) => n.cx - n.w / 2));
    const right = Math.max(...others.map((n) => n.cx + n.w / 2));
    const top = Math.min(...others.map((n) => n.cy - n.h_ / 2));
    const bottom = Math.max(...others.map((n) => n.cy + n.h_ / 2));
    const midX = (left + right) / 2;
    const midY = (top + bottom) / 2;
    const spot = at ?? (right - left > (bottom - top) * 1.8 ? "bottom" : "right");
    if (typeof spot === "string") {
      if (spot === "left") [x, y, dirX] = [left - GAP - o.w / 2, midY, -1];
      else if (spot === "right") [x, y] = [right + GAP + o.w / 2, midY];
      else if (spot === "top") [x, y, dirX, dirY] = [midX, top - rowGap - o.h_ / 2, 0, -1];
      else if (spot === "bottom") [x, y, dirX, dirY] = [midX, bottom + rowGap + o.h_ / 2, 0, 1];
      else [x, y, dirX, dirY] = [midX, midY, 0, 1];
    } else {
      const refId = Object.values(spot)[0] as string;
      const ref = others.find((n) => n.id === refId) ?? others[others.length - 1];
      if ("rightOf" in spot) [x, y] = [ref.cx + ref.w / 2 + GAP + o.w / 2, ref.cy];
      else if ("leftOf" in spot) [x, y, dirX] = [ref.cx - ref.w / 2 - GAP - o.w / 2, ref.cy, -1];
      else if ("above" in spot) [x, y, dirX, dirY] = [ref.cx, ref.cy - ref.h_ / 2 - rowGap - o.h_ / 2, 0, -1];
      else [x, y, dirX, dirY] = [ref.cx, ref.cy + ref.h_ / 2 + GAP + o.h_ / 2, 0, 1];
    }
  }
  o.cx = x;
  o.cy = y;
  for (let i = 0; i < 80 && others.some((n) => overlaps(o, n)); i++) {
    o.cx += dirX * 40;
    o.cy += dirY * 40;
  }
}

/** Uses the requested spot unless another one keeps the whole board noticeably bigger on screen. */
function place(o: Obj, at: Place | undefined, others: Obj[], tall: boolean): void {
  let best = { cost: Infinity, cx: 0, cy: 0 };
  for (const spot of [at, "bottom", "top", "right", "left"] as const) {
    tryPlace(o, spot, others);
    const all = [...others, o];
    const width = Math.max(...all.map((n) => n.cx + n.w / 2)) - Math.min(...all.map((n) => n.cx - n.w / 2));
    const height = Math.max(...all.map((n) => n.cy + n.h_ / 2)) - Math.min(...all.map((n) => n.cy - n.h_ / 2));
    const cost = Math.max(tall ? 560 : 860, width, height * (tall ? TALL : WIDE)) * (spot === at ? 0.85 : 1);
    if (cost < best.cost) best = { cost, cx: o.cx, cy: o.cy };
  }
  o.cx = best.cx;
  o.cy = best.cy;
}

/** How far an arrow must bow (sideways from its midpoint) to miss every other object. */
export function bend(x1: number, y1: number, x2: number, y2: number, others: Obj[]): number {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = -(y2 - y1) / len;
  const ny = (x2 - x1) / len;
  const hits = (offset: number) => {
    let count = 0;
    for (let i = 1; i < 24; i++) {
      const t = i / 24;
      // Quadratic curve whose midpoint sits `offset` away from the straight line.
      const x = x1 + (x2 - x1) * t + nx * offset * 4 * t * (1 - t);
      const y = y1 + (y2 - y1) * t + ny * offset * 4 * t * (1 - t);
      if (others.some((o) => Math.abs(x - o.cx) < o.w / 2 + 10 && Math.abs(y - o.cy) < o.h_ / 2 + 10)) count++;
    }
    return count;
  };
  let best = { offset: 0, count: hits(0) };
  for (const offset of [90, -90, 170, -170, 260, -260]) {
    if (!best.count) break;
    const count = hits(offset);
    if (count < best.count) best = { offset, count };
  }
  return best.offset;
}

export function applyStep(prev: BoardState, step: Step, tall = false): BoardState {
  let objects = prev.objects.map((o) => ({ ...o }));
  let links = [...prev.links];
  let marks: string[] = [];
  let focus = prev.focus;
  const chapter = step.chapter ?? prev.chapter;
  // A new chapter wipes the old writing. The main drawing stays until something replaces it.
  if (chapter !== prev.chapter && prev.chapter) {
    const used = new Set(step.ops.flatMap((op) => ("id" in op ? [op.id] : "ids" in op ? op.ids : [])));
    objects = objects.filter((o) => (o.kind !== "note" && o.kind !== "formula") || used.has(o.id));
    // Old arrows go when the new chapter draws its own, and open questions never carry over.
    links = step.ops.some((op) => op.op === "link") ? [] : links.filter((l) => !l.label?.includes("?"));
    focus = [];
  }
  // A verdict belongs to one sentence only.
  // Arrows in a picture scene, like a verdict, belong to one sentence only.
  objects = objects.filter((o) => o.kind !== "verdict").map((o) => (o.moves ? { ...o, moves: undefined } : o));
  /** Old things make way, so the board never turns into a pile. */
  const makeRoom = (kind: Kind) => {
    const [group, max] = FIGURES.includes(kind) ? [FIGURES, 1] : kind === "note" ? [["note"], 2] : NODES.includes(kind) ? [NODES, objects.some((o) => STORY.includes(o.kind)) ? 1 : 5] : [[kind], 1];
    const same = objects.filter((o) => group.includes(o.kind));
    const gone = same.slice(0, Math.max(0, same.length - max + 1)).map((o) => o.id);
    objects = objects.filter((o) => !gone.includes(o.id));
    links = links.filter((l) => !gone.includes(l.from) && !gone.includes(l.to));
  };
  const has = (id: string) => objects.some((o) => o.id === id);
  /** A labelled diagram is the lesson: only another diagram may take its place. */
  const pinned = (kind: Kind) => kind !== "diagram" && FIGURES.includes(kind) && objects.some((o) => o.kind === "diagram");

  for (const op of step.ops as Op[]) {
    if (op.op === "add" || op.op === "set") {
      const { op: kindOfOp, id, ...rest } = op;
      const { at, ...patch } = rest as typeof rest & { at?: Place; kind?: Kind };
      const existing = objects.find((o) => o.id === id);
      if (existing) {
        // "set" sends the whole cast again, and may leave out an actor's photo title.
        const cast = (patch as Partial<Obj>).cast?.map((a) => ({ ...a, wiki: a.wiki ?? existing.cast?.find((b) => b.id === a.id && b.who === a.who)?.wiki }));
        Object.assign(existing, patch, cast && { cast }, { kind: existing.kind });
        Object.assign(existing, size(existing, tall));
      } else if (kindOfOp === "add") {
        if (pinned((patch as { kind: Kind }).kind)) continue;
        // A shape that only repeats a part of the story figure is noise.
        const name = (patch as Partial<Obj>).label?.toLowerCase();
        const repeats = NODES.includes((patch as { kind: Kind }).kind) && objects.some((o) => STORY.includes(o.kind) && o.labels?.some((l) => l.toLowerCase() === name));
        if (repeats) continue;
        const draft = { ...(patch as Partial<Obj> & { kind: Kind }), id, cx: 0, cy: 0, w: 0, h_: 0 } as Obj;
        Object.assign(draft, size(draft, tall));
        makeRoom(draft.kind);
        // A story figure starts on a clear stage: shapes left from earlier sentences go.
        if (STORY.includes(draft.kind)) {
          objects = objects.filter((o) => !NODES.includes(o.kind) || !prev.objects.some((p) => p.id === o.id));
          links = links.filter((l) => objects.some((o) => o.id === l.from) && objects.some((o) => o.id === l.to));
        }
        // Words and sums sit centred above or below the drawing, where the eye expects them.
        const spot =
          draft.kind === "note" || draft.kind === "formula" ? (objects.some((o) => o.kind === "note" || o.kind === "formula") ? "bottom" : "top")
          : draft.kind === "verdict" ? "bottom"
          : at;
        place(draft, spot, objects, tall);
        objects.push(draft);
      }
    } else if (op.op === "link") {
      const id = `${op.from}>${op.to}`;
      const linkable = (id: string) => objects.some((o) => o.id === id && (o.kind === "box" || o.kind === "circle"));
      if (linkable(op.from) && linkable(op.to) && op.from !== op.to) {
        links = [...links.filter((l) => l.id !== id), { id, from: op.from, to: op.to, label: op.label, flow: op.flow }];
      }
    } else if (op.op === "mark") marks = op.ids.filter(has);
    else if (op.op === "focus") focus = op.ids;
    else if (op.op === "remove") {
      // A diagram stays unless the same step brings several new things to talk about, which would otherwise have no room.
      const replaced = step.ops.filter((next) => next.op === "add" && NODES.includes(next.kind)).length > 1;
      const gone = op.ids.filter((id) => replaced || !objects.some((o) => o.id === id && o.kind === "diagram"));
      objects = objects.filter((o) => !gone.includes(o.id));
      links = links.filter((l) => !gone.includes(l.from) && !gone.includes(l.to));
    }
  }
  // A step may only erase. The old drawing then stays, because an empty board teaches nothing.
  if (!objects.length) {
    objects = prev.objects.filter((o) => o.kind !== "verdict").map((o) => ({ ...o }));
    links = [...prev.links];
  }
  // A newly added object must not start out dimmed.
  const added = objects.some((o) => !prev.objects.some((p) => p.id === o.id));
  if (added && !step.ops.some((op) => op.op === "focus")) focus = [];
  else if (focus.length) focus = [...focus, ...objects.filter((o) => !prev.objects.some((p) => p.id === o.id)).map((o) => o.id)];
  // The camera follows whatever this sentence highlights.
  let zoom: BoardState["zoom"];
  for (const op of step.ops) {
    if ((op.op === "add" || op.op === "set") && op.highlight?.length && has(op.id)) zoom = { id: op.id, parts: op.highlight };
  }
  return { chapter, objects, links, marks, focus: focus.filter(has), zoom };
}

/** Camera around the whole board, shaped like the screen, so the drawing is as large as it can be. */
export function camera(state: BoardState, tall = false, ratio = tall ? TALL : WIDE): { x: number; y: number; w: number; h: number } {
  const target = state.objects;
  if (!target.length) return { x: -640, y: -640 / ratio, w: 1280, h: 1280 / ratio };
  const side = tall ? 16 : 48;
  const left = Math.min(...target.map((o) => o.cx - o.w / 2)) - side;
  const right = Math.max(...target.map((o) => o.cx + o.w / 2)) + side;
  const top = Math.min(...target.map((o) => o.cy - o.h_ / 2)) - 32;
  const bottom = Math.max(...target.map((o) => o.cy + o.h_ / 2)) + 40;
  // The floor stops a lone word or box from filling the whole wall.
  const w = Math.max(tall ? 440 : 640, right - left, (bottom - top) * ratio);
  const h = w / ratio;
  return { x: (left + right) / 2 - w / 2, y: (top + bottom) / 2 - h / 2, w, h };
}
