import { useId, useLayoutEffect, useMemo, useRef } from "react";
import {
  Atom, BookOpen, Brain, Car, Cloud, Coins, Cpu, Database, Droplet, Factory, Flame, Globe, Heart, Key, Landmark, Laptop,
  Leaf, Lock, Mail, Package, Plane, Router, Server, Smartphone, Sun, User, Wind, Zap,
} from "lucide-react";
import rough from "roughjs";
import ChalkMath from "@/components/board/ChalkMath";
import { safeEvalMath } from "@/lib/math/safeEval";
import { bend, camera, cellWidth, wrap, type BoardState, type Obj } from "@/lib/liveboard/scene";
import type { IconName, Step } from "@/lib/liveboard/types";

const ICON: Record<IconName, typeof Sun> = {
  phone: Smartphone, laptop: Laptop, router: Router, server: Server, cloud: Cloud, database: Database, globe: Globe,
  user: User, lock: Lock, key: Key, mail: Mail, package: Package, sun: Sun, leaf: Leaf, droplet: Droplet, flame: Flame,
  wind: Wind, atom: Atom, zap: Zap, cpu: Cpu, bank: Landmark, coins: Coins, book: BookOpen, brain: Brain, heart: Heart,
  factory: Factory, car: Car, plane: Plane,
};

const CHALK = "#f2efe6";
const OCHRE = "#e5ad54";
const MUTED = "#98a0a6";

const gen = rough.generator();
const cache = new Map<string, string[]>();

function seedOf(text: string): number {
  let n = 7;
  for (let i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) % 100000;
  return n + 1;
}

type Shape =
  | ["rect", number, number, number, number]
  | ["ellipse", number, number, number, number]
  | ["line", number, number, number, number]
  | ["poly", [number, number][]];

