/** Story figures. `show` is how many parts are revealed; it glides, so each part draws itself in. */
import { useContext } from "react";
import type { Kind, Obj } from "@/lib/liveboard/scene";
import { BOARD, CHALK, MUTED, OCHRE, Shade, Stroke, Text, Written, clamp } from "./chalk";
import Diagram from "./diagrams";
import Scene from "./sceneFigure";
import { Doodle, Print, SPRITES } from "./sprites";
import { ArtContext, PhotoContext } from "./art";

export const FIGURE_KINDS: Kind[] = ["photo", "timeline", "compare", "cycle", "tree", "flow", "wave", "layers", "pie", "numberline", "diagram", "scene"];

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  o: Obj;
  p: number;
  seed: number;
}

/** Progress of part i: already revealed parts are 1, the next one is drawing. */
const part = (o: Obj, i: number, count: number, p: number) => o.cued?.[i] ?? Math.min(p, clamp((o.show ?? count) - i));

const hot = (o: Obj, i: number) => (o.highlight?.includes(i) ? OCHRE : CHALK);

function Lines({ x, y, text, size, color, max = 14 }: { x: number; y: number; text: string; size: number; color?: string; max?: number }) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return (
    <>
      {lines.map((line, i) => (
        <Text key={i} x={x} y={y + (i - (lines.length - 1) / 2) * size * 0.95} size={size} color={color}>{line}</Text>
      ))}
    </>
  );
}

/** An item's photo, unless an earlier item already shows it. */
const photoOf = (o: Obj, i: number) => (o.wiki?.indexOf(o.wiki[i] ?? "") === i ? o.wiki[i] : undefined);

/** The drawing or photo for each item. An item with neither keeps just its name. */
function usePics(o: Obj, count: number): Array<string | undefined> {
  const art = useContext(ArtContext);
  const photos = useContext(PhotoContext);
  return Array.from({ length: count }, (_, i) => {
    const pic = o.pics?.[i];
    if (pic && (art[pic] || pic in SPRITES)) return pic;
    // No drawing: the photo, once it is here, still needs its place.
    return photos[photoOf(o, i) ?? ""] ? "photo" : undefined;
  });
}

function Timeline({ o, p, seed }: Props) {
  const names = o.labels ?? [];
  const pics = usePics(o, names.length);
  const pictured = pics.some(Boolean);
  if (o.h_ > o.w) {
    const top = -o.h_ / 2 + 95;
    const step = names.length > 1 ? (o.h_ - 190) / (names.length - 1) : 0;
    const upto = Math.max(0, Math.min(names.length - 1, (o.show ?? names.length) - 1));
    return (
      <>
        <Stroke shape={["line", -90, -o.h_ / 2 + 20, -90, o.h_ / 2 - 20]} seed={seed} p={p} color={MUTED} />
        <line x1={-90} y1={top} x2={-90} y2={top + step * upto} stroke={OCHRE} strokeWidth={6} strokeLinecap="round" opacity={p} />
        {names.map((name, i) => {
          const q = part(o, i, names.length, p);
          const y = top + i * step;
          return (
            <g key={i}>
              <Stroke shape={["ellipse", -90, y, 30, 30]} seed={seed + i + 1} p={q} color={hot(o, i)} />
              <g opacity={q}>
                <Text x={-180} y={y} size={38} color={OCHRE}>{o.values?.[i] ?? ""}</Text>
                <Lines x={pictured ? 45 : 90} y={y} text={name} size={pictured ? 34 : 38} color={hot(o, i)} max={pictured ? 12 : 15} />
              </g>
              {pics[i] && <Doodle name={pics[i]} photo={photoOf(o, i)} x={215} y={y} size={90} p={q} seed={seed + i * 7} />}
            </g>
          );
        })}
      </>
    );
  }
  const left = -o.w / 2 + 110;
  const gap = names.length > 1 ? (o.w - 220) / (names.length - 1) : 0;
  const reach = Math.max(0, Math.min(names.length - 1, (o.show ?? names.length) - 1));
  return (
    <>
      <Stroke shape={["line", -o.w / 2 + 20, 0, o.w / 2 - 20, 0]} seed={seed} p={p} color={MUTED} />
      <line x1={left} y1={0} x2={left + gap * reach} y2={0} stroke={OCHRE} strokeWidth={6} strokeLinecap="round" opacity={p} />
      {names.map((name, i) => {
        const q = part(o, i, names.length, p);
        const x = left + i * gap;
        const up = i % 2 === 0;
        return (
          <g key={i}>
            <Stroke shape={["ellipse", x, 0, 30, 30]} seed={seed + i + 1} p={q} color={hot(o, i)} />
            <Stroke shape={["line", x, up ? -18 : 18, x, up ? -55 : 55]} seed={seed + i + 30} p={q} color={MUTED} width={2} />
            <g opacity={q}>
              <Text x={x} y={up ? 46 : -46} size={38} color={OCHRE}>{o.values?.[i] ?? ""}</Text>
              <Lines x={x} y={up ? -92 : 92} text={name} size={36} color={hot(o, i)} />
            </g>
            {/* The picture sits across the line from its name. */}
            {pics[i] && <Doodle name={pics[i]} photo={photoOf(o, i)} x={x} y={up ? 130 : -130} size={110} p={q} seed={seed + i * 7} />}
          </g>
        );
      })}
    </>
  );
}

