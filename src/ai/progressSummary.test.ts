import { describe, expect, it } from "vitest";
import type { Attempt } from "@/progress/attempts";
import type { VocabReview } from "@/vocab/deck";
import type { WritingAttempt } from "@/writing/attempts";
import type { WritingFeedback } from "@/writing/feedback";
import { progressSummary } from "./progressSummary";

const review = (itemId: string, correct: boolean, at = 1): VocabReview => ({ uid: `${itemId}-${at}-${correct}`, itemId, at, rating: correct ? "good" : "again", mode: "choice", correct });
const fb = (scale: number, cefr: WritingFeedback["overall"]["cefr"], kinds: WritingFeedback["errors"][number]["kind"][]): WritingFeedback => ({
  overall: { scale, cefr },
  criteria: {
    content: { score: 4, comment: "" },
    communicativeAchievement: { score: 4, comment: "" },
    organisation: { score: 4, comment: "" },
    language: { score: 4, comment: "" },
  },
  errors: kinds.map((kind, i) => ({ quote: `q${i}`, correction: "c", explanation: "e", kind })),
  strengths: ["s"],
  nextLevel: ["a", "b"],
});
const writing = (at: number, result: WritingFeedback | null, part: 1 | 2 = 2): WritingAttempt => ({ uid: `w${at}`, part, promptId: `w${part}-x`, text: "t", words: 1, durationMs: 0, result, at, updatedAt: at });

describe("progressSummary", () => {
  it("progressSummary lists the most-missed words and recent writing scores within 1500 characters", () => {
    const reviews = [
      ...Array.from({ length: 4 }, (_, i) => review("v-pv-put-off", false, i)),
      review("v-pv-put-off", true, 9),
      review("w-2", false),
      ...Array.from({ length: 15 }, (_, i) => review(`x-${i}`, false, 100 + i)),
      ...Array.from({ length: 15 }, (_, i) => review(`y-${i}`, false, 200 + i)),
    ];
    const attempts: Attempt[] = [{ itemId: "a", type: "r-gap-mc-1", level: "C1", correct: 3, total: 4, at: 1 }];
    const writings = [writing(1, fb(150, "B1", ["task"])), writing(2, fb(170, "B2", ["grammar"])), writing(3, null), writing(4, fb(184, "C1", ["grammar", "grammar", "vocabulary"])), writing(5, fb(190, "C1", ["spelling"]), 1)];
    const s = progressSummary({ reviews, attempts, writings, termOf: (id) => (id === "v-pv-put-off" ? "put off" : id) });
    expect(s.length).toBeLessThanOrEqual(1500);
    expect(s).toContain("put off (4)");
    expect(s.indexOf("put off")).toBeLessThan(s.indexOf("x-0"));
    expect((s.match(/\(\d+\)/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect(s).toContain("75%");
    expect(s).toContain("C1 · 190");
    expect(s).toContain("C1 · 184");
    expect(s).toContain("B2 · 170");
    expect(s).not.toContain("B1 · 150");
    expect(s).toMatch(/grammar/);
  });

  it("says when there is nothing yet", () => {
    expect(progressSummary({ reviews: [], attempts: [], writings: [], termOf: (x) => x })).toMatch(/No/);
  });
});
