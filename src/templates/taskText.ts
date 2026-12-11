import type { SpeakingItem } from "@/content/schema/speaking";
import { ESSAY_RUBRIC, type WritingPrompt } from "@/content/schema/writing";

/** A task written out as plain text, as the candidate sees it. */
export function taskText(t: WritingPrompt | SpeakingItem): string {
  const list = (xs: readonly string[]) => xs.map((x) => `- ${x}`).join("\n");
  switch (t.part) {
    case 1:
      return [t.situation, `From: ${t.inputEmail.from}\nSubject: ${t.inputEmail.subject}\n\n${t.inputEmail.body}`, `In your email:\n${list(t.points)}`, t.instruction].join("\n\n");
    case 2:
      return [ESSAY_RUBRIC.intro, t.statement, ESSAY_RUBRIC.task, `${ESSAY_RUBRIC.viewsIntro}\n${list(t.views)}`].join("\n\n");
    case "warmup":
      return t.question;
    case "presentation":
      return `${t.title}\n${list(t.points)}`;
    case "summary":
      return `${t.setting}\n\nKey points:\n${list(t.keyPoints)}\n\nFollow-up questions:\n${list(t.questions)}`;
    case "recommendation":
      return `Message from ${t.from}:\n${t.message}\n\nOptions:\n${t.options.map((o) => `- ${o.name}: ${o.details}`).join("\n")}`;
    case "argument":
      return t.statement;
  }
}