function Compare({ o, p, seed }: Props) {
  const columns = [o.left ?? [], o.right ?? []];
  const rows = Math.max(columns[0].length, columns[1].length);
  const top = -o.h_ / 2;
  const narrow = o.w < 700;
  const gap = narrow ? 130 : 82;
  return (
    <>
      <Stroke shape={["line", 0, top + 10, 0, o.h_ / 2 - 10]} seed={seed} p={p} color={MUTED} />
      <Stroke shape={["line", -o.w / 2 + 20, top + 70, o.w / 2 - 20, top + 70]} seed={seed + 1} p={p} color={MUTED} />
      {columns.map((items, side) => (
        <g key={side} transform={`translate(${(side ? 1 : -1) * (o.w / 4)} 0)`}>
          <g opacity={p}>
            <Lines x={0} y={top + (narrow ? 28 : 34)} text={o.labels?.[side] ?? ""} size={narrow ? 40 : 50} color={side ? OCHRE : CHALK} max={narrow ? 13 : 24} />
          </g>
          {items.map((item, row) => {
            // One point at a time, both sides together.
            const q = part(o, row, rows, p);
            return q <= 0 ? null : (
              <g key={row} transform={`translate(0 ${top + 70 + gap * 0.5 + 18 + row * gap})`}>
                <Written p={q} width={o.w / 2} height={gap + 10}>
                  <Lines x={0} y={0} text={item} size={narrow ? 36 : 38} max={narrow ? 15 : 24} />
                </Written>
              </g>
            );
          })}
        </g>
      ))}
    </>
  );
}

