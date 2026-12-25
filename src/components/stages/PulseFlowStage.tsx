import { useEffect, useState } from "react";
import type { Scene } from "@/lib/schemas/lesson";

interface PulseFlowStageProps {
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

export default function PulseFlowStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: PulseFlowStageProps) {
  const flow = scene.flow;
  const nodes = flow?.nodes ?? [];
  const syncedIndex = resolveActiveIndex(
    nodes.map((n) => n.beatIndex),
    activeBeatIndex
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(syncedIndex);

  useEffect(() => {
    setSelectedIndex(syncedIndex);
  }, [syncedIndex]);

  if (!flow || nodes.length === 0) return null;

  const focusedNode = nodes[selectedIndex] ?? nodes[0];
  const count = nodes.length;

  // Vertical chalk spine geometry (open slate, generous spacing, zero truncation!)
  const rowStep = count >= 5 ? 74 : count === 4 ? 88 : 108;
  const startY = 34;
  const svgH = startY * 2 + (count - 1) * rowStep;
  const spineX = 44;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full py-1 animate-chalk-fade">
      {/* Left 65%: Open Chalk-and-Ochre Signal Spine directly on the matte slate (ZERO cramped boxes) */}
      <div className="lg:col-span-8 flex flex-col justify-between min-w-0 pr-1">
        <div className="px-1">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] leading-tight">
            {scene.title}
          </h2>
          {flow.subtitle && (
            <p className="text-xs sm:text-sm text-[#98a0a6] mt-0.5 max-w-2xl">
              {flow.subtitle}
            </p>
          )}
        </div>

        <div className="flex-1 flex items-center py-2">
          <div className="relative w-full max-w-[680px]">
            {/* Continuous vertical chalk spine + animated warm-ochre signal pulses */}
            <svg
              width={88}
              height={svgH}
              viewBox={`0 0 88 ${svgH}`}
              className="absolute left-0 top-0 pointer-events-none select-none"
              aria-hidden="true"
            >
              {nodes.slice(0, -1).map((node, i) => {
                const y1 = startY + i * rowStep + 16;
                const y2 = startY + (i + 1) * rowStep - 16;
                const active =
                  node.beatIndex <= activeBeatIndex &&
                  nodes[i + 1].beatIndex <= activeBeatIndex;

                return (
                  <g key={`seg-${i}`}>
                    <line
                      x1={spineX}
                      y1={y1}
                      x2={spineX}
                      y2={y2}
                      stroke={active ? "#d99b3e" : "#353c42"}
                      strokeWidth={active ? "2.4" : "1.5"}
                      strokeDasharray={active ? undefined : "4 5"}
                    />
                    {active && (
                      <circle r="4" fill="#e5ad54">
                        <animateMotion
                          dur="1.4s"
                          repeatCount="indefinite"
                          path={`M ${spineX} ${y1} L ${spineX} ${y2}`}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Open Slate Nodes aligned cleanly along the spine — full untruncated text */}
            <div className="relative flex flex-col">
              {nodes.map((node, i) => {
                const isFocused = i === selectedIndex;
                const isRevealed = node.beatIndex <= activeBeatIndex;
                const edgeLabel = i > 0 ? flow.edgeLabels[i - 1] : undefined;

                return (
                  <div
                    key={node.id}
                    style={{ height: i === count - 1 ? 68 : rowStep }}
                    className="relative flex items-start"
                  >
                    {/* Transition verb floating cleanly between previous node and this node */}
                    {edgeLabel && (
                      <span
                        className={`pointer-events-none absolute -top-3.5 left-[78px] font-mono-tech text-[10px] uppercase tracking-wider ${
                          isRevealed ? "text-[#d99b3e]" : "text-[#636b72]"
                        }`}
                      >
                        ↓ {edgeLabel}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedIndex(i)}
                      onDoubleClick={() => onSelectElement(node.title)}
                      className={`group w-full flex items-center gap-5 pt-3.5 text-left transition-opacity duration-300 cursor-pointer ${
                        isFocused
                          ? "opacity-100"
                          : isRevealed
                            ? "opacity-85 hover:opacity-100"
                            : "opacity-50 hover:opacity-80"
                      }`}
                    >
                      {/* Circular Chalk/Ochre Node Marker centered on spineX=44 */}
                      <span
                        className={`ml-[28px] w-8 h-8 rounded-full font-mono-tech text-xs font-bold flex items-center justify-center border-2 shrink-0 transition-transform ${
                          isFocused
                            ? "bg-[#d99b3e] text-[#17140f] border-[#f2efe6] scale-110"
                            : node.accent && isRevealed
                              ? "bg-[#1d2124] text-[#e5ad54] border-[#d99b3e]"
                              : "bg-[#181c1f] text-[#cfd5da] border-[#444c53] group-hover:border-[#d99b3e]"
                        }`}
                      >
                        {node.stepLabel || `0${i + 1}`}
                      </span>

                      {/* Direct-on-Slate Chalk Title + Crisp Metric (NO box borders!) */}
                      <div className="min-w-0 flex-1 flex items-baseline justify-between gap-4 border-b border-transparent group-hover:border-[#2a3035] pb-1.5">
                        <div className="min-w-0">
                          <span
                            className={`font-chalk text-2xl sm:text-[26px] leading-none transition-colors ${
                              isFocused
                                ? "text-[#e5ad54]"
                                : "text-[#f2efe6] group-hover:text-[#e5ad54]"
                            }`}
                          >
                            {node.title}
                          </span>
                          {node.subtitle && (
                            <p className="text-xs sm:text-[13px] text-[#9ea6ac] mt-0.5 leading-snug">
                              {node.subtitle}
                            </p>
                          )}
                        </div>
                        {node.metric && (
                          <span
                            className={`hidden sm:inline-block font-mono-tech text-[11px] shrink-0 ${
                              isFocused || node.accent
                                ? "text-[#e5ad54]"
                                : "text-[#7d858c]"
                            }`}
                          >
                            {node.metric}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right 35%: Single Recessed Dieter Rams Stage Inspector Panel (matches InteractiveLabPanel!) */}
      <aside className="lg:col-span-4 flex flex-col justify-between bg-[#1e2225] border border-[#2f353a] rounded-xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
        <div>
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#2b3136]">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#98a0a6]">
              STAGE {focusedNode.stepLabel || `0${selectedIndex + 1}`} / 0{count}
            </span>
            <div className="flex items-center gap-1">
              {nodes.map((n, idx) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedIndex(idx)}
                  aria-label={`Inspect stage ${idx + 1}: ${n.title}`}
                  className={`w-6 h-5 rounded font-mono-tech text-[10px] transition-colors cursor-pointer ${
                    idx === selectedIndex
                      ? "bg-[#d99b3e] text-[#17140f] font-bold"
                      : "bg-[#181c1f] text-[#8e959b] hover:text-[#f2efe6] border border-[#2d3338]"
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Focused Stage Details */}
          <div className="space-y-3">
            <h3 className="text-xl font-semibold text-[#f2efe6] tracking-tight">
              {focusedNode.title}
            </h3>
            {focusedNode.metric && (
              <div className="font-mono-tech text-2xl font-bold text-[#e5ad54] tabular-nums">
                {focusedNode.metric}
              </div>
            )}
            {focusedNode.subtitle && (
              <p className="text-sm text-[#cfd5da] leading-relaxed">
                {focusedNode.subtitle}
              </p>
            )}

            <button
              type="button"
              onClick={() => onSelectElement(focusedNode.title)}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-mono-tech text-[#d99b3e] hover:text-[#e5ad54] cursor-pointer"
            >
              Ask about this stage →
            </button>
          </div>
        </div>

        {/* Takeaway anchored cleanly in inspector footer */}
        {flow.takeaway && (
          <div className="mt-6 pt-4 border-t border-[#2b3136]">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#d99b3e] mb-1.5">
              KEY TAKEAWAY
            </div>
            <p className="text-xs sm:text-sm text-[#cfd5da] leading-relaxed">
              {flow.takeaway}
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
