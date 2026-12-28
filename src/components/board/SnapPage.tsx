/** One quiet line under the topic box: photograph a textbook page and be taught from it. */
import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

/** Long side of the photo that is sent: enough to read small print, small enough to upload on mobile data. */
const SIDE = 1800;

async function shrink(file: File): Promise<string> {
  const photo = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, SIDE / Math.max(photo.width, photo.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const ink = canvas.getContext("2d")!;
  // A transparent screenshot would otherwise turn black.
  ink.fillStyle = "#fff";
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function SnapPage({ onPage, allow }: {
  onPage: (title: string, text: string) => void;
  /** False opens the sign-in box first, so nobody takes a photo only to lose it. */
  allow: () => boolean;
}) {
  const [shot, setShot] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement | null>(null);

  async function read(file: File) {
    setError("");
    const image = await shrink(file).catch(() => "");
    if (!image) return setError("Could not open that photo. Try a JPG or PNG.");
    setShot(image);
    const res = await apiFetch("/api/page", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image }),
      signal: AbortSignal.timeout(40_000),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { title?: string; text?: string; error?: string } | null;
    // The learner left this screen while the page was being read.
    if (!input.current) return;
    setShot("");
    if (res?.ok && data?.title && data.text) onPage(data.title, data.text);
    else setError(data?.error ?? "Could not read that page. Check your internet and try again.");
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // The same photo can be picked again after a failure.
          e.target.value = "";
          if (file) void read(file);
        }}
      />
      {shot ? (
        <p role="status" className="flex items-center gap-3 text-sm text-[#f2efe6]">
          <img src={shot} alt="" className="h-14 w-11 -rotate-3 border-2 border-[#e9e4d6] object-cover" />
          <Loader2 className="h-4 w-4 animate-spin text-[#d99b3e]" aria-hidden="true" />
          Reading your page...
        </p>
      ) : (
        <button type="button" onClick={() => allow() && input.current?.click()} className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm text-[#98a0a6] hover:text-[#e5ad54]">
          <Camera className="h-4 w-4" aria-hidden="true" />
          or snap a textbook page
        </button>
      )}
      {error && <p role="alert" className="text-sm text-[#f28b82]">{error}</p>}
    </div>
  );
}
