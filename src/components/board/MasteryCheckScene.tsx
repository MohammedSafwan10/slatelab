import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { ArrowRight, Check, HelpCircle, Loader2, RotateCcw, X } from "lucide-react";
import type { Scene } from "@/lib/schemas/lesson";

interface MasteryCheckSceneProps {
  topic: string;
  scene: Scene;
  onReplayLesson: () => void;
  /** A wrong answer goes into the learner's notes. */
  onMistake: (mistake: { question: string; yours: string; right?: string; why: string }) => void;
}

interface Grade {
  understood: boolean;
  close: boolean;
  /** Graded by Sarvam Prism, not by matching the right choice. */
  prism?: boolean;
}

export default function MasteryCheckScene({
  topic,
  scene,
  onReplayLesson,
  onMistake,
}: MasteryCheckSceneProps) {
  const check = scene.check;
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Grade | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);

  if (!check) return null;

  const missed = (yours: string) =>
    check && onMistake({ question: check.prompt, yours, right: check.correct, why: check.expectedConcept });

  async function evaluateAnswer(submittedText: string) {
    if (!submittedText.trim() || !check || loading) return;
    // A tapped choice is either the right one or not. Only the learner's own words need a model.
    if (check.correct && check.quickChoices?.includes(submittedText)) {
      setError(null);
      setResult({ understood: submittedText === check.correct, close: false });
      if (submittedText !== check.correct) missed(submittedText);
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await apiFetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          question: check.prompt,
          expectedConcept: check.expectedConcept,
          userAnswer: submittedText.trim(),
          correct: check.correct,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not check your answer. Try again.");
      setResult({ ...(data as Grade), prism: true });
      if (!(data as Grade).understood) missed(submittedText.trim());
    } catch (e) {
      setError(e instanceof TypeError ? "No connection. Check your internet and try again." : e instanceof Error ? e.message : "Could not check your answer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col justify-between h-full py-2 animate-chalk-fade max-w-2xl mx-auto w-full">
      {/* Chalk question directly on the slate */}
      <div>
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#d99b3e]">
          {scene.indexLabel} · {scene.shortTitle}
        </span>
        <h2 className="font-chalk text-3xl sm:text-4xl text-[#f2efe6] mt-1 leading-snug">
          {check.prompt}
        </h2>
      </div>

      {/* Borderless chalk choices + ruled chalk answer line (zero SaaS cards) */}
      <div className="my-auto py-5 space-y-6">
        {check.quickChoices && check.quickChoices.length > 0 && (
          <div className="divide-y divide-[#242a2f] border-y border-[#242a2f]">
            {check.quickChoices.map((choice, idx) => {
              const selected = answer === choice;
              // Once graded, the tick belongs to the right answer and a wrong pick gets a cross.
              const right = result !== null && (check.correct ? choice === check.correct : selected && result.understood);
              const wrong = result !== null && selected && !result.understood && !right;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setAnswer(choice);
                    void evaluateAnswer(choice);
                  }}
                  className={`w-full text-left py-3.5 px-1 flex items-baseline gap-3.5 transition-colors cursor-pointer group ${
                    wrong
                      ? "text-[#f28b82]"
                      : selected || right
                        ? "text-[#e5ad54]"
                        : "text-[#d4dade] hover:text-[#f2efe6]"
                  }`}
                >
                  <span
                    className={`font-mono-tech text-xs shrink-0 ${
                      wrong
                        ? "text-[#f28b82] font-semibold"
                        : selected || right
                          ? "text-[#e5ad54] font-semibold"
                          : "text-[#6e767d] group-hover:text-[#d99b3e]"
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span className="text-sm sm:text-[15px] leading-relaxed flex-1">
                    {choice}
                  </span>
                  {right && <Check aria-label="Right answer" className="w-4 h-4 text-[#e5ad54] shrink-0 self-center" />}
                  {wrong && <X aria-label="Not the answer" className="w-4 h-4 text-[#f28b82] shrink-0 self-center" />}
                </button>
              );
            })}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void evaluateAnswer(answer);
          }}
          className="flex items-center gap-3 border-b border-[#343b41] focus-within:border-[#d99b3e] pb-2 transition-colors"
        >
          <input
            type="text"
            value={answer}
            maxLength={600}
            aria-label="Your answer"
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Or write your own 1-line explanation..."
            className="flex-1 bg-transparent text-sm text-[#f2efe6] placeholder:text-[#666e75] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !answer.trim()}
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs uppercase tracking-wider text-[#d99b3e] hover:text-[#e5ad54] disabled:opacity-35 cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <>
                <span>Check</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        {error && (
          <p className="text-xs font-mono-tech text-[#f28b82]">{error}</p>
        )}

        {/* Teacher's chalk margin grade — clean left-accent bar directly on the slate */}
        {result && (
          <div
            // On a phone the grade lands below the fold.
            ref={(el) => el?.scrollIntoView({ block: "nearest" })}
            className={`pl-4 border-l-2 space-y-1.5 animate-chalk-fade ${
              result.understood ? "border-[#e5ad54]" : "border-[#d96b52]"
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span
                className={`font-chalk text-2xl ${
                  result.understood ? "text-[#e5ad54]" : "text-[#f28b82]"
                }`}
              >
                {result.understood
                  ? "Spot on!"
                  : result.close
                    ? "Almost there"
                    : "Not quite"}
              </span>
              {result.prism && <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#7c848b]">Checked by Sarvam Prism</span>}
            </div>
            {!result.understood && check.correct && <p className="text-sm text-[#e5ad54]">Right answer: {check.correct}</p>}
            <p className="text-sm text-[#cfd5da] leading-relaxed">
              {check.expectedConcept}
            </p>
            {!result.understood && (
              <button
                type="button"
                onClick={onReplayLesson}
                className="pt-1 inline-flex items-center gap-1.5 text-xs font-mono-tech text-[#d99b3e] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay the lesson
              </button>
            )}
          </div>
        )}
      </div>

      {check.hint && (
        <div className="pt-2 border-t border-[#22272c]">
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-[#7c848b] hover:text-[#e5ad54] cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {showHint ? check.hint : "Hint"}
          </button>
        </div>
      )}
    </div>
  );
}
