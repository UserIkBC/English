import { describe, expect, it } from "vitest";
import { validateStories } from "./validate";
import { getStories, getStory } from "./load";

describe("banco de historias", () => {
  const report = validateStories();

  it("todas cumplen el esquema y los id son únicos", () => {
    expect(report.errors).toEqual([]);
    expect(report.duplicateIds).toEqual([]);
  });

  it("hay al menos 30 historias, de B2 a C2, con portadas variadas", () => {
    expect(report.count).toBeGreaterThanOrEqual(30);
    for (const lv of ["B2", "C1", "C2"] as const) expect(report.levels[lv] ?? 0, lv).toBeGreaterThanOrEqual(3);
    expect(Object.keys(report.scenes).length).toBeGreaterThanOrEqual(10);
  });

  it("el cargador las devuelve todas con sus minutos de lectura", () => {
    const all = getStories();
    expect(all).toHaveLength(report.count);
    expect(getStory(all[0].id)?.minutes).toBeGreaterThanOrEqual(7);
    expect(getStory("no-existe")).toBeUndefined();
  });
});
