import { describe, expect, it } from "vitest";
import { validateVocab } from "./validate";
import { getVocab, getVocabEntry } from "./load";

describe("vocabulary bank", () => {
  const report = validateVocab();
  const all = getVocab();
  const count = (pred: (e: (typeof all)[number]) => boolean) => all.filter(pred).length;

  it("every entry matches the schema, with unique ids and unique terms per category", () => {
    expect(report.errors).toEqual([]);
    expect(report.duplicateIds).toEqual([]);
    expect(report.duplicateTerms).toEqual([]);
  });

  it("has at least 480 entries", () => {
    expect(all.length).toBeGreaterThanOrEqual(480);
  });

  it("meets the minimum per category", () => {
    expect(count((e) => e.category === "legal")).toBeGreaterThanOrEqual(190);
    expect(count((e) => e.category === "legal" && ["ma", "contracts", "corporate"].includes(e.legalArea ?? ""))).toBeGreaterThanOrEqual(130);
    expect(count((e) => e.category === "phrasal-verb")).toBeGreaterThanOrEqual(85);
    expect(count((e) => e.category === "false-friend")).toBeGreaterThanOrEqual(55);
    expect(count((e) => e.category === "collocation")).toBeGreaterThanOrEqual(45);
    expect(count((e) => e.category === "idiom")).toBeGreaterThanOrEqual(35);
    expect(count((e) => e.category === "linking-formal")).toBeGreaterThanOrEqual(25);
    expect(count((e) => e.category === "general-c1")).toBeGreaterThanOrEqual(25);
  });

  it("leans towards C1-C2 (at least 60%)", () => {
    expect(count((e) => e.level === "C1" || e.level === "C2") / all.length).toBeGreaterThanOrEqual(0.6);
  });

  it("every confusable points to an existing entry", () => {
    const missing = all.flatMap((e) => (e.confusables ?? []).filter((c) => !getVocabEntry(c)).map((c) => `${e.id} -> ${c}`));
    expect(missing).toEqual([]);
  });
});
