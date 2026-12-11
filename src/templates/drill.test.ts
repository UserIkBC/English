import { describe, expect, it } from "vitest";
import { getTemplate } from "@/content/templates";
import { assembleDrill, DRILL_MIN_WORDS, drillGaps } from "./drill";

const email = getTemplate("t-email-master")!;

describe("template practice with a real task", () => {
  it("lists each gap once per block, in order, with the block it belongs to", () => {
    const gaps = drillGaps(email);
    expect(gaps[0]).toEqual({ key: "0:[Name]", block: "Greeting", slot: "[Name]", hint: "Hi [Name]," });
    const point1 = gaps.filter((g) => g.block === "Point 1 of the task").map((g) => g.slot);
    expect(point1).toEqual(["[point 1]", "[your idea]", "[reason]"]);
    expect(new Set(gaps.map((g) => g.key)).size).toBe(gaps.length);
  });

  it("puts what you wrote into the template, a paragraph per block, and leaves empty gaps marked", () => {
    const text = assembleDrill(email, { "0:[Name]": "Laura", "1:[topic]": " the away day " });
    expect(text.startsWith("Hi Laura,\n\nMany thanks for your email about the away day – it sounds")).toBe(true);
    expect(text).toContain("the obvious place to start is [point 1]:");
    expect(text.endsWith("All the best,\n[Your name]")).toBe(true);
  });

  it("only the Writing templates have a word minimum", () => {
    expect(DRILL_MIN_WORDS.email).toBe(50);
    expect(DRILL_MIN_WORDS.essay).toBe(250);
    expect(DRILL_MIN_WORDS.argument).toBeUndefined();
  });
});
