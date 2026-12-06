import { describe, expect, it } from "vitest";
import type { VocabItem } from "./items";
import { buildQuestion, isCorrectTyped, maskTerm, modesFor } from "./questions";

const item = (over: Partial<VocabItem> = {}): VocabItem => ({
  id: "v-pv-put-off",
  term: "put off",
  category: "phrasal-verb",
  level: "B2",
  translation: "aplazar",
  definition: "To delay something.",
  examples: ["They put the signing off until May."],
  source: "bank",
  maxLevel: "use",
  ...over,
});

let seed = 1;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("maskTerm", () => {
  it("keeps the words between a separable phrasal verb in the answer", () => {
    expect(maskTerm("They put it off until May.", "put off")).toEqual({ masked: "They _____ until May.", answer: "put it off" });
  });

  it("returns the inflected form as the answer", () => {
    expect(maskTerm("Both warranties were breached.", "warranty")?.answer).toBe("warranties");
  });

  it("returns null when the term is not in the sentence", () => {
    expect(maskTerm("Nothing here.", "warranty")).toBeNull();
  });
});

describe("modesFor", () => {
  it("use without misuse or confusables falls back to recall modes", () => {
    const modes = modesFor("use", item({ misuse: undefined, confusables: undefined }));
    expect(modes).not.toContain("context");
    expect(modes).not.toContain("distinguish");
    expect(modes).toEqual(["type", "gap"]);
  });

  it("recognise offers the four recognition modes", () => {
    expect(modesFor("recognise", item())).toEqual(["flip-en", "flip-es", "choice", "match"]);
  });

  it("recall without examples only offers typing", () => {
    expect(modesFor("recall", item({ examples: [] }))).toEqual(["type"]);
  });
});

describe("buildQuestion", () => {
  it("choice with a tiny pool still gives four distinct options including the answer", () => {
    const pool = [item(), item({ id: "v-pv-call-off", term: "call off", translation: "cancelar" })];
    const q = buildQuestion(item(), "choice", pool, rng);
    if (q.mode !== "choice") throw new Error("wrong mode");
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options[q.answer]).toBe("put off");
  });

  it("match gives five pairs including the item", () => {
    const q = buildQuestion(item(), "match", [item()], rng);
    if (q.mode !== "match") throw new Error("wrong mode");
    expect(q.pairs).toHaveLength(5);
    expect(q.pairs.some((p) => p.term === "put off")).toBe(true);
  });

  it("context offers the correct sentence and the misuse", () => {
    const it2 = item({ misuse: { sentence: "Please put off the lights.", why: "Use switch off." } });
    const q = buildQuestion(it2, "context", [it2], rng);
    if (q.mode !== "context") throw new Error("wrong mode");
    expect(q.options).toContain("Please put off the lights.");
    expect(q.options[q.answer]).toBe("They put the signing off until May.");
  });
});

describe("isCorrectTyped", () => {
  it("ignores case, extra spaces and final punctuation", () => {
    expect(isCorrectTyped("  Put off. ", ["put off"])).toBe(true);
    expect(isCorrectTyped("put  off", ["put off"])).toBe(true);
    expect(isCorrectTyped("call off", ["put off"])).toBe(false);
  });
});
