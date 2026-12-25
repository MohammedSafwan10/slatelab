import { Plus, Volume2, VolumeX } from "lucide-react";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

interface TopBarProps {
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  muted: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeLevel: (level: LessonLevel) => void;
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
  muted,
  onChangeLanguage,
  onChangeLevel,
  onToggleMute,
  onOpenNewTopic,
}: TopBarProps) {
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
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#1e2225] border border-[#3a4148] hover:border-[#d99b3e] text-xs font-medium text-[#f2efe6] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-[#d99b3e]" />
          <span>New Topic</span>
        </button>

        <label className="sr-only" htmlFor="slatelab-lang">
          Lesson language
        </label>
        <select
          id="slatelab-lang"
          value={language}
          onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
          className="h-8 px-2.5 rounded-md bg-[#181c1f] border border-[#32383e] text-xs text-[#e3e7ea] focus:outline-none focus:border-[#d99b3e] cursor-pointer"
        >
          {(Object.keys(VOICE_PROFILES) as LanguageCode[]).map((code) => (
            <option key={code} value={code} className="bg-[#181c1f]">
              {VOICE_PROFILES[code].label}
            </option>
          ))}
        </select>

        <label className="sr-only" htmlFor="slatelab-level">
          Lesson depth
        </label>
        <select
          id="slatelab-level"
          value={level}
          onChange={(e) => onChangeLevel(e.target.value as LessonLevel)}
          className="hidden sm:block h-8 px-2.5 rounded-md bg-[#181c1f] border border-[#32383e] text-xs text-[#e3e7ea] focus:outline-none focus:border-[#d99b3e] cursor-pointer"
        >
          {LEVELS.map((l) => (
            <option key={l.id} value={l.id} className="bg-[#181c1f]">
              {l.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute teacher voice" : "Mute teacher voice"}
          title={muted ? "Voice muted (Silent Office Mode)" : "Bulbul v4 Voice On"}
          className={`h-8 w-8 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
            muted
              ? "bg-[#181c1f] border-[#32383e] text-[#7c848b]"
              : "bg-[#1e2225] border-[#3a4148] text-[#e5ad54]"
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
