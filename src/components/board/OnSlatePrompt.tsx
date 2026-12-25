import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from "lucide-react";
import type {
  LanguageCode,
  Lesson,
  LessonLevel,
  LessonOutline,
} from "@/lib/schemas/lesson";
import { SHOWCASE_LESSONS } from "@/lib/presets/showcaseLessons";

interface OnSlatePromptProps {
  language: LanguageCode;
  level: LessonLevel;
  recentTopics?: Array<{ id: string; topic: string }>;
  onSelectRecent?: (id: string) => void;
  onCancel: () => void;
  onSelectPreset: (lesson: Lesson) => void;
  onOutlineReady: (outline: LessonOutline, imageBase64?: string) => void;
}

export default function OnSlatePrompt({
  language,
  level,
  recentTopics = [],
  onSelectRecent,
  onCancel,
  onSelectPreset,
  onOutlineReady,
}: OnSlatePromptProps) {
  const [topic, setTopic] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3.8 * 1024 * 1024) {
      setError("Keep images under 3.8 MB.");
      return;
    }
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setError("PNG, JPG, or WebP only.");
      return;
    }
    setError(null);
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setImageBase64(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTopic =
      topic.trim() || (imageBase64 ? "Explain this textbook diagram" : "");
    if (!cleanTopic || loading) return;

    setLoading(true);
    setError(null);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Stage 1 (~1.5s): plan bespoke scenes & chapter names for this specific topic
      const res = await fetch("/api/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: cleanTopic,
          language,
          level,
          imageBase64: imageBase64 ?? undefined,
        }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not plan lesson");
      onOutlineReady(data.outline as LessonOutline, imageBase64 ?? undefined);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Could not plan lesson");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-between py-4 px-2 max-w-2xl mx-auto w-full animate-chalk-fade">
      {/* Subtle top-left back link */}
      <div>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#8e959b] hover:text-[#f2efe6] transition-colors cursor-pointer disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to board
        </button>
      </div>

      {/* Center: Pure On-Slate Chalk Prompt (zero modal box, zero sparkles) */}
      <form onSubmit={handleSubmit} className="my-auto py-8 space-y-6">
        <div className="space-y-3">
          <label
            htmlFor="on-slate-topic"
            className="block font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8e959b]"
          >
            New Board
          </label>

          <div className="flex items-center gap-3 border-b-2 border-[#363d43] focus-within:border-[#d99b3e] pb-2 transition-colors">
            <input
              id="on-slate-topic"
              type="text"
              autoFocus
              disabled={loading}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What shall we learn?"
              className="w-full bg-transparent font-chalk text-3xl sm:text-5xl text-[#f2efe6] placeholder:text-[#4e565d] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || (!topic.trim() && !imageBase64)}
              aria-label="Start lesson"
              className="h-10 w-10 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] flex items-center justify-center shrink-0 disabled:opacity-35 transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Quiet Photo Attach + Live Status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#98a0a6] hover:text-[#f2efe6] transition-colors cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#d99b3e]" />
              {imageName ? imageName : "Attach photo"}
            </button>
            {imageName && (
              <button
                type="button"
                onClick={() => {
                  setImageBase64(null);
                  setImageName(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                aria-label="Remove photo"
                className="text-[#7c848b] hover:text-[#f2efe6] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {loading ? (
            <span className="font-mono-tech text-xs text-[#d99b3e]">
              Planning custom scenes...
            </span>
          ) : (
            <span className="font-mono-tech text-[11px] text-[#666e75]">
              Press Enter · Esc to cancel
            </span>
          )}
        </div>

        {error && (
          <p className="font-mono-tech text-xs text-[#f28b82]">{error}</p>
        )}

        {/* Recent saved boards (if any) */}
        {recentTopics.length > 0 && (
          <div className="pt-5 border-t border-[#252b30] flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#d99b3e]">
              Recent
            </span>
            {recentTopics.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={loading}
                onClick={() => onSelectRecent?.(item.id)}
                className="font-chalk text-xl text-[#f2efe6] hover:text-[#e5ad54] transition-colors cursor-pointer disabled:opacity-40"
              >
                {item.topic}
              </button>
            ))}
          </div>
        )}

        {/* Quiet 1-line preset links directly on the slate */}
        <div className="pt-6 border-t border-[#252b30] flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#6a7279]">
            Or try
          </span>
          {SHOWCASE_LESSONS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={loading}
              onClick={() => onSelectPreset(preset)}
              className="font-chalk text-xl text-[#b9c1c7] hover:text-[#e5ad54] transition-colors cursor-pointer disabled:opacity-40"
            >
              {preset.topic}
            </button>
          ))}
        </div>
      </form>

      <div />
    </div>
  );
}
