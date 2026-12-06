import { describe, expect, it } from "vitest";
import { readingMinutes, segmentStory, storySchema, wordCount } from "./story";

const para = "She had always meant to give up smoking, but somehow she never got round to it. In the end, it was the cat that made her quit.";
const filler = Array.from({ length: 1500 }, () => "word").join(" ");

const expr = (text: string) => ({ text, type: "phrasal verb" as const, definition: "d", translation: "t", example: "e" });

const valid = {
  id: "s-test",
  title: "Test",
  level: "C1",
  theme: "Tema",
  summary: "Resumen",
  cover: { scene: "lighthouse" },
  paragraphs: [para, filler],
  expressions: [expr("give up"), expr("got round to"), ...Array.from({ length: 8 }, () => expr("word"))].map((e, i) =>
    i < 2 ? e : { ...e, text: "word", definition: `d${i}` },
  ),
  questions: [0, 1, 2].map(() => ({ prompt: "p", options: ["a", "b", "c"], answer: 0, explanation: "x" })),
  reflection: "¿Qué harías tú?",
};

describe("esquema de historias", () => {
  it("acepta una historia válida", () => {
    const r = storySchema.safeParse(valid);
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });

  it("rechaza una expresión clave que no aparece en el texto", () => {
    const bad = { ...valid, expressions: [...valid.expressions.slice(1), expr("break down")] };
    const r = storySchema.safeParse(bad);
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("break down");
  });

  it("exige entre 10 y 20 expresiones y al menos 1.500 palabras", () => {
    expect(storySchema.safeParse({ ...valid, expressions: valid.expressions.slice(0, 9) }).success).toBe(false);
    expect(storySchema.safeParse({ ...valid, paragraphs: [para] }).success).toBe(false);
  });

  it("cuenta palabras y estima minutos a 200 palabras por minuto", () => {
    expect(wordCount(["one two  three", "four"])).toBe(4);
    expect(readingMinutes(["w ".repeat(2000)])).toBe(10);
  });
});

describe("segmentStory", () => {
  it("marca la primera aparición de cada expresión, sin distinguir mayúsculas, y deja el resto como texto", () => {
    const segs = segmentStory(["Give up now. Never give up.", "He got round to it."], [expr("give up"), expr("got round to")]);
    expect(segs[0]).toEqual([{ text: "Give up", expr: 0 }, { text: " now. Never give up." }]);
    expect(segs[1]).toEqual([{ text: "He " }, { text: "got round to", expr: 1 }, { text: " it." }]);
  });

  it("solo marca palabras completas", () => {
    const segs = segmentStory(["The bargain was a gain."], [expr("gain")]);
    expect(segs[0]).toEqual([{ text: "The bargain was a " }, { text: "gain", expr: 0 }, { text: "." }]);
  });
});
