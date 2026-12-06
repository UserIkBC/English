import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { getDeck } from "./deck";
import { getPref, setPref } from "./prefs";

afterEach(async () => {
  await resetDb();
  await Dexie.delete("english");
});

describe("prefs", () => {
  it("setPref then getPref returns the value", async () => {
    await setPref("practiceFilters", { verb: "get" }, 5);
    expect(await getPref<{ verb: string }>("practiceFilters")).toEqual({ verb: "get" });
    expect(await getPref("missing")).toBeUndefined();
  });

  it("a database created at v4 opens at v5 with its cards intact", async () => {
    const old = new Dexie("english");
    old.version(4).stores({
      attempts: "++id, &uid, itemId, type, at",
      mocks: "++id, &uid, kind, at",
      vocabCards: "&itemId, card.due, removedAt",
      vocabReviews: "&uid, itemId, at",
      vocabCustom: "&id",
      contentReports: "&uid",
    });
    await old.open();
    await old.table("vocabCards").put({ itemId: "v-a", origin: "bank", addedAt: 1, removedAt: null, card: { due: 1 }, progress: { level: "recognise", streak: 0, lastCorrectAt: null }, updatedAt: 1 });
    old.close();

    expect((await getDeck()).map((c) => c.itemId)).toEqual(["v-a"]);
    await setPref("k", 1, 2);
    expect(await getPref("k")).toBe(1);
  });
});
