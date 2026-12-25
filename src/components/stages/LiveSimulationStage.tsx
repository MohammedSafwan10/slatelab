import { useEffect, useRef, useState } from "react";
import type { Scene, SimulationPreset } from "@/lib/schemas/lesson";

interface LiveSimulationStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

type SimElement = NonNullable<Scene["simulation"]>["elements"][number];

function resolveActiveIndex(
  beatIndices: number[],
  activeBeatIndex: number
): number {
  let bestIdx = 0;
  let bestBeat = -1;
  beatIndices.forEach((b, i) => {
    if (b <= activeBeatIndex && b >= bestBeat) {
      bestBeat = b;
      bestIdx = i;
    }
  });
  return bestIdx;
}

export default function LiveSimulationStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: LiveSimulationStageProps) {
  const sim = scene.simulation;
  const elements = sim?.elements ?? [];
  const syncedIndex = resolveActiveIndex(
    elements.map((e) => e.beatIndex),
    activeBeatIndex
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(syncedIndex);

  useEffect(() => {
    setSelectedIndex(syncedIndex);
  }, [syncedIndex]);

  if (!sim || elements.length === 0) return null;

  return (
    <div className="flex flex-col h-full py-1 animate-chalk-fade gap-5">
      {/* Open-Slate Header */}
      <div className="px-1 flex items-baseline justify-between gap-4 shrink-0">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] leading-tight">
            {scene.title}
          </h2>
        </div>
        {sim.statValue && (
          <div className="hidden sm:flex items-baseline gap-2.5 font-mono-tech shrink-0">
            <span className="text-xl font-semibold text-[#e5ad54] tabular-nums">
              {sim.statValue}
            </span>
            {sim.statLabel && (
              <span className="text-[11px] uppercase tracking-wider text-[#8e959b]">
                {sim.statLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Zero-Card Editorial Split: Live 60fps Visual Engine (60%) + Transparent Kinetic Rail (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        <div className="lg:col-span-7 flex items-center justify-center min-h-[300px]">
          <SimulationRenderer
            preset={sim.preset}
            elements={elements}
            selectedIndex={selectedIndex}
            activeBeatIndex={activeBeatIndex}
            onSelectIndex={setSelectedIndex}
            onAskElement={onSelectElement}
          />
        </div>

        {/* Right: 100% Transparent Kinetic Editorial Rail directly on the matte slate */}
        <aside className="lg:col-span-5 flex flex-col justify-center">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b] pb-3 mb-4 border-b border-[#2a3035]">
            {sim.kicker}
          </div>

          <div className="space-y-1">
            {elements.map((el, idx) => {
              const isActive = idx === selectedIndex;
              return (
                <button
                  key={el.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  onDoubleClick={() => onSelectElement(el.label)}
                  className={`w-full text-left pl-4 py-3 border-l-2 transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "border-[#e5ad54]"
                      : "border-[#2a3035] hover:border-[#4b535b]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`font-mono-tech text-xs tabular-nums ${
                          isActive
                            ? "text-[#e5ad54] font-bold"
                            : "text-[#636b72]"
                        }`}
                      >
                        {el.number}
                      </span>
                      <span
                        className={`transition-colors ${
                          isActive
                            ? "font-chalk text-2xl sm:text-[26px] text-[#f2efe6] leading-none"
                            : "text-sm font-medium text-[#8e959b] hover:text-[#cfd5da]"
                        }`}
                      >
                        {el.label}
                      </span>
                    </div>
                    {el.value !== undefined && isActive && (
                      <span className="font-mono-tech text-xs text-[#e5ad54] shrink-0 tabular-nums">
                        {el.value}
                        {el.unit ? ` ${el.unit}` : ""}
                      </span>
                    )}
                  </div>

                  {isActive && (
                    <div className="pl-7 mt-2 space-y-2 animate-chalk-fade">
                      <p className="text-sm text-[#cfd5da] leading-relaxed">
                        {el.detail}
                      </p>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectElement(`${el.label}: ${el.detail}`);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            onSelectElement(`${el.label}: ${el.detail}`);
                          }
                        }}
                        className="inline-block font-mono-tech text-[11px] text-[#d99b3e] hover:text-[#e5ad54]"
                      >
                        Ask about {el.label} →
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5 Hand-Crafted Studio Visualizers (100% Transparent Matte Slate, Zero Slop)
 * ========================================================================== */

interface RendererProps {
  preset: SimulationPreset;
  elements: SimElement[];
  selectedIndex: number;
  activeBeatIndex: number;
  onSelectIndex: (idx: number) => void;
  onAskElement: (label: string) => void;
}

function SimulationRenderer(props: RendererProps) {
  switch (props.preset) {
    case "neural_net":
      return <NeuralNetSVG {...props} />;
    case "particle_stream":
      return <ParticleStreamCanvas {...props} />;
    case "wave_field":
      return <WaveFieldSVG {...props} />;
    case "cycle_loop":
      return <CycleLoopSVG {...props} />;
    case "distribution_bars":
      return <DistributionBarsSVG {...props} />;
  }
}

/* 1. 3Blue1Brown Glowing SVG Neural Network / Multi-Layer Signal Graph */
function NeuralNetSVG({
  elements,
  selectedIndex,
  onSelectIndex,
  onAskElement,
}: RendererProps) {
  const cols = elements.length;
  const W = 580;
  const H = 360;
  const nodeCounts = elements.map((_, i) =>
    i === 0 ? 3 : i === cols - 1 ? 2 : i % 2 === 1 ? 4 : 3
  );
  const colPositions = elements.map((_, ci) => {
    const x = cols === 1 ? W / 2 : 76 + (ci / (cols - 1)) * (W - 152);
    const n = nodeCounts[ci];
    const span = Math.min(220, (n - 1) * 66);
    const top = 160 - span / 2;
    const ys = Array.from({ length: n }, (_, ni) =>
      n === 1 ? 160 : top + (ni / (n - 1)) * span
    );
    return { x, ys };
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[580px] h-auto max-h-[370px] overflow-visible select-none"
    >
      {/* Connections + traveling ochre pulses between consecutive columns */}
      {colPositions.slice(0, -1).map((col, ci) => {
        const nextCol = colPositions[ci + 1];
        const edgeActive = ci <= selectedIndex;
        return (
          <g key={`edges-${ci}`}>
            {col.ys.map((y1, a) =>
              nextCol.ys.map((y2, b) => {
                const pathD = `M ${col.x} ${y1} L ${nextCol.x} ${y2}`;
                const showPulse = edgeActive && (a + b) % 2 === 0;
                return (
                  <g key={`e-${ci}-${a}-${b}`}>
                    <path
                      d={pathD}
                      stroke={edgeActive ? "#d99b3e" : "#3a4148"}
                      strokeOpacity={edgeActive ? 0.32 : 0.22}
                      strokeWidth={edgeActive ? 1.3 : 1}
                      fill="none"
                    />
                    {showPulse && (
                      <circle r="3" fill="#e5ad54" opacity="0.9">
                        <animateMotion
                          dur={`${1.6 + ((a + b) % 3) * 0.35}s`}
                          repeatCount="indefinite"
                          path={pathD}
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

      {/* Layer Nodes + Crisp Bottom Chalk Labels */}
      {colPositions.map((col, ci) => {
        const el = elements[ci];
        const isActive = ci === selectedIndex;
        const isPast = ci < selectedIndex;
        return (
          <g
            key={el.id}
            onClick={() => onSelectIndex(ci)}
            onDoubleClick={() => onAskElement(el.label)}
            className="cursor-pointer"
          >
            {col.ys.map((y, ni) => (
              <circle
                key={`n-${ci}-${ni}`}
                cx={col.x}
                cy={y}
                r={isActive ? 13 : 10}
                fill={
                  isActive
                    ? "rgba(217,155,62,0.28)"
                    : isPast
                      ? "rgba(242,239,230,0.08)"
                      : "#181c1f"
                }
                stroke={
                  isActive ? "#e5ad54" : isPast ? "#f2efe6" : "#5a6269"
                }
                strokeWidth={isActive ? 2.4 : 1.5}
                filter="url(#chalk-grain)"
              />
            ))}
            <text
              x={col.x}
              y={322}
              textAnchor="middle"
              fill={isActive ? "#e5ad54" : "#b9c1c7"}
              fontSize={isActive ? "20" : "17"}
              className="font-chalk"
            >
              {el.label.length > 16 ? `${el.label.slice(0, 15)}…` : el.label}
            </text>
            <text
              x={col.x}
              y={342}
              textAnchor="middle"
              fill="#6c747b"
              fontSize="10"
              className="font-mono-tech"
            >
              {el.number}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* 2. 60fps Transparent Matte Particle Flow Stream (Physics, Heat, Airflow, Electricity, Data) */
function ParticleStreamCanvas({
  elements,
  selectedIndex,
  onSelectIndex,
}: RendererProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const selectedRef = useRef(selectedIndex);
  selectedRef.current = selectedIndex;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const particles = Array.from({ length: 64 }, () => ({
      x: Math.random(),
      y: 0.28 + Math.random() * 0.44,
      speed: 0.0018 + Math.random() * 0.0024,
      r: 2 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const W = Math.max(320, rect.width);
      const H = Math.max(240, rect.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const activeIdx = selectedRef.current;
      const stages = elements.length;
      const padX = 48;
      const usableW = W - padX * 2;
      const topWall = H * 0.22;
      const botWall = H * 0.72;

      // Subtle chalk channel guides
      ctx.strokeStyle = "#343b41";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(padX, topWall);
      ctx.lineTo(W - padX, topWall);
      ctx.moveTo(padX, botWall);
      ctx.lineTo(W - padX, botWall);
      ctx.stroke();
      ctx.setLineDash([]);

      // Stage vertical gates + labels
      for (let i = 0; i < stages; i++) {
        const gx =
          stages === 1
            ? W / 2
            : padX + ((i + 0.5) / stages) * usableW;
        const isActive = i === activeIdx;

        ctx.strokeStyle = isActive ? "#e5ad54" : "#2f353a";
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(gx, topWall - 10);
        ctx.lineTo(gx, botWall + 10);
        ctx.stroke();

        ctx.fillStyle = isActive ? "#e5ad54" : "#9ea6ac";
        ctx.font = `${isActive ? "600 18px" : "400 16px"} Caveat, cursive`;
        ctx.textAlign = "center";
        const lbl =
          elements[i].label.length > 16
            ? `${elements[i].label.slice(0, 15)}…`
            : elements[i].label;
        ctx.fillText(lbl, gx, botWall + 34);

        ctx.fillStyle = "#6c747b";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.fillText(elements[i].number, gx, topWall - 18);
      }

      // 60fps flowing particles (warm ochre inside active zone, chalk white elsewhere)
      tick += 0.04;
      const zoneStart = activeIdx / stages;
      const zoneEnd = (activeIdx + 1) / stages;

      for (const p of particles) {
        if (!reduced) {
          const boost = p.x >= zoneStart && p.x <= zoneEnd ? 1.55 : 1;
          p.x += p.speed * boost;
          if (p.x > 1.02) {
            p.x = -0.02;
            p.y = 0.28 + Math.random() * 0.44;
          }
        }
        const px = padX + p.x * usableW;
        const py =
          topWall +
          ((p.y - 0.22) / 0.5) * (botWall - topWall) +
          Math.sin(tick + p.phase + p.x * 8) * 6;
        const inActive = p.x >= zoneStart && p.x <= zoneEnd;

        ctx.fillStyle = inActive ? "#e5ad54" : "rgba(242,239,230,0.58)";
        ctx.beginPath();
        ctx.arc(px, py, inActive ? p.r * 1.25 : p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) rafId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, [elements]);

  return (
    <div className="w-full max-w-[580px] flex flex-col items-center gap-2">
      <canvas
        ref={canvasRef}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
          const idx = Math.min(
            elements.length - 1,
            Math.max(0, Math.floor(ratio * elements.length))
          );
          onSelectIndex(idx);
        }}
        className="w-full h-[320px] cursor-pointer"
      />
    </div>
  );
}

/* 3. Live Animated Brushed-Chalk SVG Wave Field (Sound, Light, Fourier, Signals) */
function WaveFieldSVG({ elements, selectedIndex, onSelectIndex }: RendererProps) {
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

  const W = 560;
  const H = 330;
  const midY = 158;

  const makeWavePath = (freq: number, amp: number, ph: number) => {
    const pts: string[] = [];
    for (let x = 28; x <= W - 28; x += 6) {
      const t = (x - 28) / (W - 56);
      const y = midY - Math.sin(t * Math.PI * 2 * freq + ph) * amp;
      pts.push(`${x === 28 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[560px] h-auto max-h-[340px] overflow-visible select-none"
    >
      {/* Center equilibrium axis */}
      <line
        x1={28}
        y1={midY}
        x2={W - 28}
        y2={midY}
        stroke="#363d44"
        strokeWidth="1.2"
        strokeDasharray="5 5"
      />

      {elements.map((el, i) => {
        const isActive = i === selectedIndex;
        const freq = 1.4 + i * 0.9;
        const amp = 34 + ((el.value ?? 60) / 100) * 58;
        const pathD = makeWavePath(freq, amp, phase * (0.8 + i * 0.25));
        return (
          <path
            key={el.id}
            d={pathD}
            fill="none"
            stroke={isActive ? "#e5ad54" : "#98a0a6"}
            strokeOpacity={isActive ? 0.95 : 0.28}
            strokeWidth={isActive ? 3.2 : 1.4}
            strokeLinecap="round"
            filter={isActive ? "url(#chalk-grain)" : undefined}
            onClick={() => onSelectIndex(i)}
            className="cursor-pointer transition-opacity duration-300"
          />
        );
      })}

      {/* Bottom interactive wave legend */}
      <g>
        {elements.map((el, i) => {
          const x =
            elements.length === 1
              ? W / 2
              : 78 + (i / (elements.length - 1)) * (W - 156);
          const isActive = i === selectedIndex;
          return (
            <text
              key={`lbl-${el.id}`}
              x={x}
              y={312}
              textAnchor="middle"
              fill={isActive ? "#e5ad54" : "#8e959b"}
              fontSize={isActive ? "19" : "16"}
              className="font-chalk cursor-pointer"
              onClick={() => onSelectIndex(i)}
            >
              {el.label.length > 15 ? `${el.label.slice(0, 14)}…` : el.label}
            </text>
          );
        })}
      </g>
    </svg>
  );
}

/* 4. Brushed-Chalk Orbital Cycle Loop (CPU Cycle, Water/Carbon Cycle, Feedback Loops) */
function CycleLoopSVG({
  elements,
  selectedIndex,
  onSelectIndex,
  onAskElement,
}: RendererProps) {
  const W = 560;
  const H = 370;
  const cx = 280;
  const cy = 185;
  const R = 122;
  const count = elements.length;
  const ringPath = `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[560px] h-auto max-h-[380px] overflow-visible select-none"
    >
      {/* Continuous brushed-chalk orbital track */}
      <path
        d={ringPath}
        fill="none"
        stroke="#464f57"
        strokeWidth="2.2"
        strokeDasharray="7 5"
        filter="url(#chalk-grain)"
      />
      {/* Continuously orbiting warm-ochre pulse */}
      <circle r="5.5" fill="#e5ad54">
        <animateMotion dur="5.5s" repeatCount="indefinite" path={ringPath} />
      </circle>

      {/* Center active stage label */}
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        fill="#e5ad54"
        fontSize="24"
        className="font-chalk"
      >
        {elements[selectedIndex]?.label}
      </text>
      <text
        x={cx}
        y={cy + 18}
        textAnchor="middle"
        fill="#7d858c"
        fontSize="11"
        className="font-mono-tech"
      >
        STAGE {elements[selectedIndex]?.number} / 0{count}
      </text>

      {/* Evenly spaced nodes around the orbit */}
      {elements.map((el, i) => {
        const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
        const nx = cx + Math.cos(angle) * R;
        const ny = cy + Math.sin(angle) * R;
        const lx = cx + Math.cos(angle) * (R + 38);
        const ly = cy + Math.sin(angle) * (R + 34);
        const isActive = i === selectedIndex;
        const anchor =
          Math.abs(Math.cos(angle)) < 0.25
            ? "middle"
            : Math.cos(angle) > 0
              ? "start"
              : "end";

        return (
          <g
            key={el.id}
            onClick={() => onSelectIndex(i)}
            onDoubleClick={() => onAskElement(el.label)}
            className="cursor-pointer"
          >
            <circle
              cx={nx}
              cy={ny}
              r={isActive ? 16 : 13}
              fill={isActive ? "#d99b3e" : "#181c1f"}
              stroke={isActive ? "#f2efe6" : "#7c848b"}
              strokeWidth={isActive ? 2.4 : 1.6}
            />
            <text
              x={nx}
              y={ny + 4}
              textAnchor="middle"
              fill={isActive ? "#17140f" : "#f2efe6"}
              fontSize="11"
              fontWeight="700"
              className="font-mono-tech"
            >
              {el.number}
            </text>
            <text
              x={lx}
              y={ly + 5}
              textAnchor={anchor}
              fill={isActive ? "#e5ad54" : "#cfd5da"}
              fontSize={isActive ? "19" : "17"}
              className="font-chalk"
            >
              {el.label.length > 18 ? `${el.label.slice(0, 17)}…` : el.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* 5. Brushed-Chalk Animated Distribution / Ranking Bars (Probabilities, Sorting, Hierarchy) */
function DistributionBarsSVG({
  elements,
  selectedIndex,
  activeBeatIndex,
  onSelectIndex,
  onAskElement,
}: RendererProps) {
  const W = 560;
  const H = 340;
  const padL = 44;
  const padR = 28;
  const baseY = 278;
  const maxBarH = 200;
  const count = elements.length;
  const slotW = (W - padL - padR) / count;
  const barW = Math.min(64, slotW * 0.56);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full max-w-[560px] h-auto max-h-[350px] overflow-visible select-none"
    >
      {/* Chalk baseline */}
      <line
        x1={padL}
        y1={baseY}
        x2={W - padR}
        y2={baseY}
        stroke="#6c747b"
        strokeWidth="1.6"
        filter="url(#chalk-grain)"
      />

      {elements.map((el, i) => {
        const val = Math.max(10, Math.min(100, el.value ?? 35 + i * 16));
        const revealed = el.beatIndex <= activeBeatIndex;
        const barH = revealed ? (val / 100) * maxBarH : 12;
        const bx = padL + i * slotW + (slotW - barW) / 2;
        const by = baseY - barH;
        const isActive = i === selectedIndex;

        return (
          <g
            key={el.id}
            onClick={() => onSelectIndex(i)}
            onDoubleClick={() => onAskElement(el.label)}
            className="cursor-pointer"
          >
            <rect
              x={bx}
              y={by}
              width={barW}
              height={barH}
              rx={4}
              fill={
                isActive
                  ? "#d99b3e"
                  : revealed
                    ? "rgba(242,239,230,0.22)"
                    : "rgba(242,239,230,0.08)"
              }
              stroke={isActive ? "#f2efe6" : "#5a6269"}
              strokeWidth={isActive ? 2 : 1.2}
              style={{ transition: "all 600ms cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
            <text
              x={bx + barW / 2}
              y={by - 10}
              textAnchor="middle"
              fill={isActive ? "#e5ad54" : "#98a0a6"}
              fontSize="12"
              fontWeight="600"
              className="font-mono-tech"
            >
              {val}
              {el.unit ? el.unit : "%"}
            </text>
            <text
              x={bx + barW / 2}
              y={baseY + 28}
              textAnchor="middle"
              fill={isActive ? "#e5ad54" : "#cfd5da"}
              fontSize={isActive ? "19" : "17"}
              className="font-chalk"
            >
              {el.label.length > 13 ? `${el.label.slice(0, 12)}…` : el.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
