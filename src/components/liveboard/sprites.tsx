/** Hand-drawn things for picture scenes and icons. Each fits a box from -50 to 50. */
import { useContext } from "react";
import type { Art, SpriteName, Photo } from "@/lib/liveboard/types";
import { ArtContext, PhotoContext } from "./art";
import { BOARD, CHALK, OCHRE, Shade, Stroke, Text, clamp } from "./chalk";

const RED = "#e08a76";
const BLUE = "#8fb3d9";
const GREEN = "#9fc497";
const PINK = "#c3a9d6";
const GREY = "#b9bfc4";

const o = (cx: number, cy: number, r: number, ry = r) => `M${cx - r} ${cy} a${r} ${ry} 0 1 0 ${r * 2} 0 a${r} ${ry} 0 1 0 ${-r * 2} 0 Z`;
const r = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w} Z`;
const l = (...p: number[]) => p.reduce((d, v, i) => d + (i % 2 ? ` ${v}` : `${i ? " L" : "M"}${v}`), "");

interface Sprite {
  tone: string;
  /** Closed shapes that get chalk shading. */
  body?: string[];
  /** Detail lines. */
  lines?: string[];
}

const spikes = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const p = (d: number) => [Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)];
  return `${l(...p(28), ...p(44))} ${o(...(p(47) as [number, number]), 4)}`;
});

const person = (x: number, s: number) => [o(x, -26 * s, 13 * s), `M${x - 24 * s} ${44 * s} V${14 * s} Q${x - 24 * s} ${-8 * s} ${x} ${-8 * s} Q${x + 24 * s} ${-8 * s} ${x + 24 * s} ${14 * s} V${44 * s} Z`];

const cog = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8;
  const d = i % 4 < 2 ? 42 : 31;
  return `${i ? "L" : "M"}${Math.round(Math.cos(a) * d)} ${Math.round(Math.sin(a) * d)}`;
}).join(" ") + " Z";

export const SPRITES: Record<SpriteName, Sprite> = {
  person: { tone: CHALK, body: person(0, 1) },
  people: { tone: CHALK, body: [...person(-24, 0.75), ...person(24, 0.75)] },
  virus: { tone: RED, body: [o(0, 0, 28)], lines: [...spikes, o(-8, -6, 5), o(10, 8, 7)] },
  bacteria: { tone: GREEN, body: ["M-22 -20 H18 Q40 -20 40 0 Q40 20 18 20 H-22 Q-44 20 -44 0 Q-44 -20 -22 -20 Z"], lines: ["M-26 0 q7 -10 14 0 t14 0 t14 0", "M-26 -20 l-5 -13 M0 -20 v-14 M24 -20 l6 -13 M-26 20 l-5 13 M0 20 v14 M24 20 l6 13", "M40 0 q10 -10 4 -16 q-4 -8 6 -14"] },
  antibody: { tone: BLUE, lines: ["M0 46 V4 L-30 -38 M0 4 L30 -38", "M-12 46 V8 L-42 -32 M12 46 V8 L42 -32"] },
  cell: { tone: PINK, body: ["M-42 -6 C-46 -34 -18 -46 6 -42 C34 -44 50 -20 44 4 C50 30 22 48 -2 42 C-30 48 -48 22 -42 -6 Z", o(-6, -4, 15)], lines: [o(20, 18, 4), o(22, -18, 3), o(-22, 22, 3)] },
  syringe: { tone: BLUE, body: [r(-24, -12, 46, 24)], lines: ["M22 0 H48", "M-24 0 H-40 M-40 -14 V14", "M-12 -12 v10 M0 -12 v10 M12 -12 v10", "M22 -18 V18"] },
  pill: { tone: OCHRE, body: ["M-24 -16 H24 A16 16 0 0 1 24 16 H-24 A16 16 0 0 1 -24 -16 Z"], lines: ["M0 -16 V16"] },
  shield: { tone: BLUE, body: ["M0 -46 L38 -32 V4 Q34 32 0 46 Q-34 32 -38 4 V-32 Z"], lines: [l(-16, 0, -4, 14, 18, -14)] },
  lungs: { tone: PINK, body: ["M-8 -18 C-30 -30 -46 6 -44 32 C-40 46 -12 42 -8 30 Z", "M8 -18 C30 -30 46 6 44 32 C40 46 12 42 8 30 Z"], lines: ["M0 -46 V-18 L-8 -8 M0 -18 L8 -8"] },
  heart: { tone: RED, body: ["M0 42 C-60 6 -46 -40 -20 -38 C-8 -38 0 -28 0 -18 C0 -28 8 -38 20 -38 C46 -40 60 6 0 42 Z"] },
  brain: { tone: PINK, body: ["M-6 -34 C-24 -48 -46 -28 -38 -10 C-52 6 -36 30 -20 26 C-16 42 4 40 6 28 C26 38 46 22 38 6 C52 -10 36 -36 20 -30 C14 -46 -2 -46 -6 -34 Z"], lines: ["M-6 -34 Q4 -14 -10 -4 Q4 8 6 28", "M-38 -10 q14 -4 20 6", "M38 6 q-14 -6 -22 2"] },
  house: { tone: OCHRE, body: [r(-32, -6, 64, 48), l(-44, -4, 0, -42, 44, -4) + " Z"], lines: [r(-9, 14, 18, 28), r(-25, 4, 13, 13), r(12, 4, 13, 13)] },
  school: { tone: OCHRE, body: [r(-40, -10, 80, 50), l(-24, -10, 0, -32, 24, -10) + " Z"], lines: [l(0, -32, 0, -46, 16, -40, 0, -36), r(-8, 16, 16, 24), r(-32, 2, 14, 12), r(18, 2, 14, 12)] },
  shop: { tone: OCHRE, body: [r(-36, -10, 72, 52), l(-42, -10, -34, -34, 34, -34, 42, -10) + " Z"], lines: ["M-42 -10 q10 12 21 0 q10 12 21 0 q11 12 21 0 q11 12 21 0", r(-26, 10, 20, 32), r(6, 10, 22, 16)] },
  bank: { tone: CHALK, body: [l(-44, -18, 0, -44, 44, -18) + " Z", r(-44, 30, 88, 12)], lines: ["M-30 -12 V26 M-10 -12 V26 M10 -12 V26 M30 -12 V26"] },
  factory: { tone: GREY, body: [l(-44, 42, -44, -6, -20, 8, -20, -6, 4, 8, 4, -6, 28, 8, 28, -38, 42, -38, 44, 42) + " Z"], lines: [r(-32, 22, 12, 12), r(-6, 22, 12, 12), r(18, 22, 12, 12), "M34 -44 q-8 -6 0 -10 q6 -4 14 0"] },
  coin: { tone: OCHRE, body: [o(0, 0, 34)], lines: [o(0, 0, 24), "M-9 -12 H11 M-9 -3 H11 M-4 -12 C12 -12 10 6 -8 5 L9 17"] },
  moneybag: { tone: OCHRE, body: ["M-12 -20 C-40 -2 -48 42 -18 44 H18 C48 42 40 -2 12 -20 Z"], lines: [l(-12, -20, -20, -40, -4, -32, 0, -44, 6, -32, 20, -40, 12, -20), "M-14 -20 H14", "M-7 0 H9 M-7 9 H9 M-3 0 C10 0 9 17 -6 16 L7 28"] },
  tree: { tone: GREEN, body: ["M-10 8 C-44 14 -46 -22 -24 -26 C-24 -50 20 -52 24 -28 C48 -24 44 12 12 8 Z"], lines: ["M-6 8 L-8 44 M6 8 L8 44 M-20 44 H20"] },
  plant: { tone: GREEN, body: ["M0 0 C-10 -30 -40 -30 -44 -14 C-32 2 -12 8 0 0 Z", "M0 -12 C8 -46 38 -46 44 -32 C34 -10 12 -4 0 -12 Z"], lines: ["M0 24 V-14", r(-22, 24, 44, 8), "M-18 32 L-12 46 H12 L18 32"] },
  sun: { tone: OCHRE, body: [o(0, 0, 22)], lines: ["M0 -32 V-48 M0 32 V48 M-32 0 H-48 M32 0 H48", "M-23 -23 L-34 -34 M23 -23 L34 -34 M-23 23 L-34 34 M23 23 L34 34"] },
  cloud: { tone: BLUE, body: ["M-28 24 C-52 24 -52 -10 -26 -8 C-26 -36 18 -40 22 -14 C50 -20 56 24 28 24 Z"] },
  drop: { tone: BLUE, body: ["M0 -44 C14 -18 30 0 30 16 A30 28 0 0 1 -30 16 C-30 0 -14 -18 0 -44 Z"] },
  fire: { tone: RED, body: ["M0 44 C-36 40 -36 4 -16 -12 C-16 4 -6 6 -6 6 C-12 -20 4 -36 12 -46 C10 -22 38 -10 32 18 C30 36 16 44 0 44 Z"], lines: ["M0 44 C-14 36 -10 22 4 10 C4 24 20 26 0 44"] },
  wind: { tone: BLUE, lines: ["M-44 -16 H12 C34 -16 30 -44 12 -36", "M-44 2 H30 C52 2 48 30 30 22", "M-34 20 H2 C18 20 16 42 2 36"] },
  bolt: { tone: OCHRE, body: [l(8, -46, -24, 6, -2, 6, -10, 46, 26, -8, 2, -8) + " Z"] },
  car: { tone: BLUE, body: ["M-46 16 V0 L-28 -2 L-14 -22 H18 L30 -2 L46 2 V16 Z"], lines: [o(-24, 20, 11), o(24, 20, 11), "M-18 -4 L-10 -16 H2 V-4 Z M8 -16 H15 L23 -4 H8 Z"] },
  truck: { tone: OCHRE, body: [r(-46, -24, 56, 42), l(10, -8, 32, -8, 46, 6, 46, 18, 10, 18) + " Z"], lines: [o(-28, 24, 10), o(28, 24, 10), r(17, -3, 13, 10)] },
  ship: { tone: CHALK, body: ["M-46 8 H46 L30 32 H-30 Z", r(-20, -14, 40, 22), r(-6, -34, 14, 20)], lines: [r(-14, -8, 8, 8), r(6, -8, 8, 8), "M1 -40 q8 -6 16 -2", "M-46 42 q11 -8 23 0 t23 0 t23 0 t23 0"] },
  tank: { tone: BLUE, body: ["M-34 -26 Q0 -48 34 -26 V30 H-34 Z"], lines: ["M-34 -26 H34", "M-34 4 q11 -8 17 0 t17 0 t17 0 t17 0", "M-24 30 L-30 46 M24 30 L30 46"] },
  filter: { tone: OCHRE, body: ["M-40 -36 H40 L12 2 V38 L-12 30 V2 Z"], lines: ["M-28 -24 h56", o(-10, -12, 2), o(8, -14, 2), o(0, -4, 2), "M0 36 v10"] },
  plane: { tone: CHALK, body: ["M46 0 Q40 -10 24 -8 H8 L-14 -38 H-24 L-14 -8 H-30 L-40 -20 H-46 L-42 0 L-46 20 H-40 L-30 8 H-14 L-24 38 H-14 L8 8 H24 Q40 10 46 0 Z"] },
  rocket: { tone: CHALK, body: ["M0 -46 C20 -30 20 0 14 24 H-14 C-20 0 -20 -30 0 -46 Z", "M-14 6 L-30 30 L-13 24 Z", "M14 6 L30 30 L13 24 Z"], lines: [o(0, -12, 8), "M-8 28 L-4 46 L0 32 L4 46 L8 28"] },
  satellite: { tone: BLUE, body: [r(-12, -12, 24, 24), r(-46, -10, 28, 20), r(18, -10, 28, 20)], lines: ["M-18 0 H-12 M12 0 H18", "M0 12 V24 M-12 34 Q0 16 12 34"] },
  tower: { tone: GREY, lines: [l(-22, 46, 0, -18, 22, 46), "M-15 28 H15 M-8 8 H8", o(0, -24, 5), "M-16 -38 q-9 14 0 28 M16 -38 q9 14 0 28 M-28 -46 q-15 22 0 44 M28 -46 q15 22 0 44"] },
  phone: { tone: CHALK, body: ["M-22 -40 Q-22 -46 -16 -46 H16 Q22 -46 22 -40 V40 Q22 46 16 46 H-16 Q-22 46 -22 40 Z"], lines: [r(-16, -36, 32, 66), "M-5 38 H5"] },
  laptop: { tone: CHALK, body: [r(-32, -30, 64, 44)], lines: [l(-32, 14, -46, 32, 46, 32, 32, 14), "M-10 26 H10"] },
  server: { tone: BLUE, body: [r(-30, -44, 60, 26), r(-30, -13, 60, 26), r(-30, 18, 60, 26)], lines: [o(-18, -31, 3), o(-18, 0, 3), o(-18, 31, 3), "M0 -31 H20 M0 0 H20 M0 31 H20"] },
  router: { tone: BLUE, body: [r(-40, 4, 80, 30)], lines: ["M-24 4 L-30 -36 M24 4 L30 -36", o(-22, 19, 3), o(-8, 19, 3), o(6, 19, 3)] },
  database: { tone: BLUE, body: ["M-32 -32 V32 C-32 48 32 48 32 32 V-32 C32 -48 -32 -48 -32 -32 Z"], lines: ["M-32 -32 C-32 -16 32 -16 32 -32", "M-32 -10 C-32 6 32 6 32 -10", "M-32 12 C-32 28 32 28 32 12"] },
  robot: { tone: GREY, body: [r(-30, -26, 60, 46), r(-22, 24, 44, 22)], lines: [o(-13, -8, 7), o(13, -8, 7), "M-12 9 H12", "M0 -26 V-40", o(0, -44, 4), "M-30 -6 h-10 M30 -6 h10"] },
  lock: { tone: OCHRE, body: [r(-28, -4, 56, 46)], lines: ["M-18 -4 V-20 C-18 -48 18 -48 18 -20 V-4", o(0, 14, 7), "M0 21 V30"] },
  key: { tone: OCHRE, body: [o(-24, 0, 20)], lines: [o(-28, 0, 7), "M-4 0 H46 M32 0 V16 M44 0 V12"] },
  mail: { tone: CHALK, body: [r(-44, -28, 88, 56)], lines: [l(-44, -28, 0, 6, 44, -28)] },
  package: { tone: OCHRE, body: [l(0, -44, 40, -22, 40, 22, 0, 44, -40, 22, -40, -22) + " Z"], lines: [l(-40, -22, 0, 0, 40, -22), "M0 0 V44", l(-20, -33, 20, -11)] },
  book: { tone: CHALK, body: ["M0 -28 C-14 -42 -36 -40 -46 -34 V32 C-30 26 -12 28 0 38 Z", "M0 -28 C14 -42 36 -40 46 -34 V32 C30 26 12 28 0 38 Z"], lines: ["M-36 -18 q14 -4 26 4 M-36 -2 q14 -4 26 4 M10 -14 q12 -8 26 -4 M10 2 q12 -8 26 -4"] },
  bulb: { tone: OCHRE, body: ["M-12 18 C-12 6 -30 -2 -30 -18 C-30 -34 -16 -46 0 -46 C16 -46 30 -34 30 -18 C30 -2 12 6 12 18 Z"], lines: ["M-12 26 H12 M-10 34 H10 M-5 42 H5", "M-10 -10 L0 2 L10 -10 M0 2 V18"] },
  gear: { tone: GREY, body: [cog], lines: [o(0, 0, 12)] },
  battery: { tone: GREEN, body: [r(-40, -22, 72, 44)], lines: [r(32, -9, 10, 18), "M-28 -10 V10 M-14 -10 V10 M0 -10 V10"] },
  magnet: { tone: RED, body: ["M-34 -40 H-14 V4 C-14 22 14 22 14 4 V-40 H34 V6 C34 54 -34 54 -34 6 Z"], lines: ["M-34 -24 H-14 M14 -24 H34"] },
  atom: { tone: BLUE, body: [o(0, 0, 10)], lines: ["M46 0 A46 17 0 1 1 -46 0 A46 17 0 1 1 46 0", "M23 40 A46 17 60 1 1 -23 -40 A46 17 60 1 1 23 40", "M-23 40 A46 17 120 1 1 23 -40 A46 17 120 1 1 -23 40"] },
  globe: { tone: BLUE, body: [o(0, 0, 42)], lines: [o(0, 0, 18, 42), "M-42 0 H42 M-36 -22 H36 M-36 22 H36"] },
  apple: { tone: RED, body: ["M0 -20 C-18 -34 -44 -20 -40 8 C-36 36 -16 48 0 38 C16 48 36 36 40 8 C44 -20 18 -34 0 -20 Z"], lines: ["M0 -20 Q0 -36 10 -44", "M4 -32 q14 -12 24 -4 q-12 12 -24 4"] },
  clock: { tone: CHALK, body: [o(0, 0, 42)], lines: ["M0 -28 V0 L20 12", "M0 -42 v7 M0 42 v-7 M-42 0 h7 M42 0 h-7"] },
  "black hole": { tone: OCHRE, lines: [o(0, 0, 17), o(0, 0, 27), "M0 -36 C24 -36 40 -18 36 6", "M0 36 C-24 36 -40 18 -36 -6"] },
  balance: { tone: OCHRE, body: ["M-46 8 H-14 Q-30 30 -46 8 Z", "M14 8 H46 Q30 30 14 8 Z"], lines: ["M0 -38 V38 M-20 42 H20 M-30 -28 H30", "M-30 -28 L-46 8 M-30 -28 L-14 8 M30 -28 L14 8 M30 -28 L46 8"] },
  cpu: { tone: GREEN, body: [r(-28, -28, 56, 56)], lines: [r(-13, -13, 26, 26), "M-14 -28 V-44 M0 -28 V-44 M14 -28 V-44 M-14 28 V44 M0 28 V44 M14 28 V44", "M-28 -14 H-44 M-28 0 H-44 M-28 14 H-44 M28 -14 H44 M28 0 H44 M28 14 H44"] },
};

/** Colours too dark for a blackboard are lifted toward white. */
function chalky(hex: string): string {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  if (!/^#[0-9a-f]{6}$/i.test(full)) return CHALK;
  const rgb = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16));
  const light = (rgb[0] * 0.3 + rgb[1] * 0.6 + rgb[2] * 0.1) / 255;
  const lift = Math.max(0, 0.6 - light);
  return `rgb(${rgb.map((v) => Math.round(v + (255 - v) * lift)).join(",")})`;
}

/** A looked-up drawing: outlines are traced one after another, then the colour is rubbed in. */
function Traced({ art, x, y, size, p, seed }: { art: Art; x: number; y: number; size: number; p: number; seed: number }) {
  // The drawings leave a margin inside their 72-unit square.
  const k = size / 60;
  const lines = art.filter((part) => part.line);
  const drawn = clamp(p / 0.85);
  const colour = clamp((p - 0.5) / 0.5);
  const solid = (hex: string) => /^#(000|000000)$/i.test(hex);
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) translate(-36 -36)`} data-seed={seed}>
      {art.map((part, i) =>
        part.fill ? (
          <path key={i} d={part.d} transform={part.at} fill={solid(part.fill) ? CHALK : chalky(part.fill)} opacity={colour * (solid(part.fill) ? 0.9 : /^#(fff|ffffff)$/i.test(part.fill) ? 0.12 : 0.38)} />
        ) : null,
      )}
      {lines.map((part, i) => {
        const q = p >= 1 ? 1 : clamp(drawn * lines.length - i);
        if (q <= 0) return null;
        return (
          <path key={i} d={part.d} transform={part.at} data-drawing={q < 1 ? q : undefined} pathLength={1} fill="none" stroke={part.line === "#000" || part.line === "#000000" ? CHALK : chalky(part.line!)} strokeWidth={3.4 / k} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={q < 1 ? "1 1" : undefined} strokeDashoffset={q < 1 ? 1 - q : undefined} />
        );
      })}
    </g>
  );
}

