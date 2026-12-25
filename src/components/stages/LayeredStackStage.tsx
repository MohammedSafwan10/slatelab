import { useEffect, useState } from "react";
import type { Scene } from "@/lib/schemas/lesson";

interface LayeredStackStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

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

export default function LayeredStackStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: LayeredStackStageProps) {
  const layered = scene.layered;
  const items = layered?.items ?? [];
  const syncedIndex = resolveActiveIndex(
    items.map((it) => it.beatIndex),
    activeBeatIndex
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(syncedIndex);

  useEffect(() => {
    setSelectedIndex(syncedIndex);
  }, [syncedIndex]);

  if (!layered || items.length === 0) return null;

  const count = items.length;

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
        {layered.statValue && (
          <div className="hidden sm:flex items-baseline gap-2.5 font-mono-tech shrink-0">
            <span className="text-xl font-semibold text-[#e5ad54] tabular-nums">
              {layered.statValue}
            </span>
            {layered.statLabel && (
              <span className="text-[11px] uppercase tracking-wider text-[#8e959b]">
                {layered.statLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Zero-Card Editorial Split: Brushed-Chalk SVG Diagram (58%) + Transparent Kinetic Rail (42%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left: Brushed-Chalk Concentric Rings OR Isometric Exploded Layers */}
        <div className="lg:col-span-7 flex items-center justify-center">
          {layered.variant === "rings" ? (
            <svg
              viewBox="0 0 560 380"
              className="w-full max-w-[560px] h-auto max-h-[390px] overflow-visible select-none"
              role="img"
              aria-label={scene.title}
            >
              {items.map((item, i) => {
                // Outer ring is index 0, innermost core is index count-1
                const maxR = 162;
                const minR = 46;
                const r =
                  count === 1
                    ? maxR
                    : maxR - (i / (count - 1)) * (maxR - minR);
                const cx = 215;
                const cy = 192;
                const isActive = i === selectedIndex;
                const isRevealed = item.beatIndex <= activeBeatIndex;

                // Exact point on this ring's right arc + clean elbow leader to spaced right label
                const angle =
                  count === 1
                    ? 0
                    : -0.62 + (i / (count - 1)) * 1.24;
                const dotX = cx + Math.cos(angle) * r;
                const dotY = cy + Math.sin(angle) * r;
                const calloutY = 74 + i * (236 / Math.max(1, count - 1));
                const elbowX = 376;

                return (
                  <g
                    key={item.id}
                    onClick={() => setSelectedIndex(i)}
                    onDoubleClick={() => onSelectElement(item.label)}
                    className="cursor-pointer transition-opacity duration-300"
                    opacity={isActive ? 1 : isRevealed ? 0.84 : 0.62}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={isActive ? "rgba(217,155,62,0.12)" : "rgba(242,239,230,0.025)"}
                      stroke={isActive ? "#e5ad54" : "#7c848b"}
                      strokeWidth={isActive ? "2.8" : "1.5"}
                      strokeDasharray={isActive ? undefined : "5 4"}
                      filter="url(#chalk-grain)"
                    />

                    {/* Crisp 2-segment elbow leader from exact ring point to right label */}
                    <polyline
                      points={`${dotX.toFixed(1)},${dotY.toFixed(1)} ${elbowX},${calloutY} 402,${calloutY}`}
                      fill="none"
                      stroke={isActive ? "#e5ad54" : "#4a5259"}
                      strokeWidth={isActive ? "1.6" : "1.1"}
                    />
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r={isActive ? 4.5 : 3.2}
                      fill={isActive ? "#e5ad54" : "#98a0a6"}
                    />
                    <text
                      x={412}
                      y={calloutY + 5}
                      fill={isActive ? "#e5ad54" : "#cfd5da"}
                      fontSize={isActive ? "21" : "18"}
                      className="font-chalk"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <svg
              viewBox="0 0 560 390"
              className="w-full max-w-[560px] h-auto max-h-[400px] overflow-visible select-none"
              role="img"
              aria-label={scene.title}
            >
              {/* Exploded Isometric Chalk Layers (top-down stack) */}
              {items.map((item, i) => {
                const isActive = i === selectedIndex;
                const isRevealed = item.beatIndex <= activeBeatIndex;
                const stepY = count >= 5 ? 64 : count === 4 ? 76 : 94;
                const topY = 58 + i * stepY;
                const lift = isActive ? -6 : 0;
                const cy = topY + lift;

                // Isometric diamond/slab centered at x=205
                const cx = 205;
                const rx = 148;
                const ry = 34;
                const depth = 14;
                const topFace = `M ${cx} ${cy - ry} L ${cx + rx} ${cy} L ${cx} ${cy + ry} L ${cx - rx} ${cy} Z`;
                const leftSide = `M ${cx - rx} ${cy} L ${cx} ${cy + ry} L ${cx} ${cy + ry + depth} L ${cx - rx} ${cy + depth} Z`;
                const rightSide = `M ${cx + rx} ${cy} L ${cx} ${cy + ry} L ${cx} ${cy + ry + depth} L ${cx + rx} ${cy + depth} Z`;

                return (
                  <g
                    key={item.id}
                    onClick={() => setSelectedIndex(i)}
                    onDoubleClick={() => onSelectElement(item.label)}
                    className="cursor-pointer transition-all duration-300"
                    opacity={isActive ? 1 : isRevealed ? 0.84 : 0.62}
                  >
                    <path
                      d={leftSide}
                      fill={isActive ? "rgba(217,155,62,0.18)" : "rgba(24,28,31,0.85)"}
                      stroke={isActive ? "#d99b3e" : "#4a5259"}
                      strokeWidth="1.2"
                    />
                    <path
                      d={rightSide}
                      fill={isActive ? "rgba(217,155,62,0.10)" : "rgba(20,23,25,0.85)"}
                      stroke={isActive ? "#d99b3e" : "#4a5259"}
                      strokeWidth="1.2"
                    />
                    <path
                      d={topFace}
                      fill={isActive ? "rgba(217,155,62,0.16)" : "rgba(30,34,37,0.82)"}
                      stroke={isActive ? "#e5ad54" : "#7c848b"}
                      strokeWidth={isActive ? "2.4" : "1.4"}
                      filter="url(#chalk-grain)"
                    />

                    {/* Layer index inside slab */}
                    <text
                      x={cx}
                      y={cy + 5}
                      textAnchor="middle"
                      fill={isActive ? "#e5ad54" : "#98a0a6"}
                      fontSize="12"
                      fontWeight="600"
                      className="font-mono-tech"
                    >
                      {item.number}
                    </text>

                    {/* Leader line to crisp right chalk label */}
                    <line
                      x1={cx + rx + 6}
                      y1={cy}
                      x2={394}
                      y2={cy}
                      stroke={isActive ? "#e5ad54" : "#3a4148"}
                      strokeWidth={isActive ? "1.6" : "1"}
                    />
                    <circle
                      cx={cx + rx + 6}
                      cy={cy}
                      r={isActive ? 3.8 : 2.5}
                      fill={isActive ? "#e5ad54" : "#6c747b"}
                    />
                    <text
                      x={404}
                      y={cy + 5}
                      fill={isActive ? "#e5ad54" : "#cfd5da"}
                      fontSize={isActive ? "21" : "18"}
                      className="font-chalk"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Right: 100% Transparent Kinetic Editorial Rail directly on the matte slate */}
        <aside className="lg:col-span-5 flex flex-col justify-center">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b] pb-3 mb-4 border-b border-[#2a3035]">
            {layered.kicker}
          </div>

          <div className="space-y-1">
            {items.map((item, idx) => {
              const isActive = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  onDoubleClick={() => onSelectElement(item.label)}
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
                        {item.number}
                      </span>
                      <span
                        className={`transition-colors ${
                          isActive
                            ? "font-chalk text-2xl sm:text-[26px] text-[#f2efe6] leading-none"
                            : "text-sm font-medium text-[#8e959b] hover:text-[#cfd5da]"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {item.metric && isActive && (
                      <span className="font-mono-tech text-xs text-[#e5ad54] shrink-0">
                        {item.metric}
                      </span>
                    )}
                  </div>

                  {isActive && (
                    <div className="pl-7 mt-2 space-y-2 animate-chalk-fade">
                      <p className="text-sm text-[#cfd5da] leading-relaxed">
                        {item.detail}
                      </p>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectElement(`${item.label}: ${item.detail}`);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            onSelectElement(`${item.label}: ${item.detail}`);
                          }
                        }}
                        className="inline-block font-mono-tech text-[11px] text-[#d99b3e] hover:text-[#e5ad54]"
                      >
                        Ask about {item.label} →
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
