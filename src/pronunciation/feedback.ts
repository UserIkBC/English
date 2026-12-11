import { z } from "zod";

/** What the model returns after comparing a recording with the sentence to repeat. */
export const pronunciationFeedbackSchema = z.object({
  /** What it heard, written as pronounced (e.g. "tink" for a /t/). */
  heard: z.string(),
  /** 0–100: how close and intelligible the repetition is. */
  score: z.number(),
  sounds: z.array(z.object({ word: z.string().min(1), problem: z.string().min(1), tip: z.string().min(1) })).max(6),
  comment: z.string().min(1),
});
export type PronunciationFeedback = z.infer<typeof pronunciationFeedbackSchema>;

export function cleanPronunciationFeedback(raw: PronunciationFeedback): PronunciationFeedback {
  return { ...raw, score: Math.max(0, Math.min(100, Math.round(raw.score))) };
}
