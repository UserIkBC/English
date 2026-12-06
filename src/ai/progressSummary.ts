import { LISTENING_TYPES } from "@/content/schema/listening";
import { READING_TYPES } from "@/content/schema/reading";
import { statsByType, type Attempt } from "@/progress/attempts";
import type { VocabReview } from "@/vocab/deck";
import type { WritingAttempt } from "@/writing/attempts";

export const MAX_SUMMARY_CHARS = 1500;

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** A short text about the user's progress, for the assistant's getMyProgress tool. */
export function progressSummary(input: { reviews: VocabReview[]; attempts: Attempt[]; writings: WritingAttempt[]; termOf: (id: string) => string }): string {
  const lines: string[] = [];

  const misses = new Map<string, number>();
  for (const r of input.reviews) if (!r.correct) misses.set(r.itemId, (misses.get(r.itemId) ?? 0) + 1);
  const worst = [...misses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  lines.push(worst.length ? `Most-missed words: ${worst.map(([id, n]) => `${input.termOf(id)} (${n})`).join(", ")}.` : "No vocabulary mistakes recorded yet.");

  const types = [...READING_TYPES, ...LISTENING_TYPES];
  const stats = statsByType(input.attempts, types);
  const acc = types.filter((t) => stats[t.id].accuracy !== null).map((t) => `${t.name} ${stats[t.id].accuracy}%`);
  lines.push(acc.length ? `Exam practice accuracy by task type: ${acc.join("; ")}.` : "No exam practice yet.");

  const graded = input.writings
    .filter((w) => w.result)
    .sort((a, b) => b.at - a.at)
    .slice(0, 3);
  if (graded.length) {
    lines.push("Latest writing scores:");
    for (const w of graded) {
      const r = w.result!;
      const kinds = new Map<string, number>();
      for (const e of r.errors) kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
      const top = [...kinds.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
      lines.push(`- ${date(w.at)}, Part ${w.part}: ${r.overall.cefr} · ${r.overall.scale}${top.length ? `; most frequent errors: ${top.map(([k, n]) => `${k} (${n})`).join(", ")}` : ""}.`);
    }
  } else lines.push("No graded writing yet.");

  return lines.join("\n").slice(0, MAX_SUMMARY_CHARS);
}
