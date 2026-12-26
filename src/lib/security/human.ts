/**
 * "Is this a person?" Cloudflare Turnstile is checked once, then a signed cookie stands for it.
 * Server only. Without the two Turnstile variables the check is off, as in local development.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSecret } from "astro:env/server";

export const COOKIE = "slatelab_human";
export const MAX_AGE = 12 * 60 * 60;

export const siteKey = () => (getSecret("TURNSTILE_SECRET_KEY") ? (getSecret("TURNSTILE_SITE_KEY") ?? null) : null);

const sign = (expires: string, secret: string) => createHmac("sha256", secret).update(expires).digest("base64url");

export function issuePass(): string {
  const expires = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  return `${expires}.${sign(expires, getSecret("TURNSTILE_SECRET_KEY")!)}`;
}

export function hasPass(value: string | undefined): boolean {
  if (!siteKey()) return true;
  const [expires, mac] = (value ?? "").split(".");
  if (!mac || Number(expires) < Date.now() / 1000) return false;
  const want = Buffer.from(sign(expires, getSecret("TURNSTILE_SECRET_KEY")!));
  const got = Buffer.from(mac);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function verifyToken(token: string, ip: string): Promise<boolean> {
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: getSecret("TURNSTILE_SECRET_KEY")!, response: token, ...(ip === "local" ? {} : { remoteip: ip }) }),
    signal: AbortSignal.timeout(8000),
  });
  return Boolean(((await res.json()) as { success?: boolean }).success);
}
