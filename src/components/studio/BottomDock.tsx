import { useMemo, useRef, useState } from "react";
import { Hand, Pause, Play } from "lucide-react";

export interface DockSceneItem {
  id: string;
  indexLabel: string;
  shortTitle: string;
  durationSec: number;
  ready: boolean;
}

interface BottomDockProps {
  scenes: DockSceneItem[];
  activeSceneIndex: number;
  caption: string;
  isPlaying: boolean;
  isSpeaking: boolean;
  elapsedSec: number;
  totalSec: number;
  onTogglePlay: () => void;
  onScrubToSec: (targetSec: number, commit: boolean) => void;
  onRaiseHand: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

const BAR_HEIGHTS = [35, 65, 95, 55, 85, 45, 70, 30];

export default function BottomDock({
  scenes,
  activeSceneIndex,
  caption,
  isPlaying,
  isSpeaking,
  elapsedSec,
  totalSec,
  onTogglePlay,
  onScrubToSec,
  onRaiseHand,
}: BottomDockProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [draggingSec, setDraggingSec] = useState<number | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    pct: number;
    sec: number;
    label: string;
  } | null>(null);

  const safeTotal = Math.max(1, totalSec);
  const displaySec = draggingSec ?? elapsedSec;

  const segments = useMemo(() => {
    let cursor = 0;
    return scenes.map((sc) => {
      const start = cursor;
      const dur = Math.max(1, sc.durationSec);
      cursor += dur;
      return {
        ...sc,
        startSec: start,
        endSec: cursor,
        widthPct: (dur / safeTotal) * 100,
      };
    });
  }, [scenes, safeTotal]);

  function secFromClientX(clientX: number): number {
    const el = trackRef.current;
    if (!el) return displaySec;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    return ratio * safeTotal;
  }

  function findSegmentLabel(sec: number): string {
    const found =
      segments.find((s) => sec >= s.startSec && sec <= s.endSec) ??
      segments[segments.length - 1];
    return found ? `${found.indexLabel} ${found.shortTitle}` : "";
  }

  const activeSeg = segments[activeSceneIndex];

