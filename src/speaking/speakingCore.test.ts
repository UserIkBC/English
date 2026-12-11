import { describe, expect, it } from "vitest";
import { getSpeakingItems } from "@/content/load";
import { SPEAKING_PARTS } from "@/content/schema/speaking";
import { RECORD_SECONDS, taskText } from "./task";
import { encodeWav } from "./wav";
import { cleanSpeakingFeedback, speakingFeedbackSchema } from "./feedback";

describe("speaking recording", () => {
  it("every part has a recording limit, with the official times where Cambridge publishes them", () => {
    for (const p of SPEAKING_PARTS) expect(RECORD_SECONDS[p.id]).toBeGreaterThan(0);
    expect(RECORD_SECONDS.presentation).toBe(60);
    expect(RECORD_SECONDS.summary).toBeGreaterThanOrEqual(40);
    // 16 kHz 16-bit mono WAV must stay under Vercel's 4.5 MB request limit.
    for (const s of Object.values(RECORD_SECONDS)) expect(44 + s * 16_000 * 2).toBeLessThan(4_000_000);
  });

  it("describes each task in text for the examiner", () => {
    for (const p of SPEAKING_PARTS) expect(taskText(getSpeakingItems(p.id)[0]).length).toBeGreaterThan(10);
  });

  it("encodes 16-bit mono WAV with a correct header", () => {
    const buf = encodeWav(new Float32Array([0, 1, -1, 0.5]), 16_000);
    const v = new DataView(buf);
    const str = (o: number) => String.fromCharCode(...new Uint8Array(buf, o, 4));
    expect(buf.byteLength).toBe(44 + 8);
    expect([str(0), str(8), str(12), str(36)]).toEqual(["RIFF", "WAVE", "fmt ", "data"]);
    expect(v.getUint32(24, true)).toBe(16_000);
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getInt16(46, true)).toBe(32767);
    expect(v.getInt16(48, true)).toBe(-32768);
  });
});

describe("speaking feedback", () => {
  const raw = {
    transcript: "I'd like to talk about my city. It have many parks.",
    answeredTask: true,
    overall: { scale: 176 },
    criteria: {
      pronunciationFluency: { score: 4, comment: "Clara." },
      languageResource: { score: 3, comment: "Algo limitado." },
      discourseManagement: { score: 4, comment: "Bien organizado." },
    },
    errors: [
      { quote: "It have many parks", correction: "It has many parks", explanation: "Tercera persona." },
      { quote: "something never said", correction: "x", explanation: "Inventado." },
    ],
    strengths: ["Buena estructura."],
    improved: "I'd like to talk about my city, which has a lot of parks.",
    tips: ["Varía los conectores.", "Añade ejemplos."],
  };

  it("adds the CEFR level from the scale and drops errors that quote words not in the transcript", () => {
    const f = cleanSpeakingFeedback(speakingFeedbackSchema.parse(raw));
    expect(f.overall).toEqual({ scale: 176, cefr: "B2" });
    expect(f.errors.map((e) => e.quote)).toEqual(["It have many parks"]);
  });
});
