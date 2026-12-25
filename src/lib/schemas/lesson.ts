import { z } from "zod";

export const LanguageCodeSchema = z.enum([
  "en-IN",
  "hi-IN",
  "enhi",
  "ml-IN",
  "ta-IN",
  "te-IN",
  "kn-IN",
  "bn-IN",
  "mr-IN",
  "gu-IN",
  "pa-IN",
]);

export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const LevelSchema = z.enum(["eli5", "college", "deep"]);
export type LessonLevel = z.infer<typeof LevelSchema>;

export const BeatSchema = z.object({
  id: z.string().min(1),
  narration: z.string().min(1).max(1200),
  caption: z.string().min(1).max(400),
  estimatedSec: z.number().min(2).max(60).default(8),
});

export type Beat = z.infer<typeof BeatSchema>;

export const MasteryQuestionSchema = z.object({
  id: z.string().min(1),
  // Room for Indian scripts, which run longer than English.
  prompt: z.string().min(1).max(400),
  expectedConcept: z.string().min(1).max(600),
  quickChoices: z.array(z.string().min(1).max(260)).min(2).max(4).optional(),
  hint: z.string().max(300).optional(),
});

export const SceneTypeSchema = z.enum(["sort_game", "mastery_check"]);
export type SceneType = z.infer<typeof SceneTypeSchema>;

/** Model-written extra: a sorting activity, used only when the board drew nothing playable. */
export const SortGameSchema = z.object({
  columns: z.array(z.string().min(1).max(30)).length(2),
  cards: z.array(z.object({ text: z.string().min(1).max(60), column: z.number().int().min(0).max(1) })).min(4).max(8),
});

/** What /api/scene returns after a board lesson. */
export const SceneSchema = z.object({
  id: z.string().min(1),
  indexLabel: z.string().min(1).max(8),
  shortTitle: z.string().min(1).max(36),
  title: z.string().min(1).max(140),
  type: SceneTypeSchema,
  /** Spoken lines. Only the quiz has them. */
  beats: z.array(BeatSchema).max(6).default([]),
  game: SortGameSchema.optional(),
  check: MasteryQuestionSchema.optional(),
});

export type Scene = z.infer<typeof SceneSchema>;

/* API request schemas */

export const SceneRequestSchema = z.object({
  topic: z.string().trim().min(2).max(300),
  language: LanguageCodeSchema.default("enhi"),
  level: LevelSchema.default("college"),
  type: SceneTypeSchema,
  /** What the board lesson said, so the lab and quiz continue the same example. */
  taught: z.string().max(2000).default(""),
});

export const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  language: LanguageCodeSchema.default("enhi"),
  pace: z.number().min(0.6).max(1.6).default(1.0),
});

export const RaiseHandRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  language: LanguageCodeSchema.default("enhi"),
  level: LevelSchema.default("college"),
  sceneTitle: z.string().trim().min(1).max(120),
  clickedElement: z.string().trim().max(120).optional(),
  recentNarration: z.string().trim().max(600).optional(),
  question: z.string().trim().min(2).max(500),
  /** The last exchange, so "why?" has something to refer to. */
  previous: z.object({ question: z.string().max(500), answer: z.string().max(400) }).optional(),
});

export const CheckAnswerRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  question: z.string().trim().min(1).max(400),
  expectedConcept: z.string().trim().min(1).max(600),
  userAnswer: z.string().trim().min(1).max(600),
});
