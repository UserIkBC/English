import { APICallError } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { promptText, textModel } from "@/test/mockModel";
import type { WritingPrompt } from "@/content/schema/writing";
import { gradeWriting } from "./gradeWriting";
import { isBusyError } from "./model";

const essay: WritingPrompt = { id: "w2-x", part: 2, topic: "work", statement: "Remote work is better.", views: ["Commuting wastes time.", "Juniors learn in person.", "Home becomes the office."] };
const valid = JSON.stringify({
  overall: { scale: 182 },
  criteria: {
    content: { score: 4, comment: "a" },
    communicativeAchievement: { score: 4, comment: "a" },
    organisation: { score: 3, comment: "a" },
    language: { score: 4, comment: "a" },
  },
  errors: [{ quote: "depends of", correction: "depends on", explanation: "Se dice depend on.", kind: "grammar" }],
  strengths: ["a"],
  nextLevel: ["a", "b"],
});
const text = "It depends of many things. ".repeat(3);

describe("gradeWriting", () => {
  it("a model that never answers ends in a busy (timeout) error", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) => new Promise((_, reject) => abortSignal?.addEventListener("abort", () => reject(abortSignal.reason))),
    });
    const err = await gradeWriting({ model, prompt: essay, text, timeoutMs: 50 }).catch((e) => e);
    expect(isBusyError(err)).toBe(true);
  });

  it("gradeWriting asks Gemini for medium thinking, not the slow default", async () => {
    const m = textModel([valid]);
    await gradeWriting({ model: m.model, prompt: essay, text });
    expect(m.reasoning).toEqual(["medium"]);
  });

  it("returns cleaned feedback with the cefr from the scale", async () => {
    const { model } = textModel([valid]);
    const fb = await gradeWriting({ model, prompt: essay, text });
    expect(fb.overall).toEqual({ scale: 182, cefr: "C1" });
    expect(fb.errors).toHaveLength(1);
  });

  it("retries once on a malformed answer and then throws", async () => {
    const ok = textModel(["not json", valid]);
    await expect(gradeWriting({ model: ok.model, prompt: essay, text })).resolves.toBeTruthy();
    expect(ok.calls()).toBe(2);
    const bad = textModel(["nope", "still nope"]);
    await expect(gradeWriting({ model: bad.model, prompt: essay, text })).rejects.toThrow();
    expect(bad.calls()).toBe(2);
  });

  it("a Google error (429) is not retried: only a malformed answer is", async () => {
    let calls = 0;
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        calls++;
        throw new APICallError({ message: "RESOURCE_EXHAUSTED", url: "x", requestBodyValues: {}, statusCode: 429 });
      },
    });
    await expect(gradeWriting({ model, prompt: essay, text })).rejects.toThrow();
    expect(calls).toBe(1);
  });

  it("calls onRetry before the second attempt and stops if it refuses", async () => {
    const bad = textModel(["nope", valid]);
    await expect(gradeWriting({ model: bad.model, prompt: essay, text, onRetry: async () => false })).rejects.toThrow();
    expect(bad.calls()).toBe(1);
  });

  it("the grading prompt states the part, its weight, the minimum words and the task, and asks for Spanish explanations", async () => {
    const { model, prompts } = textModel([valid]);
    await gradeWriting({ model, prompt: essay, text });
    const p = promptText(prompts[0]);
    expect(p).toContain("Part 2");
    expect(p).toContain("75%");
    expect(p).toContain("250");
    expect(p).toContain("Statement: Remote work is better.");
    expect(p).toContain("Juniors learn in person.");
    expect(p).toMatch(/copied from the task/);
    expect(p).toContain("Write at least 250 words.");
    expect(p).toMatch(/Spanish/);
    expect(p).toContain(`${text.trim().split(/\s+/).length} words`);
  });
});

describe("C2 structures in the marking", () => {
  it("asks the examiner to list the C2 structures used and to suggest ones to try", async () => {
    const { gradingSystem } = await import("./gradeWriting");
    const { getWritingPrompts } = await import("@/content/load");
    const sys = gradingSystem(getWritingPrompts(2)[0], 280);
    expect(sys).toContain("c2.used");
    expect(sys).toContain("c2.toTry");
  });
});
