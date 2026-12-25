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

/* ============================================================================
 * Engine 1: VectorBoardStage (Timed Semantic Vector Chalkboard)
 * Places crisp vector icons, equations, and curved arrows on a 5x3 studio grid
 * with sub-beat timing cues (at: 0..1) synced live to audio.currentTime!
 * ========================================================================== */

export const BoardNodeSchema = z.object({
  id: z.string().min(1),
  /** Icon name from SlateLab's 65+ vector icon vocabulary (e.g. router, smartphone, sun, leaf, cpu, brain) */
  icon: z.string().min(1).max(32).default("sparkles"),
  label: z.string().min(1).max(36),
  sublabel: z.string().max(64).optional(),
  /** Optional short numeric badge (e.g. "2.4 GHz", "1000 Hz", "98%") */
  badge: z.string().max(24).optional(),
  /** Semantic 5x3 grid column (1=far-left .. 5=far-right) */
  col: z.number().int().min(1).max(5),
  /** Semantic 5x3 grid row (1=top, 2=middle, 3=bottom) */
  row: z.number().int().min(1).max(3),
  /** Which beat (0..4) introduces this node */
  beatIndex: z.number().int().min(0).max(5).default(0),
  /** Sub-beat fraction (0.0 .. 0.85) within beatIndex when this node draws in */
  at: z.number().min(0).max(0.95).default(0),
  /** Highlight this node in warm ochre */
  accent: z.boolean().optional(),
});

export const BoardArrowSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(28).optional(),
  beatIndex: z.number().int().min(0).max(5).default(0),
  /** Sub-beat fraction (0.0 .. 0.9) when this arrow shoots across */
  at: z.number().min(0).max(0.95).default(0.35),
  pulse: z.boolean().default(true),
  dashed: z.boolean().optional(),
});

export const BoardCueSchema = z.object({
  beatIndex: z.number().int().min(0).max(5),
  /** Optional node ID to spotlight & gently focus during this beat */
  focusNodeId: z.string().optional(),
  /** Optional short chalk callout / equation appearing at top-right */
  statValue: z.string().max(28).optional(),
  statLabel: z.string().max(36).optional(),
});

export const VectorBoardPayloadSchema = z.object({
  nodes: z.array(BoardNodeSchema).min(3).max(9),
  arrows: z.array(BoardArrowSchema).min(2).max(10),
  cues: z.array(BoardCueSchema).max(6).default([]),
});

/* ============================================================================
 * Engine 2: CodeTraceStage (Borderless Code Spotlight + Live Variable Rail)
 * ========================================================================== */

export const TraceFrameSchema = z.object({
  beatIndex: z.number().int().min(0).max(5),
  activeLines: z.array(z.number().int().min(1)).min(1).max(4),
  variables: z
    .array(
      z.object({
        name: z.string().min(1).max(28),
        value: z.string().min(1).max(60),
        changed: z.boolean().optional(),
      })
    )
    .min(1)
    .max(6),
  note: z.string().max(140),
});

export const CodeTracePayloadSchema = z.object({
  filename: z.string().max(48).default("example.py"),
  lines: z.array(z.string().max(110)).min(3).max(12),
  frames: z.array(TraceFrameSchema).min(2).max(5),
});

/* ============================================================================
 * Engine 3: InteractiveLabPanel (Quantitative Sliders OR Qualitative What-If)
 * ========================================================================== */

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
  sliders: z.array(LabSliderSchema).min(1).max(4),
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

/* ============================================================================
 * Engine 4: MasteryCheckScene (Sarvam Prism)
 * ========================================================================== */

export const MasteryQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1).max(260),
  expectedConcept: z.string().min(1).max(340),
  quickChoices: z.array(z.string().min(1).max(140)).min(2).max(4).optional(),
  hint: z.string().max(200).optional(),
});

/* ============================================================================
 * Unified Scene, Outline & Lesson Schemas
 * ========================================================================== */

export const SceneTypeSchema = z.enum([
  "vector_board",
  "code_trace",
  "interactive_lab",
  "mastery_check",
]);

export type SceneType = z.infer<typeof SceneTypeSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  indexLabel: z.string().min(1).max(8),
  shortTitle: z.string().min(1).max(36),
  title: z.string().min(1).max(140),
  type: SceneTypeSchema,
  beats: z.array(BeatSchema).min(1).max(6),
  board: VectorBoardPayloadSchema.optional(),
  codeTrace: CodeTracePayloadSchema.optional(),
  lab: z.union([QuantitativeLabSchema, QualitativeLabSchema]).optional(),
  check: MasteryQuestionSchema.optional(),
});

export type Scene = z.infer<typeof SceneSchema>;

export const OutlineSceneSchema = z.object({
  id: z.string().min(1),
  indexLabel: z.string().min(1).max(8),
  shortTitle: z.string().min(1).max(36),
  title: z.string().min(1).max(140),
  type: SceneTypeSchema,
  visualBrief: z.string().min(1).max(900),
});

export type OutlineScene = z.infer<typeof OutlineSceneSchema>;

export const LessonOutlineSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1).max(140),
  subtitle: z.string().max(180).optional(),
  language: LanguageCodeSchema,
  level: LevelSchema,
  scenes: z.array(OutlineSceneSchema).min(3).max(6),
});

export type LessonOutline = z.infer<typeof LessonOutlineSchema>;

export const LessonSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1).max(140),
  subtitle: z.string().max(180).optional(),
  language: LanguageCodeSchema,
  level: LevelSchema,
  scenes: z.array(SceneSchema).min(2).max(6),
});

export type Lesson = z.infer<typeof LessonSchema>;

/* ============================================================================
 * API Request Schemas
 * ========================================================================== */

export const LessonRequestSchema = z.object({
  topic: z.string().trim().min(2).max(1000),
  language: LanguageCodeSchema.default("enhi"),
  level: LevelSchema.default("college"),
  imageBase64: z
    .string()
    .max(5_500_000)
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
});

export const SceneGenerateRequestSchema = z.object({
  topic: z.string().trim().min(2).max(300),
  language: LanguageCodeSchema.default("enhi"),
  level: LevelSchema.default("college"),
  scenePlan: OutlineSceneSchema,
  allSceneTitles: z.array(z.string().max(180)).max(8).default([]),
  skipCache: z.boolean().optional(),
  imageBase64: z
    .string()
    .max(5_500_000)
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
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
  question: z.string().trim().min(1).max(300),
  expectedConcept: z.string().trim().min(1).max(400),
  userAnswer: z.string().trim().min(1).max(600),
});
