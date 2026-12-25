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
  estimatedSec: z.number().min(2).max(60).default(7),
});

export type Beat = z.infer<typeof BeatSchema>;

/* ============================================================================
 * Engine 0: KineticFilmStage (Cinetic-Inspired Multi-Shot Edited Sequences)
 * Each beat cuts to a distinct full-stage composition — zero repetitive 2-col!
 * ========================================================================== */

export const KineticVisualKindSchema = z.enum([
  "neural_net",
  "particle_stream",
  "wave_field",
  "cycle_loop",
  "rings",
  "layers",
  "bars",
]);

export type KineticVisualKind = z.infer<typeof KineticVisualKindSchema>;

export const KineticShotSchema = z.object({
  id: z.string().min(1),
  beatIndex: z.number().int().min(0).max(5),
  layout: z.enum([
    "kinetic_title",
    "visual_hero",
    "morph_split",
    "chalk_equation",
  ]),
  /** Main short phrase (3–9 words) */
  headline: z.string().min(1).max(110),
  /** Optional single word/phrase inside headline to highlight in warm ochre */
  accentWord: z.string().max(40).optional(),
  /** Quiet 1-line supporting intuition */
  subtext: z.string().max(180).optional(),
  /** For kinetic_title: optional giant focal stat/number */
  bigValue: z.string().max(28).optional(),
  bigUnit: z.string().max(44).optional(),
  /** For visual_hero: which studio visual to render full-width */
  visual: KineticVisualKindSchema.optional(),
  /** Labels/nodes/bars for visual_hero OR term definitions for chalk_equation */
  items: z
    .array(
      z.object({
        label: z.string().min(1).max(36),
        value: z.number().min(0).max(100).optional(),
        note: z.string().max(80).optional(),
        highlight: z.boolean().optional(),
      })
    )
    .max(5)
    .optional(),
  /** For morph_split: Before -> After transformation */
  leftTitle: z.string().max(48).optional(),
  leftDetail: z.string().max(160).optional(),
  arrowLabel: z.string().max(36).optional(),
  rightTitle: z.string().max(48).optional(),
  rightDetail: z.string().max(160).optional(),
  /** For chalk_equation: KaTeX formula string */
  formulaLatex: z.string().max(220).optional(),
});

export const KineticFilmPayloadSchema = z.object({
  shots: z.array(KineticShotSchema).min(2).max(5),
});

/* ============================================================================
 * Engine 1: LayeredStackStage (SVG Concentric Rings OR Exploded Cross-Section)
 * ========================================================================== */

export const LayeredItemSchema = z.object({
  id: z.string().min(1),
  number: z.string().min(1).max(4),
  label: z.string().min(1).max(40),
  detail: z.string().min(1).max(180),
  metric: z.string().max(28).optional(),
  beatIndex: z.number().int().min(0).max(5).default(0),
});

export const LayeredStackPayloadSchema = z.object({
  variant: z.enum(["rings", "layers"]).default("layers"),
  kicker: z.string().max(48).default("ANATOMY & LAYERS"),
  statValue: z.string().max(32).optional(),
  statLabel: z.string().max(48).optional(),
  items: z.array(LayeredItemSchema).min(3).max(5),
});

/* ============================================================================
 * Engine 2: LiveSimulationStage (5 Hand-Crafted 60fps SVG/Canvas Primitives)
 * ========================================================================== */

export const SimulationPresetSchema = z.enum([
  "neural_net",
  "particle_stream",
  "wave_field",
  "cycle_loop",
  "distribution_bars",
]);

export type SimulationPreset = z.infer<typeof SimulationPresetSchema>;

export const SimulationElementSchema = z.object({
  id: z.string().min(1),
  number: z.string().min(1).max(4),
  label: z.string().min(1).max(36),
  detail: z.string().min(1).max(180),
  /** Optional 0..100 numeric weight/intensity (used by bars, waves, particle speed) */
  value: z.number().min(0).max(100).optional(),
  unit: z.string().max(20).optional(),
  beatIndex: z.number().int().min(0).max(5).default(0),
});

export const LiveSimulationPayloadSchema = z.object({
  preset: SimulationPresetSchema,
  kicker: z.string().max(48).default("LIVE SIMULATION"),
  statValue: z.string().max(32).optional(),
  statLabel: z.string().max(48).optional(),
  elements: z.array(SimulationElementSchema).min(3).max(5),
});

/* ============================================================================
 * Engine 3: PulseFlowStage (Open Vertical Chalk Spine + Traveling Pulses)
 * ========================================================================== */

export const PulseNodeSchema = z.object({
  id: z.string().min(1),
  stepLabel: z.string().max(16).optional(),
  title: z.string().min(1).max(44),
  subtitle: z.string().max(110).optional(),
  metric: z.string().max(28).optional(),
  accent: z.boolean().optional(),
  beatIndex: z.number().int().min(0).max(5).default(0),
});

export const PulseFlowPayloadSchema = z.object({
  subtitle: z.string().max(140).optional(),
  nodes: z.array(PulseNodeSchema).min(3).max(5),
  edgeLabels: z.array(z.string().max(36)).max(4).default([]),
  takeaway: z.string().max(180).optional(),
});

/* ============================================================================
 * Engine 4: CodeTraceStage (Borderless Code Spotlight + Live Variable Rail)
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
 * Engine 5: CompareMetricStage (Zero-Card Editorial Split + Animated Bars)
 * ========================================================================== */

export const CompareSideSchema = z.object({
  title: z.string().min(1).max(48),
  tag: z.string().max(32).optional(),
  accent: z.boolean().optional(),
  points: z.array(z.string().min(1).max(120)).min(2).max(4),
});

export const CompareMetricBarSchema = z.object({
  label: z.string().min(1).max(44),
  leftValue: z.number().min(0).max(100),
  rightValue: z.number().min(0).max(100),
  leftDisplay: z.string().min(1).max(24),
  rightDisplay: z.string().min(1).max(24),
  beatIndex: z.number().int().min(0).max(5).default(0),
});

export const CompareMetricPayloadSchema = z.object({
  left: CompareSideSchema,
  right: CompareSideSchema,
  metrics: z.array(CompareMetricBarSchema).min(2).max(4),
});

/* ============================================================================
 * Engine 6: InteractiveLabPanel (Quantitative Sliders OR Qualitative What-If)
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
 * Engine 7: MasteryCheckScene (Sarvam Prism)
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
  "kinetic_film",
  "layered_stack",
  "live_simulation",
  "pulse_flow",
  "code_trace",
  "compare_metric",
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
  film: KineticFilmPayloadSchema.optional(),
  layered: LayeredStackPayloadSchema.optional(),
  simulation: LiveSimulationPayloadSchema.optional(),
  flow: PulseFlowPayloadSchema.optional(),
  codeTrace: CodeTracePayloadSchema.optional(),
  compare: CompareMetricPayloadSchema.optional(),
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
  simulationPreset: SimulationPresetSchema.optional(),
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
