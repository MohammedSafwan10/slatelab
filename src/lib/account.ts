/** The signed-in learner, as the browser sees it. */
import { createAuthClient } from "better-auth/client";

export interface Me {
  user: { name: string; email: string; image: string | null; admin: boolean } | null;
  lessonsLeft: number | null;
}

export const GUEST: Me = { user: null, lessonsLeft: null };
/** The topic typed before signing in, so it starts by itself on the way back. */
const PENDING = "slatelab:pending";

const client = createAuthClient();

export async function fetchMe(): Promise<Me> {
  try {
    const res = await fetch("/api/me");
    return res.ok ? ((await res.json()) as Me) : GUEST;
  } catch {
    return GUEST;
  }
}

export async function signIn(topic?: string): Promise<boolean> {
  if (topic) sessionStorage.setItem(PENDING, topic);
  const { error } = await client.signIn.social({ provider: "google", callbackURL: "/", errorCallbackURL: "/?signin=failed" });
  return !error;
}

export function takePendingTopic(): string | null {
  const topic = sessionStorage.getItem(PENDING);
  sessionStorage.removeItem(PENDING);
  return topic;
}

export async function signOut() {
  await client.signOut();
  location.assign("/");
}

export async function deleteAccount(): Promise<boolean> {
  const { error } = await client.deleteUser();
  if (error) return false;
  for (const key of Object.keys(localStorage)) if (key.startsWith("slatelab:")) localStorage.removeItem(key);
  location.assign("/");
  return true;
}
