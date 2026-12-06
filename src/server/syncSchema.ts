import { z } from "zod";
import { LEVELS } from "@/content/schema/reading";
import { EXAM_TYPE_IDS } from "@/content/schema/exam";

const attempt = z.object({
  uid: z.string().min(8).max(64),
  itemId: z.string().min(1).max(80),
  type: z.enum(EXAM_TYPE_IDS),
  level: z.enum(LEVELS),
  correct: z.number().int().min(0).max(100),
  total: z.number().int().min(0).max(100),
  at: z.number().int().min(0),
});

export const syncBodySchema = z.object({ attempts: z.array(attempt).max(20000) });

const mock = z.object({
  uid: z.string().min(8).max(64),
  kind: z.enum(["reading", "listening"]),
  score: z.number().int().min(82).max(210),
  cefr: z.string().min(2).max(20),
  correct: z.number().int().min(0).max(500),
  total: z.number().int().min(0).max(500),
  durationMs: z.number().int().min(0).max(24 * 3600 * 1000),
  at: z.number().int().min(0),
});

export const syncMocksBodySchema = z.object({ mocks: z.array(mock).max(5000) });

export const STORY_ID = /^s-[a-z0-9-]{1,78}$/;
export const syncReadsBodySchema = z.object({ reads: z.array(z.string().regex(STORY_ID)).max(2000) });

const id = z.string().min(1).max(200);
const ms = z.number().int().min(0);
const cardState = z.object({
  due: ms,
  stability: z.number(),
  difficulty: z.number(),
  elapsedDays: z.number(),
  scheduledDays: z.number(),
  learningSteps: z.number(),
  reps: z.number().int().min(0),
  lapses: z.number().int().min(0),
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  lastReview: ms.nullable(),
});
const level = z.enum(["recognise", "recall", "use"]);
const vocabCard = z.object({
  itemId: id,
  origin: z.string().min(1).max(120),
  addedAt: ms,
  removedAt: ms.nullable(),
  card: cardState,
  progress: z.object({ level, streak: z.number().int().min(0).max(10), lastCorrectAt: ms.nullable() }),
  updatedAt: ms,
});
const vocabReview = z.object({
  uid: z.string().min(8).max(64),
  itemId: id,
  at: ms,
  rating: z.enum(["again", "hard", "good", "easy"]),
  mode: z.string().min(1).max(20),
  correct: z.boolean(),
});
/** Longest text the account accepts per field; the forms cap their inputs at these. */
export const VOCAB_LIMITS = { term: 200, translation: 300, definition: 1000, example: 1000, notes: 2000, comment: 2000 } as const;
const short = (n: number) => z.string().max(n).optional();
const customWord = z.object({
  id,
  term: z.string().min(1).max(VOCAB_LIMITS.term),
  translation: z.string().min(1).max(VOCAB_LIMITS.translation),
  definition: short(VOCAB_LIMITS.definition),
  category: short(40),
  example: short(VOCAB_LIMITS.example),
  notes: short(VOCAB_LIMITS.notes),
  updatedAt: ms,
  deletedAt: ms.nullable(),
});
const contentReport = z.object({ uid: z.string().min(8).max(64), itemId: id, comment: z.string().max(VOCAB_LIMITS.comment), at: ms });

const pref = z
  .object({ key: z.string().regex(/^[a-zA-Z-]{1,40}$/), value: z.unknown(), updatedAt: ms })
  .refine((p) => (JSON.stringify(p.value) ?? "").length <= 4000, { message: "pref value too large" });

/** One schema per row, so the client can keep back a row the account would reject. */
export const vocabRowSchemas = { cards: vocabCard, reviews: vocabReview, custom: customWord, reports: contentReport, prefs: pref };

export const syncVocabBodySchema = z.object({
  cards: z.array(vocabCard).max(20000),
  reviews: z.array(vocabReview).max(200000),
  custom: z.array(customWord).max(10000),
  reports: z.array(contentReport).max(5000),
  prefs: z.array(pref).max(20).optional(),
});
