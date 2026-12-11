import { describe, expect, it } from "vitest";
import { getSpeakingItems, getWritingPrompts } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { FULL_STAGES, fullMockResult, pickFullMock } from "./fullMock";

const pool = { prompts: getWritingPrompts(), speaking: SPEAKING_PARTS.flatMap((p) => getSpeakingItems(p.id)) };

describe("full mock", () => {
  it("runs the four skills in exam order", () => {
    expect(FULL_STAGES).toEqual(["reading", "listening", "writing", "speaking"]);
  });

  it("the overall score is the average of the four skills, as on a Linguaskill report", () => {
    expect(fullMockResult({ reading: 180, listening: 170, writing: 190, speaking: 176 })).toEqual({ score: 179, cefr: "B2", missing: [] });
    expect(fullMockResult({ reading: 200, listening: 200, writing: 200, speaking: 200 }).cefr).toBe("C2");
  });

  it("a skill without a score is reported as missing and left out of the average", () => {
    expect(fullMockResult({ reading: 180, listening: 180, writing: null, speaking: 190 })).toEqual({ score: 183, cefr: "C1", missing: ["writing"] });
    expect(fullMockResult({ reading: null, listening: null, writing: null, speaking: null }).score).toBeNull();
  });

  it("picks one email, one essay and one task per marked Speaking part, avoiding ones already done", () => {
    const p = pickFullMock(pool, new Set(), () => 0);
    expect(p.email.part).toBe(1);
    expect(p.essay.part).toBe(2);
    expect(p.speaking.map((s) => s.part)).toEqual(["presentation", "summary", "recommendation", "argument"]);
    const again = pickFullMock(pool, new Set([p.email.id, p.essay.id, ...p.speaking.map((s) => s.id)]), () => 0);
    expect(again.email.id).not.toBe(p.email.id);
    expect(again.speaking[0].id).not.toBe(p.speaking[0].id);
  });
});
