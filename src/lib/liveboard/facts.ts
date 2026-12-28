/** Code, not the model, runs algorithms and sums, so the drawing and the voice cannot disagree. */
import type { Op, Step } from "./types";

const money = (n: number) => String(Math.round(n));

/** One step per comparison of a real binary search. */
function searchSteps(id: string, values: number[], target: number): Step[] {
  const steps: Step[] = [];
  let lo = 0;
  let hi = values.length - 1;
  let checks = 0;
  const outside = (a: number, b: number) => values.map((_, i) => i).filter((i) => i < a || i > b);
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const v = values[mid];
    checks++;
    const found = v === target;
    const goRight = v < target;
    const nextLo = found ? mid : goRight ? mid + 1 : lo;
    const nextHi = found ? mid : goRight ? hi : mid - 1;
    steps.push({
      say: found
        ? `The middle is ${v}. That is our number, found in just ${checks} ${checks === 1 ? "check" : "checks"}.`
        : `The middle is ${v}. It is ${goRight ? "smaller" : "bigger"} than ${target}, so throw away the ${goRight ? "left" : "right"} side.`,
      ops: [
        { op: "set", id, pointers: { L: lo, M: mid, R: hi }, highlight: [mid], dim: outside(nextLo, nextHi) },
        {
          op: "add",
          id: `${id}_verdict`,
          kind: "verdict",
          label: found ? `${v} = ${target}  found!` : `${v} ${goRight ? "<" : ">"} ${target}  go ${goRight ? "right" : "left"}`,
        },
      ],
    });
    if (found) return steps;
    lo = nextLo;
    hi = nextHi;
  }
  steps.push({
    say: `Nothing is left to check, so ${target} is not in this list. That took only ${checks} checks.`,
    ops: [{ op: "add", id: `${id}_verdict`, kind: "verdict", label: `${target} is not here` }],
  });
  return steps;
}

/** The first years one by one, then the rest at once, then compound against simple interest. */
function growthSteps(id: string, principal: number, rate: number, years: number): Step[] {
  const labels = Array.from({ length: years + 1 }, (_, i) => (i ? `year ${i}` : "start"));
  const at = (year: number) => principal * (1 + rate / 100) ** year;
  const steps: Step[] = [];
  const filled = (year: number) => labels.map((_, i) => (i <= year ? Math.round(at(i)) : 0));
  // A long run narrated year by year sends the learner to sleep.
  const slow = years > 5 ? 3 : years;
  for (let year = 1; year <= slow; year++) {
    const before = at(year - 1);
    const now = at(year);
    steps.push({
      say: `Year ${year}. We earn ${rate} percent of ${money(before)}, which is ${money(now - before)}, so we now have ${money(now)}.`,
      ops: [
        { op: "set", id, values: filled(year), labels, highlight: [year] },
        { op: "add", id: `${id}_verdict`, kind: "verdict", label: `${money(before)} + ${money(now - before)} = ${money(now)}` },
      ],
    });
  }
  if (slow < years) {
    steps.push({
      say: `Keep going the same way, and after ${years} years the money has grown to ${money(at(years))}.`,
      ops: [
        { op: "set", id, values: filled(years), labels, highlight: [years] },
        { op: "add", id: `${id}_verdict`, kind: "verdict", label: `year ${years}: ${money(at(years))}` },
      ],
    });
  }
  const simple = principal + (principal * rate * years) / 100;
  steps.push({
    say: `Without compounding we would have only ${money(simple)}. Interest on interest added ${money(at(years) - simple)} more.`,
    ops: [{ op: "add", id: `${id}_verdict`, kind: "verdict", label: `${money(at(years))} vs ${money(simple)}` }],
  });
  return steps;
}

/**
 * Returns a function that turns one model step into the steps to play.
 * `computed` marks steps whose narration code wrote (in English).
 */
export function createFacts() {
  const arrays = new Map<string, number[]>();
  let finished = false;

  return function expand(step: Step): Array<{ step: Step; computed: boolean }> {
    if (finished) return [];
    // Only code may walk through a search. A step where the model moves pointers itself is discarded,
    // because its spoken "middle" is often wrong.
    const handWalked = step.ops.some(
      (op) => op.op === "set" && arrays.has(op.id) && (op.pointers !== undefined || op.dim !== undefined),
    );
    if (handWalked && !step.ops.some((op) => op.op === "search")) return [];
    const plain: Op[] = [];
    const generated: Step[] = [];
    for (const op of step.ops) {
      if (op.op === "add" && op.kind === "array" && op.values?.every((v) => Number.isFinite(Number(v)))) {
        arrays.set(op.id, op.values.map(Number));
        plain.push(op);
      } else if (op.op === "search") {
        const values = arrays.get(op.id);
        // Binary search needs a sorted list; sort it on the board if the model did not.
        if (!values?.length) continue;
        const sorted = [...values].sort((a, b) => a - b);
        plain.push({ op: "set", id: op.id, values: sorted });
        generated.push(...searchSteps(op.id, sorted, op.target), {
          chapter: "The rule",
          say: "Every check throws away half. Even a million sorted numbers need at most twenty checks.",
          ops: [{ op: "add", id: "rule", kind: "note", label: "halve every time" }],
        });
        finished = true;
      } else if (op.op === "grow") {
        const years = Math.min(10, Math.max(2, Math.round(op.years)));
        plain.push({
          op: "add",
          id: op.id,
          kind: "bars",
          values: Array.from({ length: years + 1 }, (_, i) => (i ? 0 : op.principal)),
          labels: Array.from({ length: years + 1 }, (_, i) => (i ? `year ${i}` : "start")),
        });
        generated.push(...growthSteps(op.id, op.principal, op.rate, years), {
          chapter: "The rule",
          say: "Each year's interest joins your money, so the next year earns on a bigger amount.",
          ops: [{ op: "add", id: "rule", kind: "note", label: "interest earns interest" }],
        });
        finished = true;
      } else plain.push(op);
    }
    return [{ step: { ...step, ops: plain }, computed: false }, ...generated.map((s) => ({ step: s, computed: true }))];
  };
}