function Cycle({ o, p, seed }: Props) {
  const names = o.labels ?? [];
  const n = Math.max(1, names.length);
  const rx = o.w < 700 ? 200 : 300;
  const ry = o.w < 700 ? 260 : 190;
  const at = (i: number) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [Math.cos(angle) * rx, Math.sin(angle) * ry, angle] as const;
  };
  const complete = (o.show ?? n) >= n && p >= 1;
  return (
    <>
      {complete && !still() && (
        <circle className="orbit" r={11} fill={OCHRE}>
          <animateMotion dur="7s" repeatCount="indefinite" path={`M0 ${-ry} A${rx} ${ry} 0 1 1 -0.1 ${-ry} Z`} />
        </circle>
      )}
      {names.map((name, i) => {
        const q = part(o, i, n, p);
        const [x, y, a0] = at(i);
        const step = (2 * Math.PI) / n;
        const a = a0 + step * 0.3;
        const b = a0 + step * 0.7;
        const from = `${Math.cos(a) * rx} ${Math.sin(a) * ry}`;
        const tx = Math.cos(b) * rx;
        const ty = Math.sin(b) * ry;
        const heading = Math.atan2(ry * Math.cos(b), -rx * Math.sin(b));
        const tip = (turn: number) => `${tx - 18 * Math.cos(heading + turn)} ${ty - 18 * Math.sin(heading + turn)}`;
        return (
          <g key={i}>
            {q > 0 && <ellipse cx={x} cy={y} rx={95} ry={50} fill={BOARD} />}
            <Shade shape={["ellipse", x, y, 180, 92]} seed={seed + i} p={q} color={hot(o, i)} opacity={0.1} />
            <Stroke shape={["ellipse", x, y, 190, 100]} seed={seed + i} p={q} color={hot(o, i)} />
            <g opacity={q}>
              <Lines x={x} y={y} text={name} size={36} color={hot(o, i)} />
            </g>
            <g opacity={i === n - 1 ? (complete ? 1 : 0) : part(o, i + 1, n, p)}>
              <path d={`M${from} A${rx} ${ry} 0 0 1 ${tx} ${ty} M${tip(0.5)} L${tx} ${ty} L${tip(-0.5)}`} fill="none" stroke={MUTED} strokeWidth={3} />
            </g>
          </g>
        );
      })}
      {o.label && <Lines x={0} y={0} text={o.label} size={40} color={OCHRE} />}
    </>
  );
}

function Tree({ o, p, seed }: Props) {
  const names = o.labels ?? [];
  const parents = (o.values ?? []).map(Number);
  const pics = usePics(o, names.length);
  const pictured = pics.some(Boolean);
  // A pictured node is taller: the drawing sits above its name.
  const half = pictured ? 82 : 42;
  const depth = names.map((_, i) => {
    let d = 0;
    for (let j = parents[i]; j >= 0 && j < i && d < 4; j = parents[j]) d++;
    return d;
  });
  const levels = Math.max(0, ...depth) + 1;
  const grid = o.h_ > o.w && levels === 2 && depth.filter((d) => d === 0).length === 1 && names.length > 4;
  const leaves = names.map((_, k) => k).filter((k) => depth[k] === 1);
  const pos = names.map((_, i) => {
    if (grid) {
      const rows = Math.ceil(leaves.length / 2) + 1;
      const slot = leaves.indexOf(i);
      const y = (row: number) => -o.h_ / 2 + (row + 0.5) * (o.h_ / rows);
      return slot < 0 ? ([0, y(0)] as const) : ([slot % 2 ? 136 : -136, y(Math.floor(slot / 2) + 1)] as const);
    }
    const row = names.map((_, k) => k).filter((k) => depth[k] === depth[i]);
    // Children sit in the order of their parents, so branches do not cross.
    row.sort((a, b) => (parents[a] ?? -1) - (parents[b] ?? -1) || a - b);
    const x = ((row.indexOf(i) + 0.5) / row.length - 0.5) * o.w;
    const y = -o.h_ / 2 + half + 18 + depth[i] * ((o.h_ - half * 2 - 36) / Math.max(1, levels - 1));
    return [x, y] as const;
  });
  return (
    <>
      {names.map((name, i) => {
        const q = part(o, i, names.length, p);
        const [x, y] = pos[i];
        const from = parents[i] >= 0 && parents[i] < i ? pos[parents[i]] : null;
        const narrow = o.h_ > 500;
        const w = narrow ? 176 : Math.min(250, Math.max(130, name.length * 18 + 30));
        // Under a picture there is room for two lines, so a long name gets longer lines and smaller letters.
        const base = narrow ? 30 : 36;
        const per = pics[i] ? Math.max(narrow ? 11 : 15, Math.ceil(name.length / 2) + 3) : narrow ? 11 : 15;
        const letters = pics[i] ? Math.min(base, (w - 12) / (per * 0.45)) : base;
        return (
          <g key={i}>
            {from && <Stroke shape={grid ? ["poly", [[0, from[1] + half], [0, y], [x - Math.sign(x) * (w / 2), y], [0, y]]] : ["line", from[0], from[1] + half, x, y - half - 2]} seed={seed + i + 40} p={q} color={MUTED} />}
            <Shade shape={["rect", x - w / 2 + 3, y - half + 3, w - 6, half * 2 - 6]} seed={seed + i} p={q} color={hot(o, i)} opacity={0.1} />
            <Stroke shape={["rect", x - w / 2, y - half, w, half * 2]} seed={seed + i} p={q} color={hot(o, i)} />
            <g opacity={q}>
              {pics[i] && <Doodle name={pics[i]} photo={photoOf(o, i)} x={x} y={y - 30} size={80} p={q} seed={seed + i * 7} />}
              <Lines x={x} y={pics[i] ? y + 49 : y} text={name} size={letters} color={hot(o, i)} max={per} />
            </g>
          </g>
        );
      })}
    </>
  );
}

