import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageCode } from "@/lib/schemas/lesson";

/**
 * One audio element for the whole page. An iPhone only lets an element play if it was first played
 * inside a tap, so every sentence goes through this one.
 */
let voice: HTMLAudioElement | null = null;
const element = () => (voice ??= new Audio());

let unlocked = false;
/** Call from a tap or key press, before any waiting. */
export function unlockSound() {
  if (unlocked) return;
  const audio = element();
  // A blink of silence.
  audio.src = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";
  void audio.play().then(() => (unlocked = true)).catch(() => {});
}

/** Plays one sentence at a time. `t` (0..1) is how far the voice has got; the drawing follows it. */
export function useNarration(language: LanguageCode, muted: boolean, rate = 1, clips?: Record<string, string>) {
  // Sentences already recorded, by their words.
  const recorded = useRef(clips);
  recorded.current = clips;
  const speed = useRef(rate);
  const playing = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    speed.current = rate;
    if (playing.current) playing.current.playbackRate = rate;
  }, [rate]);
  const cache = useRef(new Map<string, Promise<string | null>>());
  const [speaking, setSpeaking] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  /** How far each paused sentence got, so play continues from there. */
  const paused = useRef(new Map<string, number>());
  const forget = useCallback(() => paused.current.clear(), []);

  const load = useCallback(
    (text: string) => {
      const ready = recorded.current?.[text];
      if (ready) return Promise.resolve(ready);
      const key = `${language}:${text}`;
      let hit = cache.current.get(key);
      if (!hit) {
        hit = fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, language, pace: 1.0 }),
          // A voice that never arrives must not freeze the board: move on at reading speed.
          signal: AbortSignal.timeout(10_000),
        })
          .then(async (res) => {
            const data = await res.json();
            return res.ok && data.audioBase64 ? `data:${data.mimeType};base64,${data.audioBase64}` : null;
          })
          .catch(() => null);
        cache.current.set(key, hit);
        void hit.then((uri) => uri ?? cache.current.delete(key));
      }
      return hit;
    },
    [language],
  );

  const stop = useCallback(() => stopRef.current(), []);

  const speak = useCallback(
    (text: string, onProgress: (t: number) => void, onDone: () => void, resumable = false) => {
      stopRef.current();
      let stopped = false;
      let frame = 0;
      let audio: HTMLAudioElement | null = null;
      stopRef.current = () => {
        stopped = true;
        cancelAnimationFrame(frame);
        audio?.pause();
        setSpeaking(false);
      };
      const key = `${language}:${text}`;
      const from = (resumable && paused.current.get(key)) || 0;
      onProgress(from);
      void (async () => {
        const uri = muted ? null : await load(text);
        if (stopped) return;
        if (uri) {
          audio = element();
          audio.src = uri;
          playing.current = audio;
          audio.defaultPlaybackRate = audio.playbackRate = speed.current;
          if (from) {
            const ready = audio;
            // Some phones do not report the length until playback starts, so do not wait for ever.
            await new Promise((done) => {
              ready.onloadedmetadata = ready.onerror = done;
              setTimeout(done, 1000);
            });
            if (stopped) return;
            if (Number.isFinite(ready.duration)) ready.currentTime = from * ready.duration;
          }
          await audio.play().catch(() => (audio = null));
          if (stopped) return audio?.pause();
          setSpeaking(Boolean(audio));
        }
        // Without sound, move at reading speed.
        const silentMs = Math.max(2500, text.split(/\s+/).length * 370);
        let spoken = from * silentMs;
        let last = performance.now();
        const tick = () => {
          if (stopped) return;
          const known = audio && Number.isFinite(audio.duration) && audio.duration > 0;
          const now = performance.now();
          spoken += (now - last) * speed.current;
          last = now;
          const value = known ? audio!.currentTime / audio!.duration : spoken / silentMs;
          const done = audio ? audio.ended : value >= 1;
          onProgress(done ? 1 : Math.min(1, value));
          if (resumable) {
            if (done) paused.current.delete(key);
            else paused.current.set(key, value);
          }
          if (!done) frame = requestAnimationFrame(tick);
          else {
            setSpeaking(false);
            onDone();
          }
        };
        tick();
      })();
    },
    [load, muted, language],
  );

  useEffect(() => () => stopRef.current(), []);

  return { speak, stop, forget, load, speaking };
}
