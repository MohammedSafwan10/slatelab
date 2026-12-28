import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ArrowUp, Loader2, Play, Square, Volume2, X } from "lucide-react";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import type { AnswerPart } from "@/components/liveboard/useAnswer";

interface RaiseHandCardProps {
  topic: string;
  /** The words of the photographed page, when the lesson teaches one. */
  page?: string;
  language: LanguageCode;
  level: LessonLevel;
  sceneTitle: string;
  recentNarration?: string;
  muted: boolean;
  speaking: boolean;
  onClose: () => void;
  onResume: () => void;
  onAddMarginNote: (note: string) => void;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  /** An answered doubt goes into the learner's notes. */
  onAnswered: (doubt: { question: string; answer: string }) => void;
  /** A drawn answer goes to the board piece by piece, and the board speaks it. */
  drawing: { running: boolean; receive: (part: AnswerPart) => void; replay: () => void; finish: () => void; clear: () => void };
}

interface TutorReply {
  /** Shown and spoken, word for word. */
  answer: string;
  marginNote: string;
}

const QUICK = ["Explain it more simply", "Give me an example", "Why does this matter?"];
const QUIET_BUTTON = "inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-[#343b41] bg-[#1e2225] px-3 text-sm text-[#f2efe6] transition-colors hover:border-[#d99b3e]";

