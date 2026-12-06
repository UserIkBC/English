import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getAttempts } from "@/progress/attempts";
import { resetDb } from "@/progress/db";
import { getMocks } from "@/progress/mocks";
import { addToDeck, countDue, getDeck, getDue, recordReview, removeFromDeck } from "./deck";

const NOW = Date.UTC(2026, 11, 6, 10);

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

describe("deck", () => {
  it("addToDeck is idempotent", async () => {
    await addToDeck("v-legal-warranty", "bank", NOW);
    await addToDeck("v-legal-warranty", "bank", NOW + 1);
    expect(await getDeck()).toHaveLength(1);
  });

  it("removing and re-adding keeps the card's history", async () => {
    await addToDeck("v-legal-warranty", "bank", NOW);
    await recordReview("v-legal-warranty", "good", "recognise", true, "use", NOW);
    await removeFromDeck("v-legal-warranty", NOW + 1);
    expect(await getDeck()).toHaveLength(0);
    await addToDeck("v-legal-warranty", "bank", NOW + 2);
    const [card] = await getDeck();
    expect(card.card.reps).toBe(1);
    expect(card.removedAt).toBeNull();
  });

  it("getDue respects the limit and the filter", async () => {
    for (const id of ["a", "b", "c", "d"]) await addToDeck(id, "bank", NOW);
    expect(await getDue(NOW + 1, undefined, 2)).toHaveLength(2);
    const filtered = await getDue(NOW + 1, (id) => id === "c");
    expect(filtered.map((c) => c.itemId)).toEqual(["c"]);
    expect(await countDue(NOW + 1)).toBe(4);
  });

  it("recordReview moves the due date and stores the review", async () => {
    await addToDeck("x", "bank", NOW);
    const c = await recordReview("x", "good", "recognise", true, "use", NOW);
    expect(c.card.due).toBeGreaterThan(NOW);
    expect(await countDue(NOW + 1)).toBe(0);
  });

  it("opening v4 keeps attempts and mocks from a v3 database", async () => {
    const old = new Dexie("english");
    old.version(3).stores({ attempts: "++id, &uid, itemId, type, at", mocks: "++id, &uid, kind, at" });
    await old.open();
    await old.table("attempts").add({ uid: "u1", itemId: "r1", type: "r-mc-5", level: "C1", correct: 3, total: 5, at: 1 });
    await old.table("mocks").add({ uid: "m1", kind: "reading", score: 180, cefr: "C1", correct: 20, total: 30, durationMs: 1, at: 2 });
    old.close();

    expect(await getAttempts()).toHaveLength(1);
    expect(await getMocks()).toHaveLength(1);
    await addToDeck("x", "bank", NOW);
    expect(await getDeck()).toHaveLength(1);
  });
});
