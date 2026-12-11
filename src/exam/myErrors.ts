import type { SpeakingAttempt } from "@/speaking/attempts";
import type { WritingAttempt } from "@/writing/attempts";
import type { ERROR_KINDS } from "@/writing/feedback";

export type ErrorKind = (typeof ERROR_KINDS)[number] | "speaking";
/** One mistake the AI found in a writing or a recorded answer. */
export type MyError = {
  id: string;
  source: "writing" | "speaking";
  kind: ErrorKind;
  quote: string;
  correction: string;
  explanation: string;
  /** The sentence of your text the mistake is in, when it can be found. */
  sentence: string | null;
  at: number;
};

/** Synced preference: how many times in a row each mistake was fixed in practice (2 = mastered). */
export const ERROR_STREAKS_KEY = "errorStreaks";
export const MASTERED = 2;
const MAX_STREAKS = 280;

export const KIND_LABEL: Record<ErrorKind, string> = {
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  spelling: "Spelling",
  punctuation: "Punctuation",
  style: "Style and register",
  task: "Answering the task",
  speaking: "Speaking",
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.,;:!?]+$/, "")
    .trim();

/** Short stable id of a mistake (same wrong words → same right words), so repeats count as one. */
export function errorKey(quote: string, correction: string): string {
  let h = 0x811c9dc5;
  for (const c of `${norm(quote)}→${norm(correction)}`) {
    h ^= c.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** The sentence of `text` that contains `quote` (case ignored), or null. */
export function sentenceAround(text: string, quote: string): string | null {
  const i = text.toLowerCase().indexOf(quote.toLowerCase());
  if (i < 0) return null;
  const before = text.slice(0, i);
  const start = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "), before.lastIndexOf("\n"));
  const rest = text.slice(i + quote.length);
  const m = rest.match(/[.!?](?=\s|$)|\n/);
  const end = m ? i + quote.length + m.index! + (m[0] === "\n" ? 0 : 1) : text.length;
  return text.slice(start < 0 ? 0 : start + 1, end).trim();
}

/** Every mistake in your marked writings and speaking answers, newest first. */
export function collectErrors(writings: WritingAttempt[], speakings: SpeakingAttempt[]): MyError[] {
  const out: MyError[] = [];
  for (const w of writings) {
    w.result?.errors.forEach((e, n) =>
      out.push({ id: `${w.uid}#${n}`, source: "writing", kind: e.kind, quote: e.quote, correction: e.correction, explanation: e.explanation, sentence: sentenceAround(w.text, e.quote), at: w.at }),
    );
  }
  for (const s of speakings) {
    s.result.errors.forEach((e, n) =>
      out.push({ id: `${s.uid}#${n}`, source: "speaking", kind: "speaking", quote: e.quote, correction: e.correction, explanation: e.explanation, sentence: sentenceAround(s.result.transcript, e.quote), at: s.at }),
    );
  }
  return out.sort((a, b) => b.at - a.at);
}

export type RepeatedError = { key: string; quote: string; correction: string; explanation: string; count: number; last: number };

export function errorSummary(errors: MyError[]): { byKind: { kind: ErrorKind; count: number }[]; repeated: RepeatedError[] } {
  const kinds = new Map<ErrorKind, number>();
  const groups = new Map<string, RepeatedError>();
  for (const e of errors) {
    kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
    const key = errorKey(e.quote, e.correction);
    const g = groups.get(key);
    if (g) g.count++;
    else groups.set(key, { key, quote: e.quote, correction: e.correction, explanation: e.explanation, count: 1, last: e.at });
  }
  return {
    byKind: [...kinds].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
    repeated: [...groups.values()].filter((g) => g.count > 1).sort((a, b) => b.count - a.count || b.last - a.last),
  };
}

/** True when the answer is the correction, ignoring case, spacing, curly quotes and final punctuation. */
export function checkFix(answer: string, correction: string): boolean {
  return norm(answer) !== "" && norm(answer) === norm(correction);
}

/** The streaks after one answer: right adds one (up to mastered), wrong starts again. Keeps the newest entries. */
export function recordFix(streaks: Record<string, number>, key: string, right: boolean): Record<string, number> {
  const next = { ...streaks };
  delete next[key];
  if (right) next[key] = Math.min(MASTERED, (streaks[key] ?? 0) + 1);
  const keys = Object.keys(next);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_STREAKS))) delete next[k];
  return next;
}

/** Mistakes still to practise: one per distinct mistake, the most repeated first, then the newest. */
export function practiceQueue(errors: MyError[], streaks: Record<string, number>): MyError[] {
  const seen = new Map<string, { e: MyError; count: number }>();
  for (const e of errors) {
    if (!e.correction.trim() || norm(e.correction) === norm(e.quote)) continue;
    const key = errorKey(e.quote, e.correction);
    if ((streaks[key] ?? 0) >= MASTERED) continue;
    const g = seen.get(key);
    if (g) g.count++;
    else seen.set(key, { e, count: 1 });
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || b.e.at - a.e.at).map((g) => g.e);
}
