import { describe, expect, it } from "vitest";
import { AI_TOOLS, CLIENT_FINISHING_TOOLS } from "./tools";

const schema = (name: keyof typeof AI_TOOLS) => AI_TOOLS[name].inputSchema as unknown as { safeParse: (x: unknown) => { success: boolean } };
const terms = (n: number) => Array.from({ length: n }, (_, i) => ({ term: `word ${i}`, translation: `palabra ${i}` }));

describe("AI tools", () => {
  it("tool input schemas reject more than 20 terms and unknown skills", () => {
    expect(schema("addToDeck").safeParse({ terms: terms(20) }).success).toBe(true);
    expect(schema("addToDeck").safeParse({ terms: terms(21) }).success).toBe(false);
    expect(schema("addToDeck").safeParse({ terms: [] }).success).toBe(false);
    expect(schema("removeFromDeck").safeParse({ terms: Array.from({ length: 21 }, (_, i) => `w${i}`) }).success).toBe(false);
    expect(schema("openExamTask").safeParse({ skill: "writing", type: "1" }).success).toBe(true);
    expect(schema("openExamTask").safeParse({ skill: "grammar" }).success).toBe(false);
    expect(schema("openExamTask").safeParse({ skill: "speaking", type: "argument" }).success).toBe(true);
    expect(schema("showQuiz").safeParse({ title: "Q", questions: [{ prompt: "p", options: ["a"], answer: "a", explanation: "e" }] }).success).toBe(false);
    expect(schema("startPractice").safeParse({ filters: { categories: ["idiom"], count: 20 } }).success).toBe(true);
  });

  it("tools have no execute: the app runs them", () => {
    for (const t of Object.values(AI_TOOLS)) expect("execute" in t && t.execute).toBeFalsy();
    expect(CLIENT_FINISHING_TOOLS).toEqual(["startPractice", "openExamTask", "addToDeck", "removeFromDeck", "showQuiz"]);
  });
});
