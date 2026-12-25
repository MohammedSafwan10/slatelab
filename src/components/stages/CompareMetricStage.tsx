import type { Scene } from "@/lib/schemas/lesson";

interface CompareMetricStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

export default function CompareMetricStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: CompareMetricStageProps) {
  const cmp = scene.compare;
  if (!cmp) return null;

  const eligible = cmp.metrics
    .map((m) => m.beatIndex)
    .filter((b) => b <= activeBeatIndex);
  const targetBeat =
    eligible.length > 0
      ? Math.max(...eligible)
      : Math.min(...cmp.metrics.map((m) => m.beatIndex));

  return (
    <div className="flex flex-col justify-between h-full py-1 animate-chalk-fade gap-5">
      <div className="px-1">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
          {scene.indexLabel} · {scene.shortTitle}
        </span>
        <h2 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] leading-tight">
          {scene.title}
        </h2>
      </div>

      {/* Zero-Card Editorial Split directly on the matte slate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left 7 cols: Open 2-Column Editorial Comparison separated by a single 1px hairline */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-7">
          {[cmp.left, cmp.right].map((side, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectElement(side.title)}
              className={`text-left flex flex-col justify-start cursor-pointer group ${
                idx === 1 ? "sm:border-l sm:border-[#2a3035] sm:pl-7" : ""
              }`}
            >
              <div className="pb-3 mb-4 border-b border-[#2a3035] flex items-baseline justify-between gap-2">
                <h3
                  className={`font-chalk text-3xl leading-none ${
                    side.accent ? "text-[#e5ad54]" : "text-[#f2efe6]"
                  }`}
                >
                  {side.title}
                </h3>
                {side.tag && (
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8e959b]">
                    {side.tag}
                  </span>
                )}
              </div>

              <ul className="space-y-3 text-sm text-[#cfd5da]">
                {side.points.map((pt, pIdx) => (
                  <li key={pIdx} className="flex items-start gap-2.5">
                    <span
                      className={`font-mono-tech mt-0.5 ${
                        side.accent ? "text-[#e5ad54]" : "text-[#6c747b]"
                      }`}
                    >
                      —
                    </span>
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>

        {/* Right 5 cols: Transparent Animated Head-to-Head Metric Bars directly on the slate */}
        <aside className="lg:col-span-5 lg:border-l lg:border-[#2a3035] lg:pl-7 flex flex-col justify-center">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b] pb-3 mb-5 border-b border-[#2a3035]">
            HEAD-TO-HEAD METRICS
          </div>

          <div className="space-y-5">
            {cmp.metrics.map((m, i) => {
              const revealed = m.beatIndex <= activeBeatIndex;
              const isCurrent = m.beatIndex === targetBeat;
              return (
                <div
                  key={i}
                  className={`space-y-2 pl-3 border-l-2 transition-all duration-300 ${
                    isCurrent
                      ? "border-[#e5ad54] opacity-100"
                      : revealed
                        ? "border-transparent opacity-85"
                        : "border-transparent opacity-40"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-[#e3e7ea] font-medium">
                      {m.label}
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#8e959b] shrink-0">
                      {m.leftDisplay} vs{" "}
                      <strong className="text-[#e5ad54]">
                        {m.rightDisplay}
                      </strong>
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-1.5 rounded-sm bg-[#252b30] overflow-hidden">
                      <div
                        style={{ width: `${revealed ? m.leftValue : 0}%` }}
                        className="h-full bg-[#7c848b] transition-all duration-700 ease-out"
                      />
                    </div>
                    <div className="h-1.5 rounded-sm bg-[#252b30] overflow-hidden">
                      <div
                        style={{ width: `${revealed ? m.rightValue : 0}%` }}
                        className="h-full bg-[#d99b3e] transition-all duration-700 ease-out"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-3 border-t border-[#2a3035] flex items-center gap-5 font-mono-tech text-[11px] text-[#98a0a6]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-1.5 rounded-[1px] bg-[#7c848b]" />
              {cmp.left.title}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-1.5 rounded-[1px] bg-[#d99b3e]" />
              {cmp.right.title}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
