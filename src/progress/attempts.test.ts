import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { getAttempts, recordAttempt, statsByType, storageAvailable, _resetDbForTests, type Attempt } from "./attempts";

const a = (over: Partial<Attempt> = {}): Omit<Attempt, "id"> => ({
  itemId: "x",
  type: "r-mc-5",
  level: "C1",
  correct: 3,
  total: 5,
  at: 1,
  ...over,
});

afterEach(async () => {
  await _resetDbForTests();
});

describe("intentos", () => {
  it("guarda y lee intentos", async () => {
    expect(await recordAttempt(a())).toBe(true);
    expect(await recordAttempt(a({ itemId: "y", at: 2 }))).toBe(true);
    const all = await getAttempts();
    expect(all.map((x) => x.itemId)).toEqual(["x", "y"]);
    expect(await storageAvailable()).toBe(true);
  });

  it("statsByType calcula items y acierto, y null sin intentos", () => {
    const s = statsByType([
      { ...a(), correct: 3, total: 5 },
      { ...a({ itemId: "y" }), correct: 4, total: 5 },
      { ...a({ itemId: "y" }), correct: 5, total: 5 },
    ]);
    expect(s["r-mc-5"]).toEqual({ items: 2, accuracy: 80 });
    expect(s["r-short-mc"]).toEqual({ items: 0, accuracy: null });
  });

  it("sin IndexedDB no lanza: recordAttempt da false y getAttempts []", async () => {
    const saved = globalThis.indexedDB;
    // @ts-expect-error simulamos navegación privada sin almacenamiento
    delete globalThis.indexedDB;
    await _resetDbForTests();
    try {
      expect(await storageAvailable()).toBe(false);
      expect(await recordAttempt(a())).toBe(false);
      expect(await getAttempts()).toEqual([]);
    } finally {
      globalThis.indexedDB = saved;
    }
  });
});
