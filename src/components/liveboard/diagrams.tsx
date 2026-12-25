/**
 * Labelled diagrams. Code owns the drawing and the name of every part, so the model can only
 * choose which diagram and which part to talk about. It cannot draw a wrong heart.
 */
import type { Obj } from "@/lib/liveboard/scene";
import type { DiagramName } from "@/lib/liveboard/types";
import { BOARD, CHALK, MUTED, OCHRE, Shade, Stroke, Text, clamp } from "./chalk";

const RED = "#e08a76";
const BLUE = "#8fb3d9";
const GREEN = "#9fc497";
const PINK = "#c3a9d6";

interface Part {
  name: string;
  /** The point the label points to. */
  at: [number, number];
  /** Where the label sits on a wide board. */
  to: [number, number];
  draw: (p: number, seed: number, color: string, shade: number) => React.ReactNode;
}

interface Art {
  parts: Part[];
  /** Lines that belong to no single part. */
  base?: (p: number, seed: number) => React.ReactNode;
}

const area = (d: string, tone: string) => (p: number, seed: number, color: string, shade: number) => (
  <>
    <path d={d} fill={BOARD} opacity={p} />
    <Shade shape={["path", d]} seed={seed} p={p} color={color === OCHRE ? OCHRE : tone} opacity={shade} />
    <Stroke shape={["path", d]} seed={seed} p={p} color={color === OCHRE ? OCHRE : tone} />
  </>
);

/** A blood vessel or nerve: a wide line with the board showing through the middle. */
const tube = (d: string, tone: string, width = 34) => (p: number, _seed: number, color: string) => (
  <g opacity={p} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={color === OCHRE ? OCHRE : tone} strokeWidth={width} />
    <path d={d} stroke={BOARD} strokeWidth={width - 8} />
    <path d={d} stroke={color === OCHRE ? OCHRE : tone} strokeWidth={width - 8} opacity={color === OCHRE ? 0.4 : 0.16} />
  </g>
);

const all = (...draws: Part["draw"][]): Part["draw"] => (p, seed, color, shade) => draws.map((draw, i) => <g key={i}>{draw(p, seed + i * 7, color, shade)}</g>);

