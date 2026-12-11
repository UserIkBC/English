import { z } from "zod";

const str = z.string().trim().min(1);

const gap = z.object({
  kind: z.literal("gap"),
  /** English sentence with one "___" where the answer goes. */
  prompt: str.refine((p) => p.split("___").length === 2, { message: "a gap needs exactly one ___" }),
  answers: z.array(str).min(1),
  /** Spanish. */
  explanation: str,
});
const choice = z.object({ kind: z.literal("choice"), prompt: str, options: z.array(str).min(2).max(4), answer: z.number().int().min(0), explanation: str });
/** Cambridge-style rewrite: same meaning, beginning given. `answers` are the accepted endings. */
const rewrite = z.object({ kind: z.literal("rewrite"), prompt: str, start: str, answers: z.array(str).min(1), explanation: str });

export const grammarExerciseSchema = z.discriminatedUnion("kind", [gap, choice, rewrite]).refine((e) => e.kind !== "choice" || e.answer < e.options.length, {
  message: "answer must be one of the options",
});
export type GrammarExercise = z.infer<typeof grammarExerciseSchema>;

export const grammarLessonSchema = z.object({
  id: z.string().regex(/^g-[a-z0-9-]+$/),
  title: str,
  level: z.enum(["C1", "C2"]),
  /** Spanish: what it is and why it matters in Linguaskill. */
  summary: str,
  sections: z.array(z.object({ heading: str, text: str, examples: z.array(str).min(1) })).min(1),
  /** Spanish: typical mistakes of Spanish speakers. */
  pitfalls: z.array(str).min(1),
  exercises: z.array(grammarExerciseSchema).min(3),
});
export type GrammarLesson = z.infer<typeof grammarLessonSchema>;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "")
    .trim();

/** True when the answer matches one of the accepted ones, ignoring case, spacing, curly apostrophes and final punctuation. */
export function checkGrammarAnswer(answer: string, accepted: string[]): boolean {
  const a = norm(answer);
  return a !== "" && accepted.some((x) => norm(x) === a);
}
