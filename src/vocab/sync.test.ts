import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import type { DeckCard } from "./deck";
import { newCardState } from "./srs";
import { syncVocab, type VocabPayload } from "./sync";

afterEach(async () => {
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
    return structuredClone(state);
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

  it("reviews are not duplicated after two syncs", async () => {
    const db = (await getDb())!;
    await db.vocabReviews.add({ uid: "r1", itemId: "a", at: 1, rating: "good", mode: "type", correct: true });
    const server = fakeServer({ ...empty, reviews: [{ uid: "r2", itemId: "b", at: 2, rating: "again", mode: "choice", correct: false }] });
    await syncVocab(server.send);
    await syncVocab(server.send);
    expect(await db.vocabReviews.count()).toBe(2);
    expect(server.state.reviews).toHaveLength(2);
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
});
