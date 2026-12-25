import { useState } from "react";
import { Loader2, Play, Send, Volume2, X } from "lucide-react";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";

interface RaiseHandCardProps {
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  sceneTitle: string;
  clickedElement: string;
  recentNarration?: string;
  onClose: () => void;
  onResume: () => void;
  onAddMarginNote: (elementLabel: string, note: string) => void;
  onSpeakText: (text: string) => void;
}

interface TutorReply {
  spokenAnswer: string;
  caption: string;
  marginNote: string;
  analogy?: string;
}

export default function RaiseHandCard({
  topic,
  language,
  level,
  sceneTitle,
  clickedElement,
  recentNarration,
  onClose,
  onResume,
  onAddMarginNote,
  onSpeakText,
}: RaiseHandCardProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<TutorReply | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cleanContextLabel = (clickedElement || sceneTitle)
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/raise-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          language,
          level,
          sceneTitle,
          clickedElement: cleanContextLabel,
          recentNarration,
          question: question.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not get answer");

      const tutorReply = data.reply as TutorReply;
      setReply(tutorReply);
      setQuestion("");
      if (tutorReply.marginNote) {
        onAddMarginNote(cleanContextLabel, tutorReply.marginNote);
      }
      if (tutorReply.spokenAnswer) {
        onSpeakText(tutorReply.spokenAnswer);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach tutor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      role="region"
      aria-label="Raise Hand — Ask a doubt"
      className="shrink-0 bg-[#171b1e] border-b border-[#2b3136] px-4 sm:px-7 py-3 animate-chalk-fade"
    >
      <div className="max-w-[1320px] mx-auto space-y-2.5">
        {/* Teacher answer strip (dark matte, zero white glare, zero board overlap) */}
        {reply && (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-2.5 border-b border-[#252b30]">
            <div className="space-y-1 min-w-0">
              <p className="text-sm text-[#f2efe6] leading-relaxed">
                {reply.caption}
              </p>
              {reply.analogy && (
                <p className="text-xs text-[#9ea6ac] leading-relaxed">
                  <span className="text-[#d99b3e] mr-1.5">Analogy:</span>
                  {reply.analogy}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSpeakText(reply.spokenAnswer)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1f2428] border border-[#32383e] hover:border-[#d99b3e] text-xs text-[#d8dde1] shrink-0 cursor-pointer self-start"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#d99b3e]" />
              Replay
            </button>
          </div>
        )}

        {/* Inline matte input bar */}
        <form
          onSubmit={handleAsk}
          className="flex flex-wrap sm:flex-nowrap items-center gap-2.5"
        >
          <span className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#d99b3e] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#d99b3e]" />
            {cleanContextLabel}
          </span>

          <div className="flex-1 min-w-[200px] flex items-center gap-2 bg-[#121517] border border-[#2f353a] focus-within:border-[#d99b3e] rounded-md px-3 py-1.5">
            <input
              type="text"
              autoFocus
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                reply
                  ? "Ask a follow-up doubt..."
                  : "Ask anything about this step..."
              }
              className="flex-1 bg-transparent text-sm text-[#f2efe6] placeholder:text-[#687077] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              aria-label="Send doubt"
              className="p-1 rounded text-[#d99b3e] hover:text-[#e5ad54] disabled:opacity-35 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onResume}
            className="h-8 px-3 rounded-md bg-[#1f2428] border border-[#343b41] hover:border-[#d99b3e] text-xs font-medium text-[#f2efe6] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Play className="w-3 h-3 fill-current text-[#d99b3e]" />
            Resume
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded text-[#7c848b] hover:text-[#f2efe6] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {error && (
          <p className="text-xs font-mono-tech text-[#f28b82]">{error}</p>
        )}
      </div>
    </section>
  );
}
