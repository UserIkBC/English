import { describe, expect, it } from "vitest";
import { READING_TYPES } from "./schema/reading";
import { validateBank } from "./validate";
import { getReadingItems, getLegalPractice } from "./load";

describe("banco de Reading", () => {
  const report = validateBank("reading");

  it("existe un archivo por cada tipo", () => {
    expect(report.files.map((f) => f.type).sort()).toEqual(READING_TYPES.map((t) => t.id).sort());
  });

  it("todos los ítems cumplen el esquema", () => {
    expect(report.errors).toEqual([]);
  });

  it("los id son únicos en todo el banco", () => {
    expect(report.duplicateIds).toEqual([]);
  });

  it("cada archivo solo contiene ítems de su tipo", () => {
    expect(report.wrongType).toEqual([]);
  });

  it("tanda 1: al menos 15 ítems por tipo y todos los niveles B1-C2", () => {
    for (const f of report.files) {
      expect(f.count, f.type).toBeGreaterThanOrEqual(15);
      for (const lv of ["B1", "B2", "C1", "C2"] as const) {
        expect(f.levels[lv] ?? 0, `${f.type} ${lv}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("cada tipo guarda al menos 2 ítems reservados para simulacros", () => {
    for (const t of READING_TYPES) {
      const items = getReadingItems(t.id);
      expect(items.filter((i) => i.reserved).length, t.id).toBeGreaterThanOrEqual(2);
      expect(items.filter((i) => !i.reserved).length, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it("getReadingItems devuelve los ítems del tipo pedido", () => {
    const items = getReadingItems("r-mc-5");
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.every((i) => i.type === "r-mc-5")).toBe(true);
    const legal = getLegalPractice().filter((i) => i.type.startsWith("r-")).length;
    expect(getReadingItems().length + legal).toBe(report.files.reduce((n, f) => n + f.count, 0));
  });
});
