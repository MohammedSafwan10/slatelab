/** A picture scene: hand-drawn actors that move, multiply and act on each other. */
import { useContext } from "react";
import { stage, type Obj } from "@/lib/liveboard/scene";
import type { Actor } from "@/lib/liveboard/types";
import { CHALK, MUTED, OCHRE, Stroke, Text, seedOf } from "./chalk";
import { Doodle, SPRITES } from "./sprites";
import { ArtContext, PhotoContext } from "./art";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Copies of one actor huddle together. */
const HUDDLE: Array<Array<[number, number]>> = [
  [[0, 0]],
  [[-0.26, 0], [0.26, 0]],
  [[0, -0.25], [-0.27, 0.22], [0.27, 0.22]],
  [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]],
  [[-0.28, -0.28], [0.28, -0.28], [0, 0], [-0.28, 0.28], [0.28, 0.28]],
  [[-0.32, -0.22], [0, -0.22], [0.32, -0.22], [-0.32, 0.22], [0, 0.22], [0.32, 0.22]],
];

function Figurine({ actor, x, y, size, p, hot, dim }: { actor: Actor; x: number; y: number; size: number; p: number; hot: boolean; dim: boolean }) {
  const art = useContext(ArtContext);
  const photos = useContext(PhotoContext);
  // A photo is of one named thing, so a crowd stays drawn.
  const photo = (actor.count ?? 1) === 1 && photos[actor.wiki ?? ""] ? actor.wiki : undefined;
  // A thing with no drawing is written once, on its own card, however many there are.
  const written = !photo && !art[actor.who] && !(actor.who in SPRITES);
  const count = written ? 1 : (actor.count ?? 1);
  const each = count === 1 ? size * 0.92 : size * (count < 3 ? 0.52 : count < 5 ? 0.48 : 0.34);
  const seed = seedOf(actor.id + actor.who);
  const motion = still() ? undefined : actor.fx === "shake" ? "doodle-shake" : actor.fx === "grow" ? "doodle-pulse" : undefined;
  const s = size / 2;
  return (
    <g transform={`translate(${x} ${y})`} opacity={actor.fx === "fade" ? 0.3 : dim ? 0.68 : 1}>
      <g className={motion}>
        {HUDDLE[count - 1].map(([dx, dy], i) => (
          <Doodle key={i} name={written ? (actor.label ?? actor.who) : actor.who} x={dx * size} y={dy * size} size={photo ? each * 0.85 : each} photo={photo} p={p} seed={seed + i * 11} />
        ))}
      </g>
      {hot && <Stroke shape={["ellipse", 0, 0, size * 1.16, size * 1.06]} seed={seed + 70} p={p} color={OCHRE} width={4} />}
      {actor.fx === "cross" && <Stroke shape={["path", `M${-s} ${-s} L${s} ${s} M${s} ${-s} L${-s} ${s}`]} seed={seed + 80} p={p} color="#e08a76" width={8} />}
      {actor.fx === "tick" && <Stroke shape={["path", `M${s * 0.3} ${-s * 0.5} l${s * 0.25} ${s * 0.3} l${s * 0.5} ${-s * 0.65}`]} seed={seed + 81} p={p} color="#9fc497" width={8} />}
      {actor.label && !written && (
        <g opacity={p}>
          <Text x={0} y={s + 40} size={44} color={hot ? OCHRE : CHALK}>{actor.label}</Text>
        </g>
      )}
    </g>
  );
}

