import { describe, expect, it } from "vitest";
import { termRegex, vocabEntrySchema } from "./vocab";

const base = {
  id: "v-legal-warranty",
  term: "warranty",
  category: "legal",
  level: "C1",
  translation: "manifestación y garantía",
  definition: "A statement of fact in a contract that, if untrue, gives a claim for damages.",
  examples: ["The seller gave a warranty that the accounts were accurate."],
  legalArea: "ma",
  spanishLaw: "Manifestaciones y garantías (arts. 1484 y ss. CC como referencia).",
  misuse: { sentence: "I bought a warranty of bread at the shop.", why: "A warranty is a contractual promise, not a quantity of something." },
};

describe("termRegex", () => {
  it("matches a separable phrasal verb with the object in the middle", () => {
    expect(termRegex("put off").test("They put it off until May.")).toBe(true);
    expect(termRegex("put off").test("She keeps putting off the call.")).toBe(true);
  });

  it("matches plurals of words ending in -y", () => {
    expect(termRegex("warranty").test("The warranties were heavily negotiated.")).toBe(true);
  });

  it("does not match a different phrase", () => {
    expect(termRegex("in lieu of").test("He was paid in the place of notice.")).toBe(false);
  });

  it("does not match inside a longer word at the start", () => {
    expect(termRegex("act").test("It was an exact copy.")).toBe(false);
  });

  it("matches irregular past forms of common verbs", () => {
    expect(termRegex("hold someone to account").test("Shareholders held the board to account.")).toBe(true);
    expect(termRegex("fall through").test("The deal fell through.")).toBe(true);
    expect(termRegex("pay off").test("They paid off the mortgage.")).toBe(true);
    expect(termRegex("write off").test("The loan was written off.")).toBe(true);
    expect(termRegex("have a lot on one's plate").test("She has a lot on her plate.")).toBe(true);
  });

  it("lets an article in a collocation stand for any determiner", () => {
    expect(termRegex("breach a contract").test("The supplier breached the contract.")).toBe(true);
    expect(termRegex("honour a commitment").test("The bank honoured its commitment.")).toBe(true);
  });

  it("treats someone/something as a slot for any word", () => {
    expect(termRegex("hold someone to account").test("Shareholders must hold the board to account.")).toBe(true);
  });
});

describe("vocabEntrySchema", () => {
  it("accepts a complete legal entry", () => {
    expect(vocabEntrySchema.safeParse(base).success).toBe(true);
  });

  it("rejects a legal entry without spanishLaw", () => {
    const rest: Record<string, unknown> = { ...base };
    delete rest.spanishLaw;
    expect(vocabEntrySchema.safeParse(rest).success).toBe(false);
  });

  it("rejects a legal entry without legalArea", () => {
    const rest: Record<string, unknown> = { ...base };
    delete rest.legalArea;
    expect(vocabEntrySchema.safeParse(rest).success).toBe(false);
  });

  it("rejects an example that does not contain the term", () => {
    expect(vocabEntrySchema.safeParse({ ...base, examples: ["The seller promised the accounts were accurate."] }).success).toBe(false);
  });

  it("rejects a misuse sentence that does not contain the term", () => {
    expect(vocabEntrySchema.safeParse({ ...base, misuse: { sentence: "I bought some bread.", why: "x" } }).success).toBe(false);
  });

  it("requires misuse", () => {
    const rest: Record<string, unknown> = { ...base };
    delete rest.misuse;
    expect(vocabEntrySchema.safeParse(rest).success).toBe(false);
  });
});