/** A fixed seed per object keeps strokes from shimmering between frames. */
function paths(shape: Shape, seed: number): string[] {
  const key = `${seed}:${JSON.stringify(shape)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const o = { seed, roughness: 0.9, bowing: 0.8 };
  const d =
    shape[0] === "rect"
      ? gen.rectangle(shape[1], shape[2], shape[3], shape[4], o)
      : shape[0] === "ellipse"
        ? gen.ellipse(shape[1], shape[2], shape[3], shape[4], o)
        : shape[0] === "line"
          ? gen.line(shape[1], shape[2], shape[3], shape[4], o)
          : gen.polygon(shape[1], o);
  // One path per stroke, so sides are drawn one after another instead of all at once.
  const out = gen.toPaths(d).flatMap((p) => p.d.split(/(?=M)/).filter((part) => part.trim()));
  if (cache.size > 3000) cache.clear();
  cache.set(key, out);
  return out;
}

function Stroke({ shape, seed, p, color = CHALK, width = 3 }: { shape: Shape; seed: number; p: number; color?: string; width?: number }) {
  if (p <= 0) return null;
  return (
    <>
      {paths(shape, seed).map((d, i, all) => {
        const q = p >= 1 ? 1 : clamp(p * all.length - i);
        if (q <= 0) return null;
        return (
          <path key={i} d={d} data-drawing={q < 1 ? q : undefined} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={q < 1 ? "1 1" : undefined} strokeDashoffset={q < 1 ? 1 - q : undefined} />
        );
      })}
    </>
  );
}

function Text({ x, y, children, size = 34, color = CHALK, anchor = "middle" }: { x: number; y: number; children: React.ReactNode; size?: number; color?: string; anchor?: "middle" | "start" | "end" }) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} textAnchor={anchor} dominantBaseline="middle" className="font-chalk" stroke="#181c1f" strokeWidth={6} paintOrder="stroke">
      {children}
    </text>
  );
}

/** Reveals words left to right, as a hand would write them. */
function Written({ p, width, height, children }: { p: number; width: number; height: number; children: React.ReactNode }) {
  const id = useId().replace(/:/g, "");
  if (p >= 1) return <>{children}</>;
  return (
    <>
      <clipPath id={id}>
        <rect x={-width / 2} y={-height / 2} width={width * p} height={height} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
      {p > 0 && <g data-pen={p} transform={`translate(${-width / 2 + width * p} ${Math.sin(p * 40) * 12})`} />}
    </>
  );
}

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
  const samples = Array.from({ length: 81 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 80;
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
          <line x1={sx(a - reach)} y1={sy(ya - m * reach)} x2={sx(a + reach)} y2={sy(ya + m * reach)} stroke={OCHRE} strokeWidth={4} />
          {Math.abs(h) > (x1 - x0) * 0.01 && <circle cx={sx(a + h)} cy={sy(f(a + h))} r={9} fill={CHALK} />}
          <Text x={0} y={-H / 2 - 34} color={OCHRE} size={38}>{`slope = ${fmt(m)}`}</Text>
        </>
      );
    }
    probe = (
      <g clipPath={undefined}>
        {line}
        <circle cx={sx(a)} cy={sy(ya)} r={10} fill={OCHRE} />
        <Text x={sx(a)} y={sy(ya) + 30} size={28}>{`x = ${fmt(a)}`}</Text>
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
      <Text x={A / 2} y={-18} size={28}>{`a = ${fmt(a)}`}</Text>
      <Text x={10} y={-B / 2} size={28} anchor="start">{`b = ${fmt(b)}`}</Text>
      {o.squares && (
        <>
          <Stroke shape={["rect", 0, 0, A, A]} seed={seed + 1} p={p} color={OCHRE} />
          <Stroke shape={["rect", -B, -B, B, B]} seed={seed + 2} p={p} color={OCHRE} />
          <Stroke shape={["poly", [[A, 0], [A + B, -A], [B, -B - A], [0, -B]]]} seed={seed + 3} p={p} color={CHALK} />
          <g opacity={p}>
            <Text x={A / 2} y={A / 2} color={OCHRE}>{fmt(a * a)}</Text>
            <Text x={-B / 2} y={-B / 2} color={OCHRE}>{fmt(b * b)}</Text>
            <Text x={(A + B) / 2} y={-(A + B) / 2}>{fmt(c2)}</Text>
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
  const left = -(values.length * step - 8) / 2;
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
        const x = left + i * step;
        const hot = o.highlight?.includes(i);
        return (
          <g key={i} opacity={o.dim?.includes(i) ? (before?.includes(i) ? 0.3 : 1 - 0.7 * clamp((t - 0.6) / 0.3)) : 1}>
            {hot && <rect x={x} y={-55} width={cell} height={74} fill={OCHRE} opacity={0.18 * p} />}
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
        <g key={names.join()} transform={`translate(${left + at.get(slot)! * step + cell / 2} 52)`} opacity={p}>
          <Text x={0} y={0} color={OCHRE} size={38}>{`↑ ${names.join(" ")}`}</Text>
        </g>
      ))}
      {o.label && <Text x={0} y={-105} size={30}>{o.label}</Text>}
    </>
  );
}

function Bars({ o, p, seed }: { o: Obj; p: number; seed: number }) {
  const values = (o.values ?? []).map((v) => Number(v) || 0);
  const max = Math.max(1e-9, ...values.map(Math.abs));
  const left = -(values.length * 110) / 2;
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
                <rect x={x} y={110 - h} width={74} height={h} fill={hot ? OCHRE : CHALK} opacity={(hot ? 0.3 : 0.1) * p} />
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
        <div style={{ color: CHALK, fontSize: 36, height: "100%", display: "grid", placeItems: "center" }}>
          <ChalkMath latex={o.latex ?? o.label ?? ""} />
        </div>
      </foreignObject>
    );
  }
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
      {o.kind === "box" && <Stroke shape={["rect", -o.w / 2, -o.h_ / 2, o.w, o.h_]} seed={seed} p={p} />}
      {o.kind === "circle" && <Stroke shape={["ellipse", 0, 0, o.w, o.h_]} seed={seed} p={p} />}
      {Icon && <Icon x={-30} y={y0 - 92} width={60} height={60} color={OCHRE} strokeWidth={1.6} opacity={p} aria-hidden="true" />}
      <Written p={p} width={o.w} height={o.h_}>
        {lines.map((line, i) => (
          <Text key={i} x={0} y={y0 + i * 38} size={o.kind === "note" ? 36 : 34} color={o.kind === "note" ? OCHRE : CHALK}>{line}</Text>
        ))}
        {o.sub && <Text x={0} y={y0 + lines.length * 38} size={25} color={MUTED}>{o.sub}</Text>}
      </Written>
    </>
  );
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Everything numeric glides from the previous board to the next one. */
function tween(a: Obj, b: Obj, t: number): Obj {
  const out: Obj = { ...b };
  for (const key of ["cx", "cy", "x", "h", "xMin", "xMax", "a", "b"] as const) {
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

/** Point where a ray from the object's centre leaves its box. */
function edge(o: Obj, tx: number, ty: number): [number, number] {
  const dx = tx - o.cx;
  const dy = ty - o.cy;
  const k = Math.min((o.w / 2 + 12) / Math.abs(dx || 1e-6), (o.h_ / 2 + 12) / Math.abs(dy || 1e-6), 0.5);
  return [o.cx + dx * k, o.cy + dy * k];
}

export default function BoardCanvas({ prev, next, step, t }: { prev: BoardState; next: BoardState; step?: Step; t: number }) {
  const filterId = useId().replace(/:/g, "");
  const move = ease(clamp(t / 0.6));

  /** When each op's drawing starts, as a fraction of the spoken sentence. */
  const starts = useMemo(() => {
    const map = new Map<string, number>();
    const n = Math.max(1, step?.ops.length ?? 1);
    step?.ops.forEach((op, i) => {
      const at = (i / n) * 0.55;
      if (op.op === "add") map.set(op.id, at);
      if (op.op === "link") map.set(`${op.from}>${op.to}`, at);
      if (op.op === "mark") map.set("mark", at);
    });
    return map;
  }, [step]);
  const progress = (key: string) => clamp((t - (starts.get(key) ?? 0)) / 0.35);

  const objects = next.objects.map((o) => {
    const before = o.kind === "verdict" ? undefined : prev.objects.find((p) => p.id === o.id);
    return before ? { o: tween(before, o, move), p: 1 } : { o, p: progress(o.id) };
  });
  const find = (id: string) => objects.find((x) => x.o.id === id)?.o;
  const from = camera(prev.objects.length ? prev : next);
  const to = camera(next);
  const view = { x: mix(from.x, to.x, move), y: mix(from.y, to.y, move), w: mix(from.w, to.w, move), h: mix(from.h, to.h, move) };

  // A stick of chalk rides the tip of whatever is being drawn right now.
  const svg = useRef<SVGSVGElement>(null);
  const chalk = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const root = svg.current;
    const stick = chalk.current;
    if (!root || !stick) return;
    const path = root.querySelector<SVGPathElement>("path[data-drawing]");
    const pen = path ? null : root.querySelector<SVGGElement>("[data-pen]");
    const node: SVGGraphicsElement | null = path ?? pen;
    const toRoot = node?.getScreenCTM();
    const base = root.getScreenCTM();
    if (!node || !toRoot || !base) return stick.setAttribute("opacity", "0");
    const local = path ? path.getPointAtLength(path.getTotalLength() * Number(path.dataset.drawing)) : { x: 0, y: 0 };
    const point = new DOMPoint(local.x, local.y).matrixTransform(base.inverse().multiply(toRoot));
    stick.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(-38)`);
    stick.setAttribute("opacity", "1");
  });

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
                    y={(y1 + y2) / 2 + oy + ny * bow - (steep ? 0 : 24)}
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
      <g ref={chalk} opacity="0" aria-hidden="true">
        <rect x={2} y={-7} width={54} height={14} rx={3} fill="#ebe8df" stroke="#c7c2b6" />
      </g>
    </svg>
  );
}
