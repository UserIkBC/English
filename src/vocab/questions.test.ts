import { describe, expect, it } from "vitest";
import type { VocabItem } from "./items";
import { PARTICLES, PREPOSITIONS } from "@/content/schema/vocab";
import { applicableModes, BLANK, buildQuestion, isCorrectTyped, locateParticle, maskTerm, modesFor } from "./questions";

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
    expect(modes).toEqual(["type", "gap", "particle"]);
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

const pv = (term: string, examples: string[]) => item({ id: "v-pv-x", term, examples });
const dp = (term: string, examples: string[]) => item({ id: "v-dp-x", term, category: "dependent-preposition", examples });
const wf = (term: string, root: string, examples: string[]) => item({ id: "v-wf-x", term, category: "word-formation", root, examples });

describe("locateParticle", () => {
  it("blanks the last particle of a phrasal verb", () => {
    expect(locateParticle("Please get on with it.", pv("get on with", []))).toEqual({ masked: "Please get on _____ it.", answer: "with" });
  });

  it("blanks the preposition of a dependent preposition", () => {
    expect(locateParticle("He relies heavily on her.", dp("rely on", []))?.answer).toBe("on");
  });

  it("returns null when the particle is only part of a longer word", () => {
    const it2 = pv("set up", ["They set upwards of ten traps."]);
    expect(locateParticle(it2.examples[0], it2)).toBeNull();
    expect(applicableModes(it2)).not.toContain("particle");
  });
});

describe("particle and form questions", () => {
  it("particle offers four unique options from the particle list", () => {
    const q = buildQuestion(pv("get on with", ["Please get on with it."]), "particle", [], rng);
    if (q.mode !== "particle") throw new Error(q.mode);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options[q.answer]).toBe("with");
    expect(q.masked).toContain(BLANK);
    expect(q.options.every((o) => (PARTICLES as readonly string[]).includes(o))).toBe(true);
  });

  it("dependent prepositions draw distractors from the preposition list", () => {
    const q = buildQuestion(dp("rely on", ["He relies heavily on her."]), "particle", [], rng);
    if (q.mode !== "particle") throw new Error(q.mode);
    expect(q.options.every((o) => (PREPOSITIONS as readonly string[]).includes(o))).toBe(true);
    expect(q.options[q.answer]).toBe("on");
  });

  it("form shows the root in capitals after the gap", () => {
    const q = buildQuestion(wf("indecisive", "decide", ["He was too indecisive to lead the team."]), "form", [], rng);
    if (q.mode !== "form") throw new Error(q.mode);
    expect(q.masked).toContain(`${BLANK} (DECIDE)`);
    expect(q.accepted).toContain("indecisive");
  });

  it("particle never offers another particle that makes a bank phrasal verb with the same verb", () => {
    for (let i = 0; i < 40; i++) {
      const q = buildQuestion(pv("take up", ["She took up the offer."]), "particle", [], rng);
      if (q.mode !== "particle") throw new Error(q.mode);
      const wrong = q.options.filter((_, j) => j !== q.answer);
      for (const p of ["back", "in", "down", "apart", "after", "off", "over", "on"]) expect(wrong).not.toContain(p);
    }
  });

  it("form accepts only the form the sentence needs, not the bare term", () => {
    const q = buildQuestion(wf("lengthen", "long", ["They lengthened the contract."]), "form", [], rng);
    if (q.mode !== "form") throw new Error(q.mode);
    expect(isCorrectTyped("lengthened", q.accepted)).toBe(true);
    expect(isCorrectTyped("lengthen", q.accepted)).toBe(false);
  });

  it("gap, particle and form use the first example that works", () => {
    const g = buildQuestion(pv("put off", ["Nothing to see here.", "They put it off."]), "gap", [], rng);
    expect(g.mode === "gap" && g.accepted[0]).toBe("put it off");
    const p = buildQuestion(pv("put off", ["Nothing to see here.", "They put it off."]), "particle", [], rng);
    expect(p.mode === "particle" && p.masked).toBe("They put it _____.");
    const f2 = buildQuestion(wf("indecisive", "decide", ["Nothing here.", "She is indecisive."]), "form", [], rng);
    expect(f2.mode === "form" && f2.masked).toBe("She is _____ (DECIDE).");
  });

  it("recall offers particle for phrasal verbs and form instead of gap for word formation", () => {
    expect(modesFor("recall", pv("put off", ["They put it off."]))).toEqual(["type", "gap", "particle"]);
    expect(modesFor("recall", wf("indecisive", "decide", ["She is indecisive."]))).toEqual(["type", "form"]);
    expect(modesFor("recall", item({ examples: ["Nothing to see here."] }))).toEqual(["type"]);
  });
});
