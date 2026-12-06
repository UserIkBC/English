import { z } from "zod";

/** Linguaskill General Writing (format from 8 Oct 2025). Times per part are the app's split of the 55 minutes. */
export const WRITING_PARTS = [
  { part: 1, label: "Part 1 · Email", minWords: 50, minutes: 15, weight: 0.25 },
  { part: 2, label: "Part 2 · Essay", minWords: 250, minutes: 40, weight: 0.75 },
] as const;

export type WritingPart = 1 | 2;

const str = z.string().trim().min(1);

const emailPrompt = z.object({
  id: z.string().regex(/^w1-[a-z0-9-]+$/),
  part: z.literal(1),
  topic: str,
  situation: str,
  inputEmail: z.object({ from: str, subject: str, body: str }),
  points: z.tuple([str, str, str]),
  instruction: str,
});

const essayPrompt = z.object({
  id: z.string().regex(/^w2-[a-z0-9-]+$/),
  part: z.literal(2),
  topic: str,
  question: str,
  instruction: str,
});

export const writingPromptSchema = z.discriminatedUnion("part", [emailPrompt, essayPrompt]);
export type WritingPrompt = z.infer<typeof writingPromptSchema>;

export function writingPartInfo(part: WritingPart) {
  return WRITING_PARTS[part - 1];
}
