/** `fetch` for our own API. If the server asks for the person check, it is done and the call repeated. */
interface Turnstile {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let passing: Promise<boolean> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => resolve(window.turnstile!);
    script.onerror = () => {
      script.remove();
      reject(new Error("blocked"));
    };
    document.head.append(script);
  });
}

async function solve(): Promise<boolean> {
  const { siteKey } = (await (await fetch("/api/session")).json()) as { siteKey: string | null };
  if (!siteKey) return false;
  const turnstile = await loadTurnstile();
  // Under the "picking up the chalk" line, and empty unless Cloudflare wants a click.
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:50%;top:62%;transform:translateX(-50%);z-index:60";
  document.body.append(box);
  let widget = "";
  try {
    const token = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("timeout")), 60_000);
      widget = turnstile.render(box, {
        sitekey: siteKey,
        theme: "dark",
        appearance: "interaction-only",
        callback: (value: string) => (clearTimeout(timer), resolve(value)),
        "error-callback": () => (clearTimeout(timer), reject(new Error("failed"))),
      });
    });
    const res = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    return res.ok;
  } finally {
    if (widget) turnstile.remove(widget);
    box.remove();
  }
}

export async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status !== 401) return res;
  // Several calls can be turned away at once; they share one check.
  passing ??= solve()
    .catch(() => false)
    .finally(() => (passing = null));
  return (await passing) ? fetch(url, init) : res;
}
