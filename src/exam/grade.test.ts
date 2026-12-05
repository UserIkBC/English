import { describe, expect, it } from "vitest";
import { grade, isComplete, normalizeOpenAnswer } from "./grade";
import { readingItemSchema, type ReadingItem } from "@/content/schema/reading";
import { valid } from "@/test/readingFixtures";

const item = (k: keyof typeof valid): ReadingItem => readingItemSchema.parse(valid[k]);

describe("normalizeOpenAnswer", () => {
  it("normaliza apóstrofos tipográficos, mayúsculas, espacios y puntuación final", () => {
    expect(normalizeOpenAnswer("  Don’t. ")).toBe("don't");
    expect(normalizeOpenAnswer("WHICH")).toBe("which");
    expect(normalizeOpenAnswer("in  spite")).toBe("in spite");
    expect(normalizeOpenAnswer("‘that’!")).toBe("'that'");
  });
});

describe("grade", () => {
  it("acepta cualquier respuesta aceptada en huecos abiertos, ignorando formato", () => {
    const r = grade(item("r-open-gap-5"), ["That ", "", "", "", ""]);
    expect(r.perPart[0]).toBe(true);
    expect(r.total).toBe(5);
  });

  it("corrige párrafos que faltan parte a parte", () => {
    expect(grade(item("r-missing-para"), [2, 0, 5, 3, 1])).toEqual({
      correct: 3,
      total: 5,
      perPart: [true, true, true, false, false],
    });
  });

  it("corrige una pregunta única", () => {
    expect(grade(item("r-short-mc"), 1)).toEqual({ correct: 1, total: 1, perPart: [true] });
    expect(grade(item("r-gap-mc-1"), 0)).toEqual({ correct: 0, total: 1, perPart: [false] });
  });

  it("corrige huecos con opciones, preguntas y emparejamiento", () => {
    expect(grade(item("r-gap-mc-5"), [0, 0, 1, 0, 0]).correct).toBe(4);
    expect(grade(item("r-mc-2"), [0, 1]).correct).toBe(2);
    expect(grade(item("r-multi-match"), [0, 1, 2, 3, 0]).correct).toBe(5);
  });

  it("cuenta como fallo una parte sin responder", () => {
    expect(grade(item("r-mc-5"), [0, null, 0, 0, 0]).perPart).toEqual([true, false, true, true, true]);
  });
});

describe("isComplete", () => {
  it("lista las preguntas sin responder, empezando en 1", () => {
    expect(isComplete(item("r-mc-5"), [0, null, 2, null, 1])).toEqual({ complete: false, missing: [2, 4] });
  });

  it("trata como vacío un hueco abierto con solo espacios", () => {
    expect(isComplete(item("r-open-gap-5"), ["a", " ", "c", "d", "e"]).missing).toEqual([2]);
  });

  it("da completo cuando todo está respondido", () => {
    expect(isComplete(item("r-short-mc"), 0)).toEqual({ complete: true, missing: [] });
    expect(isComplete(item("r-short-mc"), null)).toEqual({ complete: false, missing: [1] });
  });
});
