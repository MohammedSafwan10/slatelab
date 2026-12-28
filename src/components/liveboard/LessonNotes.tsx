/** A printable revision sheet, drawn from the lesson on screen. The browser's print box saves it as a PDF. */
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import BoardCanvas from "./BoardCanvas";
import type { BoardState } from "@/lib/liveboard/scene";
import type { Step } from "@/lib/liveboard/types";

export interface Doubt {
  question: string;
  answer: string;
}

export interface Mistake {
  question: string;
  yours: string;
  right?: string;
  why: string;
}

interface Props {
  topic: string;
  steps: Step[];
  /** The board after each step, laid out wide. */
  states: BoardState[];
  doubts?: Doubt[];
  mistake?: Mistake;
  /** Photo credits, which the licences ask for. */
  credits: string[];
  onDone: () => void;
}

/** A drawing's content, leaving out how much of it has been revealed and where it sits. */
const content = (o: BoardState["objects"][number]) => JSON.stringify({ ...o, show: 0, highlight: 0, moves: 0, cx: 0, cy: 0, w: 0, h_: 0 });

const drawings = (state: BoardState) => state.objects.filter((o) => o.kind !== "verdict");

/**
 * One entry per chapter: its sentences and its drawings. A board is worth printing at the end of a chapter
 * and just before something on it is erased, unless the next one printed still shows all of it.
 */
function chapters(steps: Step[], states: BoardState[]) {
  const title = (i: number) => states[i]?.chapter || "Lesson";
  const worth = states.flatMap((state, i) => {
    const next = states[i + 1];
    const erased = next && drawings(state).some((o) => !next.objects.some((n) => n.id === o.id));
    return !next || erased || title(i + 1) !== title(i) ? [i] : [];
  });
  // Words come and go around a drawing and are in the sentences anyway, so only the drawings are compared.
  const figures = (state: BoardState) => {
    const shown = drawings(state).filter((o) => o.kind !== "note" && o.kind !== "formula");
    return shown.length ? shown : drawings(state);
  };
  const printed = new Set(
    worth.filter((i, n) => {
      const later = states[worth[n + 1] ?? -1];
      return !later || !figures(states[i]!).every((o) => later.objects.some((l) => l.id === o.id && content(l) === content(o)));
    }),
  );
  const list: Array<{ title: string; lines: string[]; boards: BoardState[] }> = [];
  states.forEach((state, i) => {
    let part = list[list.length - 1];
    if (part?.title !== title(i)) list.push((part = { title: title(i), lines: [], boards: [] }));
    part.lines.push(steps[i]!.say);
    if (printed.has(i)) part.boards.push({ ...state, focus: [], marks: [], zoom: undefined });
  });
  return list;
}

export default function LessonNotes({ topic, steps, states, doubts, mistake, credits, onDone }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const parts = chapters(steps, states);
  const rule = steps[steps.length - 1]?.say;

  useEffect(() => {
    let live = true;
    const name = document.title;
    const done = () => {
      document.title = name;
      onDone();
    };
    window.addEventListener("afterprint", done);
    const pictures = [...(sheet.current?.querySelectorAll("image") ?? [])].map((node) => {
      const image = new Image();
      image.src = node.getAttribute("href") ?? "";
      return image.decode().catch(() => {});
    });
    const patience = new Promise((ready) => setTimeout(ready, 4000));
    // The drawings measure themselves after they appear, so give them a moment.
    const settled = new Promise((ready) => setTimeout(ready, 400));
    void Promise.all([settled, document.fonts.ready, Promise.race([Promise.all(pictures), patience])]).then(() => {
      if (!live) return;
      // Browsers suggest the page title as the file name.
      document.title = `${topic} - SlateLab notes`;
      window.print();
    });
    return () => {
      live = false;
      window.removeEventListener("afterprint", done);
      document.title = name;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div ref={sheet} className="notes" aria-hidden="true">
      <header>
        <h1>{topic}</h1>
        <p>SlateLab notes · slatelab.nexdark.com</p>
      </header>
      {rule && (
        <p className="notes-rule">
          <strong>Remember:</strong> {rule}
        </p>
      )}
      {parts.map((part, i) => (
        <section key={i}>
          <h2>{part.title}</h2>
          {part.boards.map((board, n) => (
            <div key={n} className="notes-board">
              <BoardCanvas prev={board} next={board} t={1} tall={false} resting />
            </div>
          ))}
          <p>{part.lines.join(" ")}</p>
        </section>
      ))}
      {doubts?.length ? (
        <section>
          <h2>Your doubts</h2>
          {doubts.map((d, i) => (
            <p key={i}>
              <strong>{d.question}</strong>
              <br />
              {d.answer}
            </p>
          ))}
        </section>
      ) : null}
      {mistake && (
        <section>
          <h2>Revise this</h2>
          <p>
            <strong>{mistake.question}</strong>
            <br />
            You said: {mistake.yours}
            <br />
            {mistake.right && (
              <>
                Right answer: {mistake.right}
                <br />
              </>
            )}
            {mistake.why}
          </p>
        </section>
      )}
      <footer>
        {credits.length > 0 && <>Photos: {credits.join("; ")}. </>}
        Drawings include OpenMoji pictures, CC BY-SA 4.0.
      </footer>
    </div>,
    document.body,
  );
}
