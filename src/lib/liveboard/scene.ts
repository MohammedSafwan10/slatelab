/** Pure board state: applies ops and decides where everything goes. The model never picks pixels. */
import type { IconName, Kind, Op, Place, Step } from "./types";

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
}

export const EMPTY: BoardState = { objects: [], links: [], marks: [], focus: [], chapter: "" };

const FIGURES: Kind[] = ["array", "bars", "axes", "triangle"];
const NODES: Kind[] = ["box", "circle"];

const GAP = 150;

/** Array cells stretch to fit their longest value. */
export const cellWidth = (values: Array<number | string> = []) =>
  Math.max(74, Math.max(0, ...values.map((v) => String(v).length)) * 17 + 20);

function size(o: Partial<Obj> & { kind: Kind }): { w: number; h_: number } {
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
    case "formula":
      return { w: Math.max(240, Math.min(720, (o.latex?.length ?? 8) * 17)), h_: 96 };
    case "array":
      return { w: Math.max(1, o.values?.length ?? 1) * (cellWidth(o.values) + 8) + 8, h_: 190 };
    case "bars":
      return { w: Math.max(2, o.values?.length ?? 2) * 110 + 20, h_: 330 };
    case "axes":
      return { w: 640, h_: 440 };
    case "triangle":
      return { w: 560, h_: 520 };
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
function place(o: Obj, at: Place | undefined, others: Obj[]): void {
  let best = { cost: Infinity, cx: 0, cy: 0 };
  for (const spot of [at, "bottom", "top", "right", "left"] as const) {
    tryPlace(o, spot, others);
    const all = [...others, o];
    const width = Math.max(...all.map((n) => n.cx + n.w / 2)) - Math.min(...all.map((n) => n.cx - n.w / 2));
    const height = Math.max(...all.map((n) => n.cy + n.h_ / 2)) - Math.min(...all.map((n) => n.cy - n.h_ / 2));
    const cost = Math.max(860, width, (height * 16) / 9) * (spot === at ? 0.85 : 1);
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

export function applyStep(prev: BoardState, step: Step): BoardState {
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
  objects = objects.filter((o) => o.kind !== "verdict");
  /** Old things make way, so the board never turns into a pile. */
  const makeRoom = (kind: Kind) => {
    const [group, max] = FIGURES.includes(kind) ? [FIGURES, 1] : kind === "note" ? [["note"], 2] : NODES.includes(kind) ? [NODES, 5] : [[kind], 1];
    const same = objects.filter((o) => group.includes(o.kind));
    const gone = same.slice(0, Math.max(0, same.length - max + 1)).map((o) => o.id);
    objects = objects.filter((o) => !gone.includes(o.id));
    links = links.filter((l) => !gone.includes(l.from) && !gone.includes(l.to));
  };
  const has = (id: string) => objects.some((o) => o.id === id);

  for (const op of step.ops as Op[]) {
    if (op.op === "add" || op.op === "set") {
      const { op: kindOfOp, id, ...rest } = op;
      const { at, ...patch } = rest as typeof rest & { at?: Place; kind?: Kind };
      const existing = objects.find((o) => o.id === id);
      if (existing) {
        Object.assign(existing, patch, { kind: existing.kind });
        Object.assign(existing, size(existing));
      } else if (kindOfOp === "add") {
        const draft = { ...(patch as Partial<Obj> & { kind: Kind }), id, cx: 0, cy: 0, w: 0, h_: 0 } as Obj;
        Object.assign(draft, size(draft));
        makeRoom(draft.kind);
        // Words and sums sit centred above or below the drawing, where the eye expects them.
        const spot =
          draft.kind === "note" || draft.kind === "formula" ? (objects.some((o) => o.kind === "note" || o.kind === "formula") ? "bottom" : "top")
          : draft.kind === "verdict" ? "bottom"
          : at;
        place(draft, spot, objects);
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
      objects = objects.filter((o) => !op.ids.includes(o.id));
      links = links.filter((l) => !op.ids.includes(l.from) && !op.ids.includes(l.to));
    }
  }
  // A newly added object must not start out dimmed.
  const added = objects.some((o) => !prev.objects.some((p) => p.id === o.id));
  if (added && !step.ops.some((op) => op.op === "focus")) focus = [];
  return { chapter, objects, links, marks, focus: focus.filter(has) };
}

/** 16:9 camera around the whole board, so nothing is ever cut off. */
export function camera(state: BoardState): { x: number; y: number; w: number; h: number } {
  const target = state.objects;
  if (!target.length) return { x: -640, y: -360, w: 1280, h: 720 };
  const left = Math.min(...target.map((o) => o.cx - o.w / 2)) - 60;
  const right = Math.max(...target.map((o) => o.cx + o.w / 2)) + 60;
  const top = Math.min(...target.map((o) => o.cy - o.h_ / 2)) - (state.chapter ? 130 : 70);
  const bottom = Math.max(...target.map((o) => o.cy + o.h_ / 2)) + 70;
  const w = Math.max(820, right - left, ((bottom - top) * 16) / 9);
  const h = (w * 9) / 16;
  return { x: (left + right) / 2 - w / 2, y: (top + bottom) / 2 - h / 2, w, h };
}
