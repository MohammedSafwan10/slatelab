/**
 * Two taps: the first makes the link, the second sends it. A phone only opens its share sheet, or
 * lets the page copy, straight from a tap, not after waiting for the server.
 */
import { useState } from "react";
import { apiFetch } from "@/lib/api";

export default function ShareButton({ topic, body, className }: { topic: string; body: () => object; className: string }) {
  const [link, setLink] = useState("");
  const [state, setState] = useState<"" | "making" | "copied" | "failed">("");

  async function make() {
    setState("making");
    const res = await apiFetch("/api/share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body()) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { id?: string } | null;
    if (!res?.ok || !data?.id) return setState("failed");
    setLink(`${location.origin}/l/${data.id}`);
    setState("");
  }

  async function send() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      // Closing the share sheet is not a failure.
      await navigator.share({ title: `${topic} | SlateLab`, url: link }).catch(() => {});
      return;
    }
    // If copying is blocked the address is still shown, to select by hand.
    await navigator.clipboard?.writeText(link).then(() => setState("copied")).catch(() => window.prompt("Copy this link", link));
  }

  return (
    <button
      type="button"
      disabled={state === "making"}
      onClick={(e) => {
        e.stopPropagation();
        void (link ? send() : make());
      }}
      className={className}
    >
      {state === "making" ? "Making link..." : state === "copied" ? "Link copied" : state === "failed" ? "Could not share. Retry" : link ? "Send link" : "Share"}
    </button>
  );
}