export default function Scene({ o, p }: { o: Obj; p: number }) {
  const cast = o.cast ?? [];
  const spots = o.spots ?? stage(cast, o.h_ > o.w);
  const at = (id: string) => spots[id];
  return (
    <>
      {(o.moves ?? []).map((move, i) => {
        const a = at(move.from);
        const b = at(move.to);
        if (!a || !b || move.from === move.to) return null;
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ux = (b.x - a.x) / length;
        const uy = (b.y - a.y) / length;
        // Arrows stop short of both actors, and a pair going both ways takes separate lanes.
        // Labels sit under actors, so an arrow leaving or arriving from below starts clear of them.
        const out = a.size * 0.64 + Math.max(0, uy) * 64;
        const into = b.size * 0.64 + Math.max(0, -uy) * 64;
        if (length - out - into < 30) return null;
        const x1 = a.x + ux * out - uy * 18;
        const y1 = a.y + uy * out + ux * 18;
        const x2 = b.x - ux * into - uy * 18;
        const y2 = b.y - uy * into + ux * 18;
        // An actor standing in the way makes the arrow bow around it, away from that actor's centre.
        let bow = 0;
        for (const other of cast) {
          const c = at(other.id);
          if (!c || other.id === move.from || other.id === move.to) continue;
          const along = (c.x - x1) * ux + (c.y - y1) * uy;
          const off = (c.x - x1) * -uy + (c.y - y1) * ux;
          if (along <= 0 || along >= length - out - into || Math.abs(off) >= c.size * 0.6) continue;
          // Level arrows go over the top, because captions sit underneath.
          const side = Math.abs(off) > 30 ? -Math.sign(off) : ux > 0.2 ? -1 : 1;
          const reach = side * (c.size * 0.55 + 34) + off;
          if (Math.abs(reach) > Math.abs(bow)) bow = reach;
        }
        // The control point sits twice as far out as the curve itself reaches.
        const cx = (x1 + x2) / 2 - uy * bow * 2;
        const cy = (y1 + y2) / 2 + ux * bow * 2;
        const path = bow ? `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}` : `M${x1} ${y1} L${x2} ${y2}`;
        const heading = bow ? Math.atan2(y2 - cy, x2 - cx) : Math.atan2(y2 - y1, x2 - x1);
        const tip = (turn: number) => `${x2 - 22 * Math.cos(heading + turn)} ${y2 - 22 * Math.sin(heading + turn)}`;
        const q = Math.min(a.p, b.p, p);
        const steep = Math.abs(uy) > Math.abs(ux);
        return (
          <g key={`${move.from}>${move.to}${i}`}>
            <Stroke shape={bow ? ["path", path] : ["line", x1, y1, x2, y2]} seed={seedOf(move.from + move.to)} p={q} color={MUTED} />
            {q >= 1 && <path d={`M${tip(0.45)} L${x2} ${y2} L${tip(-0.45)}`} fill="none" stroke={MUTED} strokeWidth={4} strokeLinecap="round" />}
            {q >= 1 && !still() && (
              <circle r={10} fill={OCHRE}>
                <animateMotion dur="1.4s" repeatCount="indefinite" path={path} />
              </circle>
            )}
            {move.label && (
              <g opacity={q}>
                <Text x={(x1 + x2) / 2 - uy * bow + (steep ? (-uy * bow < 0 ? -18 : 18) : 0)} y={(y1 + y2) / 2 + ux * bow - (steep ? 0 : 30)} anchor={steep ? (-uy * bow < 0 ? "end" : "start") : "middle"} size={32} color={OCHRE}>{move.label}</Text>
              </g>
            )}
          </g>
        );
      })}
      {o.ghosts?.map((actor) => {
        const spot = spots[actor.id];
        return spot && <Figurine key={`gone-${actor.id}`} actor={{ ...actor, fx: "fade", label: undefined }} x={spot.x} y={spot.y} size={spot.size * spot.p} p={1} hot={false} dim={false} />;
      })}
      {cast.map((actor, i) => {
        const spot = spots[actor.id];
        const q = Math.min(p, spot?.p ?? 1);
        const hot = Boolean(o.highlight?.includes(i));
        return spot && q > 0 && <Figurine key={actor.id} actor={actor} x={spot.x} y={spot.y} size={spot.size} p={q} hot={hot} dim={Boolean(o.highlight?.length) && !hot} />;
      })}
    </>
  );
}
