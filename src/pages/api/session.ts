import type { APIRoute } from "astro";
import { z } from "zod";
import { COOKIE, MAX_AGE, issuePass, siteKey, verifyToken } from "@/lib/security/human";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

export const GET: APIRoute = () => Response.json({ siteKey: siteKey() }, { headers: { "Cache-Control": "no-store" } });

const Body = z.object({ token: z.string().min(1).max(2048) });

/** Swaps a solved Turnstile token for the cookie the other routes ask for. */
export const POST: APIRoute = async ({ request, cookies }) => {
  const ip = getClientIp(request);
  if (!checkRateLimit(`session:${ip}`, 10, 60_000).allowed) return Response.json({ error: "Too many tries." }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !siteKey()) return Response.json({ error: "Invalid request." }, { status: 400 });
  if (!(await verifyToken(parsed.data.token, ip).catch(() => false))) {
    return Response.json({ error: "Could not confirm you are a person." }, { status: 403 });
  }
  cookies.set(COOKIE, issuePass(), { path: "/", httpOnly: true, secure: true, sameSite: "strict", maxAge: MAX_AGE });
  return Response.json({ ok: true });
};
