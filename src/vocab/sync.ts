import { getDb } from "@/progress/db";
import { VOCAB_CHANGED, type ContentReport, type CustomWord, type DeckCard, type VocabReview } from "./deck";

export type VocabPayload = { cards: DeckCard[]; reviews: VocabReview[]; custom: CustomWord[]; reports: ContentReport[] };
export type SendVocabFn = (p: VocabPayload) => Promise<VocabPayload>;

/**
 * Uploads everything local and merges what the account returns:
 * cards and own words — the newest `updatedAt` wins; reviews and reports — union by uid.
 * If sending fails, nothing local changes.
 */
export async function syncVocab(send: SendVocabFn): Promise<{ ok: boolean }> {
  try {
    const db = await getDb();
    if (!db) return { ok: false };
    const [cards, reviews, custom, reports] = await Promise.all([
      db.vocabCards.toArray(),
      db.vocabReviews.toArray(),
      db.vocabCustom.toArray(),
      db.contentReports.toArray(),
    ]);
    const remote = await send({ cards, reviews, custom, reports });

    const localCards = new Map(cards.map((c) => [c.itemId, c]));
    const newerCards = remote.cards.filter((r) => r.updatedAt > (localCards.get(r.itemId)?.updatedAt ?? -1));
    const localCustom = new Map(custom.map((w) => [w.id, w]));
    const newerCustom = remote.custom.filter((r) => r.updatedAt > (localCustom.get(r.id)?.updatedAt ?? -1));
    const reviewUids = new Set(reviews.map((r) => r.uid));
    const newReviews = remote.reviews.filter((r) => !reviewUids.has(r.uid));
    const reportUids = new Set(reports.map((r) => r.uid));
    const newReports = remote.reports.filter((r) => !reportUids.has(r.uid));

    const changed = newerCards.length + newerCustom.length + newReviews.length + newReports.length > 0;
    if (changed) {
      await db.transaction("rw", [db.vocabCards, db.vocabCustom, db.vocabReviews, db.contentReports], async () => {
        if (newerCards.length) await db.vocabCards.bulkPut(newerCards);
        if (newerCustom.length) await db.vocabCustom.bulkPut(newerCustom);
        if (newReviews.length) await db.vocabReviews.bulkPut(newReviews);
        if (newReports.length) await db.contentReports.bulkPut(newReports);
      });
      if (typeof window !== "undefined") window.dispatchEvent(new Event(VOCAB_CHANGED));
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export const sendVocabToServer: SendVocabFn = async (p) => {
  const res = await fetch("/api/sync/vocab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(p),
  });
  if (!res.ok) throw new Error(`sync vocab ${res.status}`);
  return (await res.json()) as VocabPayload;
};
