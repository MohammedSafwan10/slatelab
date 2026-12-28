import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dusterSound, scratch } from "./sfx";
import {
  Atom, BookOpen, Brain, Car, Cloud, Coins, Cpu, Database, Droplet, Factory, Flame, Globe, Heart, Key, Landmark, Laptop,
  Leaf, Lock, Mail, Package, Plane, Router, Server, Smartphone, Sun, User, Wind, Zap,
} from "lucide-react";
import { CHALK, MUTED, OCHRE, Shade, Stroke, Text, Written, clamp, seedOf, type Shape } from "./chalk";
import Figure, { FIGURE_KINDS } from "./figures";
import { partNames, partSpot } from "./diagrams";
import ChalkMath from "@/components/board/ChalkMath";
import { safeEvalMath } from "@/lib/math/safeEval";
import { bend, camera, cellWidth, stage, wrap, type BoardState, type Obj, type Stand } from "@/lib/liveboard/scene";
import type { IconName, Step } from "@/lib/liveboard/types";

const ICON: Record<IconName, typeof Sun> = {
  phone: Smartphone, laptop: Laptop, router: Router, server: Server, cloud: Cloud, database: Database, globe: Globe,
  user: User, lock: Lock, key: Key, mail: Mail, package: Package, sun: Sun, leaf: Leaf, droplet: Droplet, flame: Flame,
  wind: Wind, atom: Atom, zap: Zap, cpu: Cpu, bank: Landmark, coins: Coins, book: BookOpen, brain: Brain, heart: Heart,
  factory: Factory, car: Car, plane: Plane,
};

const fmt = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? String(Math.round(n)) : n.toFixed(2));

