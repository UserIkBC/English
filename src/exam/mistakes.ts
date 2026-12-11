import type { ExamType } from "@/content/schema/exam";
import type { Attempt } from "@/progress/attempts";

/** Perfect answers in a row that take an exercise off the mistakes list. */
export const CLEAR_AFTER = 2;

export type Mistake = { itemId: string; type: ExamType; misses: number; lastMistakeAt: number; lastScore: number };

/**
 * Exercises answered with at least one mistake and not yet answered perfectly CLEAR_AFTER times in a row
 * since the last mistake. Most recent mistake first.
 */
export function pendingMistakes(attempts: Attempt[]): Mistake[] {
  const byItem = new Map<string, Attempt[]>();
  for (const at of attempts) {
    const list = byItem.get(at.itemId);
    if (list) list.push(at);
    else byItem.set(at.itemId, [at]);
  }
  const out: Mistake[] = [];
  for (const [itemId, list] of byItem) {
    list.sort((x, y) => x.at - y.at);
    let misses = 0;
    let streak = 0;
    let last: Attempt | null = null;
    for (const at of list) {
      if (at.correct < at.total) {
        misses++;
        streak = 0;
        last = at;
      } else streak++;
    }
    if (last && streak < CLEAR_AFTER) {
      out.push({ itemId, type: last.type, misses, lastMistakeAt: last.at, lastScore: last.total ? last.correct / last.total : 0 });
    }
  }
  return out.sort((x, y) => y.lastMistakeAt - x.lastMistakeAt);
}
