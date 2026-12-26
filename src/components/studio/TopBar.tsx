import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";
import AccountMenu from "@/components/account/AccountMenu";
import type { Me } from "@/lib/account";

interface TopBarProps {
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  lessonLevel: LessonLevel;
  muted: boolean;
  translating?: boolean;
  /** A lesson is still arriving, so its language cannot change yet. */
  busy?: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeLevel: (level: LessonLevel) => void;
  onReteachAtLevel: () => void;
  onToggleMute: () => void;
  onOpenNewTopic: () => void;
  /** On the home board there is no topic to leave or replace. */
  home?: boolean;
  me: Me;
  onSignIn: () => void;
}

const LEVELS: Array<{ id: LessonLevel; label: string; hint: string }> = [
  { id: "eli5", label: "ELI5", hint: "Simple intuition" },
  { id: "college", label: "College", hint: "Mechanics & math" },
  { id: "deep", label: "Deep Dive", hint: "Rigorous & advanced" },
];

interface MenuOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
}

function SlateMenu<T extends string>({
  label,
  value,
  options,
  disabled = false,
  align = "right",
  columns = 1,
  className = "",
  onChange,
}: {
  label: string;
  value: T;
  options: MenuOption<T>[];
  disabled?: boolean;
  align?: "left" | "right";
  columns?: 1 | 2;
  className?: string;
  onChange: (next: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const active = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-transparent text-xs whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 ${
          open
            ? "bg-[#1e2225] text-[#f2efe6]"
            : "text-[#cfd5da] hover:bg-[#1e2225]/70 hover:text-[#f2efe6]"
        }`}
      >
        <span>{active?.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#7c848b] transition-transform duration-150 ${
            open ? "rotate-180 text-[#d99b3e]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`absolute top-full mt-1.5 rounded-lg bg-[#14181b] border border-[#2f353b] p-1 shadow-[0_16px_40px_rgba(0,0,0,0.85)] z-50 ${
            columns === 2
              ? "w-[316px] grid grid-cols-2 gap-0.5 max-sm:fixed max-sm:inset-x-2 max-sm:top-14 max-sm:w-auto"
              : "min-w-[188px]"
          } ${align === "right" ? "right-0" : "left-0"}`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setOpen(false);
                  if (opt.value !== value) onChange(opt.value);
                }}
                className={`w-full px-2.5 py-2 rounded-md text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#21262a] text-[#e5ad54]"
                    : "text-[#d4dade] hover:bg-[#1d2226] hover:text-[#f2efe6]"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium leading-tight">
                    {opt.label}
                  </div>
                  {opt.sublabel && (
                    <div className="text-[10px] font-mono-tech text-[#7c848b] mt-0.5">
                      {opt.sublabel}
                    </div>
                  )}
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#e5ad54] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function TopBar({
  topic,
  language,
  level,
  lessonLevel,
  muted,
  translating = false,
  busy = false,
  onChangeLanguage,
  onChangeLevel,
  onReteachAtLevel,
  onToggleMute,
  onOpenNewTopic,
  home = false,
  me,
  onSignIn,
}: TopBarProps) {
  const levelLabel = LEVELS.find((l) => l.id === level)?.label ?? level;
  const levelDiffers = !home && level !== lessonLevel;

  const languageOptions: MenuOption<LanguageCode>[] = (
    Object.keys(VOICE_PROFILES) as LanguageCode[]
  ).map((code) => ({
    value: code,
    label: VOICE_PROFILES[code].label,
    sublabel: VOICE_PROFILES[code].nativeName,
  }));

  const levelOptions: MenuOption<LessonLevel>[] = LEVELS.map((l) => ({
    value: l.id,
    label: l.label,
    sublabel: l.hint,
  }));

  return (
    <header className="relative z-40 h-14 shrink-0 bg-[#141719] border-b border-[#262c31] px-4 sm:px-7 flex items-center justify-between gap-3">
      {/* Left: Crisp SlateLab Wordmark + Active Topic */}
      <div className="flex items-center gap-4 min-w-0">
        <a
          href="/"
          className="flex items-center gap-2 text-lg sm:text-xl font-semibold tracking-tight text-[#f2efe6] shrink-0"
        >
          <img src="/favicon.svg" alt="" width="26" height="26" className="max-[419px]:hidden" />
          <span>Slate<span className="text-[#d99b3e]">Lab</span></span>
        </a>
        {topic && <span className="hidden md:inline text-[#3c4349]">/</span>}
        <span className="hidden md:inline text-sm text-[#9ea6ac] truncate">
          {topic}
        </span>
      </div>

      {/* Right: Borderless transparent controls + custom matte dropdowns */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!home && (
          <button
            type="button"
            onClick={onOpenNewTopic}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-transparent hover:bg-[#1e2225]/70 text-xs font-medium text-[#f2efe6] hover:text-[#e5ad54] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#d99b3e]" />
            <span className="max-[419px]:sr-only">New Topic</span>
          </button>
        )}

        <div className="flex items-center">
          <SlateMenu
            label="Lesson language"
            value={language}
            options={languageOptions}
            columns={2}
            disabled={translating || busy}
            onChange={onChangeLanguage}
          />
          {translating && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#d99b3e] ml-1 shrink-0" />
          )}
        </div>

        <SlateMenu
          label="Lesson depth"
          value={level}
          options={levelOptions}
          className={home ? "" : "hidden sm:block"}
          onChange={onChangeLevel}
        />

        {levelDiffers && (
          <button
            type="button"
            onClick={onReteachAtLevel}
            className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] font-semibold text-xs transition-colors cursor-pointer ml-1"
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
          className={`h-8 w-8 rounded-md bg-transparent hover:bg-[#1e2225]/70 flex items-center justify-center transition-colors cursor-pointer ${
            muted
              ? "text-[#6c747b] hover:text-[#cfd5da]"
              : "text-[#e5ad54]"
          }`}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
        </button>
        <AccountMenu me={me} onSignIn={onSignIn} />
      </div>
    </header>
  );
}
