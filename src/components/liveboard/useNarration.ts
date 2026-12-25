import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageCode } from "@/lib/schemas/lesson";

/** Plays one sentence at a time. `t` (0..1) is how far the voice has got; the drawing follows it. */
export function useNarration(language: LanguageCode, muted: boolean, rate = 1) {
  const speed = useRef(rate);
  const playing = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    speed.current = rate;
    if (playing.current) playing.current.playbackRate = rate;
  }, [rate]);
  const cache = useRef(new Map<string, Promise<string | null>>());
  const [speaking, setSpeaking] = useState(false);
  const stopRef = useRef<() => void>(() => {});

  const load = useCallback(
    (text: string) => {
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
    (text: string, onProgress: (t: number) => void, onDone: () => void) => {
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
      onProgress(0);
      void (async () => {
        const uri = muted ? null : await load(text);
        if (stopped) return;
        if (uri) {
          audio = new Audio(uri);
          playing.current = audio;
          audio.defaultPlaybackRate = audio.playbackRate = speed.current;
          await audio.play().catch(() => (audio = null));
          if (stopped) return audio?.pause();
          setSpeaking(Boolean(audio));
        }
        // Without sound, move at reading speed.
        let spoken = 0;
        let last = performance.now();
        const silentMs = Math.max(2500, text.split(/\s+/).length * 370);
        const tick = () => {
          if (stopped) return;
          const known = audio && Number.isFinite(audio.duration) && audio.duration > 0;
          const now = performance.now();
          spoken += (now - last) * speed.current;
          last = now;
          const value = known ? audio!.currentTime / audio!.duration : spoken / silentMs;
          const done = audio ? audio.ended : value >= 1;
          onProgress(done ? 1 : Math.min(1, value));
          if (!done) frame = requestAnimationFrame(tick);
          else {
            setSpeaking(false);
            onDone();
          }
        };
        tick();
      })();
    },
    [load, muted],
  );

  useEffect(() => () => stopRef.current(), []);

  return { speak, stop, load, speaking };
}
