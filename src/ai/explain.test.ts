import { afterEach, describe, expect, it, vi } from "vitest";
import type { VocabItem } from "@/vocab/items";
import { explainMessage, OPEN_ASSISTANT, openAssistant } from "./explain";

const item: VocabItem = { id: "v-pv-put-off", term: "put off", category: "phrasal-verb", level: "B2", translation: "aplazar", examples: [], source: "bank", maxLevel: "use" };

afterEach(() => vi.restoreAllMocks());

describe("explainMessage", () => {
  it("names the term, the question type, the sentence, my answer and the right one, and asks in Spanish", () => {
    const m = explainMessage({ item, question: { mode: "particle", masked: "They put _____ the meeting.", options: ["up", "off", "on"], answer: 1 } }, "up");
    expect(m).toContain("put off");
    expect(m).toContain("Choose the missing particle");
    expect(m).toContain("They put _____ the meeting.");
    expect(m).toContain('"up"');
    expect(m).toContain('"off"');
    expect(m).toMatch(/Explícame en español/);
  });

  it("uses the first accepted answer for typed questions", () => {
    const m = explainMessage({ item, question: { mode: "gap", masked: "We had to _____ the trip.", accepted: ["put off", "put the trip off"] } }, "put away");
    expect(m).toContain('"put away"');
    expect(m).toContain('"put off"');
  });
});

describe("openAssistant", () => {
  it("fires the open-assistant event with the message", () => {
    const seen: unknown[] = [];
    const h = (e: Event) => seen.push((e as CustomEvent).detail);
    window.addEventListener(OPEN_ASSISTANT, h);
    openAssistant("Hola");
    window.removeEventListener(OPEN_ASSISTANT, h);
    expect(seen).toEqual([{ message: "Hola" }]);
  });
});
