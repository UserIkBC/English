import { describe, expect, it } from "vitest";
import { promptText, textModel } from "@/test/mockModel";
import type { PronunciationItem } from "@/content/schema/pronunciation";
import { gradePronunciation, pronunciationSystem } from "./gradePronunciation";

const item: PronunciationItem = { id: "p-th-1", focus: "The th sounds", tip: "Saca la lengua.", text: "I think there are three things.", voice: "bf_emma" };
const valid = JSON.stringify({
  heard: "I tink there are tree tings.",
  score: 140,
  sounds: [{ word: "think", problem: "Dices /t/ en vez de /θ/.", tip: "Lengua entre los dientes." }],
  comment: "Bien el ritmo.",
});
const audio = new Uint8Array([82, 73, 70, 70]);

describe("gradePronunciation", () => {
  it("sends the target sentence and the recording, and keeps the score between 0 and 100", async () => {
    const m = textModel([valid]);
    const fb = await gradePronunciation({ model: m.model, item, audio });
    expect(fb.score).toBe(100);
    expect(fb.sounds[0].word).toBe("think");
    const sent = promptText(m.prompts[0]);
    expect(sent).toContain("I think there are three things.");
    expect(sent).toContain("audio/wav");
  });

  it("the coach focuses on the target sound, compares with the sentence and answers in Spanish", () => {
    const s = pronunciationSystem(item);
    expect(s).toContain("The th sounds");
    expect(s).toContain("Spanish");
    expect(s).toMatch(/intelligib/i);
  });

  it("retries once on a malformed answer", async () => {
    const m = textModel(["nope", valid]);
    await expect(gradePronunciation({ model: m.model, item, audio })).resolves.toBeTruthy();
    expect(m.calls()).toBe(2);
  });
});
