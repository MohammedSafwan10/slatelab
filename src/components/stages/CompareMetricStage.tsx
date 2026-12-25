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

  return (
    <div className="flex flex-col justify-between h-full py-1 animate-chalk-fade gap-4">
      <div className="px-1">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
          {scene.indexLabel} · {scene.shortTitle}
        </span>
        <h2 className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] leading-tight">
          {scene.title}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 items-stretch">
        {/* Left 7 cols: Crisp 2-Column Editorial Comparison */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[cmp.left, cmp.right].map((side, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectElement(side.title)}
              className={`text-left p-5 rounded-xl border flex flex-col justify-between cursor-pointer transition-colors ${
                side.accent
                  ? "bg-[#202428] border-[#d99b3e]/80"
                  : "bg-[#1a1e21] border-[#2e3439] hover:border-[#495259]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#2b3136]">
                  <h3
                    className={`font-chalk text-2xl ${
                      side.accent ? "text-[#e5ad54]" : "text-[#f2efe6]"
                    }`}
                  >
                    {side.title}
                  </h3>
                  {side.tag && (
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#98a0a6] bg-[#141719] px-2 py-0.5 rounded">
                      {side.tag}
                    </span>
                  )}
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-[#cfd5da]">
                  {side.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2">
                      <span className="text-[#d99b3e] font-mono-tech mt-0.5">
                        —
                      </span>
                      <span className="leading-relaxed">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </button>
          ))}
        </div>

        {/* Right 5 cols: Animated Metric Comparison Bars */}
        <aside className="lg:col-span-5 bg-[#1e2225] border border-[#2f353a] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#98a0a6] pb-3 mb-4 border-b border-[#2b3136]">
              HEAD-TO-HEAD METRICS
            </div>
            <div className="space-y-4">
              {(() => {
                const eligible = cmp.metrics
                  .map((m) => m.beatIndex)
                  .filter((b) => b <= activeBeatIndex);
                const targetBeat =
                  eligible.length > 0
                    ? Math.max(...eligible)
                    : Math.min(...cmp.metrics.map((m) => m.beatIndex));

                return cmp.metrics.map((m, i) => {
                  const revealed = m.beatIndex <= activeBeatIndex;
                  const isCurrent = m.beatIndex === targetBeat;
                  return (
                    <div
                      key={i}
                      className={`space-y-2 p-2.5 -mx-2.5 rounded-lg border transition-all duration-300 ${
                        isCurrent
                          ? "bg-[#23282c] border-[#d99b3e]/60 opacity-100"
                          : revealed
                            ? "border-transparent opacity-90"
                            : "border-transparent opacity-45"
                      }`}
                    >
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-[#d8dde1] font-medium">
                        {m.label}
                      </span>
                      <span className="font-mono-tech text-[11px] text-[#98a0a6]">
                        {m.leftDisplay} vs{" "}
                        <strong className="text-[#e5ad54]">
                          {m.rightDisplay}
                        </strong>
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 rounded-sm bg-[#2a3035] overflow-hidden">
                        <div
                          style={{ width: `${revealed ? m.leftValue : 0}%` }}
                          className="h-full bg-[#7c848b] transition-all duration-700 ease-out"
                        />
                      </div>
                      <div className="h-2 rounded-sm bg-[#2a3035] overflow-hidden">
                        <div
                          style={{ width: `${revealed ? m.rightValue : 0}%` }}
                          className="h-full bg-[#d99b3e] transition-all duration-700 ease-out"
                        />
                      </div>
                    </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#2b3136] flex items-center gap-4 font-mono-tech text-[11px] text-[#98a0a6]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#7c848b]" />
              {cmp.left.title}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#d99b3e]" />
              {cmp.right.title}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
