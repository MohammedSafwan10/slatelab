import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { signIn } from "@/lib/account";

/** Google's own mark, as its branding rules require on a sign-in button. */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** Asks for Google sign-in. `topic` is what the learner just typed. */
export default function SignInDialog({ topic, onClose }: { topic?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [going, setGoing] = useState(false);
  const [error, setError] = useState("");
  // The native dialog traps focus, closes on Escape and gives focus back.
  useEffect(() => dialog.current?.showModal(), []);

  const go = async () => {
    setGoing(true);
    setError("");
    if (!(await signIn(topic))) {
      setGoing(false);
      setError("Google sign-in did not start. Try again.");
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      // Keys typed here must not drive the player behind.
      onKeyDown={(e) => e.stopPropagation()}
      aria-labelledby="signin-title"
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-[#343b41] bg-[#1b1f22] p-0 text-[#f2efe6] backdrop:bg-black/70"
    >
      <div className="relative px-7 pb-6 pt-8 text-center">
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="absolute right-3 top-3 grid h-9 w-9 cursor-pointer place-items-center rounded-md text-[#98a0a6] hover:bg-[#262c31] hover:text-[#f2efe6]">
          <X className="h-4 w-4" />
        </button>
        <img src="/favicon.svg" alt="" width="44" height="44" className="mx-auto" />
        <h2 id="signin-title" className="font-chalk mt-3 text-4xl leading-tight">Sign in to keep going</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#a4acb2]">
          {topic ? (
            <>
              Your lesson on <span className="break-words text-[#f2efe6]">“{topic}”</span> starts as soon as you are in.
            </>
          ) : (
            "Your own topics, questions and quizzes need a free account."
          )}
        </p>
        <button type="button" onClick={() => void go()} disabled={going} autoFocus className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#8e918f] bg-[#131314] text-[15px] font-medium text-[#e3e3e3] transition-colors hover:bg-[#222324] disabled:cursor-default">
          {going ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <GoogleMark />}
          Continue with Google
        </button>
        {error && <p role="alert" className="mt-3 text-sm text-[#f28b82]">{error}</p>}
        <p className="mt-5 text-xs leading-relaxed text-[#8e959b]">
          By continuing you agree to the <a href="/terms" className="underline hover:text-[#f2efe6]">Terms</a> and the{" "}
          <a href="/privacy" className="underline hover:text-[#f2efe6]">Privacy Policy</a>.
        </p>
      </div>
    </dialog>
  );
}
