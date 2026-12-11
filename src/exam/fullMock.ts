import type { SpeakingItem } from "@/content/schema/speaking";
import type { WritingPrompt } from "@/content/schema/writing";
import { pickPrompt } from "@/writing/WritingSession";
import { cefrFor } from "./mock";

export const FULL_STAGES = ["reading", "listening", "writing", "speaking"] as const;
export type FullStage = (typeof FULL_STAGES)[number];
export type FullScores = Record<FullStage, number | null>;

/** Linguaskill's overall score is the average of the skills taken; skills without a score are listed as missing. */
export function fullMockResult(s: FullScores): { score: number | null; cefr: string | null; missing: FullStage[] } {
  const done = FULL_STAGES.filter((k) => s[k] !== null);
  const missing = FULL_STAGES.filter((k) => s[k] === null);
  if (!done.length) return { score: null, cefr: null, missing };
  const score = Math.round(done.reduce((n, k) => n + s[k]!, 0) / done.length);
  return { score, cefr: cefrFor(score), missing };
}

export const SPEAKING_MARKED = ["presentation", "summary", "recommendation", "argument"] as const;

/** Every task a full mock can use (loaded on the server and passed to the page). */
export type FullMockPool = { prompts: WritingPrompt[]; speaking: SpeakingItem[] };

/** The Writing and Speaking tasks for one full mock, preferring ones not done yet. */
export function pickFullMock(pool: FullMockPool, done: Set<string>, rng: () => number = Math.random): { email: WritingPrompt; essay: WritingPrompt; speaking: SpeakingItem[] } {
  const pickOne = <T extends { id: string }>(xs: T[]): T => {
    const fresh = xs.filter((x) => !done.has(x.id));
    const pool = fresh.length ? fresh : xs;
    return pool[Math.floor(rng() * pool.length)];
  };
  return {
    email: pickPrompt(pool.prompts.filter((p) => p.part === 1), done, rng),
    essay: pickPrompt(pool.prompts.filter((p) => p.part === 2), done, rng),
    speaking: SPEAKING_MARKED.map((p) => pickOne(pool.speaking.filter((s) => s.part === p))),
  };
}
