import type { Question } from "@/vocab/questions";
import type { VocabItem } from "@/vocab/items";
import { MODE_TITLE } from "@/vocab/QuestionView";

/** Opens the assistant panel; with a message, it is sent in a new chat. */
export const OPEN_ASSISTANT = "english:open-assistant";

export function openAssistant(message?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT, { detail: { message } }));
}

/** The question's text and its right answer, as the user saw them. */
export function questionParts(q: Question): { text: string | null; options: string[] | null; correct: string } {
  switch (q.mode) {
    case "flip-en":
    case "flip-es":
      return { text: q.front, options: null, correct: q.back };
    case "choice":
      return { text: q.prompt, options: q.options, correct: q.options[q.answer] };
    case "context":
      return { text: null, options: q.options, correct: q.options[q.answer] };
    case "distinguish":
      return { text: q.sentence, options: q.options, correct: q.options[q.answer] };
    case "particle":
      return { text: q.masked, options: q.options, correct: q.options[q.answer] };
    case "type":
      return { text: q.prompt, options: null, correct: q.accepted[0] };
    case "gap":
    case "form":
      return { text: q.masked, options: null, correct: q.accepted[0] };
    case "match":
      return { text: null, options: null, correct: q.pairs.map((p) => `${p.term} = ${p.translation}`).join("; ") };
  }
}

/** The message "Why is this wrong?" sends to the assistant. */
export function explainMessage(step: { item: VocabItem; question: Question }, given: string): string {
  const q = step.question;
  const { text, options, correct } = questionParts(q);
  return [
    `Explícame en español por qué mi respuesta no encaja aquí.`,
    `Word: ${step.item.term} (${step.item.translation})`,
    `Question type: ${MODE_TITLE[q.mode]}`,
    ...(text ? [`Sentence: ${text}`] : []),
    ...(options ? [`Options: ${options.join(" / ")}`] : []),
    `My answer: "${given}"`,
    `Correct answer: "${correct}"`,
  ].join("\n");
}
