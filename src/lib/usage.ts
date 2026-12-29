/** What each account may spend in a day, and the record the admin page reads. Server only. */
import { createHmac } from "node:crypto";
import { getSecret } from "astro:env/server";
import { getDb } from "@/lib/db";

/** For one account, and for everyone together, over 24 hours. */
const BUDGETS = {
  board: [30, 500],
  // Links made. Each link also costs its voice once, when first played.
  share: [20, 300],
  // Photos of textbook pages that were read.
  page: [15, 400],
  // Each lesson needs a quiz, and another after a language switch.
  scene: [60, 1500],
  tts: [600, 6000],
  "raise-hand": [60, 800],
  check: [80, 1200],
  // Counted per sentence.
  translate: [600, 3000],
} as const;

export type Route = keyof typeof BUDGETS;
export const LESSONS_A_DAY = BUDGETS.board[0];

const since = () => Date.now() - 86_400_000;

export function usedToday(userId: string, route: Route): number {
  const row = getDb().prepare("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE user_id = ? AND route = ? AND at > ?").get(userId, route, since());
  return Number(row?.n ?? 0);
}

/**
 * Records the spend and returns `null`, or returns the sentence to show and records nothing.
 * An admin has no limit, but the spend is still recorded.
 */
export function spend({ id: userId, admin }: { id: string; admin: boolean }, route: Route, detail: { text?: string; language?: string } = {}, cost = 1): string | null {
  const [each, all] = BUDGETS[route];
  dropOld();
  if (!admin) {
    if (usedToday(userId, route) + cost > each) {
      return route === "board" ? `You have made ${each} lessons today. Come back tomorrow.` : "You have reached today's limit. Come back tomorrow.";
    }
    const total = getDb().prepare("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE route = ? AND at > ?").get(route, since());
    if (Number(total?.n ?? 0) + cost > all) return "This demo has reached its limit for today. Come back tomorrow.";
  }
  getDb()
    .prepare("INSERT INTO usage (user_id, route, cost, detail, language, at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(userId, route, cost, detail.text?.slice(0, 200) ?? null, detail.language ?? null, Date.now());
  return null;
}

/** Gives back the last spend when it produced nothing. */
export const refund = (userId: string, route: Route) =>
  void getDb().prepare("DELETE FROM usage WHERE id = (SELECT MAX(id) FROM usage WHERE user_id = ? AND route = ?)").run(userId, route);

/** Stands for a deleted account's email, so deleting and signing in again does not reset the limits. */
const gone = (email: string) => `gone:${createHmac("sha256", getSecret("BETTER_AUTH_SECRET") ?? "").update(email.toLowerCase()).digest("hex")}`;

const dropOld = () => void getDb().prepare("DELETE FROM usage WHERE user_id LIKE 'gone:%' AND at <= ?").run(since());

/** A deleted account keeps only the last day's counts, with no words, under that fingerprint. */
export function forget(userId: string, email: string) {
  // Their links stop working with the account.
  getDb().prepare("DELETE FROM shared_voice WHERE share_id IN (SELECT id FROM shared WHERE user_id = ?)").run(userId);
  getDb().prepare("DELETE FROM shared WHERE user_id = ?").run(userId);
  getDb().prepare("DELETE FROM usage WHERE user_id = ? AND at <= ?").run(userId, since());
  getDb().prepare("UPDATE usage SET user_id = ?, detail = NULL, language = NULL WHERE user_id = ?").run(gone(email), userId);
  dropOld();
}

/** A new account with that email takes the counts back. */
export function reclaim(userId: string, email: string) {
  dropOld();
  getDb().prepare("UPDATE usage SET user_id = ? WHERE user_id = ?").run(userId, gone(email));
}
