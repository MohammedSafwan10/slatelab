import type { APIRoute } from "astro";

/** For the host's health check. It calls nothing, so it costs nothing. */
export const GET: APIRoute = () => Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
