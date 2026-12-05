import { describe, expect, it } from "vitest";
import { READING_TYPES } from "./schema/reading";
import { validateBank } from "./validate";
import { getReadingItems } from "./load";

describe("banco de Reading", () => {
  const report = validateBank();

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

  it("hay al menos 3 ítems por tipo y uno de nivel C1", () => {
    for (const f of report.files) {
      expect(f.count, f.type).toBeGreaterThanOrEqual(3);
      expect(f.levels.C1 ?? 0, f.type).toBeGreaterThanOrEqual(1);
    }
  });

  it("getReadingItems devuelve los ítems del tipo pedido", () => {
    const items = getReadingItems("r-mc-5");
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.every((i) => i.type === "r-mc-5")).toBe(true);
    expect(getReadingItems().length).toBe(report.files.reduce((n, f) => n + f.count, 0));
  });
});
