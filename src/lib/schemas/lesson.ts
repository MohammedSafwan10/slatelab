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

export const FormulaTermSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1).max(32),
  meaning: z.string().min(1).max(80),
  accent: z.boolean().optional(),
});

export const LabSliderSchema = z.object({
  id: z.string().min(1).max(24),
  label: z.string().min(1).max(40),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  defaultValue: z.number(),
  unit: z.string().max(12).default(""),
  prefix: z.string().max(8).default(""),
});

export const QuantitativeLabSchema = z.object({
  mode: z.literal("quantitative"),
  title: z.string().min(1).max(50).default("INTERACTIVE LAB"),
  formulaLatex: z.string().min(1).max(220),
  formulaTerms: z.array(FormulaTermSchema).max(6).default([]),
  xAxisLabel: z.string().min(1).max(48),
  yAxisLabel: z.string().min(1).max(48),
  xVar: z.string().min(1).max(12).default("x"),
  xMin: z.number().default(0),
  xMax: z.number().default(20),
  curveExpression: z.string().min(1).max(220),
  resultExpression: z.string().min(1).max(220),
  resultLabel: z.string().min(1).max(64),
  resultPrefix: z.string().max(8).default(""),
  resultSuffix: z.string().max(16).default(""),
  secondaryLabel: z.string().max(48).optional(),
  secondaryExpression: z.string().max(220).optional(),
  highlightXSliderId: z.string().optional(),
  curveAnnotation: z.string().max(56).optional(),
  sliders: z.array(LabSliderSchema).min(1).max(6),
});

export const WhatIfFactorSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(60),
  defaultOn: z.boolean().default(true),
  effectWhenOn: z.string().min(1).max(180),
  effectWhenOff: z.string().min(1).max(180),
  impactMetric: z.string().min(1).max(48),
});

export const QualitativeLabSchema = z.object({
  mode: z.literal("qualitative"),
  title: z.string().min(1).max(50).default("WHAT-IF EXPLORER"),
  centralQuestion: z.string().min(1).max(150),
  factors: z.array(WhatIfFactorSchema).min(2).max(4),
});

export const MasteryQuestionSchema = z.object({
  id: z.string().min(1),
  // Room for Indian scripts, which run longer than English.
  prompt: z.string().min(1).max(400),
  expectedConcept: z.string().min(1).max(600),
  quickChoices: z.array(z.string().min(1).max(260)).min(2).max(4).optional(),
  hint: z.string().max(300).optional(),
});

export const SceneTypeSchema = z.enum(["interactive_lab", "mastery_check"]);
export type SceneType = z.infer<typeof SceneTypeSchema>;

/** The two screens after a board lesson: the lab and the quiz. */
export const SceneSchema = z.object({
  id: z.string().min(1),
  indexLabel: z.string().min(1).max(8),
  shortTitle: z.string().min(1).max(36),
  title: z.string().min(1).max(140),
  type: SceneTypeSchema,
  beats: z.array(BeatSchema).min(1).max(6),
  lab: z.union([QuantitativeLabSchema, QualitativeLabSchema]).optional(),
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
});

export const CheckAnswerRequestSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  question: z.string().trim().min(1).max(400),
  expectedConcept: z.string().trim().min(1).max(600),
  userAnswer: z.string().trim().min(1).max(600),
});
