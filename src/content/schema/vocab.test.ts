import { describe, expect, it } from "vitest";
import { phrasalParts, termRegex, vocabEntrySchema } from "./vocab";

const base = {
  id: "v-legal-warranty",
  term: "warranty",
  category: "legal",
  level: "C1",
  translation: "manifestación y garantía",
  definition: "A statement of fact in a contract that, if untrue, gives a claim for damages.",
  examples: ["The seller gave a warranty that the accounts were accurate."],
  legalArea: "ma",
  topics: ["law"],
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

describe("phrasalParts", () => {
  it("splits the verb from its particles", () => {
    expect(phrasalParts("come up with")).toEqual({ verb: "come", particles: ["up", "with"] });
    expect(phrasalParts("hold someone to account")).toEqual({ verb: "hold", particles: ["to"] });
    expect(phrasalParts("set aside")).toEqual({ verb: "set", particles: ["aside"] });
  });
});

describe("new categories and topics", () => {
  const pv = {
    id: "v-pv-test",
    term: "stem",
    category: "phrasal-verb",
    level: "C1",
    translation: "derivar",
    definition: "To come from.",
    examples: ["The problems stem from poor planning."],
    misuse: { sentence: "The flowers stem in spring.", why: "Wrong meaning." },
    topics: ["work-business"],
  };
  const issues = (x: unknown) => {
    const r = vocabEntrySchema.safeParse(x);
    return r.success ? [] : r.error.issues.map((i) => i.message);
  };

  it("phrasal verbs need a particle", () => {
    expect(issues(pv)).toContain("phrasal verbs need a particle");
  });

  it("legal entries need the law topic", () => {
    expect(issues({ ...base, topics: ["money"] })).toContain("legal entries need the law topic");
    expect(issues({ ...base, topics: ["law", "money"] })).toEqual([]);
  });

  it("word-formation entries need root, and only they may have it", () => {
    const wf = { ...pv, id: "v-wf-test", term: "indecisive", category: "word-formation", examples: ["He was too indecisive to lead."], misuse: { sentence: "The indecisive won.", why: "Adjective, not noun." } };
    expect(issues(wf)).toContain("word-formation entries need root");
    expect(issues({ ...wf, root: "decide" })).toEqual([]);
    expect(issues({ ...pv, term: "stem from", category: "collocation", root: "x" })).toContain("root is only for word-formation");
  });

  it("confusable entries need confusables", () => {
    expect(issues({ ...pv, term: "affect", category: "confusable", examples: ["It will affect you."], misuse: { sentence: "The affect was huge.", why: "Effect is the noun." } })).toContain(
      "confusable entries need confusables",
    );
  });

  it("dependent prepositions must end in a preposition", () => {
    expect(issues({ ...pv, term: "give up", category: "dependent-preposition", examples: ["Never give up."], misuse: { sentence: "Give up the salt.", why: "x" } })).toContain(
      "must end in a preposition",
    );
  });

  it("topics cannot be empty", () => {
    const ok = { ...pv, term: "stem from", misuse: { sentence: "Flowers stem from the soil.", why: "Wrong meaning." } };
    expect(issues({ ...ok, topics: ["work-business"] })).toEqual([]);
    expect(issues({ ...ok, topics: [] }).length).toBeGreaterThan(0);
  });
});
