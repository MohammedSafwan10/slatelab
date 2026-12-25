/** Hands-on activities, written and drawn on the same chalkboard as the lesson. */
import { useEffect, useMemo, useRef, useState } from "react";
import BoardCanvas from "@/components/liveboard/BoardCanvas";
import { applyStep, EMPTY } from "@/lib/liveboard/scene";
import type { Op } from "@/lib/liveboard/types";
import type { Play } from "@/lib/liveboard/play";

type Of<T extends Play["type"]> = Extract<Play, { type: T }>;

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  // A shuffle that returns the answer is no puzzle.
  return out.length > 1 && out.every((v, i) => v === items[i]) ? [...out.slice(1), out[0]] : out;
}

/** A hand-drawn outline that stretches to whatever it wraps. */
function Outline({ tone = "chalk", dashed = false }: { tone?: "chalk" | "ochre" | "faint" | "wrong"; dashed?: boolean }) {
  const color = { chalk: "#d9d6cc", ochre: "#e5ad54", faint: "#4a5258", wrong: "#e07a66" }[tone];
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M1.5 4 C30 1.5 70 3 98.5 2 C99.5 30 98 70 99 97 C68 99 34 97 2 98.5 C1 68 2.5 34 1.5 4 Z"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeDasharray={dashed ? "6 7" : undefined}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <h2 className="font-chalk chalk-write text-center text-4xl text-[#f2efe6] sm:text-5xl">{children}</h2>
);

/** The one line of feedback under an activity. */
const Says = ({ good, children }: { good?: boolean; children: React.ReactNode }) => (
  <p aria-live="polite" className={`font-chalk min-h-10 text-center text-3xl ${good === false ? "text-[#f08d7a]" : "text-[#e5ad54]"}`}>
    {children}
  </p>
);

const Plain = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="font-chalk relative cursor-pointer px-5 py-1 text-2xl text-[#f2efe6] hover:text-[#e5ad54]">
    <Outline tone="faint" />
    {children}
  </button>
);

