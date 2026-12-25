import { useEffect, useRef, useState } from "react";
import type { KineticVisualKind, Scene } from "@/lib/schemas/lesson";
import ChalkMath from "@/components/board/ChalkMath";

interface KineticFilmStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

type Shot = NonNullable<Scene["film"]>["shots"][number];

function resolveShot(shots: Shot[], activeBeatIndex: number): Shot {
  const exact = shots.find((s) => s.beatIndex === activeBeatIndex);
  if (exact) return exact;
  const eligible = shots.filter((s) => s.beatIndex <= activeBeatIndex);
  if (eligible.length > 0) {
    return eligible.reduce((best, s) =>
      s.beatIndex >= best.beatIndex ? s : best
    );
  }
  return shots[0];
}

function renderAccentedHeadline(headline: string, accentWord?: string) {
  if (!accentWord || !accentWord.trim()) return headline;
  const idx = headline.toLowerCase().indexOf(accentWord.trim().toLowerCase());
  if (idx === -1) return headline;
  const before = headline.slice(0, idx);
  const match = headline.slice(idx, idx + accentWord.trim().length);
  const after = headline.slice(idx + accentWord.trim().length);
  return (
    <>
      {before}
      <span className="text-[#e5ad54]">{match}</span>
      {after}
    </>
  );
}

