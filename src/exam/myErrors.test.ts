import { describe, expect, it } from "vitest";
import type { SpeakingAttempt } from "@/speaking/attempts";
import type { WritingAttempt } from "@/writing/attempts";
import { checkFix, collectErrors, errorKey, errorSummary, practiceQueue, recordFix, sentenceAround } from "./myErrors";

const crit = { score: 3, comment: "a" };
const writing = (uid: string, text: string, errors: { quote: string; correction: string; kind: string }[], at = 1): WritingAttempt =>
  ({
    uid,
    part: 2,
    promptId: "w2-a",
    text,
    words: 10,
    durationMs: 1,
    at,
    updatedAt: at,
    result: {
      overall: { scale: 170, cefr: "B2" },
      criteria: { content: crit, communicativeAchievement: crit, organisation: crit, language: crit },
      errors: errors.map((e) => ({ ...e, explanation: "Porque sí." })),
      strengths: ["a"],
      nextLevel: ["a", "b"],
    },
  }) as WritingAttempt;
const speaking = (uid: string, transcript: string, errors: { quote: string; correction: string }[], at = 1): SpeakingAttempt =>
  ({
    uid,
    part: "argument",
    itemId: "s4-a",
    seconds: 30,
    at,
    updatedAt: at,
    result: {
      transcript,
      answeredTask: true,
      overall: { scale: 160, cefr: "B2" },
      criteria: { pronunciationFluency: crit, languageResource: crit, discourseManagement: crit },
      errors: errors.map((e) => ({ ...e, explanation: "Porque sí." })),
      strengths: ["a"],
      improved: "x",
      tips: ["a"],
    },
  }) as SpeakingAttempt;

describe("your frequent mistakes", () => {
  const w1 = writing("w1", "It depends of the weather. I am agree with you.", [
    { quote: "depends of", correction: "depends on", kind: "grammar" },
    { quote: "I am agree", correction: "I agree", kind: "grammar" },
  ], 1);
  const w2 = writing("w2", "Everything depends of money.", [{ quote: "depends of", correction: "depends on", kind: "grammar" }], 3);
  const s1 = speaking("s1", "I think that it depends of the people. Also the informations is wrong.", [
    { quote: "Depends of", correction: "depends on" },
    { quote: "the informations is", correction: "the information is" },
  ], 2);

  it("collects mistakes from writings and speaking answers, newest first, with the sentence they come from", () => {
    const all = collectErrors([w1, w2], [s1]);
    expect(all).toHaveLength(5);
    expect(all[0]).toMatchObject({ source: "writing", kind: "grammar", quote: "depends of", sentence: "Everything depends of money.", at: 3 });
    expect(all.find((e) => e.source === "speaking" && e.quote === "the informations is")).toMatchObject({ kind: "speaking", sentence: "Also the informations is wrong." });
  });

  it("groups the same mistake (ignoring case) and counts how often you make it", () => {
    const s = errorSummary(collectErrors([w1, w2], [s1]));
    expect(s.repeated[0]).toMatchObject({ quote: "depends of", correction: "depends on", count: 3 });
    expect(s.repeated).toHaveLength(1);
    expect(s.byKind).toEqual([
      { kind: "grammar", count: 3 },
      { kind: "speaking", count: 2 },
    ]);
  });

  it("accepts the right correction however it is typed, and nothing else", () => {
    expect(checkFix("  Depends ON. ", "depends on")).toBe(true);
    expect(checkFix("depends at", "depends on")).toBe(false);
    expect(checkFix("I’m", "I'm")).toBe(true);
  });

  it("a mistake leaves practice after two right answers in a row; a wrong answer starts again", () => {
    const errors = collectErrors([w1, w2], [s1]);
    const k = errorKey("depends of", "depends on");
    let streaks = recordFix({}, k, true);
    expect(practiceQueue(errors, streaks).some((e) => errorKey(e.quote, e.correction) === k)).toBe(true);
    streaks = recordFix(recordFix(streaks, k, false), k, true);
    expect(streaks[k]).toBe(1);
    streaks = recordFix(streaks, k, true);
    expect(practiceQueue(errors, streaks).some((e) => errorKey(e.quote, e.correction) === k)).toBe(false);
    // Repeated mistakes come first and each distinct mistake appears once.
    const q = practiceQueue(errors, {});
    expect(errorKey(q[0].quote, q[0].correction)).toBe(k);
    expect(q).toHaveLength(3);
  });

  it("finds the sentence around a quote", () => {
    expect(sentenceAround("First one. Second has the error here! Third.", "error here")).toBe("Second has the error here!");
    expect(sentenceAround("No match.", "zzz")).toBeNull();
  });
});
