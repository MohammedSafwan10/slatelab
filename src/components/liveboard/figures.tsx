/** Story figures. `show` is how many parts are revealed; it glides, so each part draws itself in. */
import type { Kind, Obj } from "@/lib/liveboard/scene";
import { BOARD, CHALK, MUTED, OCHRE, Stroke, Text, Written, clamp } from "./chalk";

export const FIGURE_KINDS: Kind[] = ["timeline", "compare", "cycle", "tree", "flow", "wave"];

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Props {
  o: Obj;
  p: number;
  seed: number;
}

/** Progress of part i: already revealed parts are 1, the next one is drawing. */
const part = (o: Obj, i: number, count: number, p: number) => Math.min(p, clamp((o.show ?? count) - i));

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

function Timeline({ o, p, seed }: Props) {
  const names = o.labels ?? [];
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
                <Lines x={90} y={y} text={name} size={38} color={hot(o, i)} max={15} />
              </g>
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
            <Text x={0} y={top + 34} size={50} color={side ? OCHRE : CHALK}>{o.labels?.[side] ?? ""}</Text>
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
        <circle r={11} fill={OCHRE}>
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
  const depth = names.map((_, i) => {
    let d = 0;
    for (let j = parents[i]; j >= 0 && j < i && d < 4; j = parents[j]) d++;
    return d;
  });
  const levels = Math.max(0, ...depth) + 1;
  const pos = names.map((_, i) => {
    const row = names.map((_, k) => k).filter((k) => depth[k] === depth[i]);
    // Children sit in the order of their parents, so branches do not cross.
    row.sort((a, b) => (parents[a] ?? -1) - (parents[b] ?? -1) || a - b);
    const x = ((row.indexOf(i) + 0.5) / row.length - 0.5) * o.w;
    const y = -o.h_ / 2 + 60 + depth[i] * ((o.h_ - 120) / Math.max(1, levels - 1));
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
        return (
          <g key={i}>
            {from && <Stroke shape={["line", from[0], from[1] + 42, x, y - 44]} seed={seed + i + 40} p={q} color={MUTED} />}
            <Stroke shape={["rect", x - w / 2, y - 42, w, 84]} seed={seed + i} p={q} color={hot(o, i)} />
            <g opacity={q}>
              <Lines x={x} y={y} text={name} size={narrow ? 30 : 36} color={hot(o, i)} max={narrow ? 11 : 15} />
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
              <Stroke shape={["ellipse", 0, y, 270, 120]} seed={seed + i} p={q} color={hot(o, i)} />
              <g opacity={q}>
                <Lines x={0} y={y} text={name} size={40} color={hot(o, i)} />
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
            <Stroke shape={["ellipse", x, 0, 180, 130]} seed={seed + i} p={q} color={hot(o, i)} />
            <g opacity={q}>
              <Lines x={x} y={0} text={name} size={38} color={hot(o, i)} max={11} />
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
      {o.label && <Text x={0} y={110} size={38} color={OCHRE}>{o.label}</Text>}
    </>
  );
}

/** A running wave. a = height 0..1, b = how many waves fit; changing them glides. */
function Wave({ o, p, seed }: Props) {
  const amp = Math.min(1, Math.max(0.1, o.a ?? 0.6)) * (o.h_ / 2 - 40);
  const count = Math.min(10, Math.max(1, o.b ?? 3));
  const length = o.w / count;
  const points: string[] = [];
  for (let x = -o.w / 2 - length; x <= o.w / 2 + 1; x += 6) {
    points.push(`${points.length ? "L" : "M"}${x.toFixed(1)} ${(-Math.sin(((x + o.w / 2) / length) * 2 * Math.PI) * amp).toFixed(1)}`);
  }
  const clip = `wave${seed}`;
  return (
    <>
      <Stroke shape={["line", -o.w / 2, 0, o.w / 2, 0]} seed={seed} p={p} color={MUTED} width={2} />
      <clipPath id={clip}>
        <rect x={-o.w / 2} y={-o.h_ / 2} width={o.w * p} height={o.h_} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={points.join(" ")} fill="none" stroke={CHALK} strokeWidth={5}>
          {!still() && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${length} 0`} dur="2s" repeatCount="indefinite" />}
        </path>
      </g>
      {o.label && <Text x={0} y={o.h_ / 2 - 8} size={38} color={OCHRE}>{o.label}</Text>}
    </>
  );
}

export default function Figure(props: Props) {
  const View = { timeline: Timeline, compare: Compare, cycle: Cycle, tree: Tree, flow: Flow, wave: Wave }[props.o.kind as "wave"];
  return <View {...props} />;
}
