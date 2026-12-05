import { afterEach, describe, expect, it, vi } from "vitest";
import { pickNext } from "./pick";
import type { ReadingItem } from "@/content/schema/reading";
import type { Attempt } from "@/progress/attempts";

const mk = (id: string, level: ReadingItem["level"] = "C1", reserved = false) =>
  ({ id, type: "r-short-mc", level, source: "bank", reserved, text: "t", options: ["a", "b", "c"], answer: 0, explanation: "e" }) as ReadingItem;
const att = (itemId: string, correct: number, at: number): Attempt => ({ itemId, type: "r-short-mc", level: "C1", correct, total: 1, at });

afterEach(() => vi.restoreAllMocks());

describe("pickNext", () => {
  it("nunca devuelve ítems reservados para simulacros", () => {
    for (let i = 0; i < 20; i++) {
      const r = pickNext([mk("a", "C1", true), mk("b")], [], {});
      expect(r.item?.id).toBe("b");
    }
    expect(pickNext([mk("a", "C1", true)], [], {})).toEqual({ item: null, cycled: false });
  });

  it("prioriza los ítems no vistos", () => {
    const r = pickNext([mk("a"), mk("b"), mk("c")], [att("a", 1, 1), att("c", 0, 2)], {});
    expect(r).toEqual({ item: expect.objectContaining({ id: "b" }), cycled: false });
  });

  it("respeta el nivel pedido", () => {
    const r = pickNext([mk("a", "B2"), mk("b", "C2")], [], { level: "C2" });
    expect(r.item?.id).toBe("b");
  });

  it("al agotar el banco marca cycled y prioriza el peor último resultado", () => {
    const items = [mk("a"), mk("b"), mk("c")];
    const attempts = [att("a", 1, 1), att("b", 1, 2), att("b", 0, 5), att("c", 1, 3)];
    expect(pickNext(items, attempts, {})).toEqual({ item: expect.objectContaining({ id: "b" }), cycled: true });
  });

  it("con el mismo resultado, prioriza el visto hace más tiempo", () => {
    const r = pickNext([mk("a"), mk("b")], [att("a", 1, 10), att("b", 1, 3)], {});
    expect(r.item?.id).toBe("b");
  });

  it("devuelve null si no hay ítems del nivel", () => {
    expect(pickNext([mk("a", "B1")], [], { level: "C2" })).toEqual({ item: null, cycled: false });
  });

  it("no repite excludeId salvo que sea el único", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(pickNext([mk("a"), mk("b")], [], { excludeId: "a" }).item?.id).toBe("b");
    expect(pickNext([mk("a")], [], { excludeId: "a" }).item?.id).toBe("a");
  });

  it("elige al azar entre candidatos empatados", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(pickNext([mk("a"), mk("b"), mk("c")], [], {}).item?.id).toBe("c");
  });
});
