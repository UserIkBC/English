import { describe, expect, it } from "vitest";
import { promptText, textModel } from "@/test/mockModel";
import { MockLanguageModelV4 } from "ai/test";
import { filterExamples, makeExamples } from "./examples";
import { isBusyError } from "./model";

const json = (sentences: string[]) => JSON.stringify({ sentences });
const base = { term: "put off", translation: "aplazar", definition: "To delay something.", existing: ["They put the signing off until May."], legal: false };

describe("filterExamples", () => {
  it("filterExamples keeps only sentences that contain the term", () => {
    const out = filterExamples("put off", [
      "We had to put off the trip.",
      "They put the meeting off again.",
      "This sentence has nothing.",
      "We had to put off the trip.",
      "  ",
      "Don't put it off any longer.",
      "She put off answering.",
    ]);
    expect(out).toEqual(["We had to put off the trip.", "They put the meeting off again.", "Don't put it off any longer."]);
  });
});

describe("makeExamples", () => {
  it("a model that never answers ends in a busy (timeout) error", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) => new Promise((_, reject) => abortSignal?.addEventListener("abort", () => reject(abortSignal.reason))),
    });
    const err = await makeExamples({ model, ...base, timeoutMs: 50 }).catch((e) => e);
    expect(isBusyError(err)).toBe(true);
  });

  it("makeExamples asks Gemini for low thinking so it answers fast", async () => {
    const m = textModel([json(["I put off the call.", "He put off his exam.", "We put off the trip."])]);
    await makeExamples({ model: m.model, ...base });
    expect(m.reasoning).toEqual(["low"]);
  });

  it("returns the sentences that contain the term", async () => {
    const { model } = textModel([json(["I put off the call.", "He put off his exam.", "No term here."])]);
    expect(await makeExamples({ model, ...base })).toEqual(["I put off the call.", "He put off his exam."]);
  });

  it("makeExamples retries once when fewer than 2 survive", async () => {
    const m = textModel([json(["Nothing.", "Still nothing.", "I put off the call."]), json(["We put off the launch.", "They put off hiring.", "She put off the decision."])]);
    expect(await makeExamples({ model: m.model, ...base })).toHaveLength(3);
    expect(m.calls()).toBe(2);
    const bad = textModel([json(["a.", "b.", "c."])]);
    expect(await makeExamples({ model: bad.model, ...base })).toEqual([]);
    expect(bad.calls()).toBe(2);
    const refused = textModel([json(["a.", "b.", "c."])]);
    await makeExamples({ model: refused.model, ...base, onRetry: async () => false });
    expect(refused.calls()).toBe(1);
  });

  it("the prompt asks for exam-style C1 sentences and legal context only for legal entries", async () => {
    const general = textModel([json(["I put off the call.", "He put off his exam.", "We put off the trip."])]);
    await makeExamples({ model: general.model, ...base });
    const p = promptText(general.prompts[0]);
    expect(p).toContain("Linguaskill");
    expect(p).toContain("C1");
    expect(p).toContain("put off");
    expect(p).toContain("They put the signing off until May.");
    expect(p).not.toMatch(/legal/i);

    const legal = textModel([json(["The court put off the hearing.", "They put off the trial.", "We put off the signing."])]);
    await makeExamples({ model: legal.model, ...base, legal: true });
    expect(promptText(legal.prompts[0])).toMatch(/legal/i);
  });
});
