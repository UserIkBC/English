import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import type { DeckCard } from "./deck";
import { newCardState } from "./srs";
import { REVIEWS_SENT_KEY, syncVocab, type VocabPayload } from "./sync";

afterEach(async () => {
  localStorage.removeItem(REVIEWS_SENT_KEY);
  await resetDb();
  await Dexie.delete("english");
});

const card = (itemId: string, updatedAt: number, over: Partial<DeckCard> = {}): DeckCard => ({
  itemId,
  origin: "bank",
  addedAt: 1,
  removedAt: null,
  card: newCardState(1),
  progress: { level: "recognise", streak: 0, lastCorrectAt: null },
  updatedAt,
  ...over,
});

const empty: VocabPayload = { cards: [], reviews: [], custom: [], reports: [] };

/** A fake server that keeps state like the real one: newest updatedAt wins, logs union by uid. */
function fakeServer(initial: VocabPayload = empty) {
  const state: VocabPayload = structuredClone(initial);
  const sent: VocabPayload[] = [];
  const send = async (p: VocabPayload) => {
    sent.push(structuredClone(p));
    for (const c of p.cards) {
      const i = state.cards.findIndex((x) => x.itemId === c.itemId);
      if (i < 0) state.cards.push(c);
      else if (c.updatedAt > state.cards[i].updatedAt) state.cards[i] = c;
    }
    for (const w of p.custom) {
      const i = state.custom.findIndex((x) => x.id === w.id);
      if (i < 0) state.custom.push(w);
      else if (w.updatedAt > state.custom[i].updatedAt) state.custom[i] = w;
    }
    for (const r of p.reviews) if (!state.reviews.some((x) => x.uid === r.uid)) state.reviews.push(r);
    for (const r of p.reports) if (!state.reports.some((x) => x.uid === r.uid)) state.reports.push(r);
    state.prefs ??= [];
    for (const r of p.prefs ?? []) {
      const i = state.prefs.findIndex((x) => x.key === r.key);
      if (i < 0) state.prefs.push(r);
      else if (r.updatedAt > state.prefs[i].updatedAt) state.prefs[i] = r;
    }
    const { reviews: _log, ...rest } = structuredClone(state);
    void _log;
    return rest;
  };
  return { state, sent, send };
}

