import { describe, expect, it } from "vitest";
import { cleanFeedback, countWords, findQuote, writingFeedbackSchema } from "./feedback";

type RawError = { quote: string; correction: string; explanation: string; kind: "grammar" };
const raw = (over: { scale?: number; errors?: RawError[] } = {}) =>
  writingFeedbackSchema.parse({
    overall: { scale: over.scale ?? 170 },
    criteria: {
      content: { score: 4, comment: "Bien" },
      communicativeAchievement: { score: 3, comment: "Bien" },
      organisation: { score: 3, comment: "Bien" },
      language: { score: 4, comment: "Bien" },
    },
    errors: over.errors ?? [],
    strengths: ["Buen vocabulario"],
    nextLevel: ["Usa más conectores", "Varía las estructuras"],
  });

describe("countWords", () => {
  it("counts words, not punctuation", () => expect(countWords("Dear Sam, I'm fine — thanks!  ")).toBe(5));
  it("is zero for empty text", () => expect(countWords("  \n ")).toBe(0));
});

describe("findQuote", () => {
  it("quotes match after normalising quotes and spaces", () => {
    expect(findQuote("I don’t  agree.", "I don't agree")).toEqual({ start: 0, end: 14 });
  });
  it("returns positions in the original text", () => {
    const t = "Hello.\nIt depends of the weather.";
    const r = findQuote(t, "depends of");
    expect(r && t.slice(r.start, r.end)).toBe("depends of");
  });
  it("returns null when the quote is missing or empty", () => {
    expect(findQuote("abc", "xyz")).toBeNull();
    expect(findQuote("abc", "  ")).toBeNull();
  });
});

describe("cleanFeedback", () => {
  const text = "It depends of the weather. I am agree with you.";
  it("drops errors whose quote is not in the text", () => {
    const fb = cleanFeedback(
      text,
      raw({
        errors: [
          { quote: "depends of", correction: "depends on", explanation: "x", kind: "grammar" },
          { quote: "made up words", correction: "y", explanation: "x", kind: "grammar" },
        ],
      }),
    );
    expect(fb.errors.map((e) => e.quote)).toEqual(["depends of"]);
  });
  it("cefr comes from the scale, not the model", () => {
    expect(cleanFeedback(text, raw({ scale: 185 })).overall).toEqual({ scale: 185, cefr: "C1" });
    expect(cleanFeedback(text, raw({ scale: 150 })).overall.cefr).toBe("B1");
  });
  it("the schema refuses scales outside 82-210", () => {
    expect(() => raw({ scale: 300 })).toThrow();
  });
});
