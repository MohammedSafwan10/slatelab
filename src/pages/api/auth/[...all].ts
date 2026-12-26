import type { APIRoute } from "astro";
import { authReady, getAuth } from "@/lib/auth/server";

export const ALL: APIRoute = async ({ request }) => {
  if (!authReady()) return Response.json({ error: "Sign-in is not set up on this server." }, { status: 503 });
  return (await getAuth()).handler(request);
};
