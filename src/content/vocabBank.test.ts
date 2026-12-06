import { describe, expect, it } from "vitest";
import { ALLOWED_DUPLICATE_TERMS, validateVocab } from "./validate";
import { getVocab, getVocabEntry } from "./load";
import { phrasalParts, TOPICS } from "./schema/vocab";
import { resolveItems } from "@/vocab/items";
import { applicableModes } from "@/vocab/questions";

describe("vocabulary bank", () => {
  const report = validateVocab();
  const all = getVocab();
  const count = (pred: (e: (typeof all)[number]) => boolean) => all.filter(pred).length;

  it("every entry matches the schema, with unique ids and unique terms across the bank", () => {
    expect(report.errors).toEqual([]);
    expect(report.duplicateIds).toEqual([]);
    expect(report.duplicateTerms).toEqual([]);
    expect(ALLOWED_DUPLICATE_TERMS).toEqual(["exit"]);
    const seen = new Map<string, number>();
    for (const e of all) seen.set(e.term.toLowerCase(), (seen.get(e.term.toLowerCase()) ?? 0) + 1);
    expect([...seen].filter(([t, n]) => n > 1 && !ALLOWED_DUPLICATE_TERMS.includes(t))).toEqual([]);
  });

  it("has at least 1300 entries", () => {
    expect(all.length).toBeGreaterThanOrEqual(1300);
  });

  it("meets the minimum per category", () => {
    expect(count((e) => e.category === "legal")).toBeGreaterThanOrEqual(190);
    expect(count((e) => e.category === "legal" && ["ma", "contracts", "corporate"].includes(e.legalArea ?? ""))).toBeGreaterThanOrEqual(130);
    expect(count((e) => e.category === "phrasal-verb")).toBeGreaterThanOrEqual(180);
    expect(count((e) => e.category === "false-friend")).toBeGreaterThanOrEqual(90);
    expect(count((e) => e.category === "collocation")).toBeGreaterThanOrEqual(150);
    expect(count((e) => e.category === "idiom")).toBeGreaterThanOrEqual(90);
    expect(count((e) => e.category === "linking-formal")).toBeGreaterThanOrEqual(25);
    expect(count((e) => e.category === "general-c1")).toBeGreaterThanOrEqual(25);
    expect(count((e) => e.category === "confusable")).toBeGreaterThanOrEqual(60);
    expect(count((e) => e.category === "dependent-preposition")).toBeGreaterThanOrEqual(90);
    expect(count((e) => e.category === "word-formation")).toBeGreaterThanOrEqual(90);
  });

  it("leans towards C1-C2 (at least 75%)", () => {
    expect(count((e) => e.level === "C1" || e.level === "C2") / all.length).toBeGreaterThanOrEqual(0.75);
  });

  it("every confusable points to an existing entry", () => {
    const missing = all.flatMap((e) => (e.confusables ?? []).filter((c) => !getVocabEntry(c)).map((c) => `${e.id} -> ${c}`));
    expect(missing).toEqual([]);
  });

  it("every entry has 1-3 topics and legal entries include law", () => {
    const bad = all.filter((e) => !e.topics || e.topics.length < 1 || e.topics.length > 3 || (e.category === "legal" && !e.topics.includes("law")));
    expect(bad.map((e) => e.id)).toEqual([]);
  });

  it("every topic has at least 40 entries", () => {
    const short = TOPICS.filter((t) => count((e) => (e.topics ?? []).includes(t)) < 40);
    expect(short).toEqual([]);
  });

  it("the 18 core verbs have at least 6 phrasal verbs each", () => {
    const core = ["get", "put", "take", "come", "go", "bring", "set", "turn", "carry", "break", "look", "make", "give", "run", "hold", "keep", "fall", "pull"];
    const n = (v: string) => count((e) => e.category === "phrasal-verb" && phrasalParts(e.term).verb === v);
    expect(core.filter((v) => n(v) < 6).map((v) => `${v}: ${n(v)}`)).toEqual([]);
  });
  const modesOf = (category: string) => {
    const ids = all.filter((e) => e.category === category).map((e) => e.id);
    return [...resolveItems(ids, []).values()].map((it) => applicableModes(it));
  };

  it("at least 90% of dependent prepositions can be practised with the particle exercise", () => {
    const modes = modesOf("dependent-preposition");
    expect(modes.length).toBeGreaterThan(0);
    expect(modes.filter((m) => m.includes("particle")).length / modes.length).toBeGreaterThanOrEqual(0.9);
  });
  it("every word-formation entry can be practised with the form exercise", () => {
    const modes = modesOf("word-formation");
    expect(modes.length).toBeGreaterThan(0);
    expect(modes.filter((m) => !m.includes("form"))).toEqual([]);
  });
});
