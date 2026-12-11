import { describe, expect, it } from "vitest";
import type { Attempt } from "@/progress/attempts";
import { CLEAR_AFTER, pendingMistakes } from "./mistakes";

const a = (itemId: string, correct: number, total: number, at: number, type: Attempt["type"] = "r-mc-5"): Attempt => ({ itemId, type, level: "C1", correct, total, at });

describe("pendingMistakes", () => {
  it("lists an exercise with mistakes until it is answered perfectly twice in a row", () => {
    expect(CLEAR_AFTER).toBe(2);
    const base = [a("x", 3, 5, 1)];
    expect(pendingMistakes(base).map((m) => m.itemId)).toEqual(["x"]);
    expect(pendingMistakes([...base, a("x", 5, 5, 2)]).map((m) => m.itemId)).toEqual(["x"]);
    expect(pendingMistakes([...base, a("x", 5, 5, 2), a("x", 5, 5, 3)])).toEqual([]);
  });

  it("a new mistake starts the count again", () => {
    const list = [a("x", 3, 5, 1), a("x", 5, 5, 2), a("x", 4, 5, 3), a("x", 5, 5, 4)];
    expect(pendingMistakes(list)).toHaveLength(1);
  });

  it("ignores exercises that were never failed and sorts by the most recent mistake, with the number of misses", () => {
    const list = [a("ok", 5, 5, 1), a("old", 1, 5, 2), a("new", 2, 3, 5, "l-mc-1"), a("old", 0, 5, 3)];
    expect(pendingMistakes(list)).toEqual([
      { itemId: "new", type: "l-mc-1", misses: 1, lastMistakeAt: 5, lastScore: 2 / 3 },
      { itemId: "old", type: "r-mc-5", misses: 2, lastMistakeAt: 3, lastScore: 0 },
    ]);
  });
});
