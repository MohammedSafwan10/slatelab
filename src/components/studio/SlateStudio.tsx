import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import type {
  LanguageCode,
  Lesson,
  LessonLevel,
  LessonOutline,
  OutlineScene,
  Scene,
} from "@/lib/schemas/lesson";
import { SHOWCASE_LESSONS } from "@/lib/presets/showcaseLessons";
import TopBar from "./TopBar";
import BottomDock, { type DockSceneItem } from "./BottomDock";
import ChalkCanvas from "@/components/board/ChalkCanvas";
import OnSlatePrompt from "@/components/board/OnSlatePrompt";
import RaiseHandCard from "@/components/board/RaiseHandCard";

import { VOICE_PROFILES } from "@/lib/sarvam/voices";

const STORAGE_ACTIVE_KEY = "slatelab:active_lesson_v5";
const STORAGE_HISTORY_KEY = "slatelab:history_v5";
const STORAGE_PREFS_KEY = "slatelab:prefs_v1";

interface StreamingLessonState {
  id: string;
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  outline: OutlineScene[];
  loadedScenes: Record<number, Scene>;
}

function fromPreset(preset: Lesson): StreamingLessonState {
  const loaded: Record<number, Scene> = {};
  preset.scenes.forEach((sc, i) => {
    loaded[i] = sc;
  });
  return {
    id: preset.id,
    topic: preset.topic,
    language: preset.language,
    level: preset.level,
    outline: preset.scenes.map((s) => ({
      id: s.id,
      indexLabel: s.indexLabel,
      shortTitle: s.shortTitle,
      title: s.title,
      type: s.type,
      visualBrief: s.title,
    })),
    loadedScenes: loaded,
  };
}

