import { createEmptyCard, fsrs, Rating as FsrsRating, type Card, type Grade } from "ts-fsrs";

export type Level = "recognise" | "recall" | "use";
export const LEVELS: readonly Level[] = ["recognise", "recall", "use"];

export type Rating = "again" | "hard" | "good" | "easy";

/** FSRS card serialised for IndexedDB and the server: dates as milliseconds. */
export type CardState = {
  due: number;
  stability: number;
  difficulty: number;
  /** Days between the last two reviews (0 for a new card). */
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: 0 | 1 | 2 | 3;
  lastReview: number | null;
};

const DAY = 86_400_000;
const scheduler = fsrs({ request_retention: 0.9 });
const GRADES: Record<Rating, Grade> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
};

function toState(c: Card, elapsedDays: number): CardState {
  return {
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays,
    scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as CardState["state"],
    lastReview: c.last_review ? c.last_review.getTime() : null,
  };
}

function toCard(s: CardState): Card {
  return {
    due: new Date(s.due),
    stability: s.stability,
    difficulty: s.difficulty,
    scheduled_days: s.scheduledDays,
    learning_steps: s.learningSteps ?? 0,
    reps: s.reps,
    lapses: s.lapses,
    state: s.state,
    ...(s.lastReview != null ? { last_review: new Date(s.lastReview) } : {}),
  };
}

export function newCardState(now: number): CardState {
  return toState(createEmptyCard(new Date(now)), 0);
}

export function schedule(card: CardState, rating: Rating, now: number): CardState {
  const elapsed = card.lastReview == null ? 0 : Math.max(0, Math.floor((now - card.lastReview) / DAY));
  const { card: next } = scheduler.next(toCard(card), new Date(now), GRADES[rating]);
  return toState(next, elapsed);
}

export type LevelProgress = { level: Level; streak: number; lastCorrectAt: number | null };

/** Minimum gap between two correct answers for the second one to count towards moving up. */
const GAP_DAYS: Record<Level, number> = { recognise: 3, recall: 10, use: 10 };

export function nextLevel(p: LevelProgress, correct: boolean, now: number, max: Level): LevelProgress {
  const idx = LEVELS.indexOf(p.level);
  if (!correct) return { level: LEVELS[Math.max(0, idx - 1)], streak: 0, lastCorrectAt: p.lastCorrectAt };
  const counts = p.lastCorrectAt == null || now - p.lastCorrectAt >= GAP_DAYS[p.level] * DAY;
  if (!counts) return p;
  const streak = p.streak + 1;
  if (streak >= 2) {
    const level = LEVELS[Math.min(idx + 1, LEVELS.indexOf(max))];
    return { level: LEVELS.indexOf(level) < idx ? p.level : level, streak: 0, lastCorrectAt: now };
  }
  return { level: p.level, streak, lastCorrectAt: now };
}
