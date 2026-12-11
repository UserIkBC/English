import "server-only";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import type { Template } from "@/content/schema/templates";

export const drillFeedbackSchema = z.object({
  level: z.enum(["C2", "C1", "B2", "B1"]),
  summary: z.string().min(1).max(600),
  gaps: z
    .array(
      z.object({
        block: z.string(),
        slot: z.string(),
        verdict: z.enum(["great", "ok", "weak"]),
        comment: z.string().max(400),
        better: z.string().max(400),
      }),
    )
    .max(60),
});
export type DrillFeedback = z.infer<typeof drillFeedbackSchema>;

const SYSTEM = [
  "You mark a Spanish learner's practice for the Cambridge Linguaskill General exam. They aim at C1 with regular C2 items.",
  "They filled the gaps of a fixed template to answer a real exam task. The template's own wording is already C2: judge only what they wrote in the gaps, and whether the whole text answers the task.",
  "For every gap: verdict 'great' (natural, precise, C2), 'ok' (correct but plain, B2-C1) or 'weak' (wrong, unclear, off-task or empty).",
  "comment: one short sentence in Spanish saying why. better: a C2 alternative in English that fits the same gap and the task (for 'great', it may repeat theirs).",
  "level: the overall level of what they wrote. summary: 1-2 sentences in Spanish with the most useful advice.",
  "British English.",
].join("\n");

/** Marks the gaps a learner filled in a template for an exam task. */
export async function makeDrillFeedback(args: {
  model: LanguageModel;
  template: Template;
  task: string;
  gaps: { block: string; slot: string; value: string }[];
  text: string;
  timeoutMs?: number;
}): Promise<DrillFeedback> {
  const { model, template, task, gaps, text, timeoutMs = 45_000 } = args;
  const prompt = [
    `Template: ${template.title}`,
    `Task:\n${task}`,
    `Gaps (block · gap: what they wrote):\n${gaps.map((g) => `${g.block} · ${g.slot}: ${g.value.trim() || "(empty)"}`).join("\n")}`,
    `The whole text:\n${text}`,
  ].join("\n\n");
  const { output } = await generateText({
    model,
    maxRetries: 0,
    reasoning: "low",
    abortSignal: AbortSignal.timeout(timeoutMs),
    system: SYSTEM,
    prompt,
    output: Output.object({ schema: drillFeedbackSchema }),
  });
  return output;
}