function Order({ play }: { play: Of<"order"> }) {
  const deal = () => shuffle(play.items.slice(play.fixed));
  const [pool, setPool] = useState(deal);
  const [placed, setPlaced] = useState(play.fixed);
  const [wrong, setWrong] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const done = placed === play.items.length;

  const pick = (item: string) => {
    if (item === play.items[placed]) {
      setPool((p) => p.filter((x) => x !== item));
      setPlaced((n) => n + 1);
      setWrong(null);
    } else {
      setWrong(item);
      setMisses((n) => n + 1);
    }
  };

  return (
    <>
      <Title>{play.title}</Title>
      <ol className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
        {play.items.map((item, i) => (
          <li key={i} className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
            {i > 0 && <span className="font-chalk hidden text-2xl text-[#98a0a6] sm:inline">→</span>}
            <div className="relative flex min-h-11 w-full min-w-36 items-center justify-center gap-3 px-4 py-1 sm:min-h-16 sm:w-auto sm:flex-col sm:gap-0 sm:py-2">
              <Outline tone={i < placed ? "ochre" : "faint"} dashed={i >= placed} />
              {play.slots && <span className="font-chalk text-xl text-[#98a0a6]">{play.slots[i]}</span>}
              <span className="font-chalk text-2xl text-[#f2efe6]">{i < placed ? <span className="chalk-write inline-block">{item}</span> : i === placed ? "?" : ""}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex min-h-16 flex-wrap justify-center gap-4">
        {pool.map((item) => (
          <button key={item} type="button" onClick={() => pick(item)} className="font-chalk relative cursor-pointer px-5 py-2 text-3xl text-[#f2efe6] transition-transform hover:-translate-y-0.5 hover:text-[#e5ad54]">
            <Outline tone={wrong === item ? "wrong" : "chalk"} />
            {item}
          </button>
        ))}
      </div>
      <Says good={done || !wrong}>
        {done ? (misses ? `All in order, with ${misses} wrong ${misses === 1 ? "try" : "tries"}.` : "All in order, first time!") : wrong ? `Not yet. Something comes before ${wrong}.` : "Which comes next?"}
      </Says>
      {done && (
        <div className="flex justify-center">
          <Plain onClick={() => { setPool(deal()); setPlaced(play.fixed); setMisses(0); }}>Again</Plain>
        </div>
      )}
    </>
  );
}

function Sort({ play }: { play: Of<"sort"> }) {
  const [deck, setDeck] = useState(() => shuffle(play.cards));
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const card = deck[index];

  const send = (column: number) => {
    if (!card) return;
    if (column === card.column) {
      setIndex((n) => n + 1);
      setWrong(null);
    } else {
      setWrong(column);
      setMisses((n) => n + 1);
    }
  };

  return (
    <>
      <Title>{play.title}</Title>
      <div className="flex min-h-20 items-center justify-center">
        {card ? (
          <p key={card.text} className="font-chalk animate-chalk-fade relative px-8 py-3 text-center text-3xl text-[#f2efe6]">
            <Outline />
            {card.text}
          </p>
        ) : (
          <Plain onClick={() => { setDeck(shuffle(play.cards)); setIndex(0); setMisses(0); }}>Again</Plain>
        )}
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(3, play.columns.length)}, minmax(0, 1fr))` }}>
        {play.columns.map((name, column) => (
          <button key={name} type="button" onClick={() => send(column)} disabled={!card} className="relative flex min-h-44 cursor-pointer flex-col items-center gap-2 px-3 py-4 disabled:cursor-default">
            <Outline tone={wrong === column ? "wrong" : "faint"} />
            <span className="font-chalk text-3xl text-[#e5ad54]">{name}</span>
            {deck.slice(0, index).filter((c) => c.column === column).map((c) => (
              <span key={c.text} className="font-chalk chalk-write text-2xl text-[#f2efe6]">{c.text}</span>
            ))}
          </button>
        ))}
      </div>
      <Says good={!card || wrong === null}>
        {!card ? (misses ? `Sorted, with ${misses} wrong ${misses === 1 ? "try" : "tries"}.` : "All sorted, first time!") : wrong !== null ? "Not that side. Think again." : `Tap where it belongs. ${deck.length - index} left.`}
      </Says>
    </>
  );
}

function Search({ play }: { play: Of<"search"> }) {
  const deal = () => play.values[Math.floor(Math.random() * play.values.length)];
  const [target, setTarget] = useState(deal);
  const [picked, setPicked] = useState<number[]>([]);
  const [lo, hi] = picked.reduce<[number, number]>(
    ([a, b], i) => {
      const v = play.values[i];
      return v === target ? [i, i] : v < target ? [Math.max(a, i + 1), b] : [a, Math.min(b, i - 1)];
    },
    [0, play.values.length - 1],
  );
  const last = picked.length ? play.values[picked[picked.length - 1]] : null;
  const found = last === target;
  const best = Math.ceil(Math.log2(play.values.length + 1));

  return (
    <>
      <Title>Find {target}</Title>
      <div className="flex flex-wrap justify-center gap-3">
        {play.values.map((v, i) => {
          const out = i < lo || i > hi;
          const seen = picked.includes(i);
          return (
            <button key={i} type="button" disabled={found || out || seen} onClick={() => setPicked((p) => [...p, i])} aria-label={seen ? `${v}` : `Check box ${i + 1}`} className={`font-chalk relative h-16 w-16 cursor-pointer text-3xl transition-opacity disabled:cursor-default ${out && !(found && seen) ? "opacity-30" : ""}`}>
              <Outline tone={seen ? "ochre" : "chalk"} />
              <span className={seen ? "text-[#e5ad54]" : "text-[#98a0a6]"}>{seen ? v : "?"}</span>
            </button>
          );
        })}
      </div>
      <Says good>
        {found
          ? `Found in ${picked.length} ${picked.length === 1 ? "check" : "checks"}. Halving never needs more than ${best}.`
          : last === null
            ? `The boxes are sorted. Open any one.`
            : `${last} is ${last < target ? "smaller, so go right" : "bigger, so go left"}.`}
      </Says>
      {found && (
        <div className="flex justify-center">
          <Plain onClick={() => { setTarget(deal()); setPicked([]); }}>New number</Plain>
        </div>
      )}
    </>
  );
}

/** One figure drawn with the lesson's own renderer. */
function Figure({ op }: { op: Extract<Op, { op: "add" }> }) {
  const state = applyStep(EMPTY, { say: "", ops: [op] });
  return (
    // Takes whatever height is left, so the controls under it stay on screen.
    <div className="relative min-h-[70px] flex-1">
      <div className="absolute inset-0">
        <BoardCanvas prev={state} next={state} t={1} tall={false} fit />
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  return (
    <label className="font-chalk flex min-w-56 flex-1 items-center gap-3 text-2xl text-[#f2efe6]">
      <span className="shrink-0">{label}</span>
      <input type="range" className="slate-slider" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ "--slider-progress": `${((value - min) / (max - min || 1)) * 100}%` } as React.CSSProperties} />
      <span className="w-16 shrink-0 text-right text-[#e5ad54]">{Number(value.toFixed(2))}</span>
    </label>
  );
}

const Sliders = ({ children }: { children: React.ReactNode }) => <div className="mx-auto flex w-full max-w-4xl flex-wrap gap-x-10 gap-y-2">{children}</div>;

function Grow({ play }: { play: Of<"grow"> }) {
  const [principal, setPrincipal] = useState(play.principal);
  const [rate, setRate] = useState(play.rate);
  const [years, setYears] = useState(play.years);
  const at = (n: number) => Math.round(principal * (1 + rate / 100) ** n);
  const simple = Math.round(principal * (1 + (rate * years) / 100));
  // At most seven bars fit; longer spans skip years.
  const every = Math.max(1, Math.ceil(years / 6));
  const shown = Array.from({ length: Math.floor(years / every) + 1 }, (_, i) => i * every);
  if (shown[shown.length - 1] !== years) shown.push(years);
  return (
    <>
      <Title>Watch it compound</Title>
      <Figure op={{ op: "add", id: "g", kind: "bars", values: shown.map(at), labels: shown.map((n) => (n ? `year ${n}` : "start")), highlight: [shown.length - 1] }} />
      <Says>{`${at(years)} with compounding, ${simple} without. Extra: ${at(years) - simple}.`}</Says>
      <Sliders>
        <Slider label="Money" value={principal} min={Math.max(1, Math.round(play.principal / 10))} max={play.principal * 10} step={Math.max(1, Math.round(play.principal / 10))} onChange={setPrincipal} />
        <Slider label="Rate %" value={rate} min={1} max={30} onChange={setRate} />
        <Slider label="Years" value={years} min={1} max={30} onChange={setYears} />
      </Sliders>
    </>
  );
}

function Triangle({ play }: { play: Of<"triangle"> }) {
  const [a, setA] = useState(Math.round(play.a));
  const [b, setB] = useState(Math.round(play.b));
  return (
    <>
      <Title>Stretch the triangle</Title>
      <Figure op={{ op: "add", id: "t", kind: "triangle", a, b, squares: true }} />
      <Says>{`${a * a} + ${b * b} = ${a * a + b * b}, so c = ${Number(Math.hypot(a, b).toFixed(2))}`}</Says>
      <Sliders>
        <Slider label="a" value={a} min={1} max={12} onChange={setA} />
        <Slider label="b" value={b} min={1} max={12} onChange={setB} />
      </Sliders>
    </>
  );
}

function Slope({ play }: { play: Of<"slope"> }) {
  const [x, setX] = useState((play.xMin + play.xMax) / 2);
  return (
    <>
      <Title>Slide along the curve</Title>
      <Figure op={{ op: "add", id: "s", kind: "axes", fn: play.fn, xMin: play.xMin, xMax: play.xMax, x, tangent: true }} />
      <Sliders>
        <Slider label="x" value={x} min={play.xMin} max={play.xMax} step={(play.xMax - play.xMin) / 100} onChange={setX} />
      </Sliders>
    </>
  );
}

const hertz = (waves: number) => 110 * 2 ** (waves / 3);

function Wave() {
  const [waves, setWaves] = useState(3);
  const [target, setTarget] = useState(() => 6 + Math.floor(Math.random() * 4));
  const [result, setResult] = useState<"" | "matched" | "low" | "high">("");
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => void audio.current?.close(), []);

  const beep = (count: number) => {
    const ctx = (audio.current ??= new AudioContext());
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.frequency.value = hertz(count);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 0.9);
  };

  const check = () => setResult(waves === target ? "matched" : waves < target ? "low" : "high");
  const next = () => {
    setTarget(1 + ((target + 4) % 10));
    setResult("");
  };

  return (
    <>
      <Title>Match the mystery note</Title>
      <Says good={result === "" || result === "matched"}>
        {result === "matched"
          ? "Matched! Same number of waves, same pitch."
          : result === "low"
            ? "Yours is too low. Add more waves."
            : result === "high"
              ? "Yours is too high. Use fewer waves."
              : "Listen, then move the slider until your note sounds the same."}
      </Says>
      <Figure op={{ op: "add", id: "w", kind: "wave", a: 0.6, b: waves }} />
      <Sliders>
        <Slider label="Waves" value={waves} min={1} max={10} onChange={(n) => { setWaves(n); setResult(""); }} />
      </Sliders>
      {/* Left to right is the order of play: hear theirs, hear yours, check. */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Plain onClick={() => beep(target)}>▶ Mystery note</Plain>
        <Plain onClick={() => beep(waves)}>▶ My note</Plain>
        {result === "matched" ? <Plain onClick={next}>New note</Plain> : <Plain onClick={check}>Check</Plain>}
      </div>
    </>
  );
}

function Activity({ play }: { play: Play }) {
  switch (play.type) {
    case "order": return <Order play={play} />;
    case "sort": return <Sort play={play} />;
    case "search": return <Search play={play} />;
    case "grow": return <Grow play={play} />;
    case "triangle": return <Triangle play={play} />;
    case "slope": return <Slope play={play} />;
    case "wave": return <Wave />;
  }
}

export default function Playground({ plays }: { plays: Play[] }) {
  const [index, setIndex] = useState(0);
  const play = plays[Math.min(index, plays.length - 1)];
  const key = useMemo(() => JSON.stringify(play), [play]);
  return (
    <div className="lab mx-auto flex min-h-full w-full max-w-5xl shrink-0 flex-col justify-center gap-3">
      <Activity key={key} play={play} />
      {plays.length > 1 && (
        <div className="flex justify-center">
          {/* Quiet, so it does not compete with the activity's own buttons. */}
          <button type="button" onClick={() => setIndex((i) => (i + 1) % plays.length)} className="font-chalk cursor-pointer px-3 text-xl text-[#98a0a6] hover:text-[#e5ad54]">
            Try another activity →
          </button>
        </div>
      )}
    </div>
  );
}