export default function KineticFilmStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: KineticFilmStageProps) {
  const film = scene.film;
  const shots = film?.shots ?? [];
  if (!film || shots.length === 0) return null;

  const shot = resolveShot(shots, activeBeatIndex);
  const shotIndex = Math.max(
    0,
    shots.findIndex((s) => s.id === shot.id)
  );

  return (
    <div className="relative flex-1 flex flex-col justify-between h-full py-1 select-none">
      {/* Subtle top-left scene breadcrumb + top-right shot progress dots (zero heavy header!) */}
      <div className="flex items-center justify-between px-1 shrink-0">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#7c848b]">
          <span className="text-[#d99b3e]">{scene.indexLabel}</span> ·{" "}
          {scene.shortTitle}
        </span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {shots.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1 rounded-full transition-all duration-300 ${
                idx === shotIndex
                  ? "w-6 bg-[#e5ad54]"
                  : idx < shotIndex
                    ? "w-2 bg-[#7c848b]"
                    : "w-2 bg-[#2d3338]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Full-Stage Shot Composition — genuinely changes layout on every beat! */}
      <div
        key={`${scene.id}:${shot.id}`}
        className="flex-1 flex flex-col items-center justify-center min-h-0 py-3 animate-chalk-slide"
      >
        {shot.layout === "kinetic_title" && (
          <KineticTitleShot shot={shot} onSelectElement={onSelectElement} />
        )}

        {shot.layout === "visual_hero" && (
          <VisualHeroShot shot={shot} onSelectElement={onSelectElement} />
        )}

        {shot.layout === "morph_split" && (
          <MorphSplitShot shot={shot} onSelectElement={onSelectElement} />
        )}

        {shot.layout === "chalk_equation" && (
          <ChalkEquationShot shot={shot} onSelectElement={onSelectElement} />
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * SHOT 1: Kinetic Title — Full-Stage Optically Centered Statement (0 sidebars)
 * ========================================================================== */

function KineticTitleShot({
  shot,
  onSelectElement,
}: {
  shot: Shot;
  onSelectElement: (label: string) => void;
}) {
  return (
    <div className="max-w-4xl mx-auto text-center px-4 space-y-6">
      {shot.bigValue && (
        <div className="inline-flex items-baseline gap-3 font-mono-tech animate-chalk-pop">
          <span className="text-5xl sm:text-7xl font-bold tracking-tight text-[#e5ad54] tabular-nums">
            {shot.bigValue}
          </span>
          {shot.bigUnit && (
            <span className="text-xs sm:text-sm uppercase tracking-[0.18em] text-[#8e959b]">
              {shot.bigUnit}
            </span>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => onSelectElement(shot.headline)}
        className="block mx-auto cursor-pointer group"
      >
        <h2 className="text-3xl sm:text-5xl lg:text-[56px] font-medium tracking-tight text-[#f2efe6] leading-[1.14]">
          {renderAccentedHeadline(shot.headline, shot.accentWord)}
        </h2>
        {/* Hand-drawn brushed-chalk underline sweeps across */}
        <svg
          viewBox="0 0 320 14"
          className="w-48 sm:w-64 h-3.5 mx-auto mt-4 overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 4 8 Q 160 2 316 9"
            pathLength={1}
            fill="none"
            stroke="#d99b3e"
            strokeWidth="2.8"
            strokeLinecap="round"
            filter="url(#chalk-grain)"
            className="animate-chalk-draw"
          />
        </svg>
      </button>

      {shot.subtext && (
        <p className="text-base sm:text-lg text-[#a4acb2] max-w-2xl mx-auto leading-relaxed">
          {shot.subtext}
        </p>
      )}
    </div>
  );
}

/* ============================================================================
 * SHOT 2: Visual Hero — Full-Width Centered Animated Visual (NO right rail!)
 * ========================================================================== */

function VisualHeroShot({
  shot,
  onSelectElement,
}: {
  shot: Shot;
  onSelectElement: (label: string) => void;
}) {
  const kind: KineticVisualKind = shot.visual ?? "neural_net";
  const items =
    shot.items && shot.items.length >= 2
      ? shot.items
      : [
          { label: "Input", value: 35, highlight: false },
          { label: "Process", value: 72, highlight: true },
          { label: "Output", value: 92, highlight: false },
        ];

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center justify-center gap-4 px-2">
      {/* One crisp centered line above the full-width motion (Cinetic law: one place to read!) */}
      <div className="text-center max-w-3xl">
        <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#f2efe6]">
          {renderAccentedHeadline(shot.headline, shot.accentWord)}
        </h2>
        {shot.subtext && (
          <p className="text-sm text-[#98a0a6] mt-1">{shot.subtext}</p>
        )}
      </div>

      {/* Full-width centered animated visual */}
      <div className="w-full flex items-center justify-center min-h-[290px]">
        <FullWidthVisual
          kind={kind}
          items={items}
          onSelectElement={onSelectElement}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * SHOT 3: Morph Split — Dramatic Before -> After Transformation on Open Slate
 * ========================================================================== */

function MorphSplitShot({
  shot,
  onSelectElement,
}: {
  shot: Shot;
  onSelectElement: (label: string) => void;
}) {
  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center gap-8 px-4">
      <div className="text-center max-w-3xl">
        <h2 className="text-2xl sm:text-4xl font-medium tracking-tight text-[#f2efe6]">
          {renderAccentedHeadline(shot.headline, shot.accentWord)}
        </h2>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-11 gap-6 items-center">
        {/* Left: Old / Before / Problem (quiet stone gray) */}
        <button
          type="button"
          onClick={() => onSelectElement(shot.leftTitle || "Before")}
          className="md:col-span-4 text-left md:text-right space-y-2 cursor-pointer group"
        >
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#7c848b]">
            BEFORE
          </span>
          <h3 className="font-chalk text-3xl sm:text-4xl text-[#a4acb2] group-hover:text-[#f2efe6] transition-colors">
            {shot.leftTitle || "Before"}
          </h3>
          {shot.leftDetail && (
            <p className="text-sm sm:text-base text-[#8e959b] leading-relaxed">
              {shot.leftDetail}
            </p>
          )}
        </button>

        {/* Center: Animated Warm-Ochre Brushed-Chalk Transformation Arrow */}
        <div className="md:col-span-3 flex flex-col items-center justify-center gap-2">
          {shot.arrowLabel && (
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#e5ad54] text-center">
              {shot.arrowLabel}
            </span>
          )}
          <svg
            viewBox="0 0 180 32"
            className="w-36 sm:w-44 h-8 overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 8 16 Q 90 10 162 16"
              fill="none"
              stroke="#d99b3e"
              strokeWidth="2.4"
              strokeLinecap="round"
              filter="url(#chalk-grain)"
            />
            <polygon points="172,16 158,9 158,23" fill="#e5ad54" />
            <circle r="4" fill="#f2efe6">
              <animateMotion
                dur="1.5s"
                repeatCount="indefinite"
                path="M 8 16 Q 90 10 162 16"
              />
            </circle>
          </svg>
        </div>

        {/* Right: New / After / Breakthrough (bright chalk + warm ochre) */}
        <button
          type="button"
          onClick={() => onSelectElement(shot.rightTitle || "After")}
          className="md:col-span-4 text-left space-y-2 pl-4 border-l-2 border-[#e5ad54] cursor-pointer group"
        >
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#e5ad54]">
            BREAKTHROUGH
          </span>
          <h3 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] group-hover:text-[#e5ad54] transition-colors">
            {shot.rightTitle || "After"}
          </h3>
          {shot.rightDetail && (
            <p className="text-sm sm:text-base text-[#cfd5da] leading-relaxed">
              {shot.rightDetail}
            </p>
          )}
        </button>
      </div>

      {shot.subtext && (
        <p className="text-sm text-[#8e959b] text-center max-w-2xl">
          {shot.subtext}
        </p>
      )}
    </div>
  );
}

/* ============================================================================
 * SHOT 4: Chalk Equation — Pure 3Blue1Brown Centered Formula + Term Breakdown
 * ========================================================================== */

function ChalkEquationShot({
  shot,
  onSelectElement,
}: {
  shot: Shot;
  onSelectElement: (label: string) => void;
}) {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center gap-6 px-4">
      <h2 className="text-xl sm:text-2xl font-medium text-[#cfd5da]">
        {renderAccentedHeadline(shot.headline, shot.accentWord)}
      </h2>

      {shot.formulaLatex && (
        <button
          type="button"
          onClick={() => onSelectElement(shot.headline)}
          className="cursor-pointer group"
        >
          <div className="text-4xl sm:text-5xl text-[#f2efe6] py-2">
            <ChalkMath latex={shot.formulaLatex} displayMode />
          </div>
          <svg
            viewBox="0 0 220 14"
            className="w-40 sm:w-52 h-3.5 mx-auto overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 4 7 Q 110 2 216 8"
              fill="none"
              stroke="#d99b3e"
              strokeWidth="2.6"
              strokeLinecap="round"
              filter="url(#chalk-grain)"
            />
          </svg>
        </button>
      )}

      {shot.items && shot.items.length > 0 && (
        <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-3 pt-2">
          {shot.items.map((it, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectElement(`${it.label}: ${it.note ?? ""}`)}
              className="text-center cursor-pointer group"
            >
              <div
                className={`font-chalk text-2xl ${
                  it.highlight ? "text-[#e5ad54]" : "text-[#f2efe6]"
                }`}
              >
                {it.label.includes("\\") ? (
                  <ChalkMath latex={it.label} />
                ) : (
                  it.label
                )}
              </div>
              {it.note && (
                <div className="text-xs text-[#98a0a6] max-w-[180px] mt-0.5">
                  {it.note}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {shot.subtext && (
        <p className="text-sm sm:text-base text-[#98a0a6] max-w-2xl">
          {shot.subtext}
        </p>
      )}
    </div>
  );
}

/* ============================================================================
 * Full-Width Centered Studio Visuals (Wide 840px Canvas — No Cramped Sidebar!)
 * ========================================================================== */

type HeroItem = {
  label: string;
  value?: number;
  note?: string;
  highlight?: boolean;
};

function FullWidthVisual({
  kind,
  items,
  onSelectElement,
}: {
  kind: KineticVisualKind;
  items: HeroItem[];
  onSelectElement: (label: string) => void;
}) {
  if (kind === "particle_stream") {
    return <WideParticleStream items={items} onSelectElement={onSelectElement} />;
  }
  if (kind === "wave_field") {
    return <WideWaveField items={items} onSelectElement={onSelectElement} />;
  }
  if (kind === "rings") {
    return <WideRings items={items} onSelectElement={onSelectElement} />;
  }
  if (kind === "layers") {
    return <WideLayers items={items} onSelectElement={onSelectElement} />;
  }
  if (kind === "cycle_loop") {
    return <WideCycleLoop items={items} onSelectElement={onSelectElement} />;
  }
  if (kind === "bars") {
    return <WideBars items={items} onSelectElement={onSelectElement} />;
  }
  return <WideNeuralNet items={items} onSelectElement={onSelectElement} />;
}

function WideNeuralNet({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const W = 820;
  const H = 310;
  const cols = items.length;
  const counts = items.map((_, i) =>
    i === 0 ? 3 : i === cols - 1 ? 2 : i % 2 === 1 ? 4 : 3
  );
  const colPos = items.map((_, ci) => {
    const x = cols === 1 ? W / 2 : 100 + (ci / (cols - 1)) * (W - 200);
    const n = counts[ci];
    const span = Math.min(185, (n - 1) * 56);
    const top = 128 - span / 2;
    const ys = Array.from({ length: n }, (_, ni) =>
      n === 1 ? 128 : top + (ni / (n - 1)) * span
    );
    return { x, ys };
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[820px] h-auto max-h-[320px] overflow-visible"
    >
      {colPos.slice(0, -1).map((c, ci) => {
        const next = colPos[ci + 1];
        return (
          <g key={ci}>
            {c.ys.map((y1, a) =>
              next.ys.map((y2, b) => {
                const d = `M ${c.x} ${y1} L ${next.x} ${y2}`;
                return (
                  <g key={`${a}-${b}`}>
                    <path
                      d={d}
                      stroke="#d99b3e"
                      strokeOpacity="0.28"
                      strokeWidth="1.2"
                      fill="none"
                    />
                    {(a + b) % 2 === 0 && (
                      <circle r="3.2" fill="#e5ad54">
                        <animateMotion
                          dur={`${1.5 + ((a + b) % 3) * 0.35}s`}
                          repeatCount="indefinite"
                          path={d}
                        />
                      </circle>
                    )}
                  </g>
                );
              })
            )}
          </g>
        );
      })}
      {colPos.map((c, ci) => {
        const it = items[ci];
        const hi = Boolean(it.highlight);
        return (
          <g
            key={ci}
            onClick={() => onSelectElement(it.label)}
            className="cursor-pointer"
          >
            {c.ys.map((y, ni) => (
              <circle
                key={ni}
                cx={c.x}
                cy={y}
                r={hi ? 13 : 10}
                fill={hi ? "rgba(217,155,62,0.28)" : "#181c1f"}
                stroke={hi ? "#e5ad54" : "#cfd5da"}
                strokeWidth={hi ? 2.4 : 1.5}
                filter="url(#chalk-grain)"
              />
            ))}
            <text
              x={c.x}
              y={266}
              textAnchor="middle"
              fill={hi ? "#e5ad54" : "#f2efe6"}
              fontSize="21"
              className="font-chalk"
            >
              {it.label}
            </text>
            {it.note && (
              <text
                x={c.x}
                y={288}
                textAnchor="middle"
                fill="#8e959b"
                fontSize="11"
                className="font-mono-tech"
              >
                {it.note.slice(0, 26)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function WideParticleStream({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = Array.from({ length: 72 }, () => ({
      x: Math.random(),
      y: 0.25 + Math.random() * 0.5,
      speed: 0.0018 + Math.random() * 0.0022,
      r: 2.2 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    let tick = 0;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const W = Math.max(360, rect.width);
      const H = Math.max(240, rect.height);
      if (canvas.width !== Math.round(W * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const padX = 56;
      const uw = W - padX * 2;
      const top = H * 0.18;
      const bot = H * 0.7;

      ctx.strokeStyle = "#343b41";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(padX, top);
      ctx.lineTo(W - padX, top);
      ctx.moveTo(padX, bot);
      ctx.lineTo(W - padX, bot);
      ctx.stroke();
      ctx.setLineDash([]);

      const n = items.length;
      items.forEach((it, i) => {
        const gx = padX + ((i + 0.5) / n) * uw;
        const hi = Boolean(it.highlight);
        ctx.strokeStyle = hi ? "#e5ad54" : "#2f353a";
        ctx.lineWidth = hi ? 2.2 : 1.1;
        ctx.beginPath();
        ctx.moveTo(gx, top - 10);
        ctx.lineTo(gx, bot + 10);
        ctx.stroke();

        ctx.fillStyle = hi ? "#e5ad54" : "#f2efe6";
        ctx.font = "20px Caveat, cursive";
        ctx.textAlign = "center";
        ctx.fillText(it.label, gx, bot + 36);
      });

      tick += 0.04;
      for (const p of particles) {
        if (!reduced) {
          p.x += p.speed;
          if (p.x > 1.02) p.x = -0.02;
        }
        const px = padX + p.x * uw;
        const py = top + ((p.y - 0.25) / 0.5) * (bot - top) + Math.sin(tick + p.phase + p.x * 7) * 7;
        const idx = Math.min(n - 1, Math.max(0, Math.floor(p.x * n)));
        const hi = Boolean(items[idx]?.highlight);
        ctx.fillStyle = hi ? "#e5ad54" : "rgba(242,239,230,0.62)";
        ctx.beginPath();
        ctx.arc(px, py, hi ? p.r * 1.25 : p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [items]);

  return (
    <canvas
      ref={canvasRef}
      onClick={() => onSelectElement(items[0]?.label || "Stream")}
      className="w-full max-w-[820px] h-[290px] cursor-pointer"
    />
  );
}

function WideWaveField({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const step = () => {
      setPhase((p) => (p + 0.045) % (Math.PI * 200));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const W = 820;
  const H = 290;
  const midY = 132;
  const makePath = (freq: number, amp: number, ph: number) => {
    const pts: string[] = [];
    for (let x = 32; x <= W - 32; x += 7) {
      const t = (x - 32) / (W - 64);
      const y = midY - Math.sin(t * Math.PI * 2 * freq + ph) * amp;
      pts.push(`${x === 32 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[820px] h-auto max-h-[300px]">
      <line x1={32} y1={midY} x2={W - 32} y2={midY} stroke="#363d44" strokeDasharray="5 5" />
      {items.map((it, i) => {
        const hi = Boolean(it.highlight) || i === items.length - 1;
        const amp = 28 + ((it.value ?? 60) / 100) * 62;
        return (
          <path
            key={i}
            d={makePath(1.3 + i * 0.85, amp, phase * (0.8 + i * 0.25))}
            fill="none"
            stroke={hi ? "#e5ad54" : "#98a0a6"}
            strokeOpacity={hi ? 0.95 : 0.35}
            strokeWidth={hi ? 3.2 : 1.5}
            filter={hi ? "url(#chalk-grain)" : undefined}
          />
        );
      })}
      {items.map((it, i) => {
        const x = items.length === 1 ? W / 2 : 110 + (i / (items.length - 1)) * (W - 220);
        const hi = Boolean(it.highlight);
        return (
          <g
            key={i}
            onClick={() => onSelectElement(it.label)}
            className="cursor-pointer"
          >
            <line
              x1={x}
              y1={midY + 6}
              x2={x}
              y2={244}
              stroke={hi ? "#d99b3e" : "#2f353a"}
              strokeWidth={hi ? 1.4 : 1}
              strokeDasharray="3 4"
            />
            <circle
              cx={x}
              cy={midY}
              r={hi ? 5 : 3.5}
              fill={hi ? "#e5ad54" : "#8e959b"}
            />
            <text
              x={x}
              y={268}
              textAnchor="middle"
              fill={hi ? "#e5ad54" : "#cfd5da"}
              fontSize="20"
              className="font-chalk"
            >
              {it.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function WideRings({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const count = items.length;
  const cx = 290;
  const cy = 158;
  return (
    <svg viewBox="0 0 760 320" className="w-full max-w-[760px] h-auto max-h-[325px] overflow-visible">
      {items.map((it, i) => {
        const r = count === 1 ? 136 : 138 - (i / (count - 1)) * 96;
        const angle = count === 1 ? 0 : -0.6 + (i / (count - 1)) * 1.2;
        const dx = cx + Math.cos(angle) * r;
        const dy = cy + Math.sin(angle) * r;
        const ly = 54 + i * (212 / Math.max(1, count - 1));
        const hi = Boolean(it.highlight);
        return (
          <g key={i} onClick={() => onSelectElement(it.label)} className="cursor-pointer">
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={hi ? "rgba(217,155,62,0.14)" : "rgba(242,239,230,0.025)"}
              stroke={hi ? "#e5ad54" : "#8e959b"}
              strokeWidth={hi ? 2.8 : 1.5}
              strokeDasharray={hi ? undefined : "5 4"}
              filter="url(#chalk-grain)"
            />
            <polyline
              points={`${dx.toFixed(1)},${dy.toFixed(1)} 452,${ly} 480,${ly}`}
              fill="none"
              stroke={hi ? "#e5ad54" : "#4a5259"}
              strokeWidth={hi ? 1.8 : 1.1}
            />
            <circle cx={dx} cy={dy} r={hi ? 4.5 : 3} fill={hi ? "#e5ad54" : "#98a0a6"} />
            <text x={492} y={ly + 6} fill={hi ? "#e5ad54" : "#f2efe6"} fontSize="22" className="font-chalk">
              {it.label}
            </text>
            {it.note && (
              <text x={492} y={ly + 24} fill="#8e959b" fontSize="11" className="font-mono-tech">
                {it.note.slice(0, 34)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function WideLayers({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const count = items.length;
  const cx = 275;
  const rx = 152;
  const ry = 32;
  const stepY = count >= 5 ? 58 : count === 4 ? 70 : 88;
  return (
    <svg viewBox="0 0 760 330" className="w-full max-w-[760px] h-auto max-h-[330px] overflow-visible">
      {items.map((it, i) => {
        const hi = Boolean(it.highlight);
        const cy = 52 + i * stepY + (hi ? -5 : 0);
        const topFace = `M ${cx} ${cy - ry} L ${cx + rx} ${cy} L ${cx} ${cy + ry} L ${cx - rx} ${cy} Z`;
        return (
          <g key={i} onClick={() => onSelectElement(it.label)} className="cursor-pointer">
            <path
              d={topFace}
              fill={hi ? "rgba(217,155,62,0.18)" : "rgba(30,34,37,0.8)"}
              stroke={hi ? "#e5ad54" : "#8e959b"}
              strokeWidth={hi ? 2.5 : 1.4}
              filter="url(#chalk-grain)"
            />
            <line x1={cx + rx + 8} y1={cy} x2={468} y2={cy} stroke={hi ? "#e5ad54" : "#4a5259"} strokeWidth={hi ? 1.8 : 1.1} />
            <text x={480} y={cy + 6} fill={hi ? "#e5ad54" : "#f2efe6"} fontSize="22" className="font-chalk">
              {it.label}
            </text>
            {it.note && (
              <text x={480} y={cy + 23} fill="#8e959b" fontSize="11" className="font-mono-tech">
                {it.note.slice(0, 34)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function WideCycleLoop({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const cx = 380;
  const cy = 160;
  const R = 114;
  const count = items.length;
  const ring = `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}`;
  return (
    <svg viewBox="0 0 760 320" className="w-full max-w-[760px] h-auto max-h-[325px] overflow-visible">
      <path d={ring} fill="none" stroke="#525b63" strokeWidth="2.2" strokeDasharray="7 5" filter="url(#chalk-grain)" />
      <circle r="5.5" fill="#e5ad54">
        <animateMotion dur="5s" repeatCount="indefinite" path={ring} />
      </circle>
      {items.map((it, i) => {
        const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
        const nx = cx + Math.cos(a) * R;
        const ny = cy + Math.sin(a) * R;
        const lx = cx + Math.cos(a) * (R + 36);
        const ly = cy + Math.sin(a) * (R + 32);
        const hi = Boolean(it.highlight);
        const anchor = Math.abs(Math.cos(a)) < 0.25 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
        return (
          <g key={i} onClick={() => onSelectElement(it.label)} className="cursor-pointer">
            <circle cx={nx} cy={ny} r={hi ? 15 : 12} fill={hi ? "#d99b3e" : "#181c1f"} stroke={hi ? "#f2efe6" : "#8e959b"} strokeWidth="2" />
            <text x={nx} y={ny + 4} textAnchor="middle" fill={hi ? "#17140f" : "#f2efe6"} fontSize="11" fontWeight="700" className="font-mono-tech">
              0{i + 1}
            </text>
            <text x={lx} y={ly + 6} textAnchor={anchor} fill={hi ? "#e5ad54" : "#f2efe6"} fontSize="21" className="font-chalk">
              {it.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function WideBars({
  items,
  onSelectElement,
}: {
  items: HeroItem[];
  onSelectElement: (l: string) => void;
}) {
  const W = 760;
  const baseY = 250;
  const maxH = 185;
  const slot = (W - 100) / items.length;
  const bw = Math.min(72, slot * 0.52);
  return (
    <svg viewBox={`0 0 ${W} 305`} className="w-full max-w-[760px] h-auto max-h-[310px] overflow-visible">
      <line x1={48} y1={baseY} x2={W - 48} y2={baseY} stroke="#6c747b" strokeWidth="1.6" filter="url(#chalk-grain)" />
      {items.map((it, i) => {
        const val = Math.max(12, Math.min(100, it.value ?? 35 + i * 18));
        const bh = (val / 100) * maxH;
        const bx = 50 + i * slot + (slot - bw) / 2;
        const by = baseY - bh;
        const hi = Boolean(it.highlight);
        return (
          <g key={i} onClick={() => onSelectElement(it.label)} className="cursor-pointer">
            <rect
              x={bx}
              y={by}
              width={bw}
              height={bh}
              rx={4}
              fill={hi ? "#d99b3e" : "rgba(242,239,230,0.22)"}
              stroke={hi ? "#f2efe6" : "#6c747b"}
              strokeWidth={hi ? 2 : 1.2}
            />
            <text x={bx + bw / 2} y={by - 10} textAnchor="middle" fill={hi ? "#e5ad54" : "#a4acb2"} fontSize="13" fontWeight="600" className="font-mono-tech">
              {val}%
            </text>
            <text x={bx + bw / 2} y={baseY + 28} textAnchor="middle" fill={hi ? "#e5ad54" : "#f2efe6"} fontSize="20" className="font-chalk">
              {it.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
