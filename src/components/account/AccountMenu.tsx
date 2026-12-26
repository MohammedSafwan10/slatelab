import { useEffect, useRef, useState } from "react";
import { deleteAccount, signOut, type Me } from "@/lib/account";

const ITEM = "block w-full cursor-pointer rounded-md px-3 py-2 text-left text-sm text-[#d4dade] hover:bg-[#1d2226] hover:text-[#f2efe6]";

/** The avatar at the top right, or "Sign in" for a guest. */
export default function AccountMenu({ me, onSignIn }: { me: Me; onSignIn: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [broken, setBroken] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const user = me.user;

  useEffect(() => {
    if (!open) return setConfirming(false);
    const outside = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("mousedown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (!user) {
    return (
      <button type="button" onClick={onSignIn} className="ml-1 h-8 shrink-0 cursor-pointer rounded-md border border-[#3a4147] px-3 text-xs font-medium text-[#f2efe6] hover:border-[#d99b3e] hover:text-[#e5ad54]">
        Sign in
      </button>
    );
  }

  return (
    <div ref={root} className="relative ml-1 shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Your account" aria-expanded={open} className="grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full border border-[#3a4147] bg-[#2a3035] text-sm font-semibold text-[#e5ad54] hover:border-[#d99b3e]">
        {user.image && !broken ? <img src={user.image} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-full w-full object-cover" /> : (user.name || user.email).charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-[#2f353b] bg-[#14181b] p-1 shadow-[0_16px_40px_rgba(0,0,0,0.85)]">
          <div className="border-b border-[#262c31] px-3 py-2">
            <p className="truncate text-sm font-medium text-[#f2efe6]">{user.name}</p>
            <p className="truncate text-xs text-[#8e959b]">{user.email}</p>
            {me.lessonsLeft !== null && <p className="mt-1 text-xs text-[#e5ad54]">{me.lessonsLeft} lessons left today</p>}
          </div>
          {user.admin && <a href="/admin" className={ITEM}>Admin panel</a>}
          <a href="/privacy" className={ITEM}>Privacy</a>
          <a href="/terms" className={ITEM}>Terms</a>
          <button type="button" onClick={() => void signOut()} className={ITEM}>Sign out</button>
          <button type="button" onClick={() => (confirming ? void deleteAccount() : setConfirming(true))} className={`${ITEM} ${confirming ? "!text-[#f28b82]" : ""}`}>
            {confirming ? "Press again to delete for good" : "Delete my account"}
          </button>
        </div>
      )}
    </div>
  );
}
