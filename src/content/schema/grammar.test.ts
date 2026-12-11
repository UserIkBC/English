import { describe, expect, it } from "vitest";
import { checkGrammarAnswer, grammarLessonSchema } from "./grammar";

const lesson = {
  id: "g-test",
  title: "Test",
  level: "C1",
  summary: "Resumen.",
  sections: [{ heading: "Form", text: "Explicación.", examples: ["Never have I seen it."] }],
  pitfalls: ["Cuidado."],
  exercises: [
    { kind: "gap", prompt: "Never ___ I seen such a mess.", answers: ["have"], explanation: "Inversión." },
    { kind: "choice", prompt: "Pick one.", options: ["a", "b"], answer: 1, explanation: "Porque." },
    { kind: "rewrite", prompt: "I had never seen it.", start: "Never", answers: ["had I seen it"], explanation: "Inversión." },
  ],
};

describe("grammar lessons", () => {
  it("accepts a well-formed lesson", () => {
    expect(grammarLessonSchema.safeParse(lesson).success).toBe(true);
  });

  it("rejects a gap without ___ and a choice whose answer is not an option", () => {
    const bad1 = { ...lesson, exercises: [{ kind: "gap", prompt: "No gap.", answers: ["x"], explanation: "x" }] };
    const bad2 = { ...lesson, exercises: [{ kind: "choice", prompt: "x", options: ["a"], answer: 3, explanation: "x" }] };
    expect(grammarLessonSchema.safeParse(bad1).success).toBe(false);
    expect(grammarLessonSchema.safeParse(bad2).success).toBe(false);
  });

  it("checks answers ignoring case, spaces, curly apostrophes and the final full stop", () => {
    expect(checkGrammarAnswer(" Had I  SEEN it. ", ["had I seen it"])).toBe(true);
    expect(checkGrammarAnswer("hadn’t", ["hadn't"])).toBe(true);
    expect(checkGrammarAnswer("I had seen it", ["had I seen it"])).toBe(false);
    expect(checkGrammarAnswer("", [""])).toBe(false);
  });
});