/** The doubt panel. It takes the player's place under the chalk rail, so it never covers the board. */
export default function RaiseHandCard({
  topic,
  page,
  language,
  level,
  sceneTitle,
  recentNarration,
  muted,
  speaking,
  onClose,
  onResume,
  onAddMarginNote,
  onSpeakText,
  onStopSpeaking,
  onAnswered,
  drawing,
}: RaiseHandCardProps) {
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<TutorReply | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const previous = useRef<{ question: string; answer: string } | undefined>(undefined);

  // A reply that arrives after the panel has closed must not start talking over the lesson.
  useEffect(() => () => request.current?.abort(), []);

  const talking = drawn ? drawing.running : speaking;

  async function ask(text: string) {
    const doubt = text.trim();
    if (doubt.length < 2 || loading) return;
    onStopSpeaking();
    drawing.clear();
    const controller = new AbortController();
    request.current = controller;
    // Given up on only when nothing has arrived for a while; a long answer keeps resetting it.
    let timeout = setTimeout(() => controller.abort("timeout"), 20_000);
    let spoken = "";
    setAsked(doubt);
    setQuestion("");
    setReply(null);
    setDrawn(false);
    setError("");
    setLoading(true);

    try {
      const res = await apiFetch("/api/raise-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          topic: topic.slice(0, 200),
          page,
          language,
          level,
          sceneTitle: sceneTitle.slice(0, 120),
          recentNarration: recentNarration?.slice(0, 600),
          previous: previous.current,
          question: doubt,
        }),
      });
      // A proxy error page is not JSON.
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error || "Your teacher could not answer. Try again.");

      const keep = (answer: string) => {
        previous.current = { question: doubt, answer: answer.slice(0, 400) };
        onAnswered({ question: doubt, answer });
      };
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let answered = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (controller.signal.aborted) return;
        if (done) break;
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort("timeout"), 20_000);
        const lines = (buffer + value).split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const msg = JSON.parse(line);
          if (msg.type === "error") throw new Error(msg.error);
          if (msg.type === "reply") {
            answered = true;
            const answer = msg.reply as TutorReply;
            setReply(answer);
            setLoading(false);
            keep(answer.answer);
            if (answer.marginNote) onAddMarginNote(answer.marginNote);
            onSpeakText(answer.answer);
            continue;
          }
          if (msg.type === "step") {
            spoken = `${spoken} ${msg.step.say}`.trim();
            setReply({ answer: spoken, marginNote: "" });
            setDrawn(true);
            setLoading(false);
          }
          if (msg.type === "answered") {
            answered = true;
            setLoading(false);
            if (spoken) keep(spoken);
          }
          drawing.receive(msg as AnswerPart);
        }
      }
      if (!answered) throw new Error("The answer stopped part-way. Try again.");
    } catch (err) {
      if (controller.signal.aborted && controller.signal.reason !== "timeout") return;
      // Let what was drawn finish playing.
      drawing.receive({ type: "answered" });
      setError(
        controller.signal.aborted
          ? "That took too long. Try again."
          : err instanceof TypeError
            ? "No connection. Check your internet and try again."
            : err instanceof Error
              ? err.message
              : "Your teacher could not answer. Try again.",
      );
      // Keep the question, so trying again is one press.
      setQuestion(doubt);
    } finally {
      clearTimeout(timeout);
      setLoading(false);
      input.current?.focus();
    }
  }

  return (
    <section aria-label="Raise Hand" className="animate-chalk-fade shrink-0 bg-[#171b1e] px-4 pb-4 pt-3 sm:px-7 [@media(max-height:500px)]:py-2">
      <div className="mx-auto max-w-3xl space-y-3 [@media(max-height:500px)]:space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm text-[#98a0a6]">
            <span className="max-sm:hidden">Asking about </span>
            <span className="text-[#f2efe6]">{sceneTitle}</span>
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" onClick={onResume} className={QUIET_BUTTON}>
              <Play className="h-3.5 w-3.5 fill-current text-[#d99b3e]" aria-hidden="true" />
              Resume<span className="max-sm:hidden"> lesson</span>
            </button>
            <button type="button" onClick={onClose} aria-label="Close" title="Close (Esc)" className="grid h-9 w-9 cursor-pointer place-items-center rounded-md text-[#98a0a6] hover:bg-[#1e2225] hover:text-[#f2efe6]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div aria-live="polite">
          {(loading || reply) && (
            <div className="max-h-[30dvh] space-y-2 overflow-y-auto border-l-2 border-[#d99b3e] pl-3 [@media(max-height:500px)]:max-h-[16dvh] [@media(max-height:500px)]:space-y-1">
              <p className="break-words text-sm text-[#98a0a6] [@media(max-height:500px)]:hidden">{asked}</p>
              {loading && (
                <p className="flex items-center gap-2 text-sm text-[#f2efe6]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#d99b3e]" aria-hidden="true" />
                  Thinking...
                </p>
              )}
              {reply && (
                <>
                  <p className="break-words text-[15px] leading-relaxed text-[#f2efe6]">{reply.answer}</p>
                  {!muted && (
                    <button type="button" onClick={() => (talking ? (drawn ? drawing.finish() : onStopSpeaking()) : drawn ? drawing.replay() : onSpeakText(reply.answer))} className="inline-flex h-8 cursor-pointer items-center gap-1.5 text-sm text-[#d99b3e] hover:text-[#e5ad54]">
                      {talking ? <Square className="h-3 w-3 fill-current" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
                      {talking ? "Stop voice" : "Hear it again"}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
          {error && <p className="text-sm text-[#f28b82]">{error}</p>}
        </div>

        {!reply && !loading && (
          <ul className="flex flex-wrap gap-2 [@media(max-height:500px)]:hidden">
            {QUICK.map((text) => (
              <li key={text}>
                <button type="button" onClick={() => void ask(text)} className={QUIET_BUTTON}>
                  {text}
                </button>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(question);
          }}
          className="flex h-12 items-center [@media(max-height:500px)]:h-10 gap-2 rounded-md border border-[#343b41] bg-[#121517] pl-3 pr-1.5 focus-within:border-[#d99b3e]"
        >
          <input
            ref={input}
            type="text"
            autoFocus
            value={question}
            maxLength={500}
            aria-label="Your question"
            enterKeyHint="send"
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              // Enter that only confirms a Hindi or Tamil keyboard suggestion must not send.
              if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault();
            }}
            placeholder={reply ? "Ask a follow-up..." : "Type your question..."}
            className="min-w-0 flex-1 bg-transparent text-base text-[#f2efe6] placeholder:text-[#7c848b] focus:outline-none"
          />
          <button type="submit" disabled={loading || question.trim().length < 2} aria-label="Send question" className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-md bg-[#d99b3e] text-[#17140f] [@media(max-height:500px)]:h-8 hover:bg-[#e5ad54] disabled:cursor-default disabled:bg-[#2b3136] disabled:text-[#7c848b]">
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
