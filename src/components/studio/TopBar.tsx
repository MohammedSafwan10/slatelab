import { ArrowRight, ChevronDown, Loader2, Plus, Volume2, VolumeX } from "lucide-react";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

interface TopBarProps {
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  lessonLevel: LessonLevel;
  muted: boolean;
  translating?: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeLevel: (level: LessonLevel) => void;
  onReteachAtLevel: () => void;
  onToggleMute: () => void;
  onOpenNewTopic: () => void;
}

const LEVELS: Array<{ id: LessonLevel; label: string }> = [
  { id: "eli5", label: "ELI5" },
  { id: "college", label: "College" },
  { id: "deep", label: "Deep Dive" },
];

export default function TopBar({
  topic,
  language,
  level,
  lessonLevel,
  muted,
  translating = false,
  onChangeLanguage,
  onChangeLevel,
  onReteachAtLevel,
  onToggleMute,
  onOpenNewTopic,
}: TopBarProps) {
  const levelLabel = LEVELS.find((l) => l.id === level)?.label ?? level;
  const levelDiffers = level !== lessonLevel;
  return (
    <header className="h-14 shrink-0 bg-[#141719] border-b border-[#262c31] px-4 sm:px-7 flex items-center justify-between gap-3">
      {/* Left: Crisp SlateLab Wordmark + Active Topic */}
      <div className="flex items-center gap-4 min-w-0">
        <a
          href="/"
          className="text-lg sm:text-xl font-semibold tracking-tight text-[#f2efe6] shrink-0"
        >
          Slate<span className="text-[#d99b3e]">Lab</span>
        </a>
        <span className="hidden md:inline text-[#3c4349]">/</span>
        <span className="hidden md:inline text-sm text-[#9ea6ac] truncate">
          {topic}
        </span>
      </div>

      {/* Right: New Topic + Language + Level + Mute (flat matte outlined pills, exact mockup style) */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenNewTopic}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-transparent border border-[#2d3338] hover:border-[#d99b3e] hover:bg-[#1e2225]/50 text-xs font-medium text-[#f2efe6] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#d99b3e]" />
          <span>New Topic</span>
        </button>

        <label className="sr-only" htmlFor="slatelab-lang">
          Lesson language
        </label>
        <div className="relative flex items-center">
          <select
            id="slatelab-lang"
            value={language}
            disabled={translating}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="appearance-none h-8 pl-2.5 pr-7 rounded-md bg-transparent border border-[#2d3338] hover:border-[#4b535b] text-xs text-[#e3e7ea] whitespace-nowrap shrink-0 focus:outline-none focus:border-[#d99b3e] cursor-pointer disabled:opacity-60"
          >
            {(Object.keys(VOICE_PROFILES) as LanguageCode[]).map((code) => (
              <option key={code} value={code} className="bg-[#181c1f]">
                {VOICE_PROFILES[code].label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#8e959b] absolute right-2" />
          {translating && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#d99b3e] ml-1.5 shrink-0" />
          )}
        </div>

        <label className="sr-only" htmlFor="slatelab-level">
          Lesson depth
        </label>
        <div className="relative hidden sm:flex items-center">
          <select
            id="slatelab-level"
            value={level}
            onChange={(e) => onChangeLevel(e.target.value as LessonLevel)}
            className="appearance-none h-8 pl-2.5 pr-7 rounded-md bg-transparent border border-[#2d3338] hover:border-[#4b535b] text-xs text-[#e3e7ea] whitespace-nowrap shrink-0 focus:outline-none focus:border-[#d99b3e] cursor-pointer"
          >
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id} className="bg-[#181c1f]">
                {l.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none w-3.5 h-3.5 text-[#8e959b] absolute right-2" />
        </div>

        {levelDiffers && (
          <button
            type="button"
            onClick={onReteachAtLevel}
            className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] font-semibold text-xs transition-colors cursor-pointer"
            title={`Rebuild "${topic}" at ${levelLabel} depth`}
          >
            <span>Re-teach ({levelLabel})</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute teacher voice" : "Mute teacher voice"}
          title={muted ? "Voice muted (Silent Office Mode)" : "Bulbul v4 Voice On"}
          className={`h-8 w-8 rounded-md bg-transparent border flex items-center justify-center transition-colors cursor-pointer ${
            muted
              ? "border-[#2d3338] text-[#7c848b] hover:text-[#cfd5da]"
              : "border-[#2d3338] hover:border-[#d99b3e] text-[#e5ad54]"
          }`}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </header>
  );
}
