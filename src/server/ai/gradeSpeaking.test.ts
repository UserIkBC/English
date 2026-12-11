import { describe, expect, it } from "vitest";
import { promptText, textModel } from "@/test/mockModel";
import type { SpeakingItem } from "@/content/schema/speaking";
import { gradeSpeaking, speakingSystem } from "./gradeSpeaking";

const item: SpeakingItem = { id: "s1-x", part: "presentation", topic: "travel", title: "A memorable journey", points: ["where", "why", "what you learnt"] };
const valid = JSON.stringify({
  transcript: "I'd like to talk about a trip. It were amazing.",
  answeredTask: true,
  overall: { scale: 171 },
  criteria: {
    pronunciationFluency: { score: 4, comment: "a" },
    languageResource: { score: 3, comment: "a" },
    discourseManagement: { score: 3, comment: "a" },
  },
  errors: [{ quote: "It were amazing", correction: "It was amazing", explanation: "Pasado de be." }],
  strengths: ["a"],
  improved: "I'd like to talk about a trip that was amazing.",
  tips: ["a"],
});
const audio = new Uint8Array([82, 73, 70, 70]);

describe("gradeSpeaking", () => {
  it("sends the task text and the recording as WAV audio, and returns cleaned feedback", async () => {
    const m = textModel([valid]);
    const fb = await gradeSpeaking({ model: m.model, item, audio, seconds: 55 });
    expect(fb.overall).toEqual({ scale: 171, cefr: "B2" });
    expect(fb.errors).toHaveLength(1);
    const sent = promptText(m.prompts[0]);
    expect(sent).toContain("A memorable journey");
    expect(sent).toContain("audio/wav");
  });

  it("the examiner uses Cambridge's three Speaking criteria and the part's time", () => {
    const s = speakingSystem(item, 55);
    expect(s).toContain("pronunciation and fluency");
    expect(s).toContain("language resource");
    expect(s).toContain("discourse management");
    expect(s).toContain("55 seconds");
    expect(s).toContain("Spanish");
  });

  it("retries once on a malformed answer", async () => {
    const m = textModel(["nope", valid]);
    await expect(gradeSpeaking({ model: m.model, item, audio, seconds: 10 })).resolves.toBeTruthy();
    expect(m.calls()).toBe(2);
  });
});
