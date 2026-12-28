import { defineMiddleware } from "astro:middleware";
import { visitor } from "@/lib/auth/server";

/** API paths a guest may call. Everything else under /api costs credits or reads an account. */
const OPEN = (path: string) => path === "/api/health" || path === "/api/me" || path.startsWith("/api/auth/") || path.startsWith("/api/shared/");

/** A translation of one lesson is the largest ordinary request. A page photo and a shared lesson are bigger. */
const BODY_LIMIT: Record<string, number> = { "/api/page": 3_100_000, "/api/share": 8 * 1024 * 1024 };

/** Only what the page really loads: its own files, Google Fonts, Google profile pictures and Cloudflare analytics. */
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: https://lh3.googleusercontent.com",
  "media-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const onRequest = defineMiddleware(async ({ request, url, locals }, next) => {
  // One address, so the sign-in cookie and Google's callback always match.
  const host = request.headers.get("host") ?? "";
  if (host.startsWith("www.")) return Response.redirect(`https://${host.slice(4)}${url.pathname}${url.search}`, 308);

  const path = url.pathname;
  if (path === "/api/health") locals.user = null;
  else locals.user = path.startsWith("/api/") || path.startsWith("/admin") ? await visitor(request.headers) : null;
  if (path.startsWith("/api/") && !OPEN(path) && !locals.user) {
    return Response.json({ error: "Sign in with Google to continue.", code: "SIGN_IN" }, { status: 401 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > (BODY_LIMIT[path] ?? 256 * 1024)) {
    return Response.json({ error: "That is too large to send." }, { status: 413 });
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