describe("syncVocab", () => {
  it("a newer remote card replaces the local one", async () => {
    const db = (await getDb())!;
    await db.vocabCards.put(card("a", 100));
    const server = fakeServer({ ...empty, cards: [card("a", 200, { origin: "story:s-x" })] });
    expect((await syncVocab(server.send)).ok).toBe(true);
    expect((await db.vocabCards.get("a"))?.origin).toBe("story:s-x");
  });

  it("a newer local card is sent and kept", async () => {
    const db = (await getDb())!;
    await db.vocabCards.put(card("a", 300, { origin: "mine" }));
    const server = fakeServer({ ...empty, cards: [card("a", 200)] });
    await syncVocab(server.send);
    expect(server.sent[0].cards[0].updatedAt).toBe(300);
    expect((await db.vocabCards.get("a"))?.origin).toBe("mine");
    expect(server.state.cards[0].origin).toBe("mine");
  });

  it("a card removed on another device does not come back as active", async () => {
    const db = (await getDb())!;
    await db.vocabCards.put(card("a", 100));
    const server = fakeServer({ ...empty, cards: [card("a", 200, { removedAt: 200 })] });
    await syncVocab(server.send);
    expect((await db.vocabCards.get("a"))?.removedAt).toBe(200);
  });

  it("reviews are uploaded once and never downloaded", async () => {
    const db = (await getDb())!;
    await db.vocabReviews.add({ uid: "review-1", itemId: "a", at: 1, rating: "good", mode: "type", correct: true });
    const server = fakeServer();
    await syncVocab(server.send);
    await db.vocabReviews.add({ uid: "review-2", itemId: "b", at: 2, rating: "again", mode: "choice", correct: false });
    await syncVocab(server.send);
    await syncVocab(server.send);
    expect(server.sent.map((p) => p.reviews.map((r) => r.uid))).toEqual([["review-1"], ["review-2"], []]);
    expect(server.state.reviews).toHaveLength(2);
  });

  it("does not download the account's review log", async () => {
    const db = (await getDb())!;
    const server = fakeServer({ ...empty, reviews: [{ uid: "review-9", itemId: "b", at: 2, rating: "again", mode: "choice", correct: false }] });
    await syncVocab(server.send);
    expect(await db.vocabReviews.count()).toBe(0);
  });

  it("a row too long for the account stays local and the rest still syncs", async () => {
    const db = (await getDb())!;
    await db.vocabCards.put(card("a", 100));
    await db.vocabCustom.put({ id: "mine:long", term: "clause", translation: "cláusula", example: "x".repeat(1200), updatedAt: 1, deletedAt: null });
    await db.contentReports.add({ uid: "report-1", itemId: "a", comment: "y".repeat(2500), at: 1 });
    const server = fakeServer();
    expect((await syncVocab(server.send)).ok).toBe(true);
    expect(server.sent[0].cards).toHaveLength(1);
    expect(server.sent[0].custom).toHaveLength(0);
    expect(server.sent[0].reports).toHaveLength(0);
    expect(await db.vocabCustom.get("mine:long")).toBeDefined();
  });

  it("keeps deleted custom words deleted", async () => {
    const db = (await getDb())!;
    await db.vocabCustom.put({ id: "mine:1", term: "gavel", translation: "mazo", updatedAt: 1, deletedAt: null });
    const server = fakeServer({ ...empty, custom: [{ id: "mine:1", term: "gavel", translation: "mazo", updatedAt: 5, deletedAt: 5 }] });
    await syncVocab(server.send);
    expect((await db.vocabCustom.get("mine:1"))?.deletedAt).toBe(5);
  });

  it("if send fails, nothing changes", async () => {
    const db = (await getDb())!;
    await db.vocabCards.put(card("a", 100));
    const r = await syncVocab(async () => {
      throw new Error("offline");
    });
    expect(r.ok).toBe(false);
    expect(await db.vocabCards.count()).toBe(1);
    expect((await db.vocabCards.get("a"))?.updatedAt).toBe(100);
  });

  it("a newer remote pref replaces the local one", async () => {
    const db = (await getDb())!;
    await db.prefs.put({ key: "practiceFilters", value: { verb: "get" }, updatedAt: 1 });
    const server = fakeServer({ ...empty, prefs: [{ key: "practiceFilters", value: { verb: "put" }, updatedAt: 9 }] });
    await syncVocab(server.send);
    expect((await db.prefs.get("practiceFilters"))?.value).toEqual({ verb: "put" });
  });

  it("a newer local pref is sent and kept", async () => {
    const db = (await getDb())!;
    await db.prefs.put({ key: "practiceFilters", value: { verb: "get" }, updatedAt: 9 });
    const server = fakeServer({ ...empty, prefs: [{ key: "practiceFilters", value: { verb: "put" }, updatedAt: 1 }] });
    await syncVocab(server.send);
    expect(server.sent[0].prefs?.[0].value).toEqual({ verb: "get" });
    expect((await db.prefs.get("practiceFilters"))?.value).toEqual({ verb: "get" });
    expect(server.state.prefs?.[0].value).toEqual({ verb: "get" });
  });

  it("a remote without prefs leaves local prefs alone", async () => {
    const db = (await getDb())!;
    await db.prefs.put({ key: "practiceFilters", value: { verb: "get" }, updatedAt: 9 });
    expect((await syncVocab(async () => ({ cards: [], custom: [], reports: [] }))).ok).toBe(true);
    expect((await db.prefs.get("practiceFilters"))?.value).toEqual({ verb: "get" });
  });
});
