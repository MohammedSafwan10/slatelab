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

  const eligibleFrames = trace.frames.filter(
    (f) => f.beatIndex <= activeBeatIndex
  );
  const activeFrame =
    eligibleFrames.length > 0
      ? eligibleFrames.reduce((best, f) =>
          f.beatIndex >= best.beatIndex ? f : best
        )
      : trace.frames[0];

  return (
    <div className="flex flex-col h-full py-1 animate-chalk-fade gap-5">
      <div className="px-1 flex items-baseline justify-between gap-4">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] leading-tight">
            {scene.title}
          </h2>
        </div>
        <span className="font-mono-tech text-xs text-[#8e959b] shrink-0">
          {trace.filename} · Step {activeBeatIndex + 1}/{scene.beats.length}
        </span>
      </div>

      {/* Zero-Card Transparent Split directly on the matte slate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left 62%: Borderless Code Walkthrough directly on the slate */}
        <div className="lg:col-span-7 font-mono-tech text-xs sm:text-sm space-y-1 overflow-x-auto">
          {trace.lines.map((line, i) => {
            const lineNo = i + 1;
            const isActive = activeFrame?.activeLines.includes(lineNo);
            return (
              <button
                key={lineNo}
                type="button"
                onClick={() => onSelectElement(`Line ${lineNo}: ${line.trim()}`)}
                className={`w-full text-left flex items-center gap-4 px-3 py-1.5 transition-all cursor-pointer border-l-2 ${
                  isActive
                    ? "bg-[#d99b3e]/12 text-[#f2efe6] border-[#e5ad54]"
                    : "text-[#8e959b] hover:text-[#d8dde1] border-transparent"
                }`}
              >
                <span className="w-5 text-right text-[#555d64] select-none shrink-0 tabular-nums">
                  {lineNo}
                </span>
                <span className="whitespace-pre">{line}</span>
              </button>
            );
          })}
        </div>

        {/* Right 38%: Transparent Live Execution Variable Rail directly on the slate */}
        <aside className="lg:col-span-5 lg:border-l lg:border-[#2a3035] lg:pl-7 flex flex-col justify-center">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b] pb-3 mb-4 border-b border-[#2a3035]">
            LIVE EXECUTION STATE
          </div>

          <div className="divide-y divide-[#252b30]">
            {activeFrame?.variables.map((v, vIdx) => (
              <button
                key={`${v.name}-${vIdx}`}
                type="button"
                onClick={() => onSelectElement(`${v.name} = ${v.value}`)}
                className={`w-full flex items-baseline justify-between gap-4 py-3 pl-3 border-l-2 transition-colors cursor-pointer ${
                  v.changed
                    ? "border-[#e5ad54]"
                    : "border-transparent hover:border-[#4b535b]"
                }`}
              >
                <span className="font-mono-tech text-xs text-[#98a0a6]">
                  {v.name}
                </span>
                <span
                  className={`font-mono-tech text-base font-semibold tabular-nums ${
                    v.changed ? "text-[#e5ad54]" : "text-[#f2efe6]"
                  }`}
                >
                  {v.value}
                </span>
              </button>
            ))}
          </div>

          {activeFrame?.note && (
            <div className="mt-6 pt-4 border-t border-[#2a3035]">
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
