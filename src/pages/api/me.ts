import type { APIRoute } from "astro";
import { LESSONS_A_DAY, usedToday } from "@/lib/usage";

/** Who is signed in, for the top bar. `user` is null for a guest. */
export const GET: APIRoute = ({ locals }) => {
  const user = locals.user;
  return Response.json(
    { user: user && { name: user.name, email: user.email, image: user.image, admin: user.admin }, lessonsLeft: user && !user.admin ? Math.max(0, LESSONS_A_DAY - usedToday(user.id, "board")) : null },
    { headers: { "Cache-Control": "no-store" } },
  );
};