const oval = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w} Z`;

const mitochondrion = (cx: number, cy: number): Part["draw"] =>
  all(area(oval(cx, cy, 46, 24), RED), (p, _s, color) => (
    <path d={`M${cx - 30} ${cy} q8 -18 16 0 t16 0 t16 0 t14 0`} fill="none" stroke={color === OCHRE ? OCHRE : RED} strokeWidth={3} opacity={p} />
  ));

const nucleus = (cx: number, cy: number, r: number): Part["draw"] => all(area(oval(cx, cy, r, r), PINK), area(oval(cx + r * 0.25, cy - r * 0.15, r * 0.3, r * 0.3), PINK));

/* The viewer's left is the person's right. Blue carries little oxygen, red carries a lot. */
const HEART: Art = {
  parts: [
    { name: "vena cava", at: [-112, -165], to: [-240, -185], draw: tube("M-112 -205 L-112 -80", BLUE) },
    { name: "right atrium", at: [-90, -45], to: [-240, -60], draw: area("M-8 -80 C-60 -128 -160 -112 -163 5 L5 0 Z", BLUE) },
    { name: "right ventricle", at: [-65, 75], to: [-240, 70], draw: area("M-163 5 C-158 90 -75 158 20 215 L5 0 Z", BLUE) },
    { name: "pulmonary artery", at: [-40, -150], to: [-240, -125], draw: tube("M-30 -55 L-42 -125 Q-48 -165 -5 -165 L40 -158", BLUE, 30) },
    { name: "pulmonary veins", at: [200, -55], to: [240, -90], draw: all(tube("M225 -58 L140 -52", RED, 22), tube("M225 -20 L150 -22", RED, 22)) },
    { name: "left atrium", at: [95, -40], to: [240, -15], draw: area("M5 -75 C65 -125 172 -105 168 8 L5 0 Z", RED) },
    { name: "left ventricle", at: [80, 85], to: [240, 75], draw: area("M5 0 L168 8 C162 85 105 160 20 215 Z", RED) },
    { name: "aorta", at: [75, -196], to: [240, -185], draw: tube("M25 -60 L18 -160 Q20 -205 75 -200 Q128 -195 122 -130", RED) },
  ],
};

const PLANT: Art = {
  parts: [
    { name: "cell wall", at: [-150, -196], to: [-260, -205], draw: area("M-215 -170 Q-215 -200 -185 -200 H185 Q215 -200 215 -170 V170 Q215 200 185 200 H-185 Q-215 200 -215 170 Z", GREEN) },
    { name: "cell membrane", at: [-196, -130], to: [-260, -135], draw: area("M-196 -160 Q-196 -180 -176 -180 H176 Q196 -180 196 -160 V160 Q196 180 176 180 H-176 Q-196 180 -196 160 Z", CHALK) },
    { name: "cytoplasm", at: [-165, 25], to: [-260, 20], draw: (p) => <g opacity={p} fill={MUTED}>{[[-165, 25], [-140, 55], [-170, 75], [-20, -150], [10, -135], [-45, 140], [150, -140], [170, 150]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={4} />)}</g> },
    { name: "nucleus", at: [-100, -85], to: [-260, -60], draw: nucleus(-100, -85, 52) },
    { name: "vacuole", at: [70, 0], to: [260, -20], draw: area("M-35 -55 C20 -110 150 -90 160 -15 C172 60 110 115 35 100 C-40 90 -80 0 -35 -55 Z", BLUE) },
    { name: "chloroplast", at: [-110, 120], to: [-260, 140], draw: all(...([[-110, 120], [40, 148], [120, -135]] as const).map(([x, y]) => all(area(oval(x, y, 44, 22), GREEN), (p: number) => <path d={`M${x - 24} ${y - 6} h48 M${x - 24} ${y + 6} h48`} stroke={GREEN} strokeWidth={3} opacity={p} />))) },
    { name: "mitochondrion", at: [-95, 30], to: [-260, 80], draw: mitochondrion(-105, 30) },
  ],
};

const ANIMAL_EDGE = "M-205 -30 C-220 -140 -100 -205 20 -190 C150 -200 230 -100 210 10 C225 130 110 205 -10 188 C-140 205 -225 110 -205 -30 Z";
const ANIMAL: Art = {
  parts: [
    { name: "cell membrane", at: [-190, -105], to: [-260, -160], draw: area(ANIMAL_EDGE, CHALK) },
    { name: "nucleus", at: [-30, -30], to: [-260, -40], draw: nucleus(-25, -25, 62) },
    { name: "endoplasmic reticulum", at: [65, -55], to: [260, -130], draw: (p, _s, color) => <g opacity={p} fill="none" stroke={color === OCHRE ? OCHRE : BLUE} strokeWidth={5} strokeLinecap="round"><path d="M45 -85 q40 30 20 70 t20 70" /><path d="M70 -100 q50 40 30 90 t25 75" /></g> },
    { name: "golgi body", at: [70, 115], to: [260, 140], draw: (p, _s, color) => <g opacity={p} fill="none" stroke={color === OCHRE ? OCHRE : GREEN} strokeWidth={9} strokeLinecap="round"><path d="M20 105 q50 -28 100 0" /><path d="M30 125 q40 -22 80 0" /><path d="M42 145 q28 -16 56 0" /></g> },
    { name: "mitochondrion", at: [-100, 100], to: [-260, 130], draw: all(mitochondrion(-100, 100), mitochondrion(140, -85)) },
    { name: "ribosomes", at: [-120, -110], to: [-260, -100], draw: (p, _s, color) => <g opacity={p} fill={color === OCHRE ? OCHRE : CHALK}>{[[-120, -110], [-100, -125], [-135, -90], [-90, -105], [-150, 20], [-135, 40], [150, 60], [165, 40]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={6} />)}</g> },
    { name: "cytoplasm", at: [150, 20], to: [260, 20], draw: () => null },
  ],
};

const CPU: Art = {
  base: (p, seed) => (
    <>
      <Stroke shape={["rect", -195, -195, 390, 390]} seed={seed + 90} p={p} width={4} />
      <g opacity={p} stroke={MUTED} strokeWidth={9} strokeLinecap="round">
        {[-140, -70, 0, 70, 140].map((v) => (
          <path key={v} d={`M${v} -200 v-20 M${v} 200 v20 M-200 ${v} h-20`} />
        ))}
      </g>
    </>
  ),
  parts: [
    { name: "control unit", at: [-90, -125], to: [-270, -130], draw: area(box(-170, -170, 160, 100), BLUE) },
    { name: "ALU", at: [90, -125], to: [270, -140], draw: area(box(10, -170, 160, 100), RED) },
    { name: "registers", at: [0, -5], to: [-270, -5], draw: all(...[0, 1, 2, 3].map((i) => area(box(-170 + i * 87, -40, 78, 70), GREEN))) },
    { name: "cache", at: [0, 115], to: [-270, 120], draw: area(box(-170, 65, 340, 100), PINK) },
    { name: "bus to memory", at: [245, 5], to: [270, 90], draw: tube("M218 5 H262", OCHRE, 40) },
  ],
};

const NEURON: Art = {
  parts: [
    { name: "dendrites", at: [-235, -75], to: [-260, -175], draw: tube("M-170 0 L-225 -65 L-265 -75 M-225 -65 L-235 -110 M-170 0 L-250 0 L-280 -25 M-250 0 L-278 30 M-170 0 L-220 70 L-265 85 M-220 70 L-215 115", CHALK, 14) },
    { name: "cell body", at: [-165, 45], to: [-150, 165], draw: area("M-220 0 Q-185 -25 -170 -62 Q-145 -30 -100 -18 Q-95 0 -100 18 Q-145 30 -170 62 Q-185 25 -220 0 Z", OCHRE) },
    { name: "nucleus", at: [-155, 0], to: [-60, -165], draw: nucleus(-155, 0, 24) },
    { name: "axon", at: [-70, 0], to: [-30, 165], draw: tube("M-102 0 H200", CHALK, 20) },
    { name: "myelin sheath", at: [70, -28], to: [100, -165], draw: all(...[-45, 40, 125].map((x) => area(oval(x + 25, 0, 36, 28), BLUE))) },
    { name: "axon terminals", at: [265, 45], to: [200, 165], draw: all(tube("M200 0 L255 -55 M200 0 L270 0 M200 0 L255 55", CHALK, 12), ...([[260, -62], [280, 0], [260, 62]] as const).map(([x, y]) => area(oval(x, y, 13, 13), RED))) },
  ],
};

const ART: Record<DiagramName, Art> = { heart: HEART, plant_cell: PLANT, animal_cell: ANIMAL, cpu: CPU, neuron: NEURON };

export const partNames = (name?: DiagramName): string[] => (name ? ART[name].parts.map((part) => part.name) : []);

export default function Diagram({ o, p, seed }: { o: Obj; p: number; seed: number }) {
  if (!o.name) return null;
  const { parts, base } = ART[o.name];
  const tall = o.h_ > o.w;
  const shown = (i: number) => o.cued?.[i] ?? Math.min(p, clamp((o.show ?? parts.length) - i));
  const picked = o.highlight ?? [];
  // On a phone the drawing sits on top at most 500 units wide, with the list under it.
  const scale = tall ? 0.88 : 1;
  const lift = tall ? -o.h_ / 2 + 215 : 0;
  return (
    <>
      <g transform={`translate(0 ${lift}) scale(${scale})`}>
        {base?.(p, seed)}
        {parts.map((part, i) => {
          const hot = picked.includes(i);
          // The whole drawing is there from the start, faintly; parts light up as they are named.
          const q = shown(i);
          return (
            <g key={part.name} opacity={picked.length && !hot ? 0.55 : 1}>
              <g opacity={0.22 * p * (1 - q)}>{part.draw(1, seed + i, CHALK, 0.1)}</g>
              {q > 0 && part.draw(q, seed + i, hot ? OCHRE : CHALK, hot ? 0.6 : 0.3)}
            </g>
          );
        })}
        {parts.map((part, i) => {
          const q = shown(i);
          if (q <= 0) return null;
          const color = picked.includes(i) ? OCHRE : CHALK;
          const [x, y] = part.at;
          const [tx, ty] = part.to;
          const anchor = tx < -150 && Math.abs(ty) < 160 ? "end" : tx > 150 && Math.abs(ty) < 160 ? "start" : "middle";
          const bend = o.name === "heart" || o.name === "cpu" || Math.abs(tx) >= 260;
          const side = bend ? (tx < 0 ? "end" : "start") : anchor;
          return (
            <g key={part.name} opacity={q}>
              {tall ? (
                <>
                  <circle cx={x} cy={y} r={20} fill={BOARD} stroke={color} strokeWidth={3} />
                  <Text x={x} y={y} size={28} color={color}>{i + 1}</Text>
                </>
              ) : (
                <>
                  <path d={`M${x} ${y} L${side === "end" ? tx + 10 : side === "start" ? tx - 10 : tx} ${side === "middle" ? ty + (ty < 0 ? 22 : -22) : ty}`} stroke={color} strokeWidth={2} opacity={0.7} />
                  <circle cx={x} cy={y} r={6} fill={color} />
                  <Text x={tx} y={ty} size={36} color={color} anchor={side}>{part.name}</Text>
                </>
              )}
            </g>
          );
        })}
      </g>
      {tall &&
        parts.map((part, i) => {
          const q = shown(i);
          const rows = Math.ceil(parts.length / 2);
          return (
            <g key={part.name} opacity={q}>
              <Text x={i < rows ? -255 : 15} y={lift + 260 + (i % rows) * 58} size={31} anchor="start" color={picked.includes(i) ? OCHRE : CHALK}>{`${i + 1}. ${part.name}`}</Text>
            </g>
          );
        })}
    </>
  );
}