  return (
    <footer className="shrink-0 bg-[#121517] select-none">
      {/* Synced Caption Strip directly below walnut chalk rail */}
      {caption && (
        <div className="px-4 py-2 text-center border-b border-[#1d2226] min-h-[38px] flex items-center justify-center">
          <p className="text-sm sm:text-[15px] text-[#ebe8df] font-normal max-w-3xl">
            {caption}
          </p>
        </div>
      )}

      {/* YouTube-style Segmented Chapter Scrubber Bar (zero clutter, drag to any second) */}
      <div className="px-4 sm:px-7 pt-2.5 pb-1">
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="Lesson timeline scrubber"
          aria-valuemin={0}
          aria-valuemax={Math.round(safeTotal)}
          aria-valuenow={Math.round(displaySec)}
          aria-valuetext={`${formatClock(displaySec)} of ${formatClock(safeTotal)} — ${activeSeg?.shortTitle ?? ""}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              onScrubToSec(Math.min(safeTotal, displaySec + 5), true);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              onScrubToSec(Math.max(0, displaySec - 5), true);
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const sec = secFromClientX(e.clientX);
            setDraggingSec(sec);
            onScrubToSec(sec, false);
          }}
          onPointerMove={(e) => {
            const sec = secFromClientX(e.clientX);
            const pct = (sec / safeTotal) * 100;
            setHoverInfo({ pct, sec, label: findSegmentLabel(sec) });
            if (draggingSec !== null) {
              setDraggingSec(sec);
              onScrubToSec(sec, false);
            }
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            if (draggingSec !== null) {
              const sec = secFromClientX(e.clientX);
              setDraggingSec(null);
              setHoverInfo(null);
              onScrubToSec(sec, true);
            }
          }}
          onPointerCancel={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingSec(null);
            setHoverInfo(null);
          }}
          onPointerLeave={() => {
            if (draggingSec === null) setHoverInfo(null);
          }}
          className="group relative py-2 touch-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d99b3e] rounded"
        >
          {/* Floating hover chapter preview tooltip */}
          {hoverInfo && (
            <div
              style={{
                left: `${Math.min(92, Math.max(8, hoverInfo.pct))}%`,
              }}
              className="pointer-events-none absolute top-5 -translate-x-1/2 px-2 py-0.5 rounded bg-[#1d2125] border border-[#343b41] font-mono-tech text-[11px] text-[#f2efe6] whitespace-nowrap z-20 shadow-md"
            >
              <span className="text-[#d99b3e] mr-1.5">
                {formatClock(hoverInfo.sec)}
              </span>
              {hoverInfo.label}
            </div>
          )}

          {/* Segmented Chapter Track */}
          <div className="relative flex items-center gap-[3px] h-1.5 group-hover:h-2 transition-all">
            {segments.map((seg) => {
              const segFill =
                displaySec >= seg.endSec
                  ? 100
                  : displaySec <= seg.startSec
                    ? 0
                    : ((displaySec - seg.startSec) /
                        Math.max(1, seg.endSec - seg.startSec)) *
                      100;

              return (
                <div
                  key={seg.id}
                  style={{ width: `${seg.widthPct}%` }}
                  className={`relative h-full rounded-[2px] overflow-hidden ${
                    seg.ready ? "bg-[#2c3237]" : "bg-[#1e2226]"
                  }`}
                >
                  <div
                    style={{ width: `${segFill}%` }}
                    className="h-full bg-[#d99b3e]"
                  />
                </div>
              );
            })}

            {/* Tactile Scrub Handle Dot */}
            <span
              style={{
                left: `${Math.min(100, Math.max(0, (displaySec / safeTotal) * 100))}%`,
              }}
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#e5ad54] border-2 border-[#121517] transition-transform ${
                draggingSec !== null
                  ? "scale-115"
                  : "scale-0 group-hover:scale-100"
              }`}
            />
          </div>
        </div>
      </div>

      {/* Clean Single-Row Player Controls */}
      <div className="px-4 sm:px-7 pb-3 pt-0.5 flex items-center justify-between gap-3">
        {/* Left: Play/Pause + Live Clock + Active Chapter Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause lesson" : "Play lesson"}
            className="h-9 px-2.5 rounded-md bg-transparent border border-transparent hover:border-[#2d3338] hover:text-[#e5ad54] text-[#f2efe6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>

          <span className="font-mono-tech text-xs tabular-nums text-[#a4acb2] shrink-0">
            {formatClock(displaySec)}{" "}
            <span className="text-[#565d63]">/</span> {formatClock(safeTotal)}
          </span>

          {activeSeg && (
            <div className="hidden sm:flex items-center gap-1.5 min-w-0 pl-2 border-l border-[#252b30]">
              <span className="font-mono-tech text-xs text-[#d99b3e] shrink-0">
                {activeSeg.indexLabel}
              </span>
              <span className="text-xs text-[#d0d6db] truncate">
                {activeSeg.shortTitle}
              </span>
            </div>
          )}
        </div>

        {/* Right: Flat Audio Level Bars + Warm-Ochre Raise Hand Button */}
        <div className="flex items-center gap-4 shrink-0">
          <div
            className="hidden sm:flex items-end gap-[3px] h-5"
            aria-label={isSpeaking ? "Teacher speaking" : "Audio idle"}
          >
            {BAR_HEIGHTS.map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${isSpeaking ? h : 22}%`,
                  animationDelay: `${i * 80}ms`,
                }}
                className={`w-[3px] rounded-[1px] transition-all ${
                  isSpeaking
                    ? "bg-[#d99b3e] audio-bar-active"
                    : "bg-[#3d444a]"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onRaiseHand}
            className="h-9 px-4 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            <span>Raise Hand</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
