import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Loader2, Play as PlayIcon } from "lucide-react";
import LessonNotes, { type Doubt, type Mistake } from "./LessonNotes";
import SignInDialog from "@/components/account/SignInDialog";
import { fetchMe, GUEST, takePendingTopic, type Me } from "@/lib/account";
import { SIGN_IN_EVENT } from "@/lib/api";
import ErrorBoundary from "@/components/ErrorBoundary";
import TopBar from "@/components/studio/TopBar";
import BottomDock, { type DockSceneItem } from "@/components/studio/BottomDock";
import OnSlatePrompt from "@/components/board/OnSlatePrompt";
import RaiseHandCard from "@/components/board/RaiseHandCard";
import MasteryCheckScene from "@/components/board/MasteryCheckScene";
import Playground from "@/components/play/Playground";
import { buildPlays, INVITE, type Play } from "@/lib/liveboard/play";
import BoardCanvas from "./BoardCanvas";
import { useAnswer } from "./useAnswer";
import ShareButton from "./ShareButton";
import { useNarration, unlockSound } from "./useNarration";
import { applyStep, EMPTY, type BoardState } from "@/lib/liveboard/scene";
import type { Art, Photo, Step } from "@/lib/liveboard/types";
import { ArtContext, PhotoContext } from "./art";
import type { LanguageCode, LessonLevel, Scene } from "@/lib/schemas/lesson";
import { VOICE_PROFILES } from "@/lib/sarvam/voices";

interface Lesson {
  id: string;
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  steps: Step[];
  /** The words of the textbook page this lesson teaches. */
  page?: string;
  /** Drawings looked up for the nouns in this lesson. */
  art?: Record<string, Art>;
  photos?: Record<string, Photo>;
  check?: Scene;
  /** What this learner asked and got wrong, for their notes. */
  doubts?: Doubt[];
  mistake?: Mistake;
  /** A starter lesson comes with its voice (words to file) and its activity's invitation. */
  voice?: Record<string, string>;
  invite?: string;
  /** The server's signatures, which let this lesson be shared. */
  seal?: Seal;
}

interface Seal {
  lid: string;
  sig: string;
  steps: string[];
  art: Record<string, string>;
  photos: Record<string, string>;
}

/** The link this page was opened with, if it is a shared lesson. */
const SHARED = /^\/l\/([\w-]+)\/?$/;

const HISTORY = "slatelab:board_v1";
const SETTINGS = "slatelab:settings";
/** A lesson stream that sends nothing for this long is given up on. */
const STALL_MS = 35_000;
/** Starter lessons are recorded in these. Any other language is taught live. */
const RECORDED: LanguageCode[] = ["en-IN", "enhi"];

async function loadStarter(slug: string, language: LanguageCode): Promise<Lesson | null> {
  const res = await fetch(`/starters/${slug}.${language}.json`).catch(() => null);
  return res?.ok ? ((await res.json().catch(() => null)) as Lesson | null) : null;
}
const CAPTIONS = "slatelab:captions";
const RATES = [1, 1.25, 1.5, 0.75];
const PHONE = "(orientation: portrait) and (max-width: 700px)";
const blank: Lesson = { id: "", topic: "", language: "en-IN", level: "college", steps: [] };
const seconds = (say: string) => Math.max(3, Math.round(say.split(/\s+/).length * 0.4));

/** The quiz for a finished lesson. */
async function followUps(lesson: Lesson): Promise<Pick<Lesson, "check">> {
  return { check: await fetchScene(lesson) };
}

/** The activity's spoken invitation, in the lesson's language. */
async function localInvite(type: Play["type"], language: LanguageCode): Promise<string> {
  if (language === "en-IN") return INVITE[type];
  const res = await apiFetch("/api/translate-lesson", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetLanguage: language, items: [{ id: "p", text: INVITE[type] }] }),
  }).catch(() => null);
  const data = res?.ok ? ((await res.json().catch(() => null)) as { translations: Record<string, string> } | null) : null;
  return data?.translations.p ?? INVITE[type];
}

function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSetting(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
}

/** The learner's last language, level and mute. */
function settings(): { language: LanguageCode; level: LessonLevel; muted: boolean } {
  let found: { language?: string; level?: string; muted?: boolean } = {};
  try {
    found = JSON.parse(readSetting(SETTINGS) ?? "{}") ?? {};
  } catch {
    // A broken entry means the defaults.
  }
  return {
    language: found.language && found.language in VOICE_PROFILES ? (found.language as LanguageCode) : "enhi",
    level: found.level === "eli5" || found.level === "deep" ? found.level : "college",
    muted: found.muted === true,
  };
}

