import { z } from "zod";
import { cefrFor } from "@/exam/mock";
import { findQuote } from "@/writing/feedback";

const criterion = z.object({ score: z.number().int().min(0).max(5), comment: z.string().min(1) });

/**
 * What the model returns for one recorded answer. The criteria are Cambridge's for Linguaskill Speaking:
 * pronunciation and fluency, language resource, discourse management. The CEFR level comes from the scale.
 */
export const speakingFeedbackSchema = z.object({
  transcript: z.string(),
  answeredTask: z.boolean(),
  overall: z.object({ scale: z.number().int().min(82).max(210) }),
  criteria: z.object({ pronunciationFluency: criterion, languageResource: criterion, discourseManagement: criterion }),
  errors: z.array(z.object({ quote: z.string().min(1), correction: z.string(), explanation: z.string().min(1) })).max(20),
  strengths: z.array(z.string().min(1)).min(1).max(3),
  improved: z.string(),
  tips: z.array(z.string().min(1)).min(1).max(4),
});

export type RawSpeakingFeedback = z.infer<typeof speakingFeedbackSchema>;
export type SpeakingFeedback = Omit<RawSpeakingFeedback, "overall"> & { overall: { scale: number; cefr: string } };

export const storedSpeakingFeedbackSchema = speakingFeedbackSchema.extend({
  overall: z.object({ scale: z.number().int().min(82).max(210), cefr: z.string().min(2).max(20) }),
});

export const SPEAKING_CRITERIA: [keyof RawSpeakingFeedback["criteria"], string][] = [
  ["pronunciationFluency", "Pronunciation and fluency"],
  ["languageResource", "Language resource"],
  ["discourseManagement", "Discourse management"],
];

/** Adds the CEFR level and keeps only errors that quote the transcript. */
export function cleanSpeakingFeedback(raw: RawSpeakingFeedback): SpeakingFeedback {
  return {
    ...raw,
    overall: { scale: raw.overall.scale, cefr: cefrFor(raw.overall.scale) },
    errors: raw.errors.filter((e) => findQuote(raw.transcript, e.quote) !== null),
  };
}
