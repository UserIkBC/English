import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { writingPromptSchema, WRITING_PARTS, type WritingPrompt } from "./schema/writing";
import { validateWriting } from "./validate";
import { getWritingPrompt, getWritingPrompts } from "./load";

const dir = path.join(process.cwd(), "content", "writing");
const all = (): WritingPrompt[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as unknown[])
    .map((x) => writingPromptSchema.parse(x));

describe("writing bank", () => {
  it("has 40 prompts per part with unique ids", () => {
    const r = validateWriting();
    expect(r.errors).toEqual([]);
    expect(r.duplicateIds).toEqual([]);
    expect(r.count).toEqual({ 1: 40, 2: 40 });
  });

  it("part 1 prompts have an input email and exactly 3 points", () => {
    for (const p of all().filter((x) => x.part === 1)) {
      if (p.part !== 1) continue;
      expect(p.inputEmail.body.length).toBeGreaterThan(80);
      expect(p.points).toHaveLength(3);
    }
  });

  it("part 2 prompts follow the exam: one statement and exactly 3 different views", () => {
    for (const p of all().filter((x) => x.part === 2)) {
      if (p.part !== 2) continue;
      expect(p.statement, p.id).toMatch(/^[A-Z].{20,160}.$/);
      expect(p.views, p.id).toHaveLength(3);
      expect(new Set(p.views).size, p.id).toBe(3);
      for (const v of p.views) expect(v, p.id).toMatch(/^[A-Z].{15,120}[.!?]$/);
    }
  });

  it("the schema rejects an essay with 2 views", () => {
    const ok = all().find((p) => p.part === 2)!;
    if (ok.part !== 2) throw new Error("no essay");
    expect(writingPromptSchema.safeParse({ ...ok, views: ok.views.slice(0, 2) }).success).toBe(false);
  });

  it("no prompt is about law", () => {
    const LEGAL = /\b(law|laws|legal|lawyers?|courts?|contracts?|judges?|litigation|statutes?)\b/i;
    for (const p of all()) expect(JSON.stringify(p), p.id).not.toMatch(LEGAL);
  });

  it("covers at least 10 different topics per part", () => {
    for (const part of [1, 2] as const) expect(new Set(all().filter((p) => p.part === part).map((p) => p.topic)).size).toBeGreaterThanOrEqual(10);
  });

  it("parts follow the current Linguaskill General format", () => {
    expect(WRITING_PARTS).toEqual([
      { part: 1, label: "Part 1 · Email", minWords: 50, minutes: 15, weight: 0.25 },
      { part: 2, label: "Part 2 · Essay", minWords: 250, minutes: 40, weight: 0.75 },
    ]);
  });

  it("loads prompts by part and by id", () => {
    expect(getWritingPrompts(1)).toHaveLength(40);
    expect(getWritingPrompts()).toHaveLength(80);
    const first = getWritingPrompts(2)[0];
    expect(getWritingPrompt(first.id)).toEqual(first);
    expect(getWritingPrompt("w9-nope")).toBeUndefined();
  });

  it("the schema rejects a part 1 prompt with 2 points or a wrong id", () => {
    const ok = all().find((p) => p.part === 1)!;
    expect(writingPromptSchema.safeParse({ ...ok, points: ["a", "b"] }).success).toBe(false);
    expect(writingPromptSchema.safeParse({ ...ok, id: "w2-x" }).success).toBe(false);
  });
});
