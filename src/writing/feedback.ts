import { z } from "zod";
import { cefrFor } from "@/exam/mock";

/** Words as an examiner counts them: runs of non-space characters with a letter or digit. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

const criterion = z.object({ score: z.number().int().min(0).max(5), comment: z.string().min(1) });

export const ERROR_KINDS = ["grammar", "vocabulary", "spelling", "punctuation", "style", "task"] as const;

/** What the model must return when it grades a writing. The CEFR level is not asked for: it comes from the scale. */
export const writingFeedbackSchema = z.object({
  overall: z.object({ scale: z.number().int().min(82).max(210) }),
  criteria: z.object({ content: criterion, communicativeAchievement: criterion, organisation: criterion, language: criterion }),
  errors: z
    .array(z.object({ quote: z.string().min(1), correction: z.string(), explanation: z.string().min(1), kind: z.enum(ERROR_KINDS) }))
    .max(30),
  strengths: z.array(z.string().min(1)).min(1).max(3),
  nextLevel: z.array(z.string().min(1)).min(2).max(4),
  /** C2 structures: quoted from the text, and suggestions to try. Optional: older marking does not have it. */
  c2: z.object({ used: z.array(z.string().min(1)).max(6), toTry: z.array(z.string().min(1)).max(4) }).optional(),
});

export type RawWritingFeedback = z.infer<typeof writingFeedbackSchema>;
export type WritingFeedback = Omit<RawWritingFeedback, "overall"> & { overall: { scale: number; cefr: string } };

/** Stored/synced feedback: the model's answer plus the level derived from it. */
export const storedFeedbackSchema = writingFeedbackSchema.extend({
  overall: z.object({ scale: z.number().int().min(82).max(210), cefr: z.string().min(2).max(20) }),
});

const APOSTROPHES = /[’‘ʼ`´]/g;
const QUOTES = /[“”«»]/g;

/** Same length as the input (one char per char), so positions map back to the original text. */
function normaliseChars(s: string): string {
  return s.replace(APOSTROPHES, "'").replace(QUOTES, '"').replace(/\s/g, " ").toLowerCase();
}

/**
 * Finds a quote in the text ignoring curly quotes, case and extra spaces.
 * Returns positions in the original text, or null.
 */
export function findQuote(text: string, quote: string): { start: number; end: number } | null {
  const words = normaliseChars(quote).trim().split(/ +/).filter(Boolean);
  if (!words.length) return null;
  const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(words.map(esc).join(" +")).exec(normaliseChars(text));
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}

/** Keeps only errors that quote the student's text and adds the CEFR level for the scale. */
export function cleanFeedback(text: string, raw: RawWritingFeedback): WritingFeedback {
  return {
    ...raw,
    overall: { scale: raw.overall.scale, cefr: cefrFor(raw.overall.scale) },
    errors: raw.errors.filter((e) => findQuote(text, e.quote) !== null),
  };
}
