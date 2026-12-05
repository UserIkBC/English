import { describe, expect, it } from "vitest";
import { readingItemSchema, READING_TYPES } from "./reading";
import { valid, FIVE_GAPS as five } from "@/test/readingFixtures";

const ok = (x: unknown) => readingItemSchema.safeParse(x).success;

describe("readingItemSchema", () => {
  it("define los 9 tipos en el orden del examen", () => {
    expect(READING_TYPES.map((t) => t.id)).toEqual([
      "r-short-mc", "r-gap-mc-1", "r-gap-mc-5", "r-open-gap-5", "r-mc-5",
      "r-mc-2", "r-missing-para", "r-missing-sentence", "r-multi-match",
    ]);
  });

  it.each(Object.entries(valid))("acepta un ítem válido de %s", (_, item) => {
    expect(ok(item)).toBe(true);
  });

  it("rechaza r-short-mc con 4 opciones", () => {
    expect(ok({ ...valid["r-short-mc"], options: ["a", "b", "c", "d"] })).toBe(false);
  });

  it("rechaza r-gap-mc-5 con 4 huecos", () => {
    expect(ok({ ...valid["r-gap-mc-5"], gaps: valid["r-gap-mc-5"].gaps.slice(0, 4) })).toBe(false);
  });

  it("rechaza r-gap-mc-5 con {{3}} repetido en el texto", () => {
    expect(ok({ ...valid["r-gap-mc-5"], text: five + " {{3}}" })).toBe(false);
  });

  it("rechaza r-missing-para con 5 opciones", () => {
    expect(ok({ ...valid["r-missing-para"], options: ["a", "b", "c", "d", "e"] })).toBe(false);
  });

  it("rechaza r-missing-para con respuestas repetidas", () => {
    expect(ok({ ...valid["r-missing-para"], answers: [0, 0, 1, 2, 3] })).toBe(false);
  });

  it("rechaza answer fuera de rango", () => {
    expect(ok({ ...valid["r-short-mc"], answer: 3 })).toBe(false);
    expect(ok({ ...valid["r-multi-match"], prompts: [...valid["r-multi-match"].prompts.slice(0, 4), { text: "p", answer: 4, explanation: "e" }] })).toBe(false);
  });

  it("rechaza level A2", () => {
    expect(ok({ ...valid["r-short-mc"], level: "A2" })).toBe(false);
  });

  it("rechaza un id con mayúsculas o espacios", () => {
    expect(ok({ ...valid["r-short-mc"], id: "Mal id" })).toBe(false);
  });

  it("rechaza r-gap-mc-1 sin marcador de hueco", () => {
    expect(ok({ ...valid["r-gap-mc-1"], sentence: "No gap here." })).toBe(false);
  });
});
