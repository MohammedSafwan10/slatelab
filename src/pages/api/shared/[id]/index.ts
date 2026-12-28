import type { APIRoute } from "astro";
import { sharedLesson } from "@/lib/share";
import { checkRateLimit } from "@/lib/security/rateLimit";

/** Anyone with the link may read a shared lesson. */
export const GET: APIRoute = ({ params, request }) => {
  const ip = request.headers.get("x-real-ip") ?? "local";
  if (!checkRateLimit(`shared:${ip}`, 40, 60_000).allowed) return Response.json({ error: "Please wait a moment." }, { status: 429 });
  const found = sharedLesson(params.id ?? "");
  if (!found) return Response.json({ error: "This shared lesson is no longer here." }, { status: 404 });
  const { owner: _, ...lesson } = found;
  return Response.json(lesson);
};
