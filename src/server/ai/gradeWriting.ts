import "server-only";
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import { ESSAY_RUBRIC, WRITING_PARTS, type WritingPrompt } from "@/content/schema/writing";
import { cleanFeedback, countWords, writingFeedbackSchema, type WritingFeedback } from "@/writing/feedback";

function taskText(p: WritingPrompt): string {
  if (p.part === 2)
    return [`Statement: ${p.statement}`, ESSAY_RUBRIC.task, `Views the candidate may consider: ${p.views.map((v) => `"${v}"`).join(" ")}`, ...ESSAY_RUBRIC.closing].join("\n");
  return [
    `Situation: ${p.situation}`,
    `Email received from ${p.inputEmail.from} (subject: ${p.inputEmail.subject}):`,
    p.inputEmail.body,
    `The candidate must: ${p.points.join("; ")}.`,
    p.instruction,
  ].join("\n");
}

export function gradingSystem(p: WritingPrompt, words: number): string {
  const info = WRITING_PARTS[p.part - 1];
  return [
    "You are an experienced Cambridge English examiner marking Linguaskill General Writing.",
    `This is Part ${p.part} (${p.part === 1 ? "email" : "essay"}), worth ${Math.round(info.weight * 100)}% of the Writing score. Recommended minimum: ${info.minWords} words.`,
    `The candidate wrote ${words} words.`,
    "Mark the four criteria from 0 to 5: content, communicative achievement, organisation and language.",
    "Give an overall estimate on the Cambridge English Scale (82-210; 160-179 is B2, 180-199 is C1, 200+ is C2). Be honest: do not inflate or deflate the score.",
    "List the candidate's errors. Every quote must be copied exactly from the candidate's text; never invent or paraphrase text the candidate did not write.",
    "Write every comment, explanation, strength and tip in Spanish (Spain). Corrections stay in English.",
    "nextLevel: concrete steps to reach the next CEFR level.",
    "c2.used: up to 6 C2 structures the candidate actually used (inversion, cleft sentences, participle clauses, nominalisation, hedging, advanced linkers, idiomatic collocations), each quoted exactly from the text; empty if none. c2.toTry: 2-4 C2 structures they could have used here, each in Spanish with a short English example adapted to their text.",
    ...(p.part === 2
      ? [
          "As in the real exam: the candidate may agree, disagree or take a balanced view, but must give reasons. The three views are optional ideas; they need not all be used. Sentences copied from the task do not show the candidate's own range: say so if you find any. Bullet points are not appropriate in an essay.",
        ]
      : ["As in the real exam: the email must cover all three points, in a register suitable for the reader."]),
  ].join("\n");
}

/**
 * Grades a writing with structured output. Only a malformed answer gets one retry
 * (if onRetry allows the extra call), then the error is thrown.
 */
export async function gradeWriting(args: {
  model: LanguageModel;
  prompt: WritingPrompt;
  text: string;
  onRetry?: () => Promise<boolean>;
  /** Per call to Google; a call that takes longer counts as Google being busy. */
  timeoutMs?: number;
}): Promise<WritingFeedback> {
  const { model, prompt, text, onRetry = async () => true, timeoutMs = 90_000 } = args;
  const run = async () => {
    const { output } = await generateText({
      model,
      maxRetries: 0,
      reasoning: "medium",
      abortSignal: AbortSignal.timeout(timeoutMs),
      system: gradingSystem(prompt, countWords(text)),
      prompt: `TASK\n${taskText(prompt)}\n\nCANDIDATE'S TEXT\n${text}`,
      output: Output.object({ schema: writingFeedbackSchema }),
    });
    return cleanFeedback(text, output);
  };
  try {
    return await run();
  } catch (e) {
    if (!NoObjectGeneratedError.isInstance(e) || !(await onRetry())) throw e;
    return run();
  }
}
