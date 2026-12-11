import { describe, expect, it } from "vitest";
import { vocabEntrySchema } from "@/content/schema/vocab";
import { examPhrases, phraseGroups, phrasesUsed } from "./examPhrases";

describe("useful exam phrases", () => {
  it("there are at least 60, for the email, the essay and Speaking, each with what it is for", () => {
    const all = examPhrases();
    expect(all.length).toBeGreaterThanOrEqual(60);
    for (const s of ["email", "essay", "speaking"] as const) expect(all.filter((p) => p.section === s).length, s).toBeGreaterThanOrEqual(15);
    for (const p of all) expect(p.use, p.id).toBeTruthy();
  });

  it("an exam phrase must say its section and use", () => {
    const base = examPhrases()[0];
    const noSection = { ...base, section: undefined };
    expect(vocabEntrySchema.safeParse(noSection).success).toBe(false);
  });

  it("groups phrases by section and use, keeping the file order", () => {
    const g = phraseGroups();
    expect(g.map((x) => x.section)).toEqual(["email", "essay", "speaking"]);
    expect(g[0].uses[0].phrases.length).toBeGreaterThan(0);
  });

  it("finds the phrases used in a text", () => {
    const text = "Dear Ms Smith, I am writing to complain about the service. On the other hand, the staff were friendly. I look forward to hearing from you.";
    const used = phrasesUsed(text).map((p) => p.term);
    expect(used).toEqual(expect.arrayContaining(["I am writing to", "On the other hand", "I look forward to hearing from you"]));
    expect(phrasesUsed("Nothing useful here.")).toEqual([]);
  });
});
