import type { SpeakingItem, SpeakingPartId } from "@/content/schema/speaking";

/** A short text of a task, for the assistant and the examiner. */
export function taskText(item: SpeakingItem): string {
  switch (item.part) {
    case "warmup":
      return item.question;
    case "presentation":
      return `${item.title} — ${item.points.join("; ")}`;
    case "summary":
      return `${item.setting} Key points: ${item.keyPoints.join(" ")} Follow-up questions: ${item.questions.join(" ")}`;
    case "recommendation":
      return `${item.from}: ${item.message} Options: ${item.options.map((o) => `${o.name} (${o.details})`).join("; ")}`;
    case "argument":
      return item.statement;
  }
}

/**
 * Longest recording per part, in seconds. Presentation (1 minute) is Cambridge's published time; the summary
 * gets its 40 seconds plus time to answer the follow-up questions; the others are practice limits.
 */
export const RECORD_SECONDS: Record<SpeakingPartId, number> = { warmup: 30, presentation: 60, summary: 100, recommendation: 90, argument: 100 };