/** "2x" -> "2*x"; the evaluator would otherwise silently read it as 2. */
const explicit = (fn: string) =>
  fn
    .replace(/^\s*(y|f\(x\))\s*=/i, "")
    .replace(/(?<![a-z\d.])(\d+(?:\.\d+)?)\s*(?=[x(]|sin|cos|sqrt|ln|exp)/gi, "$1*")
    .replace(/\)\s*(?=[x(\d])/g, ")*");

function Axes({ o, p, seed }: { o: Obj; p: number; seed: number }) {
  const W = o.w - 60;
  const H = o.h_ - 90;
  const x0 = o.xMin ?? -5;
  const x1 = o.xMax !== undefined && o.xMax > x0 ? o.xMax : x0 + 10;
  const expr = explicit(o.fn ?? "x");
  const f = (x: number) => safeEvalMath(expr, { x });
  const samples = Array.from({ length: 241 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 240;
    return [x, f(x)] as const;
  });
  let lo = Math.min(0, ...samples.map((s) => s[1]));
  let hi = Math.max(0, ...samples.map((s) => s[1]));
  if (hi - lo < 1e-6) hi = lo + 1;
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  const sx = (x: number) => -W / 2 + ((x - x0) / (x1 - x0)) * W;
  const sy = (y: number) => H / 2 - ((y - lo) / (hi - lo)) * H;
  const shown = Math.max(0, Math.round(samples.length * p));
  const curve = samples.slice(0, shown).map(([x, y], i) => `${i ? "L" : "M"}${sx(x)} ${sy(y)}`).join(" ");

  const gap = o.tangent ? 0.001 : o.h;
  let probe = null;
  if (o.x !== undefined && p > 0.8) {
    const a = Math.min(x1, Math.max(x0, o.x));
    const ya = f(a);
    let line = null;
    if (gap !== undefined) {
      const h = Math.abs(gap) < 0.001 ? 0.001 : gap;
      const m = (f(a + h) - ya) / h;
      const reach = (x1 - x0) * 0.28;
      line = (
        <>
          {/* The tangent stays inside the graph, clear of the labels under it. */}
          <clipPath id={`plot${seed}`}>
            <rect x={-W / 2} y={-H / 2} width={W} height={H} />
          </clipPath>
          <line x1={sx(a - reach)} y1={sy(ya - m * reach)} x2={sx(a + reach)} y2={sy(ya + m * reach)} stroke={OCHRE} strokeWidth={4} clipPath={`url(#plot${seed})`} />
          {Math.abs(h) > (x1 - x0) * 0.01 && <circle cx={sx(a + h)} cy={sy(f(a + h))} r={9} fill={CHALK} />}
          <Text x={0} y={-H / 2 - 34} color={OCHRE} size={38}>{`slope = ${fmt(m)}`}</Text>
        </>
      );
    }
    probe = (
      <g clipPath={undefined}>
        {line}
        <circle cx={sx(a)} cy={sy(ya)} r={10} fill={OCHRE} />
        <Text x={sx(a) + 16} y={sy(ya) + 30} size={28} anchor="start">{`x = ${fmt(a)}`}</Text>
      </g>
    );
  }
  return (
    <>
      <Stroke shape={["line", -W / 2 - 10, sy(0), W / 2 + 10, sy(0)]} seed={seed} p={p} color={MUTED} width={2} />
      <Stroke shape={["line", sx(Math.min(x1, Math.max(x0, 0))), H / 2, sx(Math.min(x1, Math.max(x0, 0))), -H / 2]} seed={seed + 1} p={p} color={MUTED} width={2} />
      {curve && <path d={curve} fill="none" stroke={CHALK} strokeWidth={4} strokeLinejoin="round" />}
      <Text x={-W / 2} y={H / 2 + 24} size={26} color={MUTED}>{fmt(x0)}</Text>
      <Text x={W / 2} y={H / 2 + 24} size={26} color={MUTED}>{fmt(x1)}</Text>
      {o.label && <Text x={0} y={H / 2 + 34} size={32}>{o.label}</Text>}
      {probe}
    </>
  );
}

function Triangle({ o, p, seed }: { o: Obj; p: number; seed: number }) {
  const a = Math.max(0.5, Math.abs(o.a ?? 3));
  const b = Math.max(0.5, Math.abs(o.b ?? 4));
  const s = Math.min(o.w / (a + 2 * b), o.h_ / (2 * a + b));
  const A = a * s;
  const B = b * s;
  const c2 = a * a + b * b;
  return (
    <g transform={`translate(${-A / 2} ${B / 2})`}>
      <Stroke shape={["poly", [[0, 0], [A, 0], [0, -B]]]} seed={seed} p={p} width={4} />
      {/* The triangle is too narrow for words. With squares, each side's sum is written in its own square. */}
      {!o.squares && (
        <>
          <Text x={A / 2} y={28} size={36}>{`a = ${fmt(a)}`}</Text>
          <Text x={-14} y={-B / 2} size={36} anchor="end">{`b = ${fmt(b)}`}</Text>
        </>
      )}
      {o.squares && (
        <>
          <Shade shape={["rect", 0, 0, A, A]} seed={seed + 1} p={p} color={OCHRE} />
          <Shade shape={["rect", -B, -B, B, B]} seed={seed + 2} p={p} color={OCHRE} />
          <Shade shape={["poly", [[A, 0], [A + B, -A], [B, -B - A], [0, -B]]]} seed={seed + 3} p={p} opacity={0.14} />
          <Stroke shape={["rect", 0, 0, A, A]} seed={seed + 1} p={p} color={OCHRE} />
          <Stroke shape={["rect", -B, -B, B, B]} seed={seed + 2} p={p} color={OCHRE} />
          <Stroke shape={["poly", [[A, 0], [A + B, -A], [B, -B - A], [0, -B]]]} seed={seed + 3} p={p} color={CHALK} />
          <g opacity={p}>
            <Text size={40} x={A / 2} y={A / 2} color={OCHRE}>{`a² = ${fmt(a * a)}`}</Text>
            <Text size={40} x={-B / 2} y={-B / 2} color={OCHRE}>{`b² = ${fmt(b * b)}`}</Text>
            <Text size={40} x={(A + B) / 2} y={-(A + B) / 2}>{`c² = ${fmt(c2)}`}</Text>
          </g>
        </>
      )}
    </g>
  );
}

function ArrayCells({ o, p, seed, t, before }: { o: Obj; p: number; seed: number; t: number; before?: number[] }) {
  const values = o.values ?? [];
  const cell = cellWidth(values);
  const step = cell + 8;
  const per = Math.max(1, Math.min(values.length, Math.round((o.w - 8) / step)));
  const rows = Math.ceil(values.length / per);
  const left = -(per * step - 8) / 2;
  const px = (i: number) => left + (i % per) * step;
  const py = (i: number) => (Math.floor(i / per) - (rows - 1) / 2) * 180;
  // Pointers on the same cell share one label ("L M R").
  const shared = new Map<number, string[]>();
  const at = new Map<number, number>();
  for (const [name, index] of Object.entries(o.pointers ?? {})) {
    const slot = Math.round(index);
    shared.set(slot, [...(shared.get(slot) ?? []), name]);
    at.set(slot, index);
  }
  return (
    <>
      {values.map((v, i) => {
        const x = px(i);
        const hot = o.highlight?.includes(i);
        return (
          <g key={i} transform={`translate(0 ${py(i)})`} opacity={o.dim?.includes(i) ? (before?.includes(i) ? 0.3 : 1 - 0.7 * clamp((t - 0.6) / 0.3)) : 1}>
            {hot && <Shade shape={["rect", x, -55, cell, 74]} seed={seed + i} p={p} color={OCHRE} opacity={0.6} />}
            <Stroke shape={["rect", x, -55, cell, 74]} seed={seed + i} p={p} color={hot ? OCHRE : CHALK} />
            <g opacity={p}>
              <Text x={x + cell / 2} y={-18} size={36}>{v}</Text>
              <Text x={x + cell / 2} y={-74} size={24} color={MUTED}>{i}</Text>
            </g>
            {o.dim?.includes(i) && (
              <Stroke shape={["line", x + 6, 12, x + cell - 6, -48]} seed={seed + 50 + i} p={before?.includes(i) ? 1 : clamp((t - 0.6) / 0.3)} color={OCHRE} width={4} />
            )}
          </g>
        );
      })}
      {[...shared].map(([slot, names]) => (
        <g key={names.join()} transform={`translate(${(rows > 1 ? px(slot) : left + at.get(slot)! * step) + cell / 2} ${52 + py(slot)})`} opacity={p}>
          <Text x={0} y={0} color={OCHRE} size={38}>{`↑ ${names.join(" ")}`}</Text>
        </g>
      ))}
      {o.label && <Text x={0} y={-105 + py(0)} size={30}>{o.label}</Text>}
    </>
  );
}

function Bars({ o, p, seed }: { o: Obj; p: number; seed: number }) {
  const values = (o.values ?? []).map((v) => Number(v) || 0);
  const max = Math.max(1e-9, ...values.map(Math.abs));
  const left = -(values.length * 110) / 2;
  // A phone lays a long run of bars on their sides, so every number stays readable.
  if (o.w < values.length * 110) {
    return (
      <>
        {values.map((v, i) => {
          const y = (i - (values.length - 1) / 2) * 62;
          const w = (Math.abs(v) / max) * 290;
          const hot = o.highlight?.includes(i);
          return (
            <g key={i}>
              <Text x={-165} y={y + 9} size={28} anchor="end" color={MUTED}>{o.labels?.[i] ?? ""}</Text>
              {w > 1 && (
                <>
                  <Shade shape={["rect", -150, y - 23, w, 46]} seed={seed + i} p={p} color={hot ? OCHRE : CHALK} opacity={hot ? 0.6 : 0.25} />
                  <Stroke shape={["rect", -150, y - 23, w, 46]} seed={seed + i + 1} p={p} color={hot ? OCHRE : CHALK} />
                  <Text x={-138 + w} y={y + 10} size={30} anchor="start">{fmt(v)}</Text>
                </>
              )}
            </g>
          );
        })}
        {o.label && <Text x={0} y={-o.h_ / 2} size={30}>{o.label}</Text>}
      </>
    );
  }
  return (
    <>
      <Stroke shape={["line", left - 10, 110, -left + 10, 110]} seed={seed} p={p} color={MUTED} />
      {values.map((v, i) => {
        const h = (Math.abs(v) / max) * 220;
        const hot = o.highlight?.includes(i);
        const x = left + i * 110 + 18;
        return (
          <g key={i}>
            {h > 1 && (
              <>
                <Shade shape={["rect", x, 110 - h, 74, h]} seed={seed + i} p={p} color={hot ? OCHRE : CHALK} opacity={hot ? 0.6 : 0.25} />
                <Stroke shape={["rect", x, 110 - h, 74, h]} seed={seed + i + 1} p={p} color={hot ? OCHRE : CHALK} />
              </>
            )}
            {h > 1 && <Text x={x + 37} y={88 - h} size={30}>{fmt(v)}</Text>}
            <Text x={x + 37} y={136} size={24} color={MUTED}>{o.labels?.[i] ?? ""}</Text>
          </g>
        );
      })}
      {o.label && <Text x={0} y={-155} size={30}>{o.label}</Text>}
    </>
  );
}

function Shape_({ o, p, t, before }: { o: Obj; p: number; t: number; before?: Obj }) {
  const seed = seedOf(o.id);
  if (o.kind === "axes") return <Axes o={o} p={p} seed={seed} />;
  if (o.kind === "triangle") return <Triangle o={o} p={p} seed={seed} />;
  if (o.kind === "array") return <ArrayCells o={o} p={p} seed={seed} t={t} before={before?.dim} />;
  if (o.kind === "bars") return <Bars o={o} p={p} seed={seed} />;
  if (o.kind === "formula") {
    return (
      <foreignObject x={-o.w / 2} y={-o.h_ / 2} width={o.w} height={o.h_} opacity={p}>
        <div style={{ color: CHALK, fontSize: 46, height: "100%", display: "grid", placeItems: "center" }}>
          <ChalkMath latex={o.latex ?? o.label ?? ""} />
        </div>
      </foreignObject>
    );
  }
  if (FIGURE_KINDS.includes(o.kind)) return <Figure o={o} p={p} seed={seed} />;
  if (o.kind === "verdict") {
    return (
      <Written p={p} width={o.w} height={o.h_}>
        <Text x={0} y={0} size={54} color={OCHRE}>{o.label}</Text>
        <Stroke shape={["line", -o.w / 2 + 30, 36, o.w / 2 - 30, 34]} seed={seed} p={p} color={OCHRE} />
      </Written>
    );
  }
  const Icon = o.icon ? ICON[o.icon] : undefined;
  const lines = wrap(o.label ?? "", o.kind === "note" ? 26 : 18);
  const y0 = -((lines.length - 1) * 38) / 2 - (o.sub ? 16 : 0) + (Icon ? 34 : 0);
  return (
    <>
      {o.kind === "box" && <Shade shape={["rect", -o.w / 2 + 4, -o.h_ / 2 + 4, o.w - 8, o.h_ - 8]} seed={seed} p={p} opacity={0.08} />}
      {o.kind === "circle" && <Shade shape={["ellipse", 0, 0, o.w - 10, o.h_ - 10]} seed={seed} p={p} opacity={0.08} />}
      {o.kind === "box" && <Stroke shape={["rect", -o.w / 2, -o.h_ / 2, o.w, o.h_]} seed={seed} p={p} />}
      {o.kind === "circle" && <Stroke shape={["ellipse", 0, 0, o.w, o.h_]} seed={seed} p={p} />}
      {Icon && <Icon x={-30} y={y0 - 92} width={60} height={60} color={OCHRE} strokeWidth={1.6} opacity={p} aria-hidden="true" />}
      <g transform={o.kind === "note" ? "rotate(-2)" : undefined}>
        <Written p={p} width={o.w} height={o.h_}>
          {lines.map((line, i) => (
            <Text key={i} x={0} y={y0 + i * 38} size={o.kind === "note" ? 36 : 34} color={o.kind === "note" ? OCHRE : CHALK}>{line}</Text>
          ))}
          {o.sub && <Text x={0} y={y0 + lines.length * 38} size={25} color={MUTED}>{o.sub}</Text>}
        </Written>
        {o.kind === "note" && lines.length > 0 && (
          <Stroke shape={["line", -lines[lines.length - 1].length * 7, y0 + (lines.length - 1) * 38 + 24, lines[lines.length - 1].length * 7, y0 + (lines.length - 1) * 38 + 19]} seed={seed + 5} p={clamp((p - 0.7) / 0.3)} color={OCHRE} />
        )}
      </g>
    </>
  );
}

const ease = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Everything numeric glides from the previous board to the next one. */
function tween(a: Obj, b: Obj, t: number): Obj {
  const out: Obj = { ...b };
  for (const key of ["cx", "cy", "x", "h", "xMin", "xMax", "a", "b", "show"] as const) {
    const from = a[key];
    const to = b[key];
    if (from !== undefined && to !== undefined) out[key] = mix(from, to, t);
  }
  if (b.kind === "bars" && a.values && b.values) {
    out.values = b.values.map((v, i) => mix(Number(a.values![i]) || 0, Number(v) || 0, t));
  }
  if (a.pointers && b.pointers) {
    out.pointers = Object.fromEntries(Object.entries(b.pointers).map(([k, v]) => [k, mix(a.pointers![k] ?? v, v, t)]));
  }
  return out;
}

/** Actors glide to their new spots; a newcomer draws itself when the voice reaches its name. */
function direct(a: Obj, b: Obj, say: string, t: number): Obj {
  const tall = b.h_ > b.w;
  const from = stage(a.cast ?? [], tall);
  const to = stage(b.cast ?? [], tall);
  const spoken = say.toLowerCase();
  const move = ease(clamp(t / 0.5));
  const spots: Record<string, Stand> = {};
  let fresh = 0;
  for (const actor of b.cast ?? []) {
    const end = to[actor.id];
    const start = from[actor.id];
    if (start) spots[actor.id] = { x: mix(start.x, end.x, move), y: mix(start.y, end.y, move), size: mix(start.size, end.size, move), p: 1 };
    else {
      const at = actor.label ? spoken.indexOf(actor.label.toLowerCase()) : -1;
      const begin = at >= 0 ? (at / spoken.length) * 0.75 : 0.08 + fresh++ * 0.13;
      spots[actor.id] = { ...end, p: clamp((t - begin) / 0.3) };
    }
  }
  const ghosts = (a.cast ?? []).filter((actor) => !to[actor.id]);
  const left = 1 - clamp(t / 0.3);
  if (left > 0) for (const ghost of ghosts) spots[ghost.id] = { ...from[ghost.id], p: left };
  return { ...b, spots, ghosts: left > 0 ? ghosts : undefined };
}

/** The rectangle round the parts this sentence is about, in board units. */
function focusRect(o: Obj, parts: number[]) {
  const points: Array<[number, number, number, number]> = [];
  for (const i of parts) {
    if (o.kind === "scene") {
      const actor = o.cast?.[i];
      const spot = actor && stage(o.cast!, o.h_ > o.w)[actor.id];
      if (spot) points.push([spot.x, spot.y + 30, spot.size, spot.size + 90]);
    } else if (o.kind === "diagram") {
      for (const [x, y] of partSpot(o, i)) points.push([x, y, 200, 90]);
    } else if (o.kind === "layers" && o.shape !== "rings") {
      const step = o.w < 700 && o.values?.length ? 114 : 92;
      if (o.labels?.[i]) points.push([0, -o.h_ / 2 + 15 + i * step + 40, o.w, 90]);
    } else if (o.kind === "timeline" && o.w > o.h_ && o.labels?.[i]) {
      points.push([-o.w / 2 + 110 + (i * (o.w - 220)) / Math.max(1, o.labels.length - 1), 0, 260, 240]);
    }
  }
  if (!points.length) return null;
  const left = Math.min(...points.map(([x, , w]) => x - w / 2));
  const right = Math.max(...points.map(([x, , w]) => x + w / 2));
  const top = Math.min(...points.map(([, y, , h]) => y - h / 2));
  const bottom = Math.max(...points.map(([, y, , h]) => y + h / 2));
  return { x: o.cx + (left + right) / 2, y: o.cy + (top + bottom) / 2, w: right - left, h: bottom - top };
}

type View = { x: number; y: number; w: number; h: number };

/** Leans in to the part being spoken about, then pulls back to the whole picture. */
function zoomed(view: View, state: BoardState, t: number): View {
  const o = state.zoom && state.objects.find((x) => x.id === state.zoom!.id);
  const k = ease(clamp((t - 0.12) / 0.25)) - ease(clamp((t - 0.8) / 0.18));
  const rect = o && k > 0 ? focusRect(o, state.zoom!.parts) : null;
  if (!rect) return view;
  // Never closer than this, so the rest of the drawing stays in sight.
  const scale = Math.min(1, Math.max(0.8, (rect.w + 120) / view.w, (rect.h + 120) / view.h));
  const w = view.w * mix(1, scale, k);
  const h = view.h * mix(1, scale, k);
  const clampTo = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
  const cx = clampTo(mix(view.x + view.w / 2, rect.x, k), view.x + w / 2, view.x + view.w - w / 2);
  const cy = clampTo(mix(view.y + view.h / 2, rect.y, k), view.y + h / 2, view.y + view.h - h / 2);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Draws each newly revealed part when the sentence reaches its name. Null when the names are not spoken. */
function cues(o: Obj, before: Obj | undefined, say: string, t: number): number[] | null {
  const names = o.kind === "diagram" ? partNames(o.name) : o.kind === "compare" ? (o.left ?? []) : FIGURE_KINDS.includes(o.kind) ? (o.labels ?? []) : [];
  if (t >= 1 || !names.length) return null;
  const spoken = say.toLowerCase();
  const found = names.map((name, i) => {
    const words = [name, o.kind === "compare" ? (o.right?.[i] ?? "") : ""].map((n) => n.toLowerCase()).filter((n) => n.length > 2);
    // Match from the start of a word, so "ALU" is not found inside "value".
    const at = words.map((w) => spoken.search(new RegExp(`(?<![a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`))).filter((n) => n >= 0);
    return at.length ? (Math.min(...at) / spoken.length) * 0.85 : -1;
  });
  const already = before ? (before.show ?? names.length) : 0;
  const upto = o.show ?? names.length;
  if (found.filter((at, i) => at >= 0 && i >= already && i < upto).length < 2) return null;
  let last = 0;
  return names.map((_, i) => {
    if (i < already) return 1;
    if (i >= upto) return 0;
    last = found[i] >= 0 ? found[i] : last;
    return clamp((t - last) / 0.15);
  });
}

/** Point where a ray from the object's centre leaves its box. */
function edge(o: Obj, tx: number, ty: number): [number, number] {
  const dx = tx - o.cx;
  const dy = ty - o.cy;
  const k = Math.min((o.w / 2 + 12) / Math.abs(dx || 1e-6), (o.h_ / 2 + 12) / Math.abs(dy || 1e-6), 0.5);
  return [o.cx + dx * k, o.cy + dy * k];
}

export default function BoardCanvas({ prev, next, step, t, tall, fit, resting, sound }: {
  /** Chalk and duster noises follow the drawing. */
  sound?: boolean;
  /** Paused: the chalk is put down. */
  resting?: boolean;
  /** Zoom to the drawing itself, for a small box. */
  fit?: boolean; prev: BoardState; next: BoardState; step?: Step; t: number; tall: boolean }) {
  const filterId = useId().replace(/:/g, "");
  const move = ease(clamp(t / 0.6));

  /** When each op's drawing starts, as a fraction of the spoken sentence. */
  const starts = useMemo(() => {
    const map = new Map<string, number>();
    // Only ops that draw take a turn, so the first drawing starts with the first word.
    const drawing = step?.ops.filter((op) => op.op === "add" || op.op === "link" || op.op === "mark") ?? [];
    const spoken = step?.say.toLowerCase() ?? "";
    drawing.forEach((op, i) => {
      // Drawn when the voice reaches its name; in turn when the name is not spoken.
      const named = op.op === "add" && op.label ? spoken.indexOf(op.label.toLowerCase()) : -1;
      const at = named >= 0 ? (named / spoken.length) * 0.7 : (i / drawing.length) * 0.55;
      if (op.op === "add") map.set(op.id, at);
      if (op.op === "link") map.set(`${op.from}>${op.to}`, at);
      if (op.op === "mark") map.set("mark", at);
    });
    return map;
  }, [step]);
  const progress = (key: string) => clamp((t - (starts.get(key) ?? 0)) / 0.35);

  const objects = next.objects.map((o) => {
    const before = o.kind === "verdict" ? undefined : prev.objects.find((p) => p.id === o.id);
    const item = before ? { o: tween(before, o, move), p: 1 } : { o, p: progress(o.id) };
    if (o.kind === "scene" && step && t < 1) return { o: direct(before ?? { ...o, cast: [] }, item.o, step.say, t), p: before ? 1 : clamp(t / 0.1) };
    const cued = step && cues(o, before, step.say, t);
    return cued ? { o: { ...item.o, cued }, p: Math.max(item.p, progress(o.id)) } : item;
  });
  const find = (id: string) => objects.find((x) => x.o.id === id)?.o;
  // Erased drawings fade as the new one starts, so the board is never blank while the voice loads.
  const fade = 1 - clamp(t / 0.18);
  const leaving = fade > 0 ? prev.objects.filter((o) => o.kind !== "verdict" && !next.objects.some((n) => n.id === o.id)) : [];
  const svg = useRef<SVGSVGElement>(null);
  const [ratio, setRatio] = useState<number>();
  useLayoutEffect(() => {
    const root = svg.current;
    if (!root) return;
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setRatio(width / height);
    });
    watch.observe(root);
    return () => watch.disconnect();
  }, []);
  const from = camera(prev.objects.length ? prev : next, tall, ratio);
  const to = camera(next, tall, ratio);
  const framed = { x: mix(from.x, to.x, move), y: mix(from.y, to.y, move), w: mix(from.w, to.w, move), h: mix(from.h, to.h, move) };
  const only = fit ? next.objects[0] : undefined;
  const view = only ? { x: only.cx - only.w / 2 - 20, y: only.cy - only.h_ / 2 - 20, w: only.w + 40, h: only.h_ + 40 } : zoomed(framed, next, t);
  // A new chapter is wiped with the duster before the new drawing starts.
  const wiping = next.chapter !== prev.chapter && Boolean(prev.chapter) && leaving.length > 0;
  const wipe = clamp(t / 0.2);
  const duster = view.x - 70 + (view.w + 140) * wipe;
  const wipeId = `wipe${filterId}`;

  // A stick of chalk rides the tip of whatever is being drawn right now.
  const chalk = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const root = svg.current;
    const stick = chalk.current;
    if (!root || !stick) return;
    const put = (moving: boolean) => {
      stick.setAttribute("opacity", moving ? "1" : "0");
      if (sound !== undefined) scratch(sound && moving);
    };
    if (resting) return put(false);
    const path = root.querySelector<SVGPathElement>("path[data-drawing]");
    const pen = path ? null : root.querySelector<SVGGElement>("[data-pen]");
    const node: SVGGraphicsElement | null = path ?? pen;
    const toRoot = node?.getScreenCTM();
    const base = root.getScreenCTM();
    if (!node || !toRoot || !base) return put(false);
    const local = path ? path.getPointAtLength(path.getTotalLength() * Number(path.dataset.drawing)) : { x: 0, y: 0 };
    const point = new DOMPoint(local.x, local.y).matrixTransform(base.inverse().multiply(toRoot));
    stick.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(-38)`);
    put(true);
  });
  useEffect(() => () => void (sound !== undefined && scratch(false)), [sound !== undefined]);
  const dusting = Boolean(sound) && !resting && wiping && t > 0 && t < 0.2;
  useEffect(() => {
    if (dusting) dusterSound();
  }, [dusting]);

  return (
    <svg ref={svg} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} className="h-full w-full" role="img" aria-label={step?.say ?? "Chalkboard"}>
      <defs>
        <filter id={filterId} filterUnits="userSpaceOnUse" x={view.x} y={view.y} width={view.w} height={view.h}>
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        {next.links.map((link) => {
          const a = find(link.from);
          const b = find(link.to);
          if (!a || !b) return null;
          const fresh = !prev.links.some((l) => l.id === link.id);
          const p = fresh ? progress(link.id) : 1;
          if (p <= 0) return null;
          const two = next.links.some((l) => l.from === link.to && l.to === link.from);
          const [x1, y1] = edge(a, b.cx, b.cy);
          const [x2, y2] = edge(b, a.cx, a.cy);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const shift = two ? 18 : 0;
          const ox = (-(y2 - y1) / len) * shift;
          const oy = ((x2 - x1) / len) * shift;
          const others = objects.map((x) => x.o).filter((o) => o.id !== link.from && o.id !== link.to);
          const bow = bend(x1 + ox, y1 + oy, x2 + ox, y2 + oy, others);
          const nx = -(y2 - y1) / len;
          const ny = (x2 - x1) / len;
          // Control point of the curve (twice the bow, so the middle passes through it).
          const qx = (x1 + x2) / 2 + ox + nx * bow * 2;
          const qy = (y1 + y2) / 2 + oy + ny * bow * 2;
          const curve = `M${x1 + ox} ${y1 + oy} Q${qx} ${qy} ${x2 + ox} ${y2 + oy}`;
          const angle = Math.atan2(y2 + oy - qy, x2 + ox - qx);
          // Steep arrows get their label beside them; flat ones above.
          const steep = Math.abs(y2 - y1) > Math.abs(x2 - x1);
          const side = two && ox < 0 ? -1 : 1;
          const tip = (turn: number) => `${x2 + ox - 20 * Math.cos(angle + turn)} ${y2 + oy - 20 * Math.sin(angle + turn)}`;
          return (
            <g key={link.id}>
              {bow ? (
                <path d={curve} data-drawing={p < 1 ? p : undefined} pathLength={1} fill="none" stroke={MUTED} strokeWidth={3} strokeDasharray="1 1" strokeDashoffset={1 - p} />
              ) : (
                <Stroke shape={["line", x1 + ox, y1 + oy, x2 + ox, y2 + oy]} seed={seedOf(link.id)} p={p} color={MUTED} />
              )}
              {p === 1 && <path d={`M${tip(0.45)} L${x2 + ox} ${y2 + oy} L${tip(-0.45)}`} fill="none" stroke={MUTED} strokeWidth={3} />}
              {link.flow && p === 1 && (
                <path d={curve} fill="none" stroke={OCHRE} strokeWidth={6} strokeLinecap="round" strokeDasharray="4 34" className="board-flow" />
              )}
              {link.label && (
                <g opacity={p}>
                  <Text
                    x={(x1 + x2) / 2 + ox + nx * bow + (steep ? 14 * side : 0)}
                    y={(y1 + y2) / 2 + oy + ny * bow - (steep ? 0 : two && oy > 0 ? -28 : 24)}
                    anchor={steep ? (side > 0 ? "start" : "end") : "middle"}
                    size={26}
                    color={OCHRE}
                  >
                    {link.label}
                  </Text>
                </g>
              )}
            </g>
          );
        })}
        {wiping && (
          <clipPath id={wipeId}>
            <rect x={duster} y={view.y} width={view.w * 2} height={view.h} />
          </clipPath>
        )}
        <g clipPath={wiping ? `url(#${wipeId})` : undefined}>
          {leaving.map((o) => (
            <g key={`gone-${o.id}`} transform={`translate(${o.cx} ${o.cy})`} opacity={wiping ? 1 : fade}>
              <Shape_ o={o} p={1} t={1} before={o} />
            </g>
          ))}
        </g>
        {objects.map(({ o, p }) => (
          <g key={o.id} transform={`translate(${o.cx} ${o.cy})`} opacity={next.focus.length && !next.focus.includes(o.id) ? 0.35 : 1}>
            <Shape_ o={o} p={p} t={t} before={prev.objects.find((x) => x.id === o.id)} />
          </g>
        ))}
        {next.marks.map((id) => {
          const o = find(id);
          if (!o) return null;
          // Ellipses swallow big figures, so those get a box instead.
          const shape: Shape =
            o.h_ > 200 || o.w > 500
              ? ["rect", o.cx - o.w / 2 - 14, o.cy - o.h_ / 2 - 14, o.w + 28, o.h_ + 28]
              : ["ellipse", o.cx, o.cy, o.w * 1.25, o.h_ * 1.3];
          return <Stroke key={id} shape={shape} seed={seedOf(`m${id}`)} p={progress("mark")} color={OCHRE} width={4} />;
        })}
      </g>
      {wiping && wipe > 0 && wipe < 1 && (
        <g transform={`translate(${duster} ${view.y + view.h * (0.5 + 0.22 * Math.sin(wipe * 19))}) rotate(-8)`} aria-hidden="true">
          <rect x={-30} y={-70} width={60} height={140} rx={8} fill="#6b4a33" />
          <rect x={20} y={-70} width={18} height={140} rx={4} fill="#3a4147" />
        </g>
      )}
      <g ref={chalk} opacity="0" aria-hidden="true">
        <rect x={2} y={-7} width={54} height={14} rx={3} fill="#ebe8df" stroke="#c7c2b6" />
      </g>
    </svg>
  );
}
