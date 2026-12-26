/** What the admin page reads and does. Server only; the page checks who is asking. */
import { getDb } from "@/lib/db";

export interface Account {
  id: string;
  name: string;
  email: string;
  image: string | null;
  joined: string;
  banned: boolean;
  lessons: number;
  lessonsToday: number;
  questions: number;
  checks: number;
  voice: number;
  translations: number;
  lastUsed: number | null;
}

const day = () => Date.now() - 86_400_000;

const ACCOUNTS = `
  SELECT u.id, u.name, u.email, u.image, u.createdAt AS joined, COALESCE(u.banned, 0) AS banned,
    COALESCE(SUM(CASE WHEN x.route = 'board' THEN x.cost END), 0) AS lessons,
    COALESCE(SUM(CASE WHEN x.route = 'board' AND x.at > ? THEN x.cost END), 0) AS lessonsToday,
    COALESCE(SUM(CASE WHEN x.route = 'raise-hand' THEN x.cost END), 0) AS questions,
    COALESCE(SUM(CASE WHEN x.route = 'check' THEN x.cost END), 0) AS checks,
    COALESCE(SUM(CASE WHEN x.route = 'tts' THEN x.cost END), 0) AS voice,
    COALESCE(SUM(CASE WHEN x.route = 'translate' THEN x.cost END), 0) AS translations,
    MAX(x.at) AS lastUsed
  FROM user u LEFT JOIN usage x ON x.user_id = u.id`;

export function accounts(search = ""): Account[] {
  const like = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
  return getDb()
    .prepare(`${ACCOUNTS} WHERE u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\' GROUP BY u.id ORDER BY COALESCE(MAX(x.at), 0) DESC LIMIT 500`)
    .all(day(), like, like) as unknown as Account[];
}

export const account = (id: string) => getDb().prepare(`${ACCOUNTS} WHERE u.id = ? GROUP BY u.id`).get(day(), id) as unknown as Account | undefined;

export const activity = (id: string) =>
  getDb().prepare("SELECT route, cost, detail, language, at FROM usage WHERE user_id = ? AND route != 'tts' ORDER BY at DESC LIMIT 200").all(id) as unknown as Array<{ route: string; cost: number; detail: string | null; language: string | null; at: number }>;

export function totals() {
  const db = getDb();
  const one = (sql: string, ...args: number[]) => Number(db.prepare(sql).get(...args)?.n ?? 0);
  return [
    { label: "Accounts", value: one("SELECT COUNT(*) AS n FROM user") },
    { label: "Active today", value: one("SELECT COUNT(DISTINCT user_id) AS n FROM usage WHERE at > ?", day()) },
    { label: "Lessons today", value: one("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE route = 'board' AND at > ?", day()) },
    { label: "Lessons ever", value: one("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE route = 'board'") },
    { label: "Questions today", value: one("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE route = 'raise-hand' AND at > ?", day()) },
    { label: "Voice lines today", value: one("SELECT COALESCE(SUM(cost), 0) AS n FROM usage WHERE route = 'tts' AND at > ?", day()) },
  ];
}

/** Blocking also signs the account out everywhere. Better Auth refuses new sessions for a banned user. */
export function setBlocked(id: string, blocked: boolean) {
  getDb().prepare("UPDATE user SET banned = ? WHERE id = ?").run(blocked ? 1 : 0, id);
  if (blocked) getDb().prepare("DELETE FROM session WHERE userId = ?").run(id);
}
