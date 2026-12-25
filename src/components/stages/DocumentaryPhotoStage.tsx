import { useEffect, useState } from "react";
import type { Scene } from "@/lib/schemas/lesson";

interface DocumentaryPhotoStageProps {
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

export default function DocumentaryPhotoStage({
  scene,
  activeBeatIndex,
  onSelectElement,
}: DocumentaryPhotoStageProps) {
  const doc = scene.documentary;
  const pins = doc?.pins ?? [];
  const syncedIndex = resolveActiveIndex(
    pins.map((p) => p.beatIndex),
    activeBeatIndex
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(syncedIndex);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedIndex(syncedIndex);
  }, [syncedIndex]);

  if (!doc || pins.length === 0) return null;

  const activeItem = pins[selectedIndex] ?? pins[0];
  const activeUrl = activeItem.imageUrl || doc.imageUrl;
  const activeTitle = activeItem.imageTitle || doc.imageTitle || activeItem.label;
  const showImage = Boolean(activeUrl) && !failedUrls[activeUrl ?? ""];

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
        {doc.statValue && (
          <div className="hidden sm:flex items-baseline gap-2.5 font-mono-tech shrink-0">
            <span className="text-xl font-semibold text-[#e5ad54] tabular-nums">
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

      {/* Asymmetric Veritasium/Vox Split: Ken Burns Filmstrip (60%) + Transparent Kinetic Editorial Rail (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 items-center">
        {/* Left: Beat-Synced Ken Burns Documentary Viewport (changes photo per beat!) */}
        <div className="lg:col-span-7 relative rounded-lg overflow-hidden bg-[#121517] border border-[#2b3136] aspect-[16/10] max-h-[430px] w-full">
          {showImage && activeUrl ? (
            <img
              key={activeUrl}
              src={activeUrl}
              alt={activeTitle}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [activeUrl]: true }))
              }
              className="w-full h-full object-cover animate-ken-burns opacity-95"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-2">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#d99b3e]">
                {activeItem.number} · {doc.kicker}
              </span>
              <span className="font-chalk text-4xl text-[#d8dde1]">
                {activeItem.label}
              </span>
            </div>
          )}

          {/* Subtle cinematic bottom vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(16,19,21,0.06) 0%, rgba(16,19,21,0.18) 60%, rgba(16,19,21,0.82) 100%)",
            }}
          />

          {/* Clean Lower-Third Editorial Label (zero fake blind pins!) */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4">
            <div key={activeItem.id} className="animate-chalk-fade">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#e5ad54]">
                {activeItem.number} / 0{pins.length}
              </span>
              <div className="font-chalk text-2xl sm:text-3xl text-[#f2efe6] leading-tight">
                {activeItem.label}
              </div>
            </div>

            {showImage && activeTitle && (
              <span className="hidden sm:inline-block font-mono-tech text-[10px] uppercase tracking-wider text-[#cfd5da]/80 max-w-[45%] truncate">
                {activeTitle}
              </span>
            )}
          </div>
        </div>

        {/* Right: 100% Transparent Kinetic Editorial Rail directly on the matte slate (ZERO nested cards!) */}
        <aside className="lg:col-span-5 flex flex-col justify-center">
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b] pb-3 mb-4 border-b border-[#2a3035]">
            {doc.kicker}
          </div>

          <div className="space-y-1">
            {pins.map((item, idx) => {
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
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`font-mono-tech text-xs tabular-nums ${
                        isActive ? "text-[#e5ad54] font-bold" : "text-[#636b72]"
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

                  {/* Kinetic expand-on-speak: only the active beat expands, keeping zero clutter */}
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
