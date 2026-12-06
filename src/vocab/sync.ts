import { getDb } from "@/progress/db";
import { vocabRowSchemas } from "@/server/syncSchema";
import { VOCAB_CHANGED, type ContentReport, type CustomWord, type DeckCard, type VocabReview } from "./deck";
import type { PrefRow } from "./prefs";
import type { ExtraExample } from "./extraExamples";

export type VocabPayload = { cards: DeckCard[]; reviews: VocabReview[]; custom: CustomWord[]; reports: ContentReport[]; prefs?: PrefRow[]; extraExamples?: ExtraExample[] };
/** The account returns cards, own words and reports; the review log is upload-only. */
export type VocabRemote = Omit<VocabPayload, "reviews">;
export type SendVocabFn = (p: VocabPayload) => Promise<VocabRemote>;

/** Newest review time already uploaded from this device. */
export const REVIEWS_SENT_KEY = "vocab-reviews-sent-at";

function reviewsSentAt(): number {
  try {
    return Number(localStorage.getItem(REVIEWS_SENT_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Rows the account would reject (e.g. a field over its length cap) stay local, so they never block the rest. */
function valid<T>(rows: T[], schema: { safeParse: (x: unknown) => { success: boolean } }): T[] {
  return rows.filter((r) => schema.safeParse(r).success);
}

/**
 * Uploads everything local and merges what the account returns:
 * cards and own words — the newest `updatedAt` wins; reports — union by uid;
 * reviews — only those not yet uploaded go up, and none come down (nothing on the device reads them).
 * If sending fails, nothing local changes.
 */
export async function syncVocab(send: SendVocabFn): Promise<{ ok: boolean }> {
  try {
    const db = await getDb();
    if (!db) return { ok: false };
    const [cards, reviews, custom, reports, prefs, extras] = await Promise.all([
      db.vocabCards.toArray(),
      db.vocabReviews.toArray(),
      db.vocabCustom.toArray(),
      db.contentReports.toArray(),
      db.prefs.toArray(),
      db.vocabExtraExamples.toArray(),
    ]);
    const since = reviewsSentAt();
    const outgoing = {
      cards: valid(cards, vocabRowSchemas.cards),
      reviews: valid(
        reviews.filter((r) => r.at >= since),
        vocabRowSchemas.reviews,
      ),
      custom: valid(custom, vocabRowSchemas.custom),
      reports: valid(reports, vocabRowSchemas.reports),
      prefs: valid(prefs, vocabRowSchemas.prefs),
      extraExamples: valid(extras, vocabRowSchemas.extraExamples),
    };
    const remote = await send(outgoing);
    if (outgoing.reviews.length) {
      try {
        // Strictly newer next time; a review in the same millisecond is resent, which the account ignores by uid.
        localStorage.setItem(REVIEWS_SENT_KEY, String(Math.max(...outgoing.reviews.map((r) => r.at)) + 1));
      } catch {}
    }

    const localCards = new Map(cards.map((c) => [c.itemId, c]));
    const newerCards = remote.cards.filter((r) => r.updatedAt > (localCards.get(r.itemId)?.updatedAt ?? -1));
    const localCustom = new Map(custom.map((w) => [w.id, w]));
    const newerCustom = remote.custom.filter((r) => r.updatedAt > (localCustom.get(r.id)?.updatedAt ?? -1));
    const reportUids = new Set(reports.map((r) => r.uid));
    const newReports = remote.reports.filter((r) => !reportUids.has(r.uid));

    const localPrefs = new Map(prefs.map((p) => [p.key, p]));
    const newerPrefs = (remote.prefs ?? []).filter((r) => r.updatedAt > (localPrefs.get(r.key)?.updatedAt ?? -1));

    const localExtras = new Map(extras.map((e) => [e.uid, e]));
    const newerExtras = (remote.extraExamples ?? []).filter((r) => r.updatedAt > (localExtras.get(r.uid)?.updatedAt ?? -1));

    const changed = newerCards.length + newerCustom.length + newReports.length + newerPrefs.length + newerExtras.length > 0;
    if (changed) {
      await db.transaction("rw", [db.vocabCards, db.vocabCustom, db.contentReports, db.prefs, db.vocabExtraExamples], async () => {
        if (newerCards.length) await db.vocabCards.bulkPut(newerCards);
        if (newerCustom.length) await db.vocabCustom.bulkPut(newerCustom);
        if (newReports.length) await db.contentReports.bulkPut(newReports);
        if (newerPrefs.length) await db.prefs.bulkPut(newerPrefs);
        if (newerExtras.length) await db.vocabExtraExamples.bulkPut(newerExtras);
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
  return (await res.json()) as VocabRemote;
};
