import "server-only";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import type { Template, TemplateSection } from "@/content/schema/templates";

const answerSchema = z.object({ answer: z.string().max(5000) });

/** How long the model answer should be, per section (exam timings: email 15 min, essay 40 min, presentation 1 min, summary 40 s). */
export const ANSWER_LENGTH: Record<TemplateSection, string> = {
  email: "100-140 words",
  essay: "280-330 words",
  speaking: "120-160 words",
  warmup: "three short answers of 2-3 sentences each, to three typical warm-up questions on the topic",
  presentation: "about 150 words (one minute of speech)",
  summary: "about 100 words for the summary (40 seconds), then a 2-3 sentence answer to each follow-up question",
  recommendation: "about 150 words",
  argument: "about 150 words",
};

const SYSTEM = [
  "You write model answers for a Spanish learner preparing the Cambridge Linguaskill General exam, aiming at C1 with C2 range.",
  "Follow the template closely: keep its fixed wording exactly, block by block and in order, and fill every [slot] with content that answers the task.",
  "Between template sentences you may add short sentences of your own so the answer reads naturally and covers everything the task asks for.",
  "British English, natural and precise, at C2 level. For Speaking, write what the candidate would say, as plain spoken text.",
  "Return only the answer text, with paragraphs separated by blank lines. No titles or comments.",
].join("\n");

const templateText = (t: Template) => t.blocks.map((b) => `${b.label}:\n${b.lines.join("\n")}`).join("\n\n");

/** A model answer to a task, written with a template. */
export async function makeTemplateAnswer(args: { model: LanguageModel; template: Template; task: string; timeoutMs?: number }): Promise<string> {
  const { model, template, task, timeoutMs = 45_000 } = args;
  const prompt = [`Template (${template.title}):\n${templateText(template)}`, `Task:\n${task}`, `Length: ${ANSWER_LENGTH[template.section]}.`].join("\n\n");
  const { output } = await generateText({
    model,
    maxRetries: 0,
    reasoning: "low",
    abortSignal: AbortSignal.timeout(timeoutMs),
    system: SYSTEM,
    prompt,
    output: Output.object({ schema: answerSchema }),
  });
  return output.answer.trim();
}
