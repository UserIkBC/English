import { describe, expect, it } from "vitest";
import { getGrammarLesson, getGrammarLessons } from "./grammar";
import { checkGrammarAnswer } from "./schema/grammar";

describe("grammar content", () => {
  it("has at least 12 C1/C2 lessons with unique ids and enough exercises", () => {
    const all = getGrammarLessons();
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
    for (const l of all) expect(l.exercises.length, l.id).toBeGreaterThanOrEqual(7);
    expect(getGrammarLesson("g-inversion-negative")?.title).toMatch(/Inversion/);
  });

  it("every gap answer, put in the gap, gives a sentence that the checker accepts back", () => {
    for (const l of getGrammarLessons())
      for (const e of l.exercises) {
        if (e.kind === "choice") continue;
        for (const a of e.answers) expect(checkGrammarAnswer(a, e.answers), `${l.id}: ${a}`).toBe(true);
      }
  });
});
