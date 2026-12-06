import { getDb, newUid } from "@/progress/db";
import { newCardState, nextLevel, schedule, type CardState, type Level, type LevelProgress, type Rating } from "./srs";

export type DeckCard = {
  itemId: string;
  /** "bank" | "story:<id>" | "mine" */
  origin: string;
  addedAt: number;
  removedAt: number | null;
  card: CardState;
  progress: LevelProgress;
  updatedAt: number;
};

export type VocabReview = { uid: string; itemId: string; at: number; rating: Rating; mode: string; correct: boolean };

export type CustomWord = {
  id: string;
  term: string;
  translation: string;
  definition?: string;
  category?: string;
  example?: string;
  notes?: string;
  updatedAt: number;
  deletedAt: number | null;
};

export type ContentReport = { uid: string; itemId: string; comment: string; at: number };

export const VOCAB_CHANGED = "english:vocab-changed";

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(VOCAB_CHANGED));
}

export async function addToDeck(itemId: string, origin: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const existing = await db.vocabCards.get(itemId);
  if (existing && existing.removedAt == null) return;
  if (existing) {
    await db.vocabCards.put({ ...existing, removedAt: null, updatedAt: now });
  } else {
    await db.vocabCards.put({
      itemId,
      origin,
      addedAt: now,
      removedAt: null,
      card: newCardState(now),
      progress: { level: "recognise", streak: 0, lastCorrectAt: null },
      updatedAt: now,
    });
  }
  notify();
}

export async function removeFromDeck(itemId: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const existing = await db.vocabCards.get(itemId);
  if (!existing || existing.removedAt != null) return;
  await db.vocabCards.put({ ...existing, removedAt: now, updatedAt: now });
  notify();
}

export async function getDeck(): Promise<DeckCard[]> {
  const db = await getDb();
  if (!db) return [];
  return (await db.vocabCards.toArray()).filter((c) => c.removedAt == null);
}

export async function getDue(now: number, filter?: (itemId: string) => boolean, limit = 20): Promise<DeckCard[]> {
  const db = await getDb();
  if (!db) return [];
  const due = await db.vocabCards.where("card.due").belowOrEqual(now).toArray();
  return due
    .filter((c) => c.removedAt == null && (!filter || filter(c.itemId)))
    .sort((a, b) => a.card.due - b.card.due)
    .slice(0, limit);
}

export async function countDue(now: number): Promise<number> {
  return (await getDue(now, undefined, Number.MAX_SAFE_INTEGER)).length;
}

export async function recordReview(
  itemId: string,
  rating: Rating,
  mode: string,
  correct: boolean,
  max: Level,
  now = Date.now(),
): Promise<DeckCard> {
  const db = await getDb();
  if (!db) throw new Error("Storage is not available");
  const existing = await db.vocabCards.get(itemId);
  if (!existing) throw new Error(`Not in deck: ${itemId}`);
  const updated: DeckCard = {
    ...existing,
    card: schedule(existing.card, rating, now),
    progress: nextLevel(existing.progress, correct, now, max),
    updatedAt: now,
  };
  await db.transaction("rw", db.vocabCards, db.vocabReviews, async () => {
    await db.vocabCards.put(updated);
    await db.vocabReviews.add({ uid: newUid(), itemId, at: now, rating, mode, correct });
  });
  notify();
  return updated;
}

/** Soft-deletes one of the user's own words and takes it out of the deck. */
export async function deleteCustomWord(id: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const w = await db.vocabCustom.get(id);
  if (w) await db.vocabCustom.put({ ...w, deletedAt: now, updatedAt: now });
  await removeFromDeck(id, now);
  notify();
}

export async function reportError(itemId: string, comment: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.contentReports.add({ uid: newUid(), itemId, comment, at: now });
}
