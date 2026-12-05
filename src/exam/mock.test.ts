import { describe, expect, it } from "vitest";
import type { ReadingItem } from "@/content/schema/reading";
import { MOCK_SEQUENCE, cefrFor, estimateScore, nextLevel, pickMockItem } from "./mock";

const item = (id: string, level: ReadingItem["level"], reserved = false) =>
  ({ id, type: "r-short-mc", level, source: "bank", reserved, text: "t", options: ["a", "b", "c"], answer: 0, explanation: "e" }) as ReadingItem;

describe("simulacro de Reading", () => {
  it("la secuencia incluye los 9 tipos de tarea", () => {
    expect(new Set(MOCK_SEQUENCE).size).toBe(9);
  });

  it("sube de nivel con 75 % o más, baja con 40 % o menos y si no se queda", () => {
    expect(nextLevel("B2", 1)).toBe("C1");
    expect(nextLevel("B2", 0.75)).toBe("C1");
    expect(nextLevel("B2", 0.6)).toBe("B2");
    expect(nextLevel("B2", 0.4)).toBe("B1");
    expect(nextLevel("C2", 1)).toBe("C2");
    expect(nextLevel("B1", 0)).toBe("B1");
  });

  it("elige primero un reservado no visto del nivel pedido", () => {
    const items = [item("a", "C1"), item("b", "C1", true), item("c", "B2", true)];
    expect(pickMockItem(items, "r-short-mc", "C1", new Set(), new Set())?.id).toBe("b");
  });

  it("después un no visto del nivel, y nunca repite uno usado en el simulacro", () => {
    const items = [item("a", "C1"), item("b", "C1", true), item("c", "C1")];
    const pick = pickMockItem(items, "r-short-mc", "C1", new Set(["a"]), new Set(["b"]));
    expect(pick?.id).toBe("c");
  });

  it("si no queda nada del nivel, usa el nivel más cercano", () => {
    const items = [item("a", "B1"), item("b", "C1")];
    expect(pickMockItem(items, "r-short-mc", "C2", new Set(), new Set())?.id).toBe("b");
    expect(pickMockItem(items, "r-short-mc", "B2", new Set(), new Set(["b"]))?.id).toBe("a");
    expect(pickMockItem(items, "r-short-mc", "B2", new Set(), new Set(["a", "b"]))).toBeNull();
  });

  it("la nota refleja nivel y aciertos y va de 82 a 210", () => {
    const at = (level: ReadingItem["level"], correct: number, total = 5) => [{ level, correct, total }];
    expect(estimateScore(at("C2", 5))).toBe(210);
    expect(estimateScore(at("C1", 3))).toBe(190);
    expect(estimateScore(at("C1", 2))).toBe(182);
    expect(estimateScore(at("B2", 3))).toBe(170);
    expect(estimateScore(at("B1", 0))).toBe(126);
    expect(estimateScore([])).toBe(82);
    expect(estimateScore([...at("C1", 5, 5), ...at("C2", 0, 5)])).toBe(Math.round((206 + 181) / 2));
  });

  it("traduce la nota a nivel del MCER según la escala de Cambridge", () => {
    expect(cefrFor(210)).toBe("C2");
    expect(cefrFor(200)).toBe("C2");
    expect(cefrFor(199)).toBe("C1");
    expect(cefrFor(180)).toBe("C1");
    expect(cefrFor(179)).toBe("B2");
    expect(cefrFor(160)).toBe("B2");
    expect(cefrFor(140)).toBe("B1");
    expect(cefrFor(120)).toBe("A2");
    expect(cefrFor(100)).toBe("A1");
    expect(cefrFor(99)).toBe("Por debajo de A1");
  });
});

describe("reloj del simulacro", () => {
  it("muestra minutos y segundos y no baja de cero", async () => {
    const { formatClock } = await import("./mock");
    expect(formatClock(40 * 60 * 1000)).toBe("40:00");
    expect(formatClock(61_500)).toBe("1:02");
    expect(formatClock(-5)).toBe("0:00");
  });
});
