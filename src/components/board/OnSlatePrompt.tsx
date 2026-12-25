import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface OnSlatePromptProps {
  recentTopics?: Array<{ id: string; topic: string }>;
  onSelectRecent?: (id: string) => void;
  onCancel: () => void;
  onTopic: (topic: string) => void;
  suggestions?: string[];
}

export default function OnSlatePrompt({
  recentTopics = [],
  onSelectRecent,
  onCancel,
  onTopic,
  suggestions = [],
}: OnSlatePromptProps) {
  const [topic, setTopic] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (topic.trim()) onTopic(topic.trim());
  }

  return (
    <div className="flex-1 flex flex-col justify-between py-4 px-2 max-w-2xl mx-auto w-full animate-chalk-fade">
      {/* Subtle top-left back link */}
      <div>
        <button
          type="button"
          onClick={onCancel}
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
                  value={topic}
              maxLength={200}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What shall we learn?"
              className="w-full bg-transparent font-chalk text-3xl sm:text-5xl text-[#f2efe6] placeholder:text-[#4e565d] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!topic.trim()}
              aria-label="Start lesson"
              className="h-10 w-10 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] flex items-center justify-center shrink-0 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <span className="block font-mono-tech text-[11px] text-[#666e75]">Press Enter · Esc to cancel</span>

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
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onTopic?.(item)}
              className="font-chalk text-xl text-[#b9c1c7] hover:text-[#e5ad54] transition-colors cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>
      </form>

      <div />
    </div>
  );
}
