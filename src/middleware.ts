import { defineMiddleware } from "astro:middleware";
import { COOKIE, hasPass } from "@/lib/security/human";

const OPEN = new Set(["/api/session", "/api/health"]);

/** Only what the page really loads: its own files, Google Fonts and the Turnstile check. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data:",
  "media-src 'self' data:",
  "connect-src 'self'",
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const onRequest = defineMiddleware(async ({ url, cookies }, next) => {
  if (url.pathname.startsWith("/api/") && !OPEN.has(url.pathname) && !hasPass(cookies.get(COOKIE)?.value)) {
    return Response.json({ error: "One quick check first.", code: "HUMAN_CHECK" }, { status: 401 });
  }
  const response = await next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // The dev server needs sockets and eval that the built site does not.
  if (import.meta.env.PROD) {
    response.headers.set("Content-Security-Policy", POLICY);
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  return response;
});