function loadSavedHistory(): StreamingLessonState[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default function SlateStudio() {
  // Start on Compound Interest -> Scene 02 (Lab) so initial frame matches the approved mockup
  const [state, setState] = useState<StreamingLessonState>(() =>
    fromPreset(SHOWCASE_LESSONS[0])
  );
  const [activeSceneIndex, setActiveSceneIndex] = useState<number>(1);
  const [activeBeatIndex, setActiveBeatIndex] = useState<number>(0);
  const [language, setLanguage] = useState<LanguageCode>(
    SHOWCASE_LESSONS[0].language
  );
  const [level, setLevel] = useState<LessonLevel>(SHOWCASE_LESSONS[0].level);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [beatProgress, setBeatProgress] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(() =>
    SHOWCASE_LESSONS[0].scenes
      .slice(0, 1)
      .reduce(
        (sum, sc) =>
          sum + sc.beats.reduce((bSum, b) => bSum + (b.estimatedSec || 7), 0),
        0
      )
  );

  const [raiseHandOpen, setRaiseHandOpen] = useState<boolean>(false);
  const [clickedElement, setClickedElement] = useState<string>("");
  const [marginNotes, setMarginNotes] = useState<Record<string, string>>({});
  const [newTopicOpen, setNewTopicOpen] = useState<boolean>(false);
  const [failedScenes, setFailedScenes] = useState<Record<number, string>>({});
  const [recentLessons, setRecentLessons] = useState<StreamingLessonState[]>([]);
  const [translatingLang, setTranslatingLang] = useState<LanguageCode | null>(
    null
  );
  const hydratedRef = useRef<boolean>(false);
  const translateAbortRef = useRef<AbortController | null>(null);
  const translateGenRef = useRef<number>(0);

  // Restore saved preferences + last active lesson + recent history on client mount
  useEffect(() => {
    try {
      setRecentLessons(loadSavedHistory());
      const prefsRaw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (prefsRaw) {
        const prefs = JSON.parse(prefsRaw) as {
          language?: LanguageCode;
          level?: LessonLevel;
          muted?: boolean;
        };
        if (prefs.language && prefs.language in VOICE_PROFILES) {
          setLanguage(prefs.language);
        }
        if (prefs.level === "eli5" || prefs.level === "college" || prefs.level === "deep") {
          setLevel(prefs.level);
        }
        if (typeof prefs.muted === "boolean") {
          setMuted(prefs.muted);
        }
      }
      const raw = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          state?: StreamingLessonState;
          activeSceneIndex?: number;
          marginNotes?: Record<string, string>;
        };
        if (saved?.state?.outline?.length && Object.keys(saved.state.loadedScenes ?? {}).length > 0) {
          setState(saved.state);
          setLanguage(saved.state.language);
          setLevel(saved.state.level);
          const idx = Math.min(
            saved.activeSceneIndex ?? 0,
            saved.state.outline.length - 1
          );
          setActiveSceneIndex(idx);
          setElapsedSec(computeClockOffset(saved.state, idx, 0));
          setMarginNotes(saved.marginNotes ?? {});
          resumeMissingScenes(saved.state, streamSessionRef.current);
        }
      }
    } catch {
      // Ignore storage parse errors
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Persist user preferences (language, level, muted) across reloads
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify({ language, level, muted })
      );
    } catch {
      // Ignore quota errors
    }
  }, [language, level, muted]);

  // Persist active lesson & recent boards whenever scenes finish loading
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (Object.keys(state.loadedScenes).length === 0) return;
    try {
      localStorage.setItem(
        STORAGE_ACTIVE_KEY,
        JSON.stringify({ state, activeSceneIndex, marginNotes })
      );
      if (!SHOWCASE_LESSONS.some((p) => p.id === state.id)) {
        const nextHistory = [
          state,
          ...loadSavedHistory().filter((h) => h.id !== state.id),
        ].slice(0, 6);
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(nextHistory));
        setRecentLessons(nextHistory);
      }
    } catch {
      // Ignore quota errors
    }
  }, [state, activeSceneIndex, marginNotes]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const silentTimerRef = useRef<number | null>(null);
  const silentProgressRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playbackGenRef = useRef<number>(0);
  const streamSessionRef = useRef<number>(0);
  const loadedScenesRef = useRef<Record<number, Scene>>(state.loadedScenes);
  const wasPlayingBeforeScrubRef = useRef<boolean>(false);
  const isScrubbingRef = useRef<boolean>(false);

  const computeClockOffset = useCallback(
    (target: StreamingLessonState, sIdx: number, bIdx: number): number => {
      let sec = 0;
      for (let i = 0; i < sIdx; i++) {
        const sc = target.loadedScenes[i];
        sec += sc
          ? sc.beats.reduce((sum, b) => sum + (b.estimatedSec || 7), 0)
          : 18;
      }
      const cur = target.loadedScenes[sIdx];
      if (cur) {
        for (let j = 0; j < bIdx && j < cur.beats.length; j++) {
          sec += cur.beats[j].estimatedSec || 7;
        }
      }
      return sec;
    },
    []
  );

  // Sync elapsed clock cleanly whenever active (scene, beat) advances during playback
  useEffect(() => {
    if (isScrubbingRef.current) return;
    setElapsedSec(computeClockOffset(state, activeSceneIndex, activeBeatIndex));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSceneIndex, activeBeatIndex, state.id]);
  // Keep ref in sync so background scene arrivals never re-trigger active beat audio
  useEffect(() => {
    loadedScenesRef.current = state.loadedScenes;
  }, [state.loadedScenes]);

  const resumeMissingScenes = useCallback(
    (target: StreamingLessonState, sessionId: number) => {
      const missing = target.outline
        .map((_, idx) => idx)
        .filter((idx) => !target.loadedScenes[idx]);
      if (missing.length === 0) return;
      void Promise.allSettled(
        missing.map((idx) => fetchSingleScene(target, idx, sessionId))
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Client-side audio prefetch cache for zero dead-air beat transitions
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  const activeScene: Scene | undefined = state.loadedScenes[activeSceneIndex];
  const activeBeat =
    activeScene?.beats[activeBeatIndex] ?? activeScene?.beats[0];

  const dockScenes: DockSceneItem[] = useMemo(
    () =>
      state.outline.map((item, idx) => {
        const sc = state.loadedScenes[idx];
        const durationSec = sc
          ? sc.beats.reduce((sum, b) => sum + (b.estimatedSec || 7), 0)
          : 18;
        return {
          id: item.id,
          indexLabel: item.indexLabel,
          shortTitle: item.shortTitle,
          durationSec,
          ready: Boolean(sc) || Boolean(failedScenes[idx]),
        };
      }),
    [state.outline, state.loadedScenes, failedScenes]
  );

  const totalSec = useMemo(() => {
    return state.outline.reduce((sum, _, idx) => {
      const sc = state.loadedScenes[idx];
      if (!sc) return sum + 18;
      return (
        sum + sc.beats.reduce((bSum, b) => bSum + (b.estimatedSec || 7), 0)
      );
    }, 0);
  }, [state.outline, state.loadedScenes]);

  const stopAudio = useCallback(() => {
    playbackGenRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (silentTimerRef.current) {
      window.clearTimeout(silentTimerRef.current);
      silentTimerRef.current = null;
    }
    if (silentProgressRef.current) {
      window.clearInterval(silentProgressRef.current);
      silentProgressRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const fetchTtsAudio = useCallback(
    async (text: string, lang: LanguageCode, signal?: AbortSignal) => {
      const key = `${lang}:${text}`;
      const cached = ttsCacheRef.current.get(key);
      if (cached) return cached;

      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language: lang, pace: 1.0 }),
        signal,
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (!data.audioBase64) return null;
      const dataUri = `data:${data.mimeType ?? "audio/wav"};base64,${data.audioBase64}`;
      ttsCacheRef.current.set(key, dataUri);
      return dataUri;
    },
    []
  );

  const speakWithBulbul = useCallback(
    async (text: string, onDone?: () => void) => {
      stopAudio();
      const myGen = playbackGenRef.current;

      if (muted) {
        const startTs = Date.now();
        setBeatProgress(0);
        silentProgressRef.current = window.setInterval(() => {
          if (myGen !== playbackGenRef.current) return;
          const frac = Math.min(1, (Date.now() - startTs) / 4600);
          setBeatProgress(frac);
        }, 120);
        silentTimerRef.current = window.setTimeout(() => {
          if (myGen === playbackGenRef.current) {
            setBeatProgress(1);
            onDone?.();
          }
        }, 4600);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        setIsSpeaking(true);
        setBeatProgress(0);
        const dataUri = await fetchTtsAudio(text, language, controller.signal);
        if (myGen !== playbackGenRef.current) return;

        if (!dataUri) {
          setIsSpeaking(false);
          setBeatProgress(1);
          silentTimerRef.current = window.setTimeout(() => {
            if (myGen === playbackGenRef.current) onDone?.();
          }, 4500);
          return;
        }

        const audio = new Audio(dataUri);
        audioRef.current = audio;
        audio.ontimeupdate = () => {
          if (myGen !== playbackGenRef.current) return;
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            setBeatProgress(Math.min(1, audio.currentTime / audio.duration));
          }
        };
        audio.onended = () => {
          if (myGen !== playbackGenRef.current) return;
          setBeatProgress(1);
          setIsSpeaking(false);
          onDone?.();
        };
        audio.onerror = () => {
          if (myGen !== playbackGenRef.current) return;
          setBeatProgress(1);
          setIsSpeaking(false);
          onDone?.();
        };
        await audio.play();
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        if (myGen !== playbackGenRef.current) return;
        setIsSpeaking(false);
        silentTimerRef.current = window.setTimeout(() => {
          if (myGen === playbackGenRef.current) onDone?.();
        }, 4500);
      }
    },
    [fetchTtsAudio, language, muted, stopAudio]
  );

  // Beat-by-beat playback + next-beat audio prefetching (isolated from background scene arrivals!)
  const activeSceneId = activeScene?.id ?? "";
  const activeBeatId = activeBeat?.id ?? "";

  useEffect(() => {
    if (!isPlaying || raiseHandOpen || !activeScene || !activeBeat) {
      stopAudio();
      setBeatProgress(1);
      return;
    }

    // Silently prefetch next beat audio while current beat plays
    if (!muted) {
      const nextBeatInScene = activeScene.beats[activeBeatIndex + 1];
      const nextSceneFirstBeat =
        !nextBeatInScene &&
        loadedScenesRef.current[activeSceneIndex + 1]?.beats[0];
      const toPrefetch = nextBeatInScene || nextSceneFirstBeat;
      if (toPrefetch) {
        void fetchTtsAudio(toPrefetch.narration, language).catch(() => {});
      }
    }

    let cancelled = false;
    void speakWithBulbul(activeBeat.narration, () => {
      if (cancelled) return;
      const nextBeat = activeBeatIndex + 1;
      if (nextBeat < activeScene.beats.length) {
        setActiveBeatIndex(nextBeat);
      } else if (activeSceneIndex + 1 < state.outline.length) {
        setActiveSceneIndex((i) => i + 1);
        setActiveBeatIndex(0);
      } else {
        setIsPlaying(false);
      }
    });

    return () => {
      cancelled = true;
      stopAudio();
    };
    // Intentionally keyed on activeSceneId / activeBeatId so background scenes arriving never restart audio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isPlaying,
    raiseHandOpen,
    activeSceneIndex,
    activeBeatIndex,
    activeSceneId,
    activeBeatId,
    state.outline.length,
    muted,
    language,
    fetchTtsAudio,
    speakWithBulbul,
    stopAudio,
  ]);

  // Live 1-second timer tick while playing (clamped inside the active scene so scrubber never bleeds early into the next chapter)
  useEffect(() => {
    if (!isPlaying || raiseHandOpen || !activeScene) return;
    const sceneEndSec =
      computeClockOffset(state, activeSceneIndex, 0) +
      activeScene.beats.reduce((sum, b) => sum + (b.estimatedSec || 7), 0);
    const maxTickSec = Math.min(totalSec, Math.max(0, sceneEndSec - 1));
    const id = window.setInterval(() => {
      setElapsedSec((prev) => (prev < maxTickSec ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, raiseHandOpen, activeScene, activeSceneIndex, computeClockOffset, state, totalSec]);

  // Keyboard shortcuts: Cmd/Ctrl+K opens on-slate prompt, Space toggles Play/Pause, Escape closes overlays
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        stopAudio();
        setIsPlaying(false);
        setRaiseHandOpen(false);
        setNewTopicOpen((open) => !open);
        return;
      }
      if (e.key === "Escape") {
        if (raiseHandOpen) {
          stopAudio();
          setRaiseHandOpen(false);
        } else if (newTopicOpen) {
          setNewTopicOpen(false);
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        tag === "BUTTON"
      ) {
        return;
      }
      if (e.code === "Space" && !newTopicOpen && !raiseHandOpen) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [newTopicOpen, raiseHandOpen, stopAudio]);

  const fetchSingleScene = useCallback(
    async (
      targetState: {
        topic: string;
        language: LanguageCode;
        level: LessonLevel;
        outline: OutlineScene[];
      },
      idx: number,
      mySession: number,
      imageBase64?: string
    ) => {
      const plan = targetState.outline[idx];
      if (!plan) return null;
      const allSceneTitles = targetState.outline.map(
        (s) => `${s.indexLabel} ${s.title}`
      );
      setFailedScenes((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });

      let lastMsg = `Could not sketch scene ${idx + 1}`;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch("/api/scene", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              topic: targetState.topic,
              language: targetState.language,
              level: targetState.level,
              scenePlan: plan,
              allSceneTitles: allSceneTitles.map((t) => t.slice(0, 170)),
              skipCache: Boolean(imageBase64),
              imageBase64: idx === 0 ? imageBase64 : undefined,
            }),
          });
          const data = await res.json();
          if (res.ok && data.scene) {
            if (mySession !== streamSessionRef.current) return null;
            const sc = data.scene as Scene;
            setState((prev) => ({
              ...prev,
              loadedScenes: { ...prev.loadedScenes, [idx]: sc },
            }));
            return sc;
          }
          lastMsg = data.error || lastMsg;
          // Do not retry 4xx client/rate-limit errors
          if (res.status >= 400 && res.status < 500) break;
        } catch (err) {
          lastMsg = err instanceof Error ? err.message : lastMsg;
        }
      }

      if (mySession === streamSessionRef.current) {
        setFailedScenes((prev) => ({ ...prev, [idx]: lastMsg }));
      }
      return null;
    },
    []
  );

  // Stage 2 Streaming Orchestrator: immediately populate custom chapters, stream Scene 01 first, then 02..N in background!
  const handleOutlineReady = useCallback(
    (outline: LessonOutline, imageBase64?: string) => {
      stopAudio();
      streamSessionRef.current += 1;
      const mySession = streamSessionRef.current;

      setNewTopicOpen(false);
      setRaiseHandOpen(false);
      setFailedScenes({});
      setMarginNotes({});
      setLanguage(outline.language);
      setLevel(outline.level);
      setActiveSceneIndex(0);
      setActiveBeatIndex(0);
      setElapsedSec(0);
      setIsPlaying(false);

      const initialTarget = {
        id: outline.id,
        topic: outline.topic,
        language: outline.language,
        level: outline.level,
        outline: outline.scenes,
        loadedScenes: {},
      };
      setState(initialTarget);

      // Fetch Scene 01 first so user starts watching & listening ASAP, then stream Scenes 02..N in parallel!
      void (async () => {
        const firstScene = await fetchSingleScene(
          initialTarget,
          0,
          mySession,
          imageBase64
        );
        if (mySession !== streamSessionRef.current) return;
        if (firstScene) setIsPlaying(true);

        const restIndices = outline.scenes.slice(1).map((_, i) => i + 1);
        await Promise.allSettled(
          restIndices.map((idx) =>
            fetchSingleScene(initialTarget, idx, mySession)
          )
        );
      })();
    },
    [fetchSingleScene, stopAudio]
  );

  function handleScrubToSec(targetSec: number, commit: boolean) {
    // Map targetSec -> exact (sceneIdx, beatIdx) without firing TTS until commit=true!
    let cursor = 0;
    let foundScene = 0;
    let foundBeat = 0;

    for (let sIdx = 0; sIdx < state.outline.length; sIdx++) {
      const sc = state.loadedScenes[sIdx];
      const scDur = sc
        ? sc.beats.reduce((sum, b) => sum + (b.estimatedSec || 7), 0)
        : 18;
      if (targetSec <= cursor + scDur || sIdx === state.outline.length - 1) {
        foundScene = sIdx;
        if (sc) {
          let bCursor = cursor;
          for (let bIdx = 0; bIdx < sc.beats.length; bIdx++) {
            const bDur = sc.beats[bIdx].estimatedSec || 7;
            if (targetSec <= bCursor + bDur || bIdx === sc.beats.length - 1) {
              foundBeat = bIdx;
              break;
            }
            bCursor += bDur;
          }
        }
        break;
      }
      cursor += scDur;
    }

    if (!commit) {
      if (!isScrubbingRef.current) {
        wasPlayingBeforeScrubRef.current = isPlaying;
        isScrubbingRef.current = true;
      }
      stopAudio();
      setIsPlaying(false);
    } else {
      isScrubbingRef.current = false;
    }

    setNewTopicOpen(false);
    setElapsedSec(Math.round(targetSec));
    if (state.loadedScenes[foundScene] || failedScenes[foundScene]) {
      setActiveSceneIndex(foundScene);
      setActiveBeatIndex(foundBeat);
    }

    if (commit && wasPlayingBeforeScrubRef.current && state.loadedScenes[foundScene]) {
      wasPlayingBeforeScrubRef.current = false;
      setIsPlaying(true);
    }
  }

  function handleLoadSaved(saved: StreamingLessonState) {
    stopAudio();
    streamSessionRef.current += 1;
    const mySession = streamSessionRef.current;
    setState(saved);
    setLanguage(saved.language);
    setLevel(saved.level);
    setActiveSceneIndex(0);
    setActiveBeatIndex(0);
    setElapsedSec(0);
    setMarginNotes({});
    setRaiseHandOpen(false);
    setNewTopicOpen(false);
    setFailedScenes({});
    setIsPlaying(false);
    resumeMissingScenes(saved, mySession);
  }

  function handleSelectElement(elementLabel: string) {
    stopAudio();
    setIsPlaying(false);
    setClickedElement(elementLabel);
    setRaiseHandOpen(true);
  }

  function handleLoadPreset(preset: Lesson, startAtScene = 0) {
    stopAudio();
    streamSessionRef.current += 1;
    setState(fromPreset(preset));
    setLanguage(preset.language);
    setLevel(preset.level);
    setActiveSceneIndex(startAtScene);
    setActiveBeatIndex(0);
    const secBefore = preset.scenes
      .slice(0, startAtScene)
      .reduce(
        (sum, sc) =>
          sum + sc.beats.reduce((bSum, b) => bSum + (b.estimatedSec || 7), 0),
        0
      );
    setElapsedSec(secBefore);
    setMarginNotes({});
    setRaiseHandOpen(false);
    setNewTopicOpen(false);
    setFailedScenes({});
    setIsPlaying(true);
  }

  const activeSceneError = failedScenes[activeSceneIndex];
  const loadingBoardView = !activeScene ? (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 animate-chalk-fade">
      {!activeSceneError && (
        <Loader2 className="w-6 h-6 animate-spin text-[#d99b3e]" />
      )}
      <p className="font-chalk text-2xl text-[#f2efe6] text-center max-w-xl">
        {activeSceneError
          ? `Chalk slip on ${state.outline[activeSceneIndex]?.indexLabel ?? ""} · ${state.outline[activeSceneIndex]?.title ?? "this scene"}`
          : `Sketching ${state.outline[activeSceneIndex]?.indexLabel ?? "01"} · ${state.outline[activeSceneIndex]?.title ?? state.topic}...`}
      </p>
      {activeSceneError ? (
        <button
          type="button"
          onClick={() =>
            void fetchSingleScene(
              state,
              activeSceneIndex,
              streamSessionRef.current
            )
          }
          className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#d99b3e] hover:bg-[#e5ad54] text-[#17140f] font-semibold text-xs cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry Scene
        </button>
      ) : (
        <p className="font-mono-tech text-xs text-[#7d858c]">
          Scenes stream in live as you watch
        </p>
      )}
    </div>
  ) : undefined;

  // Live Mid-Lesson Language Switch powered by Sarvam Mayura v1 (keeps 60fps animations running!)
  const handleChangeLanguage = useCallback(
    async (nextLang: LanguageCode) => {
      setLanguage(nextLang);
      if (newTopicOpen || nextLang === state.language) return;

      const loadedEntries = Object.entries(state.loadedScenes);
      if (loadedEntries.length === 0) return;

      translateAbortRef.current?.abort();
      const controller = new AbortController();
      translateAbortRef.current = controller;
      translateGenRef.current += 1;
      const myGen = translateGenRef.current;

      const wasPlaying = isPlaying;
      stopAudio();
      setIsPlaying(false);
      setTranslatingLang(nextLang);

      const items: Array<{ id: string; text: string }> = [];
      for (const [sIdx, sc] of loadedEntries) {
        sc.beats.forEach((b, bIdx) => {
          items.push({ id: `n:${sIdx}:${bIdx}`, text: b.narration });
          items.push({ id: `c:${sIdx}:${bIdx}`, text: b.caption });
        });
        if (sc.check?.prompt) {
          items.push({ id: `q:${sIdx}`, text: sc.check.prompt });
        }
      }

      try {
        const res = await fetch("/api/translate-lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetLanguage: nextLang, items }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Translation failed");
        const data = (await res.json()) as {
          translations?: Record<string, string>;
        };
        if (myGen !== translateGenRef.current || !data.translations) return;

        const map = data.translations;
        setState((prev) => {
          const updatedScenes: Record<number, Scene> = {};
          for (const [k, sc] of Object.entries(prev.loadedScenes)) {
            const sIdx = Number(k);
            updatedScenes[sIdx] = {
              ...sc,
              beats: sc.beats.map((b, bIdx) => ({
                ...b,
                narration: map[`n:${sIdx}:${bIdx}`] ?? b.narration,
                caption: map[`c:${sIdx}:${bIdx}`] ?? b.caption,
              })),
              check: sc.check
                ? {
                    ...sc.check,
                    prompt: map[`q:${sIdx}`] ?? sc.check.prompt,
                  }
                : undefined,
            };
          }
          return { ...prev, language: nextLang, loadedScenes: updatedScenes };
        });

        if (wasPlaying) setIsPlaying(true);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      } finally {
        if (myGen === translateGenRef.current) {
          setTranslatingLang(null);
        }
      }
    },
    [isPlaying, newTopicOpen, state.language, state.loadedScenes, stopAudio]
  );

  // Re-teach current topic at newly selected depth (ELI5 / College / Deep Dive)
  const handleReteachAtLevel = useCallback(async () => {
    stopAudio();
    setIsPlaying(false);
    setRaiseHandOpen(false);
    setNewTopicOpen(false);
    try {
      const res = await fetch("/api/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: state.topic,
          language,
          level,
        }),
      });
      const data = await res.json();
      if (res.ok && data.outline) {
        handleOutlineReady(data.outline as LessonOutline);
      }
    } catch {
      // Ignore network errors
    }
  }, [handleOutlineReady, language, level, state.topic, stopAudio]);

  return (
    <div className="min-h-dvh lg:h-dvh flex flex-col bg-[#121517] lg:overflow-hidden">
      <TopBar
        topic={state.topic}
        language={language}
        level={level}
        lessonLevel={state.level}
        muted={muted}
        translating={Boolean(translatingLang)}
        onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
        onChangeLevel={setLevel}
        onReteachAtLevel={() => void handleReteachAtLevel()}
        onToggleMute={() => {
          setMuted((m) => !m);
          stopAudio();
        }}
        onOpenNewTopic={() => {
          stopAudio();
          setIsPlaying(false);
          setRaiseHandOpen(false);
          setNewTopicOpen(true);
        }}
      />

      <ChalkCanvas
        topic={state.topic}
        scene={activeScene ?? SHOWCASE_LESSONS[0].scenes[0]}
        activeBeatIndex={activeBeatIndex}
        beatProgress={beatProgress}
        marginNotes={marginNotes}
        onSelectElement={handleSelectElement}
        onReplayLesson={() => {
          handleScrubToSec(0, true);
          setIsPlaying(true);
        }}
        customBoard={
          newTopicOpen ? (
            <OnSlatePrompt
              language={language}
              level={level}
              recentTopics={recentLessons.map((r) => ({ id: r.id, topic: r.topic }))}
              onSelectRecent={(id) => {
                const found = recentLessons.find((r) => r.id === id);
                if (found) handleLoadSaved(found);
              }}
              onCancel={() => setNewTopicOpen(false)}
              onSelectPreset={(preset) =>
                handleLoadPreset(
                  preset,
                  preset.id === "compound-interest" ? 1 : 0
                )
              }
              onOutlineReady={handleOutlineReady}
            />
          ) : (
            loadingBoardView
          )
        }
      />

      {raiseHandOpen && !newTopicOpen && activeScene && (
        <RaiseHandCard
          key={`${activeScene.id}:${clickedElement}`}
          topic={state.topic}
          language={language}
          level={level}
          sceneTitle={activeScene.title}
          clickedElement={clickedElement || activeScene.title}
          recentNarration={activeBeat?.narration}
          onClose={() => {
            stopAudio();
            setRaiseHandOpen(false);
          }}
          onResume={() => {
            stopAudio();
            setRaiseHandOpen(false);
            setIsPlaying(true);
          }}
          onAddMarginNote={(el, note) =>
            setMarginNotes((prev) => ({ ...prev, [el]: note }))
          }
          onSpeakText={(txt) => void speakWithBulbul(txt)}
        />
      )}

      <BottomDock
        scenes={dockScenes}
        activeSceneIndex={activeSceneIndex}
        caption={
          raiseHandOpen || newTopicOpen
            ? ""
            : translatingLang
              ? `Switching narration & subtitles to ${VOICE_PROFILES[translatingLang].label}...`
              : activeBeat?.caption ??
                (activeScene
                  ? "Press Play to watch & hear this scene, or click any element to Raise Hand."
                  : "Preparing your chalkboard...")
        }
        isPlaying={isPlaying}
        isSpeaking={isSpeaking}
        elapsedSec={elapsedSec}
        totalSec={totalSec}
        onTogglePlay={() => {
          if (!activeScene) return;
          setNewTopicOpen(false);
          setRaiseHandOpen(false);
          setIsPlaying((p) => !p);
        }}
        onScrubToSec={handleScrubToSec}
        onRaiseHand={() => {
          if (!activeScene) return;
          setNewTopicOpen(false);
          handleSelectElement(activeScene.title);
        }}
      />
    </div>
  );
}
