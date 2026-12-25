import type { Scene } from "@/lib/schemas/lesson";

interface CodeTraceStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

export default function CodeTraceStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: CodeTraceStageProps) {
  const trace = scene.codeTrace;
  if (!trace) return null;

  const eligibleFrames = trace.frames.filter((f) => f.beatIndex <= activeBeatIndex);
  const activeFrame =
    eligibleFrames.length > 0
      ? eligibleFrames.reduce((best, f) =>
          f.beatIndex >= best.beatIndex ? f : best
        )
      : trace.frames[0];

  return (
    <div className="flex flex-col h-full py-1 animate-chalk-fade gap-4">
      <div className="px-1">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
          {scene.indexLabel} · {scene.shortTitle}
        </span>
        <h2 className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] leading-tight">
          {scene.title}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
        {/* Left 62%: Crisp Code Walkthrough with Animated Active-Line Spotlight */}
        <div className="lg:col-span-7 bg-[#1a1e21] border border-[#2f353a] rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#282e33] flex items-center justify-between">
            <span className="font-mono-tech text-xs text-[#98a0a6]">
              {trace.filename}
            </span>
            <span className="font-mono-tech text-[11px] text-[#d99b3e]">
              Step {activeBeatIndex + 1} / {scene.beats.length}
            </span>
          </div>

          <div className="p-4 font-mono-tech text-xs sm:text-sm space-y-1 overflow-x-auto flex-1">
            {trace.lines.map((line, i) => {
              const lineNo = i + 1;
              const isActive = activeFrame?.activeLines.includes(lineNo);
              return (
                <button
                  key={lineNo}
                  type="button"
                  onClick={() => onSelectElement(`Line ${lineNo}: ${line.trim()}`)}
                  className={`w-full text-left flex items-center gap-3 px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#d99b3e]/16 text-[#f2efe6] border-l-2 border-[#e5ad54]"
                      : "text-[#8e959b] hover:text-[#d8dde1] border-l-2 border-transparent"
                  }`}
                >
                  <span className="w-5 text-right text-[#586067] select-none shrink-0">
                    {lineNo}
                  </span>
                  <span className="whitespace-pre">{line}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 38%: Live Execution State / Variables Inspector */}
        <aside className="lg:col-span-5 bg-[#1e2225] border border-[#2f353a] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#98a0a6] pb-3 mb-4 border-b border-[#2b3136]">
              LIVE EXECUTION STATE
            </div>

            <div className="space-y-2.5">
              {activeFrame?.variables.map((v, vIdx) => (
                <button
                  key={`${v.name}-${vIdx}`}
                  type="button"
                  onClick={() => onSelectElement(`${v.name} = ${v.value}`)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    v.changed
                      ? "bg-[#252a2e] border-[#d99b3e]"
                      : "bg-[#181c1f] border-[#2b3136]"
                  }`}
                >
                  <span className="font-mono-tech text-xs text-[#98a0a6]">
                    {v.name}
                  </span>
                  <span
                    className={`font-mono-tech text-sm font-semibold tabular-nums ${
                      v.changed ? "text-[#e5ad54]" : "text-[#f2efe6]"
                    }`}
                  >
                    {v.value}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {activeFrame?.note && (
            <div className="mt-5 pt-3.5 border-t border-[#2b3136]">
              <p className="text-sm text-[#cfd5da] leading-relaxed">
                {activeFrame.note}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