function history(): Lesson[] {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY) ?? "[]");
    // A half-written or old entry must not take the whole page down.
    return Array.isArray(list) ? list.filter((l) => l && typeof l.topic === "string" && Array.isArray(l.steps) && l.language in VOICE_PROFILES) : [];
  } catch {
    return [];
  }
}

async function fetchScene(lesson: Lesson, again = true): Promise<Scene | undefined> {
  const res = await apiFetch("/api/scene", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: lesson.topic.slice(0, 300),
      language: lesson.language,
      level: lesson.level,
      type: "mastery_check",
      taught: lesson.steps.map((step) => step.say).join(" ").slice(0, 2000),
    }),
  }).catch(() => null);
  // One more try for a passing failure. A refusal (rate limit) is not retried.
  if (!res || res.status >= 500) return again ? fetchScene(lesson, false) : undefined;
  if (!res.ok) return undefined;
  return ((await res.json().catch(() => ({}))) as { scene?: Scene }).scene;
}

function Studio() {
  const [lesson, setLesson] = useState<Lesson>(blank);
  const [saved] = useState(settings);
  const [language, setLanguage] = useState<LanguageCode>(saved.language);
  const [level, setLevel] = useState<LessonLevel>(saved.level);
  // "Re-teach" is offered only for a depth picked while this lesson is up, not for a remembered one.
  const [repicked, setRepicked] = useState(false);
  const [muted, setMuted] = useState(saved.muted);
  useEffect(() => writeSetting(SETTINGS, JSON.stringify({ language, level, muted })), [language, level, muted]);
  const [rate, setRate] = useState(1);
  const [captions, setCaptions] = useState(() => readSetting(CAPTIONS) !== "off");
  useEffect(() => writeSetting(CAPTIONS, captions ? "on" : "off"), [captions]);
  const [prompting, setPrompting] = useState(() => !SHARED.test(location.pathname));
  const [index, setIndex] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<{ text: string; index: number } | null>(null);
  const [ended, setEnded] = useState(0);
  const [recent, setRecent] = useState<Lesson[]>([]);
  /** The lesson whose quiz is being written. */
  const [quizFor, setQuizFor] = useState("");
  const [printing, setPrinting] = useState(false);
  const abort = useRef<AbortController | null>(null);
  /** Whether the lesson was playing when the timeline was grabbed. */
  const scrubbing = useRef<boolean | null>(null);
  const handled = useRef(0);
  const { speak, stop, forget, load, speaking } = useNarration(lesson.language, muted, rate, lesson.voice);
  const [tall, setTall] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const query = window.matchMedia(PHONE);
    const update = () => setTall(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const drawing = useAnswer(speak, stop, asking, tall);
  const answer = drawing.view;

  const [me, setMe] = useState<Me>(GUEST);
  const [knowsMe, setKnowsMe] = useState(false);
  /** The sign-in box, with the topic waiting behind it. */
  const [signingIn, setSigningIn] = useState<{ topic?: string } | null>(null);
  const refreshMe = useCallback(() => void fetchMe().then((found) => (setMe(found), setKnowsMe(true))), []);
  useEffect(refreshMe, [refreshMe]);
  useEffect(() => {
    const ask = () => setSigningIn((open) => open ?? {});
    window.addEventListener(SIGN_IN_EVENT, ask);
    return () => window.removeEventListener(SIGN_IN_EVENT, ask);
  }, []);

  const lessonId = useRef("");
  lessonId.current = lesson.id;

  const { steps } = lesson;
  const states = useMemo(() => {
    const out: BoardState[] = [];
    steps.reduce((board, step) => {
      const next = applyStep(board, step, tall);
      out.push(next);
      return next;
    }, EMPTY);
    return out;
  }, [steps, tall]);

  // A phone must not sleep in the middle of a lesson.
  useEffect(() => {
    if (!playing) return;
    let lock: WakeLockSentinel | undefined;
    let done = false;
    void navigator.wakeLock?.request("screen").then((l) => (done ? void l.release() : (lock = l))).catch(() => {});
    return () => {
      done = true;
      void lock?.release();
    };
  }, [playing]);

  // Activities appear once the lesson has finished drawing.
  const plays = useMemo(() => {
    if (loading) return [];
    const drawn = buildPlays(states);
    return drawn;
  }, [states, loading]);
  const [invite, setInvite] = useState("");
  const firstPlay = plays[0]?.type;
  useEffect(() => {
    setInvite("");
    let live = true;
    if (lesson.invite) setInvite(lesson.invite);
    else if (firstPlay && !lesson.id.startsWith("shared-")) void localInvite(firstPlay, lesson.language).then((text) => live && setInvite(text));
    return () => {
      live = false;
    };
  }, [firstPlay, lesson.id, lesson.language, lesson.invite]);

  // The timeline is the lesson's sentences, then the lab, then the quiz.
  const slides = useMemo(
    () => [
      ...steps.map((s, i) => ({ kind: "board" as const, sec: seconds(s.say), chapter: states[i]?.chapter || "Lesson" })),
      ...(plays.length ? [{ kind: "lab" as const, sec: 20, chapter: "Try it" }] : []),
      ...(lesson.check ? [{ kind: "check" as const, sec: 15, chapter: "Check" }] : []),
    ],
    [steps, states, plays, lesson.check],
  );
  const slide = slides[Math.min(index, slides.length - 1)];
  const onBoard = slide?.kind === "board";
  // The list can get shorter under the player (a rebuilt quiz), so never read past the last board.
  const board = states[index] ?? states[states.length - 1] ?? EMPTY;
  const quizzing = quizFor === lesson.id && !lesson.check;

  const chapters = useMemo(() => {
    const list: Array<DockSceneItem & { first: number }> = [];
    slides.forEach((s, i) => {
      const last = list[list.length - 1];
      if (last && last.shortTitle === s.chapter) last.durationSec += s.sec;
      else list.push({ id: `${i}`, first: i, indexLabel: String(list.length + 1).padStart(2, "0"), shortTitle: s.chapter, durationSec: s.sec, ready: true });
    });
    return list;
  }, [slides]);
  const activeChapter = Math.max(0, chapters.filter((c) => c.first <= index).length - 1);
  const startOf = (i: number) => slides.slice(0, i).reduce((sum, s) => sum + s.sec, 0);
  const total = startOf(slides.length);
  const elapsed = startOf(index) + (slide ? slide.sec * (onBoard ? t : 1) : 0);

  // Notes are offered once the lesson has been taught.
  const noted = !prompting && !asking && !loading && steps.length > 0 && (!onBoard || (!playing && index >= slides.length - 1));
  const notesButton = (
    <button
      type="button"
      disabled={printing}
      onClick={(e) => {
        e.stopPropagation();
        stop();
        setPlaying(false);
        setPrinting(true);
      }}
      className="font-chalk shrink-0 cursor-pointer border border-[#3a4147] bg-[#141719] px-3 py-1 text-lg text-[#f2efe6] hover:border-[#e5ad54] disabled:opacity-60 sm:px-6 sm:py-1.5 sm:text-2xl"
    >
      {printing ? "Preparing..." : "Download notes"}
    </button>
  );

  const quiet = "font-chalk shrink-0 cursor-pointer border border-[#3a4147] bg-[#141719] px-3 py-1 text-lg text-[#f2efe6] hover:border-[#e5ad54] disabled:opacity-60 sm:px-6 sm:py-1.5 sm:text-2xl";
  const endButtons = (
    <>
      {lesson.seal && (
        <ShareButton key={lesson.id} topic={lesson.topic} className={quiet} body={() => ({ topic: lesson.topic, language: lesson.language, level: lesson.level, seal: lesson.seal, steps: lesson.steps, art: lesson.art, photos: lesson.photos })} />
      )}
      {lesson.id.startsWith("shared-") && (
        <button type="button" onClick={(e) => { e.stopPropagation(); stop(); setPlaying(false); setPrompting(true); window.history.replaceState(null, "", "/"); }} className={quiet}>
          Make your own<span className="max-sm:hidden"> lesson</span>
        </button>
      )}
      {notesButton}
    </>
  );

  // Credit the photos on the board right now.
  const shown = answer?.board ?? board;
  const photos = answer ? { ...lesson.photos, ...answer.photos } : lesson.photos;
  const credits = shown.objects
    .flatMap((o) => [...(o.wiki ?? []), ...(o.cast ?? []).map((actor) => actor.wiki ?? "")])
    .map((title) => photos?.[title])
    .filter((photo, i, all): photo is Photo => Boolean(photo) && all.indexOf(photo) === i);

  const say = onBoard ? steps[index]?.say : slide?.kind === "check" ? lesson.check?.beats[0]?.narration : invite;

  useEffect(() => {
    if (!playing || asking || prompting || !say) return;
    speak(say, setT, () => setEnded((n) => n + 1), true);
    return stop;
  }, [playing, asking, prompting, index, say, speak, stop]);

  // Fetch the next voices while this sentence plays.
  useEffect(() => {
    if (!muted) steps.slice(index, index + 3).forEach((s) => void load(s.say));
  }, [steps, index, muted, load]);

  useEffect(() => {
    // A raised hand holds the lesson where it is.
    if (ended === handled.current || asking) return;
    const next = slides[index + 1];
    if (slide?.kind !== "board" || (!next && !loading && !quizzing)) {
      // The lab and quiz wait for the learner.
      handled.current = ended;
      setPlaying(false);
    } else if (next) {
      handled.current = ended;
      setT(0);
      setIndex(index + 1);
    }
  }, [ended, index, slides, slide, loading, quizzing, asking]);

  useEffect(() => setRecent(history()), []);
  useEffect(() => {
    // Starters are always on the home board, so they are not copied into the history.
    if (!lesson.id || loading || lesson.id.startsWith("starter-")) return;
    const next = [lesson, ...history().filter((l) => l.id !== lesson.id)].slice(0, 6);
    try {
      localStorage.setItem(HISTORY, JSON.stringify(next));
      setRecent(next);
    } catch {
      // Storage full: keep the lessons, drop their photos.
      try {
        localStorage.setItem(HISTORY, JSON.stringify(next.map((l) => ({ ...l, photos: undefined }))));
        setRecent(next);
      } catch {
        // Still full: the lesson plays without being saved.
      }
    }
  }, [lesson, loading]);

  const reset = () => {
    setRepicked(false);
    abort.current?.abort();
    stop();
    forget();
    setIndex(0);
    setT(0);
    setError("");
    setNote(null);
    setAsking(false);
    setPrompting(false);
  };

  const teach = useCallback(
    async (topic: string, atLevel: LessonLevel = level, page?: string) => {
      if (knowsMe && !me.user) {
        setSigningIn({ topic });
        return;
      }
      unlockSound();
      reset();
      if (SHARED.test(location.pathname)) window.history.replaceState(null, "", "/");
      const controller = new AbortController();
      abort.current = controller;
      let draft: Lesson = { id: `${Date.now()}`, topic, language, level: atLevel, steps: [], page };
      setLesson(draft);
      setLoading(true);
      setPlaying(true);
      try {
        const res = await apiFetch("/api/board", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, language, level: atLevel, page }),
          signal: controller.signal,
        });
        // A proxy error page is not JSON.
        if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not start the lesson.");
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        let stalled = false;
        let watchdog = 0;
        const watch = () => {
          clearTimeout(watchdog);
          watchdog = window.setTimeout(() => {
            stalled = true;
            void reader.cancel();
          }, STALL_MS);
        };
        for (;;) {
          watch();
          const { value, done } = await reader.read();
          if (done) {
            clearTimeout(watchdog);
            if (stalled) setError("The lesson stopped arriving. Try again.");
            break;
          }
          const lines = (buffer + value).split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line) continue;
            const msg = JSON.parse(line);
            if (msg.type === "lesson") {
              draft = { ...draft, seal: { lid: msg.lid, sig: msg.sig, steps: [], art: {}, photos: {} } };
              setLesson((l) => ({ ...l, seal: draft.seal }));
              continue;
            }
            const seal = draft.seal;
            if (seal) {
              draft = { ...draft, seal: { ...seal, steps: msg.type === "step" ? [...seal.steps, msg.sig] : seal.steps, art: { ...seal.art, ...(msg.type === "art" ? msg.sigs : {}) }, photos: { ...seal.photos, ...(msg.type === "photo" ? msg.sigs : {}) } } };
              setLesson((l) => ({ ...l, seal: draft.seal }));
            }
            if (msg.type === "step") {
              draft = { ...draft, steps: [...draft.steps, msg.step] };
              setLesson((l) => ({ ...l, steps: draft.steps }));
            } else if (msg.type === "art") {
              draft = { ...draft, art: { ...draft.art, ...msg.art } };
              setLesson((l) => ({ ...l, art: draft.art }));
            } else if (msg.type === "photo") {
              draft = { ...draft, photos: { ...draft.photos, ...msg.photos } };
              setLesson((l) => ({ ...l, photos: draft.photos }));
            } else if (msg.type === "error") setError(msg.error);
          }
        }
      } catch (err) {
        // TypeError and SyntaxError carry browser wording that means nothing to a learner.
        if (!controller.signal.aborted)
          setError(err instanceof TypeError || err instanceof SyntaxError ? "The connection dropped. Check your internet and try again." : err instanceof Error ? err.message : "Could not start the lesson.");
      }
      // Stopped or replaced: another lesson may be on screen now.
      if (controller.signal.aborted) return;
      refreshMe();
      if (draft.steps.length) setQuizFor(draft.id);
      setLoading(false);
      if (!draft.steps.length) {
        setPlaying(false);
        setError((e) => e || "Your teacher drew nothing. Try again.");
        return;
      }
      const after = await followUps(draft);
      setLesson((l) => (l.id === draft.id && l.language === draft.language ? { ...l, ...after } : l));
      setQuizFor((id) => (id === draft.id ? "" : id));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, level, stop, knowsMe, me.user],
  );

  /** Puts a ready lesson (a saved one, or a starter) on the board and plays it. */
  const open = (found: Lesson) => {
    reset();
    setLoading(false);
    setLesson(found);
    setLanguage(found.language);
    setPlaying(true);
  };

  useEffect(() => {
    const id = SHARED.exec(location.pathname)?.[1];
    if (!id) return;
    void (async () => {
      const res = await fetch(`/api/shared/${id}`).catch(() => null);
      const found = res?.ok ? ((await res.json().catch(() => null)) as Omit<Lesson, "id"> | null) : null;
      if (!found) {
        setError(res?.status === 404 ? "This shared lesson is no longer here." : "Could not open this lesson. Reload to try again.");
        return;
      }
      const voice = Object.fromEntries(found.steps.map((step, i) => [step.say, `/api/shared/${id}/voice/${i}`]));
      setLesson({ ...found, id: `shared-${id}`, voice });
      setLanguage(found.language);
      // Paused: a browser only allows sound after a tap.
      setIndex(0);
      setT(1);
      // Ask for the voice in order now, so it is ready by the time it is wanted.
      for (const url of Object.values(voice)) await fetch(url).catch(() => null);
    })();
  }, []);

  const openStarter = async (slug: string, topic: string) => {
    unlockSound();
    const found = RECORDED.includes(language) ? await loadStarter(slug, language) : null;
    if (found) open(found);
    else void teach(topic);
  };

  // Back from Google: start what was typed before signing in.
  useEffect(() => {
    if (!me.user) return;
    const topic = takePendingTopic();
    if (topic) void teach(topic);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.user?.email]);

  const changeLanguage = async (lang: LanguageCode) => {
    setLanguage(lang);
    if (!lesson.steps.length || lang === lesson.language || loading) return;
    // A starter has its own recording in the other language.
    if (lesson.id.startsWith("starter-") && RECORDED.includes(lang)) {
      const found = await loadStarter(lesson.id.slice("starter-".length), lang);
      if (found) return open(found);
    }
    stop();
    setError("");
    setTranslating(true);
    const res = await apiFetch("/api/translate-lesson", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetLanguage: lang, items: lesson.steps.map((s, i) => ({ id: `${i}`, text: s.say })) }),
    }).catch(() => null);
    const data = res?.ok ? ((await res.json().catch(() => null)) as { translations: Record<string, string> } | null) : null;
    setTranslating(false);
    // Another lesson may have been opened while this one was translating.
    if (lessonId.current !== lesson.id) return;
    if (!data) {
      setLanguage(lesson.language);
      setPlaying(false);
      setError("Could not switch language. Try again.");
      return;
    }
    const moved = { ...lesson, id: lesson.id.replace("starter-", "from-"), language: lang, voice: undefined, invite: undefined, check: undefined, seal: undefined, steps: lesson.steps.map((s, i) => ({ ...s, say: data.translations[`${i}`] ?? s.say })) };
    // The quiz is written for one language, so build it again.
    setLesson(moved);
    // The quiz slide is gone for now, so step back to the last board if the player was on it.
    setIndex((i) => Math.min(i, moved.steps.length - 1 + (plays.length ? 1 : 0)));
    setQuizFor(moved.id);
    const after = await followUps(moved);
    setLesson((l) => (l.id === moved.id && l.language === lang ? { ...l, ...after } : l));
    setQuizFor((id) => (id === moved.id ? "" : id));
  };

  const goTo = (i: number, play = playing) => {
    stop();
    // Jumping to a step starts its sentence from the beginning.
    forget();
    setError("");
    setIndex(Math.max(0, Math.min(slides.length - 1, i)));
    setT(play ? 0 : 1);
    setPlaying(play);
  };

  const togglePlay = () => {
    if (!slides.length) return;
    unlockSound();
    setError("");
    setAsking(false);
    setPrompting(false);
    // Play on a finished lesson starts it over.
    if (!playing && index >= slides.length - 1 && (!onBoard || t >= 1)) goTo(0, true);
    else setPlaying(!playing);
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName);
      const onSlider = (e.target as HTMLElement).getAttribute("role") === "slider";
      if (!typing && !prompting && !e.metaKey && !e.ctrlKey) {
        if (e.key === "f") return fullscreen();
        if (e.key === "c") return setCaptions((v) => !v);
        if (!asking && !onSlider && e.key === "ArrowLeft") return goTo(index - 1);
        if (!asking && !onSlider && e.key === "ArrowRight") return goTo(index + 1);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        stop();
        setPlaying(false);
        setAsking(false);
        setPrompting((v) => !lesson.id || !v);
      } else if (e.key === "Escape") {
        if (asking) stop();
        setAsking(false);
        if (lesson.id) setPrompting(false);
      } else if (e.code === "Space" && !["INPUT", "TEXTAREA", "BUTTON"].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const caption = !captions || !onBoard || prompting || asking ? "" : translating ? `Switching to ${VOICE_PROFILES[language].label}...` : (say ?? "");

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#121517]">
      <TopBar
        topic={prompting ? "" : lesson.topic}
        home={prompting}
        language={language}
        level={level}
        lessonLevel={repicked && lesson.steps.length ? lesson.level : level}
        muted={muted}
        translating={translating}
        busy={loading}
        me={me}
        onSignIn={() => setSigningIn({})}
        onChangeLanguage={(l) => void changeLanguage(l)}
        onChangeLevel={(next) => {
          setLevel(next);
          setRepicked(true);
        }}
        onReteachAtLevel={() => void teach(lesson.topic, level, lesson.page)}
        onToggleMute={() => {
          stop();
          setMuted((m) => !m);
        }}
        onOpenNewTopic={() => {
          stop();
          setPlaying(false);
          setAsking(false);
          setPrompting(true);
        }}
      />

      <main className="slate-surface relative flex min-h-0 flex-1 flex-col">
        {prompting ? (
          <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-5">
            <OnSlatePrompt
              recentTopics={recent.map((l) => ({ id: l.id, topic: l.topic, detail: `${VOICE_PROFILES[l.language].label}, ${l.steps.length} steps` }))}
              onSelectRecent={(id) => {
                const found = recent.find((l) => l.id === id);
                if (!found) return;
                unlockSound();
                open(found);
                setLevel(found.level);
              }}
              onCancel={lesson.id ? () => setPrompting(false) : undefined}
              onTopic={(topic) => void teach(topic)}
              onPage={(title, text) => void teach(title, level, text)}
              allowPage={() => {
                if (knowsMe && !me.user) setSigningIn({});
                return !knowsMe || Boolean(me.user);
              }}
              onStarter={(slug, topic) => void openStarter(slug, topic)}
            />
          </div>
        ) : !slide ? (
          <div className="relative z-10 grid flex-1 place-items-center px-5 text-center">
            <div className="font-chalk text-3xl text-[#98a0a6]">
              <p role="status">{error || "Picking up the chalk..."}</p>
              {error && SHARED.test(location.pathname) ? (
                <a href="/" className="mt-4 inline-block border border-[#e5ad54]/60 px-6 py-1.5 text-2xl text-[#e5ad54] hover:bg-[#e5ad54]/10">Make your own lesson</a>
              ) : error ? (
                <button type="button" onClick={() => void teach(lesson.topic, level, lesson.page)} className="mt-4 cursor-pointer border border-[#e5ad54]/60 px-6 py-1.5 text-2xl text-[#e5ad54] hover:bg-[#e5ad54]/10">
                  Try again
                </button>
              ) : (
                <Loader2 className="mx-auto mt-3 h-6 w-6 animate-spin text-[#d99b3e]" />
              )}
            </div>
          </div>
        ) : onBoard || answer ? (
          // Tapping the board pauses and resumes, as on a video.
          <div className={`absolute inset-0 flex cursor-pointer flex-col pt-12 sm:pt-16 ${noted ? "pb-12 sm:pb-14" : ""}`} onClick={asking ? undefined : togglePlay}>
            <ArtContext.Provider value={answer ? { ...lesson.art, ...answer.art } : (lesson.art ?? {})}>
              <PhotoContext.Provider value={photos ?? {}}>
              {answer ? (
                <BoardCanvas key="answer" prev={answer.prev} next={answer.board} step={answer.step} t={reduced ? 1 : answer.t} tall={tall} resting={!drawing.running} sound={!muted} />
              ) : (
                <BoardCanvas key="lesson" prev={states[index - 1] ?? EMPTY} next={board} step={steps[index]} t={reduced ? 1 : t} tall={tall} resting={!playing} sound={!muted && !asking && !prompting} />
              )}
              </PhotoContext.Provider>
            </ArtContext.Provider>
            {/* The licences ask for credit: one quiet link, with the names a click away. */}
            {credits.length > 0 && (
              <details key={index} className="absolute bottom-1 left-3 z-10 text-[10px] text-[#8a9298]" onClick={(e) => e.stopPropagation()}>
                <summary className="w-fit cursor-pointer list-none py-0.5 hover:text-[#d5d9dc] [&::-webkit-details-marker]:hidden">Photo credits</summary>
                <ul className="absolute bottom-full left-0 mb-1 max-h-40 w-max max-w-[min(20rem,80vw)] overflow-y-auto border border-[#2e3439] bg-[#1e2225] px-3 py-2 leading-5">
                  {credits.map((photo) => (
                    <li key={photo.page}>
                      <a href={photo.page} target="_blank" rel="noreferrer" className="hover:underline">
                        {photo.credit}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {shown.chapter && (
              <h2 key={shown.chapter} className="font-chalk chalk-write underline decoration-[#e5ad54]/60 decoration-wavy decoration-1 underline-offset-8 pointer-events-none absolute left-4 top-3 pr-16 text-3xl text-[#f2efe6] sm:left-7 sm:top-5 sm:text-4xl">
                {shown.chapter}
              </h2>
            )}
            {!playing && !asking && (
              <span className="pointer-events-none absolute right-3 top-1.5 grid h-10 w-10 place-items-center sm:right-7 sm:top-3 sm:h-12 sm:w-12 rounded-full border border-[#3a4147] bg-[#141719] text-[#e5ad54]">
                <PlayIcon className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
              </span>
            )}
          </div>
        ) : (
          <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1320px] flex-1 flex-col overflow-y-auto px-5 py-4 [@media(max-height:500px)]:py-1">
            {slide.kind === "lab" && (
              <ArtContext.Provider value={lesson.art ?? {}}>
                <PhotoContext.Provider value={lesson.photos ?? {}}>
                  {/* The activity scrolls by itself, so the button below it stays in view. */}
                  <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                    <Playground key={lesson.id} plays={plays} />
                  </div>
                </PhotoContext.Provider>
              </ArtContext.Provider>
            )}
            {/* The activity waits for the learner, so there is always a clear way on. */}
            {slide.kind === "check" && lesson.check && (
              <MasteryCheckScene
                key={lesson.check.check?.prompt}
                topic={lesson.topic}
                scene={lesson.check}
                onReplayLesson={() => goTo(0, true)}
                onMistake={(mistake) => setLesson((l) => ({ ...l, mistake }))}
              />
            )}
            {(noted || (slide.kind === "lab" && lesson.check)) && (
              <div className="mt-3 flex shrink-0 flex-wrap justify-center gap-3">
                {slide.kind === "lab" && lesson.check && (
                  <button type="button" onClick={() => goTo(index + 1, true)} className="font-chalk cursor-pointer border border-[#e5ad54]/60 px-6 py-1.5 text-2xl text-[#e5ad54] hover:bg-[#e5ad54]/10">
                    Next: quick check →
                  </button>
                )}
                {noted && endButtons}
              </div>
            )}
          </div>
        )}
        {/* A lesson with nothing after its last drawing offers the notes over the board. */}
        {noted && onBoard && <div className="absolute bottom-2 right-3 z-20 flex flex-wrap justify-end gap-2 sm:right-7">{endButtons}</div>}
        {/* A lesson that stops part-way, or a language that would not switch, says so. */}
        {error && slide && !prompting && (
          <p role="alert" className="absolute left-1/2 top-2 z-30 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 border border-[#d96b52]/60 bg-[#1c2023] px-3 py-1 text-sm text-[#f28b82]">{error}</p>
        )}
        {/* The note belongs to the step it was asked on. */}
        {note?.index === index && !prompting && !asking && onBoard && (
          <p className="font-chalk pointer-events-none absolute bottom-2 left-4 right-4 z-20 w-fit max-w-[calc(100%-2rem)] rounded border border-[#d99b3e]/60 bg-[#1c2023] px-3 py-0.5 text-lg text-[#e5ad54]">{note.text}</p>
        )}
      </main>
      <div className="walnut-rail h-3.5 w-full shrink-0" aria-hidden="true" />

      {/* No player until there is something to play. */}
      {!prompting && asking && (
        <RaiseHandCard
          // A new step is a new doubt.
          key={`${lesson.id}-${index}`}
          topic={lesson.topic}
          page={lesson.page}
          language={lesson.language}
          level={lesson.level}
          sceneTitle={slide?.chapter ?? lesson.topic}
          recentNarration={say}
          muted={muted}
          speaking={speaking}
          onClose={() => {
            stop();
            setAsking(false);
          }}
          onResume={() => {
            stop();
            setAsking(false);
            setPlaying(true);
          }}
          onAddMarginNote={(text) => setNote({ text, index })}
          onSpeakText={(text) => speak(text, () => {}, () => {})}
          onStopSpeaking={stop}
          drawing={drawing}
          onAnswered={(doubt) => setLesson((l) => ({ ...l, doubts: [...(l.doubts ?? []), doubt].slice(-8) }))}
        />
      )}

      {printing && (
        <ArtContext.Provider value={lesson.art ?? {}}>
          <PhotoContext.Provider value={lesson.photos ?? {}}>
            <LessonNotes
              topic={lesson.topic}
              steps={steps}
              // The sheet is a wide page, whatever shape the screen is.
              states={steps.reduce<BoardState[]>((all, step) => [...all, applyStep(all[all.length - 1] ?? EMPTY, step, false)], [])}
              doubts={lesson.doubts}
              mistake={lesson.mistake}
              credits={[...new Set(Object.values(lesson.photos ?? {}).map((photo) => photo.credit))]}
              onDone={() => setPrinting(false)}
            />
          </PhotoContext.Provider>
        </ArtContext.Provider>
      )}

      {signingIn && <SignInDialog topic={signingIn.topic} onClose={() => setSigningIn(null)} />}

      {!prompting && !asking && <BottomDock
        scenes={chapters}
        activeSceneIndex={activeChapter}
        caption={caption}
        // Words brighten as the voice reaches them (estimated from how far the audio has got).
        progress={playing && !translating ? t : 1}
        captionsOn={captions}
        onToggleCaptions={() => setCaptions((v) => !v)}
        rate={rate}
        onCycleRate={() => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length])}
        onStep={(delta) => goTo(index + delta)}
        onFullscreen={fullscreen}
        isPlaying={playing}
        elapsedSec={elapsed}
        totalSec={total}
        onTogglePlay={togglePlay}
        onScrubToSec={(sec, commit) => {
          let cursor = 0;
          let target = 0;
          while (target < slides.length - 1 && cursor + slides[target].sec < sec) cursor += slides[target++].sec;
          setPrompting(false);
          // Grabbing the timeline pauses; letting go carries on as before.
          scrubbing.current ??= playing;
          goTo(target, commit ? scrubbing.current : false);
          if (commit) scrubbing.current = null;
        }}
        onRaiseHand={() => {
          if (!lesson.steps.length) return;
          if (knowsMe && !me.user) {
            stop();
            setPlaying(false);
            setSigningIn({});
            return;
          }
          unlockSound();
          stop();
          setPlaying(false);
          setPrompting(false);
          // Show the finished drawing, since that is what the doubt is about.
          setT(1);
          setAsking(true);
        }}
      />}
    </div>
  );
}

export default function BoardStudio() {
  return (
    <ErrorBoundary>
      <Studio />
    </ErrorBoundary>
  );
}