/** No drawing for this noun, so it is written down. */
function Card({ name, x, y, size, p, seed }: { name: string; x: number; y: number; size: number; p: number; seed: number }) {
  const word = name.replace(/-/g, " ");
  return (
    <g>
      <Stroke shape={["rect", x - size / 2, y - size * 0.3, size, size * 0.6]} seed={seed} p={p} />
      <g opacity={p}>
        <Text x={x} y={y} size={Math.min(size * 0.26, (size * 1.6) / Math.max(1, word.length))}>{word}</Text>
      </g>
    </g>
  );
}

/** A small photo print taped to the slate. */
export function Print({ photo, x, y, w, h, p, tilt = 0 }: { photo: Photo; x: number; y: number; w: number; h: number; p: number; tilt?: number }) {
  const edge = Math.max(4, w * 0.03);
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} opacity={Math.min(1, p * 1.5)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#e9e4d6" />
      <image href={photo.src} x={-w / 2 + edge} y={-h / 2 + edge} width={w - edge * 2} height={h - edge * 2} preserveAspectRatio="xMidYMid meet" style={{ filter: "saturate(0.85)" }} />
      <rect x={-w * 0.14} y={-h / 2 - edge * 1.2} width={w * 0.28} height={edge * 2.4} fill="#cfc6a8" opacity={0.75} />
    </g>
  );
}