/** Dots travelling between stations: packets, blood, current, supply chains. */
function Flow({ o, p, seed }: Props) {
  const names = o.labels ?? [];
  const pics = usePics(o, names.length);
  if (o.h_ > o.w) {
    const step = o.h_ / Math.max(1, names.length);
    return (
      <>
        {names.map((name, i) => {
          const q = part(o, i, names.length, p);
          const y = -o.h_ / 2 + step * (i + 0.5);
          const lane = i < names.length - 1 && part(o, i + 1, names.length, p) >= 1;
          return (
            <g key={i}>
              <Shade shape={["ellipse", 0, y, pics[i] ? 300 : 260, 120]} seed={seed + i} p={q} color={hot(o, i)} opacity={0.1} />
              <Stroke shape={["ellipse", 0, y, pics[i] ? 310 : 270, 130]} seed={seed + i} p={q} color={hot(o, i)} />
              {pics[i] && <Doodle name={pics[i]} photo={photoOf(o, i)} x={-80} y={y} size={88} p={q} seed={seed + i * 7} />}
              <g opacity={q}>
                <Lines x={pics[i] ? 45 : 0} y={y} text={name} size={pics[i] ? 34 : 40} color={hot(o, i)} max={pics[i] ? 9 : 14} />
              </g>
              {lane && still() && <path d={`M0 ${y + 70} V${y + step - 70} m-16 -18 l16 18 l16 -18`} fill="none" stroke={MUTED} strokeWidth={3} strokeLinecap="round" />}
              {lane && !still() &&
                Array.from({ length: 5 }, (_, k) => (
                  <circle key={k} r={8} cx={((k % 3) - 1) * 16} fill={OCHRE}>
                    <animate attributeName="cy" from={y + 66} to={y + step - 66} dur="2s" begin={`${-k * 0.4}s`} repeatCount="indefinite" />
                  </circle>
                ))}
            </g>
          );
        })}
        {o.label && <Text x={180} y={0} size={34} color={OCHRE}>{o.label}</Text>}
      </>
    );
  }
  const left = -o.w / 2 + 110;
  const gap = names.length > 1 ? (o.w - 220) / (names.length - 1) : 0;
  return (
    <>
      {names.map((name, i) => {
        const q = part(o, i, names.length, p);
        const x = left + i * gap;
        const lane = i < names.length - 1 && part(o, i + 1, names.length, p) >= 1;
        return (
          <g key={i}>
            <Shade shape={["ellipse", x, 0, 170, pics[i] ? 180 : 120]} seed={seed + i} p={q} color={hot(o, i)} opacity={0.1} />
            <Stroke shape={["ellipse", x, 0, 180, pics[i] ? 196 : 130]} seed={seed + i} p={q} color={hot(o, i)} />
            {pics[i] && <Doodle name={pics[i]} photo={photoOf(o, i)} x={x} y={-30} size={86} p={q} seed={seed + i * 7} />}
            <g opacity={q}>
              <Lines x={x} y={pics[i] ? 48 : 0} text={name} size={pics[i] ? 32 : 38} color={hot(o, i)} max={11} />
            </g>
            {lane && (
              <>
                <Stroke shape={["line", x + 96, -30, x + gap - 96, -30]} seed={seed + i + 20} p={1} color={MUTED} width={2} />
                <Stroke shape={["line", x + 96, 30, x + gap - 96, 30]} seed={seed + i + 25} p={1} color={MUTED} width={2} />
                {still() && <path d={`M${x + 110} 0 H${x + gap - 110} m-18 -16 l18 16 l-18 16`} fill="none" stroke={MUTED} strokeWidth={3} strokeLinecap="round" />}
                {!still() &&
                  Array.from({ length: 6 }, (_, k) => (
                    <circle key={k} r={8} cy={((k % 3) - 1) * 14} fill={OCHRE}>
                      <animate attributeName="cx" from={x + 96} to={x + gap - 96} dur="2.4s" begin={`${-k * 0.4}s`} repeatCount="indefinite" />
                    </circle>
                  ))}
              </>
            )}
          </g>
        );
      })}
      {o.label && <Text x={0} y={pics.some(Boolean) ? 140 : 110} size={38} color={OCHRE}>{o.label}</Text>}
    </>
  );
}

