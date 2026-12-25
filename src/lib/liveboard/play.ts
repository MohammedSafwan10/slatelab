/** "Your turn": activities made from what the board just drew. Code holds every answer and number. */
import type { BoardState, Obj } from "./scene";

export type Play =
  | { type: "search"; values: number[] }
  | { type: "grow"; principal: number; rate: number; years: number }
  | { type: "wave"; label?: string }
  | { type: "triangle"; a: number; b: number }
  | { type: "slope"; fn: string; xMin: number; xMax: number }
  /** Put items in the right order. `fixed` items are already placed. */
  | { type: "order"; title: string; items: string[]; slots?: string[]; fixed: number }
  /** Send each card to the right column. */
  | { type: "sort"; title: string; columns: string[]; cards: Array<{ text: string; column: number }> };

const unique = (items: string[]) => new Set(items.map((s) => s.toLowerCase())).size === items.length;

function orderPlay(o: Obj): Play | null {
  const items = o.labels ?? [];
  if (items.length < 3 || !unique(items)) return null;
  if (o.kind === "timeline") {
    const slots = o.values?.map(String);
    return { type: "order", title: "Put each event on its date", items, slots: slots?.length === items.length ? slots : undefined, fixed: 0 };
  }
  if (o.kind === "layers") return { type: "order", title: o.shape === "rings" ? "Rebuild it, outside to inside" : "Stack the layers, top to bottom", items, fixed: 0 };
  // A cycle has no true start, so the first stage is given.
  if (o.kind === "cycle") return { type: "order", title: "Complete the cycle", items, fixed: 1 };
  return { type: "order", title: "Rebuild the path, start to end", items, fixed: 0 };
}

function comparePlay(o: Obj): Play | null {
  const [a, b] = o.labels ?? [];
  const left = o.left ?? [];
  const right = o.right ?? [];
  if (!a || !b || left.length + right.length < 4 || !unique([...left, ...right])) return null;
  return {
    type: "sort",
    title: `${a} or ${b}?`,
    columns: [a, b],
    cards: [...left.map((text) => ({ text, column: 0 })), ...right.map((text) => ({ text, column: 1 }))],
  };
}

function treePlay(o: Obj): Play | null {
  const names = o.labels ?? [];
  const parents = (o.values ?? []).map(Number);
  const isParent = (i: number) => parents.includes(i);
  // Leaves go under their parent. A tree with one branching point has nothing to sort.
  const leaves = names.map((_, i) => i).filter((i) => !isParent(i) && parents[i] >= 0);
  const groups = [...new Set(leaves.map((i) => parents[i]))].filter((g) => names[g]);
  if (groups.length < 2 || leaves.length < 3 || !unique(names)) return null;
  return {
    type: "sort",
    title: "Where does each one belong?",
    columns: groups.map((g) => names[g]),
    cards: leaves.filter((i) => groups.includes(parents[i])).map((i) => ({ text: names[i], column: groups.indexOf(parents[i]) })),
  };
}

function playFor(o: Obj): Play | null {
  switch (o.kind) {
    case "array": {
      const values = (o.values ?? []).map(Number);
      // Only an array the lesson searched: the board leaves its pointers behind.
      const searched = o.pointers && values.length >= 5 && values.every((v, i) => Number.isFinite(v) && (!i || v > values[i - 1]));
      return searched ? { type: "search", values } : null;
    }
    case "bars": {
      const [start, first] = (o.values ?? []).map(Number);
      if (o.labels?.[0] !== "start" || o.labels?.[1] !== "year 1" || !(first > start && start > 0)) return null;
      return { type: "grow", principal: start, rate: Math.round((first / start - 1) * 100), years: o.labels.length - 1 };
    }
    case "wave":
      return { type: "wave", label: o.label };
    case "triangle":
      return { type: "triangle", a: o.a ?? 3, b: o.b ?? 4 };
    case "axes":
      return o.fn ? { type: "slope", fn: o.fn, xMin: o.xMin ?? -5, xMax: o.xMax ?? 5 } : null;
    case "timeline":
    case "cycle":
    case "flow":
    case "layers":
      return orderPlay(o);
    case "compare":
      return comparePlay(o);
    case "tree":
      return treePlay(o);
    default:
      return null;
  }
}

const RANK: Play["type"][] = ["search", "grow", "wave", "triangle", "slope", "sort", "order"];

/** Up to two activities, the most hands-on first. Uses each figure in its last, fullest form. */
export function buildPlays(states: BoardState[]): Play[] {
  const last = new Map<string, Obj>();
  for (const state of states) {
    for (const o of state.objects) last.set(o.id, { ...o, pointers: o.pointers ?? last.get(o.id)?.pointers });
  }
  const plays = [...last.values()].map(playFor).filter((p): p is Play => p !== null);
  plays.sort((a, b) => RANK.indexOf(a.type) - RANK.indexOf(b.type));
  return plays.filter((p, i) => plays.findIndex((q) => q.type === p.type) === i).slice(0, 2);
}

/** One spoken line that introduces the activity, in English. */
export const INVITE: Record<Play["type"], string> = {
  search: "Your turn. Find the hidden number in as few checks as you can.",
  grow: "Your turn. Change the money, the rate and the years, and watch the gap grow.",
  wave: "Your turn. Listen to the mystery note, then match it with your wave.",
  triangle: "Your turn. Change the two sides and watch the three squares.",
  slope: "Your turn. Slide the point along the curve and watch the slope.",
  order: "Your turn. Tap the pieces in the right order.",
  sort: "Your turn. Send each card to the side where it belongs.",
};
