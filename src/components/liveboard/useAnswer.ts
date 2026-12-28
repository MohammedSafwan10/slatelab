import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applyStep, EMPTY, type BoardState } from "@/lib/liveboard/scene";
import type { Art, Photo, Step } from "@/lib/liveboard/types";

/** What the Raise Hand stream sends while it draws an answer. */
export type AnswerPart =
  | { type: "step"; step: Step }
  | { type: "art"; art: Record<string, Art> }
  | { type: "photo"; photos: Record<string, Photo> }
  | { type: "answered" };

interface Answer {
  steps: Step[];
  art: Record<string, Art>;
  photos: Record<string, Photo>;
  done: boolean;
}

const NONE: Answer = { steps: [], art: {}, photos: {}, done: false };

/** A drawn answer to a raised hand: its own board, spoken step by step, gone when the hand is down. */
export function useAnswer(
  speak: (text: string, onProgress: (t: number) => void, onDone: () => void) => void,
  stop: () => void,
  asking: boolean,
  tall: boolean,
) {
  const [answer, setAnswer] = useState(NONE);
  const [at, setAt] = useState(0);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(0);
  const handled = useRef(0);

  const states = useMemo(() => {
    const out: BoardState[] = [];
    answer.steps.reduce((board, step) => {
      const next = applyStep(board, step, tall);
      out.push(next);
      return next;
    }, EMPTY);
    return out;
  }, [answer.steps, tall]);

  /** From the first step again. */
  const replay = useCallback(() => {
    setAt(0);
    setT(0);
    setRunning(true);
  }, []);

  /** Quiet, with the finished drawing on the board. */
  const finish = useCallback(() => {
    stop();
    setRunning(false);
    setAt(Math.max(0, answer.steps.length - 1));
    setT(1);
  }, [stop, answer.steps.length]);

  const clear = useCallback(() => {
    setAnswer(NONE);
    setRunning(false);
    setAt(0);
    setT(0);
  }, []);

  const receive = useCallback((part: AnswerPart) => {
    setAnswer((a) =>
      part.type === "step"
        ? { ...a, steps: [...a.steps, part.step] }
        : part.type === "art"
          ? { ...a, art: { ...a.art, ...part.art } }
          : part.type === "photo"
            ? { ...a, photos: { ...a.photos, ...part.photos } }
            : { ...a, done: true },
    );
  }, []);

  // The first step starts the voice.
  const started = answer.steps.length > 0;
  useEffect(() => {
    if (started) replay();
  }, [started, replay]);

  useEffect(() => {
    if (!asking) clear();
  }, [asking, clear]);

  const say = answer.steps[at]?.say;
  useEffect(() => {
    if (!asking || !running || !say) return;
    speak(say, setT, () => setEnded((n) => n + 1));
    return stop;
  }, [asking, running, at, say, speak, stop]);

  useEffect(() => {
    if (!running || ended === handled.current) return;
    if (at + 1 < answer.steps.length) {
      handled.current = ended;
      setT(0);
      setAt(at + 1);
    } else if (answer.done) {
      handled.current = ended;
      setRunning(false);
    }
  }, [ended, running, at, answer.steps.length, answer.done]);

  const board = states[at];
  return {
    /** Set once there is something drawn. */
    view: asking && board ? { board, prev: states[at - 1] ?? EMPTY, step: answer.steps[at], t, art: answer.art, photos: answer.photos } : null,
    running,
    receive,
    replay,
    finish,
    clear,
  };
}
