/**
 * Shared lessons. The server signs every piece of a lesson as it makes it, and keeps a lesson only
 * when its owner asks to share it and every signature still matches, so nobody can publish their own
 * text under this site's name. Server only.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getSecret } from "astro:env/server";
import { getDb } from "@/lib/db";
import type { LanguageCode, LessonLevel } from "@/lib/schemas/lesson";
import type { Art, Photo, Step } from "@/lib/liveboard/types";

export const newLessonId = () => randomBytes(9).toString("base64url");

// Without the secret there are no accounts either; a key of this run alone still refuses forgeries.
const fallback = randomBytes(32).toString("hex");

export function sign(lid: string, ...part: unknown[]): string {
  return createHmac("sha256", getSecret("BETTER_AUTH_SECRET") || fallback).update(JSON.stringify(["share", lid, ...part])).digest("base64url");
}

export function signed(sig: string | undefined, lid: string, ...part: unknown[]): boolean {
  const want = Buffer.from(sign(lid, ...part));
  const got = Buffer.from(sig ?? "");
  return got.length === want.length && timingSafeEqual(got, want);
}

export interface SharedLesson {
  topic: string;
  language: LanguageCode;
  level: LessonLevel;
  steps: Step[];
  art: Record<string, Art>;
  photos: Record<string, Photo>;
}

/** The same lesson shared twice keeps one link. */
export const linkFor = (userId: string, lid: string) => getDb().prepare("SELECT id FROM shared WHERE user_id = ? AND lid = ?").get(userId, lid)?.id as string | undefined;

export function keep(userId: string, lid: string, lesson: SharedLesson): string {
  const id = randomBytes(6).toString("base64url");
  getDb()
    .prepare("INSERT INTO shared (id, user_id, lid, topic, language, lesson, at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, userId, lid, lesson.topic, lesson.language, JSON.stringify(lesson), Date.now());
  return id;
}

export function sharedLesson(id: string): (SharedLesson & { owner: string }) | undefined {
  if (!/^[\w-]{8}$/.test(id)) return;
  const row = getDb().prepare("SELECT user_id, lesson FROM shared WHERE id = ?").get(id);
  return row ? { ...(JSON.parse(String(row.lesson)) as SharedLesson), owner: String(row.user_id) } : undefined;
}

export const sharedBy = (userId: string) =>
  getDb().prepare("SELECT id, topic, language, at FROM shared WHERE user_id = ? ORDER BY at DESC LIMIT 100").all(userId) as unknown as Array<{ id: string; topic: string; language: string; at: number }>;

/** Every link, newest first, with who made it. For the admin page. */
export const allShared = () =>
  getDb().prepare("SELECT s.id, s.topic, s.at, s.user_id, u.name, u.email FROM shared s LEFT JOIN user u ON u.id = s.user_id ORDER BY s.at DESC LIMIT 500").all() as unknown as Array<{ id: string; topic: string; at: number; user_id: string; name: string | null; email: string | null }>;

export function remove(id: string) {
  getDb().prepare("DELETE FROM shared_voice WHERE share_id = ?").run(id);
  getDb().prepare("DELETE FROM shared WHERE id = ?").run(id);
}

export const keptVoice = (id: string, step: number) => getDb().prepare("SELECT audio FROM shared_voice WHERE share_id = ? AND step = ?").get(id, step)?.audio as Uint8Array | undefined;

export const keepVoice = (id: string, step: number, audio: Uint8Array) =>
  void getDb().prepare("INSERT OR IGNORE INTO shared_voice (share_id, step, audio) VALUES (?, ?, ?)").run(id, step, audio);
