import type { Template } from "@/content/schema/templates";

/** Best memory-exercise score per template id, kept in the synced preferences. */
export const TEMPLATE_SCORES_KEY = "templateScores";
/** When each template was last memorised (ms), for spaced review in the study plan. */
export const TEMPLATE_PRACTISED_KEY = "templatePractised";

const norm = (w: string) =>
  w
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9']/g, "");

/** The fixed words of a line as shown (slots removed, punctuation-only tokens dropped). */
function fixedWords(line: string): string[] {
  return line
    .replace(/\[[^\]]+\]/g, " ")
    .split(/\s+/)
    .filter((w) => norm(w) !== "");
}

/**
 * How much of a line's fixed wording you remembered: the longest common run of words, in order,
 * between the line (without its [slots]) and what you typed. What you put in the slots doesn't count.
 */
export function scoreRecall(line: string, typed: string): { score: number; words: { word: string; hit: boolean }[] } {
  const exp = fixedWords(line);
  if (!exp.length) return { score: 100, words: [] };
  const a = exp.map(norm);
  const b = typed.split(/\s+/).map(norm).filter(Boolean);
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array<boolean>(a.length).fill(false);
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      hit[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { score: Math.round((100 * dp[0][0]) / a.length), words: exp.map((word, i) => ({ word, hit: hit[i] })) };
}

/** The lines to recall, in order, with their block label; lines that are only a slot are left out. */
export function recallLines(t: Template): { label: string; text: string }[] {
  return t.blocks.flatMap((b) => b.lines.filter((l) => fixedWords(l).length > 0).map((text) => ({ label: b.label, text })));
}
