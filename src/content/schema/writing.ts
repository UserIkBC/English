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

/** As in the exam: a statement to agree or disagree with, and three views the candidate may consider. */
const essayPrompt = z.object({
  id: z.string().regex(/^w2-[a-z0-9-]+$/),
  part: z.literal(2),
  topic: str,
  statement: str,
  views: z.tuple([str, str, str]),
});

/** The fixed Part 2 rubric, worded as in Cambridge's sample tasks. */
export const ESSAY_RUBRIC = {
  intro: "Read the following statement:",
  task: "Write an essay indicating to what extent you agree or disagree with the statement. Give reasons to support your answer.",
  viewsIntro: "Below are some different views that you may wish to consider in your essay:",
  closing: ["You can also include any other ideas you think are relevant.", "Use your own words as far as possible.", "Write at least 250 words."],
} as const;

/** "Write an email to Laura. Write at least 50 words." → "Laura". */
export function emailRecipient(instruction: string): string {
  return /^Write an email to ([^.]+)./.exec(instruction)?.[1] ?? "them";
}

export const writingPromptSchema = z.discriminatedUnion("part", [emailPrompt, essayPrompt]);
export type WritingPrompt = z.infer<typeof writingPromptSchema>;

export function writingPartInfo(part: WritingPart) {
  return WRITING_PARTS[part - 1];
}
