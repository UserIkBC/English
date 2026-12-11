import { READING_TYPES } from "@/content/schema/reading";
import { LISTENING_TYPES } from "@/content/schema/listening";
import { WRITING_PARTS } from "@/content/schema/writing";
import type { Attempt } from "@/progress/attempts";
import type { MockResult } from "@/progress/mocks";
import type { WritingAttempt } from "@/writing/attempts";
import type { SpeakingAttempt } from "@/speaking/attempts";
import { cefrFor } from "./mock";

/** A task type needs at least this many answered questions before it can count as weak. */
export const MIN_ANSWERED = 5;
/** Types at or above this accuracy are not listed as weak. */
const WEAK_BELOW = 80;

export type Skill = "reading" | "listening" | "writing" | "speaking";
export type TypeStat = {
  id: string;
  name: string;
  skill: "reading" | "listening";
  answered: number;
  accuracy: number | null;
  href: string;
};
export type ScorePoint = { at: number; score: number };
export type Latest = { score: number; change: number | null } | null;

export type ExamProgress = {
  types: TypeStat[];
  weakest: TypeStat[];
  untried: TypeStat[];
  history: Record<Skill, ScorePoint[]>;
  latest: Record<Skill, Latest>;
  overall: { score: number; cefr: string; skills: number } | null;
};

function typeStats(attempts: Attempt[]): TypeStat[] {
  const rows = [
    ...READING_TYPES.map((t) => ({ t, skill: "reading" as const })),
    ...LISTENING_TYPES.map((t) => ({ t, skill: "listening" as const })),
  ];
  return rows.map(({ t, skill }) => {
    const mine = attempts.filter((a) => a.type === t.id);
    const answered = mine.reduce((n, a) => n + a.total, 0);
    const correct = mine.reduce((n, a) => n + a.correct, 0);
    return {
      id: t.id,
      name: t.name,
      skill,
      answered,
      accuracy: answered ? Math.round((correct / answered) * 100) : null,
      href: `/exam/${skill}/${t.id}`,
    };
  });
}

function latestOf(points: ScorePoint[]): Latest {
  if (!points.length) return null;
  const last = points[points.length - 1].score;
  return {
    score: last,
    change: points.length > 1 ? last - points[points.length - 2].score : null,
  };
}

/** Writing estimate: the latest graded email and essay, weighted as in the exam (25% / 75%). */
function writingEstimate(
  graded: (ScorePoint & { part: 1 | 2 })[],
): number | null {
  const last = (part: 1 | 2) =>
    graded.filter((g) => g.part === part).at(-1)?.score ?? null;
  const email = last(1);
  const essay = last(2);
  if (email === null) return essay;
  if (essay === null) return email;
  return Math.round(
    email * WRITING_PARTS[0].weight + essay * WRITING_PARTS[1].weight,
  );
}

/** Speaking estimate: the average of the latest answer of each marked part (oldest first in `answers`). */
function speakingEstimate(answers: SpeakingAttempt[]): number | null {
  const latest = new Map<string, number>();
  for (const a of answers) latest.set(a.part, a.result.overall.scale);
  if (!latest.size) return null;
  return Math.round([...latest.values()].reduce((x, y) => x + y, 0) / latest.size);
}

/** Everything the progress page shows, from what is saved on this device (and synced to the account). */
export function examProgress(
  attempts: Attempt[],
  mocks: MockResult[],
  writings: WritingAttempt[],
  speakings: SpeakingAttempt[] = [],
): ExamProgress {
  const types = typeStats(attempts);
  const weakest = types
    .filter(
      (t) =>
        t.answered >= MIN_ANSWERED &&
        t.accuracy !== null &&
        t.accuracy < WEAK_BELOW,
    )
    .sort((a, b) => a.accuracy! - b.accuracy!)
    .slice(0, 3);
  const untried = types.filter((t) => t.answered === 0);

  const byTime = <T extends { at: number }>(xs: T[]) =>
    [...xs].sort((a, b) => a.at - b.at);
  const mockPoints = (kind: "reading" | "listening") =>
    byTime(mocks.filter((m) => m.kind === kind)).map((m) => ({
      at: m.at,
      score: m.score,
    }));
  const graded = byTime(writings.filter((w) => w.result)).map((w) => ({
    at: w.at,
    score: w.result!.overall.scale,
    part: w.part,
  }));

  const history = {
    reading: mockPoints("reading"),
    listening: mockPoints("listening"),
    writing: graded.map(({ at, score }) => ({ at, score })),
    speaking: byTime(speakings.filter((s) => s.part !== "warmup")).map((s) => ({ at: s.at, score: s.result.overall.scale })),
  };
  const sp = speakingEstimate(byTime(speakings.filter((s) => s.part !== "warmup")));
  const w = writingEstimate(graded);
  const latest = {
    reading: latestOf(history.reading),
    listening: latestOf(history.listening),
    writing: w === null ? null : { score: w, change: null },
    speaking: sp === null ? null : { score: sp, change: null },
  };

  const scores = [latest.reading, latest.listening, latest.writing, latest.speaking]
    .filter((l): l is NonNullable<Latest> => l !== null)
    .map((l) => l.score);
  const overall = scores.length
    ? (() => {
        const score = Math.round(
          scores.reduce((a, b) => a + b, 0) / scores.length,
        );
        return { score, cefr: cefrFor(score), skills: scores.length };
      })()
    : null;

  return { types, weakest, untried, history, latest, overall };
}
