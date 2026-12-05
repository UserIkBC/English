import { z } from "zod";
import { LEVELS, READING_TYPES } from "@/content/schema/reading";

const attempt = z.object({
  uid: z.string().min(8).max(64),
  itemId: z.string().min(1).max(80),
  type: z.enum(READING_TYPES.map((t) => t.id) as [string, ...string[]]),
  level: z.enum(LEVELS),
  correct: z.number().int().min(0).max(100),
  total: z.number().int().min(0).max(100),
  at: z.number().int().min(0),
});

export const syncBodySchema = z.object({ attempts: z.array(attempt).max(20000) });

const mock = z.object({
  uid: z.string().min(8).max(64),
  kind: z.literal("reading"),
  score: z.number().int().min(82).max(210),
  cefr: z.string().min(2).max(20),
  correct: z.number().int().min(0).max(500),
  total: z.number().int().min(0).max(500),
  durationMs: z.number().int().min(0).max(24 * 3600 * 1000),
  at: z.number().int().min(0),
});

export const syncMocksBodySchema = z.object({ mocks: z.array(mock).max(5000) });
