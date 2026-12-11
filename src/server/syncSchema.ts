import { z } from "zod";
import { LEVELS } from "@/content/schema/reading";
import { EXAM_TYPE_IDS } from "@/content/schema/exam";
import { storedFeedbackSchema } from "@/writing/feedback";
import { storedSpeakingFeedbackSchema } from "@/speaking/feedback";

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
const extraExample = z.object({
  uid: z.string().min(8).max(64),
  itemId: id,
  sentence: z.string().min(1).max(1000),
  at: ms,
  updatedAt: ms,
  deletedAt: ms.nullable(),
});

export const vocabRowSchemas = { cards: vocabCard, reviews: vocabReview, custom: customWord, reports: contentReport, prefs: pref, extraExamples: extraExample };

export const syncVocabBodySchema = z.object({
  cards: z.array(vocabCard).max(20000),
  reviews: z.array(vocabReview).max(200000),
  custom: z.array(customWord).max(10000),
  reports: z.array(contentReport).max(5000),
  prefs: z.array(pref).max(20).optional(),
  extraExamples: z.array(extraExample).max(5000).optional(),
});

export const writingRowSchema = z.object({
  uid: z.string().min(8).max(64),
  part: z.union([z.literal(1), z.literal(2)]),
  promptId: z.string().regex(/^w[12]-[a-z0-9-]{1,78}$/),
  text: z.string().max(4000),
  words: z.number().int().min(0).max(5000),
  durationMs: z.number().int().min(0).max(24 * 3600 * 1000),
  result: storedFeedbackSchema.nullable(),
  at: ms,
  updatedAt: ms,
});
export const syncWritingBodySchema = z.object({ writings: z.array(writingRowSchema).max(2000), since: ms });

export const chatRowSchema = z
  .object({
    id: z.string().min(1).max(64),
    title: z.string().max(200),
    messages: z.array(z.unknown()).max(200),
    updatedAt: ms,
    deletedAt: ms.nullable(),
    pinned: z.boolean().optional(),
    customTitle: z.boolean().optional(),
  })
  .refine((c) => JSON.stringify(c.messages).length <= 400_000, { message: "chat too large" });
export const syncChatsBodySchema = z.object({ chats: z.array(chatRowSchema).max(100), since: ms });

export const NOTE_LIMITS = { title: 200, body: 20_000, tag: 30, tags: 10, words: 100 } as const;

export const noteRowSchema = z.object({
  id: z.string().min(3).max(64),
  title: z.string().max(NOTE_LIMITS.title),
  body: z.string().max(NOTE_LIMITS.body),
  tags: z.array(z.string().min(1).max(NOTE_LIMITS.tag)).max(NOTE_LIMITS.tags),
  link: z
    .object({
      kind: z.enum(["word", "story", "exercise", "writing", "speaking"]),
      href: z.string().regex(/^\/[A-Za-z0-9/_:%.-]{0,199}$/),
      label: z.string().max(200),
    })
    .nullable(),
  /** Vocabulary items (bank or own words) saved from this note to practise. */
  words: z.array(z.string().min(1).max(120)).max(NOTE_LIMITS.words).optional(),
  createdAt: ms,
  updatedAt: ms,
  deletedAt: ms.nullable(),
});
export const syncNotesBodySchema = z.object({ notes: z.array(noteRowSchema).max(100), since: ms });

export const speakingRowSchema = z.object({
  uid: z.string().min(8).max(64),
  part: z.enum(["warmup", "presentation", "summary", "recommendation", "argument"]),
  itemId: z.string().regex(/^s[0-4]-[a-z0-9-]{1,78}$/),
  seconds: z.number().min(0).max(600),
  result: storedSpeakingFeedbackSchema,
  at: ms,
  updatedAt: ms,
});
export const syncSpeakingBodySchema = z.object({ speakings: z.array(speakingRowSchema).max(500), since: ms });

export const REMOVED_KINDS = ["attempt", "mock", "writing", "speaking"] as const;
export const removedRowSchema = z.object({ uid: z.string().min(8).max(64), kind: z.enum(REMOVED_KINDS), at: ms });
export const syncRemovedBodySchema = z.object({ removed: z.array(removedRowSchema).max(5000) });
