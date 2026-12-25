import { useEffect, useState } from "react";
import type { Scene } from "@/lib/schemas/lesson";

interface DocumentaryPhotoStageProps {
  scene: Scene;
  activeBeatIndex: number;
  onSelectElement: (label: string) => void;
}

function resolveBeat(beatIndices: number[], activeBeatIndex: number): number {
  const eligible = beatIndices.filter((b) => b <= activeBeatIndex);
  if (eligible.length > 0) return Math.max(...eligible);
  return Math.min(...beatIndices);
}

export default function DocumentaryPhotoStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: DocumentaryPhotoStageProps) {
  const doc = scene.documentary;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [doc?.imageUrl]);

  if (!doc) return null;

  const targetBeat = resolveBeat(
    doc.pins.map((p) => p.beatIndex),
    activeBeatIndex
  );
  const showImage = Boolean(doc.imageUrl) && !imgError;

  return (
    <div className="flex flex-col h-full py-1 animate-chalk-fade gap-4">
      <div className="px-1 flex items-baseline justify-between gap-4 shrink-0">
        <div>
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
            {scene.indexLabel} · {scene.shortTitle}
          </span>
          <h2 className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] leading-tight">
            {scene.title}
          </h2>
        </div>
        {doc.statValue && (
          <div className="hidden sm:flex items-baseline gap-2 font-mono-tech shrink-0">
            <span className="text-lg font-semibold text-[#e5ad54]">
              {doc.statValue}
            </span>
            {doc.statLabel && (
              <span className="text-[11px] uppercase tracking-wider text-[#8e959b]">
                {doc.statLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Clean 2-Column Editorial Split: Constrained Photo Frame (58%) + Matte Breakdown (42%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
        {/* Left: Documentary Photo Frame with Animated Pulsing Callout Pins */}
        <div className="lg:col-span-7 relative rounded-xl overflow-hidden bg-[#141719] border border-[#2d3338] min-h-[260px] max-h-[440px]">
          {showImage ? (
            <img
              src={doc.imageUrl}
              alt={doc.imageTitle || scene.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover opacity-90"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-2">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#7d858c]">
                {doc.kicker}
              </span>
              <span className="font-chalk text-4xl text-[#5a6269]">
                {scene.title}
              </span>
            </div>
          )}

          {/* Subtle matte editorial bottom gradient for pin legibility */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(20,23,25,0.12) 0%, rgba(20,23,25,0.52) 100%)",
            }}
          />

          {/* Interactive Numbered Callout Pins synced to activeBeatIndex (flip left when xPct > 55) */}
          {doc.pins.map((pin) => {
            const isActive = pin.beatIndex === targetBeat;
            const isRevealed = pin.beatIndex <= activeBeatIndex;
            const flipLeft = pin.xPct > 55;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => onSelectElement(`${pin.label}: ${pin.detail}`)}
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 cursor-pointer group ${
                  isRevealed ? "opacity-100 scale-100" : "opacity-75 scale-95"
                }`}
              >
                <span
                  className={`relative w-7 h-7 rounded-full font-mono-tech text-xs font-bold flex items-center justify-center border-2 transition-transform ${
                    isActive
                      ? "bg-[#d99b3e] text-[#17140f] border-[#f2efe6] scale-110"
                      : "bg-[#181c1f] text-[#f2efe6] border-[#d99b3e] group-hover:scale-105"
                  }`}
                >
                  {pin.number}
                </span>
                <span
                  className={`absolute top-1/2 -translate-y-1/2 px-2 py-0.5 rounded font-mono-tech text-[11px] max-w-[195px] truncate border ${
                    flipLeft ? "right-full mr-2" : "left-full ml-2"
                  } ${
                    isActive
                      ? "bg-[#181c1f] text-[#e5ad54] border-[#d99b3e]"
                      : "bg-[#181c1f]/95 text-[#e6eaed] border-[#3d454c]"
                  }`}
                >
                  {pin.label}
                </span>
              </button>
            );
          })}

          {doc.imageTitle && showImage && (
            <div className="absolute bottom-2.5 left-3 font-mono-tech text-[10px] uppercase tracking-wider text-[#cfd5da]/80 bg-[#141719]/85 px-2 py-0.5 rounded max-w-[70%] truncate">
              {doc.imageTitle}
            </div>
          )}
        </div>

        {/* Right: Tactile Matte Editorial Breakdown Panel */}
        <aside className="lg:col-span-5 flex flex-col justify-between bg-[#1e2225] border border-[#2f353a] rounded-xl p-5">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#98a0a6] pb-3 mb-4 border-b border-[#2b3136]">
              {doc.kicker}
            </div>

            <div className="space-y-3">
              {doc.pins.map((pin) => {
                const isActive = pin.beatIndex === targetBeat;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => onSelectElement(pin.label)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#24292d] border-[#d99b3e]"
                        : "bg-[#181c1f] border-[#2b3136] hover:border-[#475057] opacity-75"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`font-mono-tech text-xs font-bold ${
                          isActive ? "text-[#e5ad54]" : "text-[#7d858c]"
                        }`}
                      >
                        {pin.number}
                      </span>
                      <span className="text-sm font-semibold text-[#f2efe6]">
                        {pin.label}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#b9c1c7] mt-1.5 leading-relaxed pl-5">
                      {pin.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {doc.statValue && (
            <div className="mt-4 pt-3.5 border-t border-[#2b3136] flex items-baseline justify-between sm:hidden">
              <span className="font-mono-tech text-xs text-[#98a0a6]">
                {doc.statLabel}
              </span>
              <span className="font-mono-tech text-lg font-bold text-[#e5ad54]">
                {doc.statValue}
              </span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