/** `size` is the width in board units. Strokes keep the same weight at any size. */
export function Doodle({ name, x, y, size, p, seed, color, photo }: { name: string; x: number; y: number; size: number; p: number; seed: number; color?: string; photo?: string }) {
  const shot = useContext(PhotoContext)[photo ?? ""];
  const art = useContext(ArtContext)[name];
  const sprite = SPRITES[name as SpriteName] as Sprite | undefined;
  if (shot) return <Print photo={shot} x={x} y={y} w={size * 1.45} h={size * 1.02} p={p} tilt={(seed % 5) - 2} />;
  if (!sprite) return art ? <Traced art={art} x={x} y={y} size={size} p={p} seed={seed} /> : <Card name={name} x={x} y={y} size={size} p={p} seed={seed} />;
  const k = size / 100;
  const tone = color ?? sprite.tone;
  const parts = [...(sprite.body ?? []), ...(sprite.lines ?? [])];
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {sprite.body?.map((d, i) => (
        <g key={i}>
          <path d={d} fill={BOARD} opacity={p} />
          <Shade shape={["path", d]} seed={seed + i} p={p} color={tone} opacity={0.34} />
        </g>
      ))}
      {parts.map((d, i) => (
        <Stroke key={i} shape={["path", d]} seed={seed + i * 3} p={Math.min(1, Math.max(0, p * (1 + parts.length * 0.15) - i * 0.15))} color={tone} width={3.4 / k} />
      ))}
    </g>
  );
}
