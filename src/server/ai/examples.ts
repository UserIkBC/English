import "server-only";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";
import { termRegex } from "@/content/schema/vocab";

const examplesSchema = z.object({ sentences: z.array(z.string().max(400)).length(3) });

/** Sentences that really contain the term (as the exercises find it), without duplicates, at most 3. */
export function filterExamples(term: string, sentences: string[]): string[] {
  const re = termRegex(term);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of sentences) {
    const s = raw.trim();
    const key = s.toLowerCase();
    if (!s || seen.has(key) || !re.test(s)) continue;
    seen.add(key);
    out.push(s);
    if (out.length === 3) break;
  }
  return out;
}

function examplesSystem(legal: boolean): string {
  return [
    "You write example sentences for a Spanish learner preparing the Cambridge Linguaskill General exam at C1 level.",
    "Write 3 new, natural sentences at C1 level, in the style of the texts in the exam's Reading and Listening: work, study, travel, technology, society, the environment, everyday life.",
    "Each sentence must contain the exact expression and show its meaning clearly. One sentence each, 8-25 words, British English.",
    "Do not repeat or paraphrase the sentences the learner already has.",
    ...(legal ? ["This is a legal term: set the sentences in a legal or business-law context."] : []),
  ].join("\n");
}

/**
 * Three new example sentences for a word. If fewer than 2 contain the term,
 * one retry (when onRetry allows the extra call).
 */
export async function makeExamples(args: {
  model: LanguageModel;
  term: string;
  translation: string;
  definition?: string;
  existing: string[];
  legal: boolean;
  onRetry?: () => Promise<boolean>;
  /** Per call to Google; a call that takes longer counts as Google being busy. */
  timeoutMs?: number;
}): Promise<string[]> {
  const { model, term, translation, definition, existing, legal, onRetry = async () => true, timeoutMs = 30_000 } = args;
  const prompt = [
    `Expression: ${term}`,
    `Spanish: ${translation}`,
    definition ? `Meaning: ${definition}` : "",
    existing.length ? `Sentences the learner already has:\n${existing.map((s) => `- ${s}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const run = async () => {
    const { output } = await generateText({ model, maxRetries: 0, reasoning: "low", abortSignal: AbortSignal.timeout(timeoutMs), system: examplesSystem(legal), prompt, output: Output.object({ schema: examplesSchema }) });
    return filterExamples(term, output.sentences);
  };
  const first = await run();
  if (first.length >= 2 || !(await onRetry())) return first;
  const second = await run();
  return second.length > first.length ? second : first;
}
