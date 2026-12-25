import { useId } from "react";
import rough from "roughjs";

export const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const CHALK = "#f2efe6";
export const OCHRE = "#e5ad54";
export const MUTED = "#98a0a6";
export const BOARD = "#1c2023";

const gen = rough.generator();
const cache = new Map<string, string[]>();

export function seedOf(text: string): number {
  let n = 7;
  for (let i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) % 100000;
  return n + 1;
}

export type Shape =
  | ["rect", number, number, number, number]
  | ["ellipse", number, number, number, number]
  | ["line", number, number, number, number]
  | ["poly", [number, number][]]
  | ["path", string];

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
          : shape[0] === "poly"
            ? gen.polygon(shape[1], o)
            : gen.path(shape[1], o);
  // One path per stroke, so sides are drawn one after another instead of all at once.
  const out = gen.toPaths(d).flatMap((p) => p.d.split(/(?=M)/).filter((part) => part.trim()));
  if (cache.size > 3000) cache.clear();
  cache.set(key, out);
  return out;
}

export function Stroke({ shape, seed, p, color = CHALK, width = 3 }: { shape: Shape; seed: number; p: number; color?: string; width?: number }) {
  if (p <= 0) return null;
  return (
    <>
      {paths(shape, seed).map((d, i, all) => {
        // rough.js goes over every side twice. Both passes are drawn together, so the chalk never jumps back.
        const q = p >= 1 ? 1 : clamp(p * Math.ceil(all.length / 2) - Math.floor(i / 2));
        if (q <= 0) return null;
        return (
          <path key={i} d={d} data-drawing={q < 1 && i % 2 === 0 ? q : undefined} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={q < 1 ? "1 1" : undefined} strokeDashoffset={q < 1 ? 1 - q : undefined} />
        );
      })}
    </>
  );
}

const hatch = new Map<string, string[]>();

/** Side-of-the-chalk shading: loose hatching inside a shape. */
export function Shade({ shape, seed, p, color = CHALK, opacity = 0.2 }: { shape: Shape; seed: number; p: number; color?: string; opacity?: number }) {
  if (p <= 0 || shape[0] === "line") return null;
  const key = `${seed}:${JSON.stringify(shape)}`;
  let paths = hatch.get(key);
  if (!paths) {
    const o = { seed, roughness: 1, stroke: "none", fill: "#000", fillStyle: "hachure", hachureGap: 9, hachureAngle: -48 };
    const d =
      shape[0] === "rect"
        ? gen.rectangle(shape[1], shape[2], shape[3], shape[4], o)
        : shape[0] === "ellipse"
          ? gen.ellipse(shape[1], shape[2], shape[3], shape[4], o)
          : shape[0] === "poly"
            ? gen.polygon(shape[1], o)
            : gen.path(shape[1], o);
    paths = gen.toPaths(d).filter((part) => part.stroke !== "none").map((part) => part.d);
    if (hatch.size > 1500) hatch.clear();
    hatch.set(key, paths);
  }
  return (
    <g opacity={opacity * clamp(p)} aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      ))}
    </g>
  );
}

export function Text({ x, y, children, size = 34, color = CHALK, anchor = "middle" }: { x: number; y: number; children: React.ReactNode; size?: number; color?: string; anchor?: "middle" | "start" | "end" }) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} textAnchor={anchor} dominantBaseline="middle" className="font-chalk" stroke={BOARD} strokeWidth={6} paintOrder="stroke">
      {children}
    </text>
  );
}

/** Reveals words left to right, as a hand would write them. */
export function Written({ p, width, height, children }: { p: number; width: number; height: number; children: React.ReactNode }) {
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