/** One large photo with its name. Until it arrives, or if there is none, the drawing stands in. */
function PhotoFigure({ o, p, seed }: Props) {
  const photos = useContext(PhotoContext);
  // The first title with a picture, as a later one may be the only one that loaded.
  const title = o.wiki?.find((t) => photos[t]) ?? o.wiki?.[0] ?? "";
  const shot = photos[title];
  const name = o.label ?? title;
  return (
    <>
      {shot ? (
        // Never quite still: a slow lean in and out while the teacher talks.
        <g className="board-breathe">
          <Print photo={shot} x={0} y={-35} w={Math.min(o.w - 60, 520)} h={o.h_ - 130} p={p} tilt={-1} />
        </g>
      ) : (
        o.pics?.[0] && <Doodle name={o.pics[0]} x={0} y={-35} size={280} p={p} seed={seed} />
      )}
      <g opacity={p}>
        <Lines x={0} y={o.h_ / 2 - 30} text={name} size={44} color={OCHRE} max={24} />
      </g>
    </>
  );
}

/** A running wave. a = height 0..1, b = how many waves fit; changing them glides. */
function Wave({ o, p, seed }: Props) {
  const amp = Math.min(1, Math.max(0.1, o.a ?? 0.6)) * (o.h_ / 2 - 90);
  const count = Math.min(10, Math.max(1, o.b ?? 3));
  // Room on the right for the height bracket, so a narrow screen does not cut it off.
  const half = o.w / 2 - 30;
  const length = (half * 2) / count;
  const points: string[] = [];
  for (let x = -half - length; x <= half + 1; x += 6) {
    points.push(`${points.length ? "L" : "M"}${x.toFixed(1)} ${(-Math.sin(((x + half) / length) * 2 * Math.PI) * amp).toFixed(1)}`);
  }
  const clip = `wave${seed}`;
  return (
    <>
      <Stroke shape={["line", -half, 0, half, 0]} seed={seed} p={p} color={MUTED} width={2} />
      <clipPath id={clip}>
        <rect x={-half} y={-o.h_ / 2} width={half * 2 * p} height={o.h_} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={points.join(" ")} fill="none" stroke={CHALK} strokeWidth={5}>
          {!still() && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${length} 0`} dur="2s" repeatCount="indefinite" />}
        </path>
      </g>
      {/* The two things a wave can change: how long one is, and how tall. */}
      <g opacity={p}>
        <path d={`M${-half} ${amp + 26} v20 m0 -10 h${length} m0 -10 v20`} fill="none" stroke={OCHRE} strokeWidth={3} strokeLinecap="round" />
        <Text x={-half + length / 2} y={amp + 68} size={30} color={OCHRE}>1 wave</Text>
        <path d={`M${half + 6} ${-amp} h20 m-10 0 V0 m-10 0 h20`} fill="none" stroke={OCHRE} strokeWidth={3} strokeLinecap="round" />
        <Text x={half + 26} y={-amp - 30} size={30} color={OCHRE} anchor="end">height</Text>
      </g>
      {o.label && <Text x={0} y={-o.h_ / 2 + 14} size={38}>{o.label}</Text>}
    </>
  );
}

/** Chalk colours for parts that must be told apart. */
const TONES = ["#e5ad54", "#8fb3d9", "#9fc497", "#e08a76", "#c3a9d6", "#f2efe6"];

/** Things that sit inside one another or on top of one another: the internet stack, the Earth. */
function Layers({ o, p, seed }: Props) {
  const names = o.labels ?? [];
  const n = Math.max(1, names.length);
  const narrow = o.w < 700;
  if (o.shape === "rings") {
    const R = 220;
    const cx = narrow ? 0 : -o.w / 2 + R + 20;
    const cy = narrow ? -o.h_ / 2 + R + 10 : 0;
    const radius = (i: number) => R * (1 - i / n);
    return (
      <>
        {names.map((name, i) => {
          const q = part(o, i, n, p);
          if (q <= 0) return null;
          const r = radius(i);
          const tone = TONES[i % TONES.length];
          // A point in the middle of this ring's band, on the upper right.
          const mid = i === n - 1 ? 0 : (r + radius(i + 1)) / 2;
          const px = cx + mid * 0.8;
          const py = cy - mid * 0.6;
          const ly = -o.h_ / 2 + 60 + i * ((o.h_ - 120) / Math.max(1, n - 1));
          const col = narrow ? (i % 2 ? 30 : -230) : cx + R + 90;
          const row = narrow ? cy + R + 50 + Math.floor(i / 2) * 56 : ly;
          return (
            <g key={i} opacity={o.highlight?.length && !o.highlight.includes(i) ? 0.45 : 1}>
              <circle cx={cx} cy={cy} r={r} fill={BOARD} opacity={q} />
              <Shade shape={["ellipse", cx, cy, r * 2 - 6, r * 2 - 6]} seed={seed + i} p={q} color={tone} opacity={0.45} />
              <Stroke shape={["ellipse", cx, cy, r * 2, r * 2]} seed={seed + i} p={q} color={tone} width={4} />
              <g opacity={q}>
                {narrow ? (
                  <>
                    <Text x={px} y={py} size={30}>{i + 1}</Text>
                    <Text x={col} y={row} size={32} color={tone} anchor="start">{`${i + 1}. ${name}`}</Text>
                  </>
                ) : (
                  <>
                    <path d={`M${px} ${py} L${col - 14} ${row}`} stroke={MUTED} strokeWidth={2} />
                    <circle cx={px} cy={py} r={6} fill={CHALK} />
                    <Text x={col} y={row} size={40} color={tone} anchor="start">{name}</Text>
                  </>
                )}
              </g>
            </g>
          );
        })}
      </>
    );
  }
  const notes = (o.values ?? []).map(String);
  const beside = !narrow && notes.length > 0;
  const w = narrow ? 500 : beside ? 520 : 640;
  const x = beside ? -o.w / 2 + 10 : -w / 2;
  const deep = narrow && notes.length > 0;
  const step = deep ? 114 : 92;
  const h = step - 14;
  return (
    <>
      {names.map((name, i) => {
        const q = part(o, i, n, p);
        const y = -o.h_ / 2 + 15 + i * step;
        const tone = TONES[i % TONES.length];
        const hotRow = o.highlight?.includes(i);
        return (
          <g key={i} opacity={o.highlight?.length && !hotRow ? 0.45 : 1}>
            <Shade shape={["rect", x, y, w, h]} seed={seed + i} p={q} color={tone} opacity={hotRow ? 0.6 : 0.3} />
            <Stroke shape={["rect", x, y, w, h]} seed={seed + i} p={q} color={tone} />
            <g opacity={q}>
              <Text x={x + w / 2} y={y + (narrow && notes[i] ? 34 : h / 2 + 1)} size={42}>{name}</Text>
              {notes[i] && (narrow ? <Text x={x + w / 2} y={y + 76} size={30} color={CHALK}>{notes[i]}</Text> : <Text x={x + w + 30} y={y + 40} size={32} color={MUTED} anchor="start">{notes[i]}</Text>)}
            </g>
          </g>
        );
      })}
    </>
  );
}

/** Shares of a whole. With `a` of `b` it is a fraction: b equal slices, a of them shaded. */
function Pie({ o, p, seed }: Props) {
  const parts = Math.round(o.b ?? 0);
  const fraction = !o.values?.length && parts >= 2 && parts <= 24;
  const values = fraction ? Array.from({ length: parts }, () => 1) : (o.values ?? []).map((v) => Math.max(0, Number(v) || 0));
  const total = values.reduce((sum, v) => sum + v, 0) || 1;
  const taken = Math.max(0, Math.min(parts, Math.round(o.a ?? 0)));
  const narrow = o.w < 700;
  const R = 200;
  const cx = narrow ? 0 : -o.w / 2 + R + 30;
  const cy = narrow ? -o.h_ / 2 + R + 10 : 0;
  let start = 0;
  return (
    <>
      {values.map((v, i) => {
        const a0 = -Math.PI / 2 + (start / total) * 2 * Math.PI;
        start += v;
        const a1 = -Math.PI / 2 + (start / total) * 2 * Math.PI - (v === total ? 0.001 : 0);
        const q = fraction ? p : part(o, i, values.length, p);
        const on = fraction ? i < taken : true;
        const tone = fraction ? (on ? OCHRE : CHALK) : TONES[i % TONES.length];
        const d = `M${cx} ${cy} L${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)} Z`;
        const big = o.highlight?.includes(i);
        const mid = (a0 + a1) / 2;
        const lift = big ? `translate(${Math.cos(mid) * 16} ${Math.sin(mid) * 16})` : undefined;
        const row = narrow ? cy + R + 60 + i * 62 : (i - (values.length - 1) / 2) * 72;
        const col = narrow ? -180 : cx + R + 80;
        return (
          <g key={i}>
            <g transform={lift}>
              {on && <Shade shape={["path", d]} seed={seed + i} p={q} color={tone} opacity={big ? 0.85 : 0.55} />}
              <Stroke shape={["path", d]} seed={seed + i} p={q} />
            </g>
            {!fraction && (
              <g opacity={q}>
                <Shade shape={["rect", col, row - 20, 40, 40]} seed={seed + i + 60} p={1} color={tone} opacity={0.9} />
                <Stroke shape={["rect", col, row - 20, 40, 40]} seed={seed + i + 60} p={1} color={tone} width={2} />
                <Text x={col + 60} y={row} size={38} color={big ? OCHRE : CHALK} anchor="start">{`${o.labels?.[i] ?? ""}  ${Math.round((v / total) * 100)}%`}</Text>
              </g>
            )}
          </g>
        );
      })}
      {fraction && (
        <g opacity={p} transform={`translate(${narrow ? 0 : cx + R + 190} ${narrow ? cy + R + 90 : 0})`}>
          <Text x={0} y={-46} size={76} color={OCHRE}>{taken}</Text>
          <line x1={-50} y1={0} x2={50} y2={0} stroke={CHALK} strokeWidth={4} strokeLinecap="round" />
          <Text x={0} y={52} size={76}>{parts}</Text>
          {o.label && <Text x={0} y={112} size={34} color={MUTED}>{o.label}</Text>}
        </g>
      )}
    </>
  );
}

/** Points on a line, and a jump from `a` to `b` whose size code works out. */
function NumberLine({ o, p, seed }: Props) {
  const points = (o.values ?? []).map(Number).filter(Number.isFinite);
  const all = [...points, o.a, o.b].filter((v): v is number => v !== undefined);
  const lo = o.xMin ?? Math.floor(Math.min(0, ...all)) - 1;
  const hi = o.xMax !== undefined && o.xMax > lo ? o.xMax : Math.ceil(Math.max(lo + 5, ...all)) + 1;
  const half = o.w / 2 - 40;
  const sx = (v: number) => -half + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * half * 2;
  const rough = (hi - lo) / (o.w < 700 ? 6 : 12);
  const unit = 10 ** Math.floor(Math.log10(rough));
  const gap = unit * ([1, 2, 5, 10].find((m) => m * unit >= rough) ?? 10);
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / gap) * gap; v <= hi + 1e-9 && ticks.length < 40; v += gap) ticks.push(Number(v.toFixed(6)));
  const jump = o.a !== undefined && o.b !== undefined && o.a !== o.b;
  const change = jump ? Number((o.b! - o.a!).toFixed(2)) : 0;
  return (
    <>
      <Stroke shape={["line", -half - 30, 40, half + 30, 40]} seed={seed} p={p} width={4} />
      <g opacity={p}>
        <path d={`M${half + 14} 26 L${half + 32} 40 L${half + 14} 54 M${-half - 14} 26 L${-half - 32} 40 L${-half - 14} 54`} fill="none" stroke={CHALK} strokeWidth={4} strokeLinecap="round" />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={sx(v)} y1={28} x2={sx(v)} y2={52} stroke={v === 0 ? OCHRE : MUTED} strokeWidth={v === 0 ? 5 : 3} />
            <Text x={sx(v)} y={84} size={34} color={v === 0 ? OCHRE : MUTED}>{v}</Text>
          </g>
        ))}
      </g>
      {jump && p > 0.6 && (
        <g>
          <path d={`M${sx(o.a!)} 24 Q${(sx(o.a!) + sx(o.b!)) / 2} -130 ${sx(o.b!)} 24`} fill="none" stroke={OCHRE} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${sx(o.b!) - (change > 0 ? 24 : -24)} 10 L${sx(o.b!)} 26 L${sx(o.b!) - (change > 0 ? 4 : -4)} -4`} fill="none" stroke={OCHRE} strokeWidth={4} strokeLinecap="round" />
          <Text x={(sx(o.a!) + sx(o.b!)) / 2} y={-82} size={44} color={OCHRE}>{change > 0 ? `+${change}` : change}</Text>
        </g>
      )}
      {points.map((v, i) => {
        const q = part(o, i, points.length, p);
        return q <= 0 ? null : (
          <g key={i} opacity={q}>
            <circle cx={sx(v)} cy={40} r={o.highlight?.includes(i) ? 17 : 12} fill={o.highlight?.includes(i) ? OCHRE : CHALK} />
            <Text x={sx(v)} y={132} size={34} color={o.highlight?.includes(i) ? OCHRE : CHALK}>{o.labels?.[i] ?? ""}</Text>
          </g>
        );
      })}
      {o.label && <Text x={0} y={-135} size={38}>{o.label}</Text>}
    </>
  );
}

export default function Figure(props: Props) {
  const View = { photo: PhotoFigure, timeline: Timeline, compare: Compare, cycle: Cycle, tree: Tree, flow: Flow, wave: Wave, layers: Layers, pie: Pie, numberline: NumberLine, diagram: Diagram, scene: Scene }[props.o.kind as "wave"];
  return <View {...props} />;
}
