/** The home board: one question, one line to write on, and lessons to pick up. */
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CHALK, MUTED, OCHRE, Stroke } from "@/components/liveboard/chalk";
import SnapPage from "./SnapPage";

interface OnSlatePromptProps {
  recentTopics?: Array<{ id: string; topic: string; detail: string }>;
  onSelectRecent?: (id: string) => void;
  /** Present only when there is a lesson to go back to. */
  onCancel?: () => void;
  onTopic: (topic: string) => void;
  /** A photographed page, already read. */
  onPage: (title: string, text: string) => void;
  allowPage: () => boolean;
  /** A starter card: a lesson already recorded. */
  onStarter: (slug: string, topic: string) => void;
}

/** Each starter shows the kind of drawing the lesson will make. */
const STARTERS = [
  {
    slug: "binary-search",
    topic: "How binary search works",
    shows: "You run the search",
    sketch: (
      <>
        {[0, 1, 2, 3, 4].map((i) => (
          <Stroke key={i} shape={["rect", 12 + i * 20, 20, 17, 20]} seed={11 + i} p={1} color={i === 2 ? OCHRE : CHALK} width={1.5} />
        ))}
        <Stroke shape={["line", 60, 56, 60, 45]} seed={17} p={1} color={OCHRE} width={1.5} />
      </>
    ),
  },
  {
    slug: "internet-history",
    topic: "How the internet started",
    shows: "A timeline to rebuild",
    sketch: (
      <>
        <Stroke shape={["line", 8, 32, 112, 32]} seed={21} p={1} color={MUTED} width={1.5} />
        {[0, 1, 2].map((i) => (
          <Stroke key={i} shape={["ellipse", 24 + i * 36, 32, 11, 11]} seed={22 + i} p={1} color={i === 2 ? OCHRE : CHALK} width={1.5} />
        ))}
      </>
    ),
  },
  {
    slug: "tcp-vs-udp",
    topic: "TCP vs UDP",
    shows: "Two sides compared",
    sketch: (
      <>
        <Stroke shape={["line", 60, 8, 60, 56]} seed={31} p={1} color={MUTED} width={1.5} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Stroke shape={["line", 18, 20 + i * 13, 48, 20 + i * 13]} seed={32 + i} p={1} width={1.5} />
            <Stroke shape={["line", 72, 20 + i * 13, 102, 20 + i * 13]} seed={36 + i} p={1} color={OCHRE} width={1.5} />
          </g>
        ))}
      </>
    ),
  },
  {
    slug: "sound-pitch",
    topic: "How sound makes high and low notes",
    shows: "Match a note by ear",
    sketch: <path d="M8 32 Q19 4 30 32 T52 32 T74 32 T96 32 T112 26" fill="none" stroke={CHALK} strokeWidth={1.8} />,
  },
  {
    slug: "pythagoras",
    topic: "Pythagorean theorem",
    shows: "Stretch the triangle",
    sketch: (
      <>
        <Stroke shape={["poly", [[40, 52], [84, 52], [40, 12]]]} seed={41} p={1} width={1.5} />
        <Stroke shape={["rect", 40, 43, 9, 9]} seed={42} p={1} color={OCHRE} width={1.5} />
      </>
    ),
  },
  {
    slug: "water-cycle",
    topic: "The water cycle",
    shows: "Close the loop",
    sketch: (
      <>
        <path d="M60 12 A26 20 0 1 1 34 32 M34 32 l-6 8 M34 32 l8 6" fill="none" stroke={MUTED} strokeWidth={1.5} />
        <Stroke shape={["ellipse", 60, 12, 20, 13]} seed={51} p={1} color={OCHRE} width={1.5} />
        <Stroke shape={["ellipse", 86, 34, 20, 13]} seed={52} p={1} width={1.5} />
        <Stroke shape={["ellipse", 60, 52, 20, 13]} seed={53} p={1} width={1.5} />
      </>
    ),
  },
];

export default function OnSlatePrompt({ recentTopics = [], onSelectRecent, onCancel, onTopic, onPage, allowPage, onStarter }: OnSlatePromptProps) {
  const [topic, setTopic] = useState("");

  return (
    <div className="mx-auto flex w-full max-w-4xl shrink-0 flex-col gap-8 py-6 sm:gap-10 sm:py-10 [@media(min-height:760px)]:my-auto">
      {onCancel && (
        <button type="button" onClick={onCancel} className="-mb-4 inline-flex cursor-pointer items-center gap-1.5 self-start text-sm text-[#98a0a6] hover:text-[#f2efe6]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to lesson
        </button>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (topic.trim()) onTopic(topic.trim());
        }}
        className="space-y-4 text-center"
      >
        <label htmlFor="on-slate-topic" className="font-chalk block text-5xl leading-tight text-[#f2efe6] sm:text-6xl">
          What do you want to learn?
        </label>
        <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-xl border border-[#3a4147] bg-[#141719] p-2 pl-5 transition-colors focus-within:border-[#d99b3e]">
          {/* A plain upright font: the slanted chalk font made the text cursor jump and overlap letters. */}
          <input
            id="on-slate-topic"
            type="text"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={topic}
            maxLength={200}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="A topic or a question"
            className="h-11 min-w-0 flex-1 bg-transparent text-lg text-[#f2efe6] caret-[#e5ad54] placeholder:text-[#666e75] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!topic.trim()}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[#d99b3e] px-4 text-sm font-semibold text-[#17140f] transition-colors hover:bg-[#e5ad54] disabled:cursor-default disabled:bg-[#262c31] disabled:text-[#6e767d]"
          >
            Teach me
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <SnapPage onPage={onPage} allow={allowPage} />
      </form>
      <section aria-labelledby="starters" className="space-y-3">
        <h2 id="starters" className="text-sm text-[#98a0a6]">Start with one of these, no sign-in needed</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {STARTERS.map((s) => (
            <li key={s.topic}>
              <button type="button" onClick={() => onStarter(s.slug, s.topic)} aria-label={s.topic} className="group flex h-full w-full cursor-pointer flex-col items-start gap-2 rounded-xl border border-[#2b3136] bg-[#1d2124] p-4 text-left transition-colors hover:border-[#d99b3e]">
                <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">{s.sketch}</svg>
                <span className="font-chalk text-2xl leading-tight text-[#f2efe6] group-hover:text-[#e5ad54]">{s.topic}</span>
                <span className="mt-auto text-xs text-[#8e959b]">{s.shows}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {recentTopics.length > 0 && (
        <section aria-labelledby="recent" className="space-y-1">
          <h2 id="recent" className="text-sm text-[#98a0a6]">Your lessons</h2>
          <ul className="divide-y divide-[#252b30] border-y border-[#252b30]">
            {recentTopics.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onSelectRecent?.(item.id)} aria-label={item.topic} className="group flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-left">
                  <span className="font-chalk truncate pr-2 text-2xl text-[#f2efe6] group-hover:text-[#e5ad54]">{item.topic}</span>
                  <span className="shrink-0 text-xs text-[#8e959b]">{item.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs text-[#666e75]">
        Some pictures are from <a className="underline" href="https://openmoji.org" target="_blank" rel="noreferrer">OpenMoji</a>, CC BY-SA 4.0, redrawn in chalk. <a className="underline" href="/privacy">Privacy</a> · <a className="underline" href="/terms">Terms</a>
      </p>
    </div>
  );
}
