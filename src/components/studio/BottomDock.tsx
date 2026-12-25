import { useMemo, useRef, useState } from "react";
import { Captions, CaptionsOff, Hand, Maximize, Pause, Play, SkipBack, SkipForward } from "lucide-react";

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
  /** 0..1 through the current sentence. */
  progress: number;
  captionsOn: boolean;
  onToggleCaptions: () => void;
  rate: number;
  onCycleRate: () => void;
  onStep: (delta: number) => void;
  onFullscreen: () => void;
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

const ICON_BUTTON = "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-md text-[#cfd5da] transition-colors hover:bg-[#1e2225] hover:text-[#e5ad54]";

export default function BottomDock({
  scenes,
  activeSceneIndex,
  caption,
  isPlaying,
  progress,
  captionsOn,
  onToggleCaptions,
  rate,
  onCycleRate,
  onStep,
  onFullscreen,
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
      {/* Captions sit straight under the chalk rail. The height is fixed so the board never jumps. */}
      {caption && (
        <div className="flex h-[4.5rem] items-center justify-center overflow-y-auto px-4 sm:h-16">
          <p className="max-w-3xl text-center text-[15px] leading-snug sm:text-lg">
            {caption.split(" ").map((word, i, all) => (
              <span key={i} className={i <= progress * all.length ? "text-[#f2efe6]" : "text-[#6e767d]"}>
                {word}{" "}
              </span>
            ))}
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

      <div className="flex items-center justify-between gap-1 px-2 pb-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={() => onStep(-1)} aria-label="Previous step" title="Previous (←)" className={`${ICON_BUTTON} max-[359px]:hidden`}>
            <SkipBack className="h-4 w-4 fill-current" />
          </button>
          <button type="button" onClick={onTogglePlay} aria-label={isPlaying ? "Pause lesson" : "Play lesson"} title="Play or pause (Space)" className={ICON_BUTTON}>
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
          </button>
          <button type="button" onClick={() => onStep(1)} aria-label="Next step" title="Next (→)" className={ICON_BUTTON}>
            <SkipForward className="h-4 w-4 fill-current" />
          </button>
          <span className="ml-1 hidden shrink-0 font-mono-tech text-xs tabular-nums text-[#a4acb2] min-[520px]:inline">
            {formatClock(displaySec)} <span className="text-[#565d63]">/</span> {formatClock(safeTotal)}
          </span>
          {activeSeg && <span className="ml-3 hidden truncate border-l border-[#2b3136] pl-3 text-sm text-[#d0d6db] md:inline">{activeSeg.shortTitle}</span>}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={onCycleRate} aria-label={`Voice speed ${rate} times`} title="Voice speed" className={`${ICON_BUTTON} font-mono-tech text-xs`}>
            {rate}×
          </button>
          <button type="button" onClick={onToggleCaptions} aria-label="Captions" aria-pressed={captionsOn} title="Captions (C)" className={`${ICON_BUTTON} ${captionsOn ? "text-[#e5ad54]" : ""}`}>
            {captionsOn ? <Captions className="h-5 w-5" /> : <CaptionsOff className="h-5 w-5" />}
          </button>
          <button type="button" onClick={onFullscreen} aria-label="Full screen" title="Full screen (F)" className={`${ICON_BUTTON} max-sm:hidden`}>
            <Maximize className="h-4 w-4" />
          </button>
          <button type="button" onClick={onRaiseHand} aria-label="Raise Hand" className="ml-1 inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-[#d99b3e] px-3 text-sm font-semibold text-[#17140f] transition-colors hover:bg-[#e5ad54] sm:px-4">
            <Hand className="h-4 w-4" />
            <span className="max-sm:hidden">Raise Hand</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
