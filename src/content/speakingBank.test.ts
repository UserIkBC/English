import { describe, expect, it } from "vitest";
import { getSpeakingItems } from "./load";
import { SPEAKING_PARTS, speakingItemSchema, type SpeakingPartId } from "./schema/speaking";
import { validateSpeaking } from "./validate";

const COUNTS: Record<SpeakingPartId, number> = { warmup: 40, presentation: 30, summary: 15, recommendation: 15, argument: 30 };

describe("speaking bank", () => {
  it("has the planned number of tasks per part, valid and with unique ids", () => {
    const r = validateSpeaking();
    expect(r.errors).toEqual([]);
    expect(r.duplicateIds).toEqual([]);
    expect(r.count).toEqual(COUNTS);
  });

  it("parts follow the current Linguaskill General Speaking format, each with tips and useful phrases", () => {
    expect(SPEAKING_PARTS.map((p) => p.id)).toEqual(["warmup", "presentation", "summary", "recommendation", "argument"]);
    expect(SPEAKING_PARTS.find((p) => p.id === "presentation")!.timing).toBe("1 minute");
    expect(SPEAKING_PARTS.find((p) => p.id === "summary")!.timing).toBe("40 seconds to summarise");
    for (const p of SPEAKING_PARTS) {
      expect(p.tips.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.phrases.length, p.id).toBeGreaterThanOrEqual(6);
    }
  });

  it("loads tasks by part, each id prefixed with its part", () => {
    const prefix: Record<SpeakingPartId, string> = { warmup: "s0-", presentation: "s1-", summary: "s2-", recommendation: "s3-", argument: "s4-" };
    for (const p of SPEAKING_PARTS) {
      const items = getSpeakingItems(p.id);
      expect(items).toHaveLength(COUNTS[p.id]);
      for (const i of items) {
        expect(i.part).toBe(p.id);
        expect(i.id.startsWith(prefix[p.id]), i.id).toBe(true);
      }
    }
  });

  it("no task is about law", () => {
    const LEGAL = /\b(law|laws|legal|lawyers?|courts?|contracts?|judges?|litigation|statutes?)\b/i;
    for (const p of SPEAKING_PARTS) for (const i of getSpeakingItems(p.id)) expect(JSON.stringify(i), i.id).not.toMatch(LEGAL);
  });

  it("covers many topics so nothing comes as a surprise", () => {
    for (const p of SPEAKING_PARTS) expect(new Set(getSpeakingItems(p.id).map((i) => i.topic)).size, p.id).toBeGreaterThanOrEqual(8);
  });

  it("the schema rejects a presentation with two points and a summary with three key points", () => {
    const pres = getSpeakingItems("presentation")[0];
    const sum = getSpeakingItems("summary")[0];
    expect(speakingItemSchema.safeParse({ ...pres, points: ["a", "b"] }).success).toBe(false);
    expect(speakingItemSchema.safeParse({ ...sum, keyPoints: ["a", "b", "c"] }).success).toBe(false);
  });
});

describe("speaking support", () => {
  it("every topic used by a task has at least 6 useful expressions with a meaning", async () => {
    const { getSpeakingVocab } = await import("./load");
    const { SPEAKING_PARTS } = await import("./schema/speaking");
    const topics = new Set(SPEAKING_PARTS.flatMap((p) => getSpeakingItems(p.id).map((i) => i.topic)));
    for (const t of topics) {
      const v = getSpeakingVocab(t);
      expect(v.length, t).toBeGreaterThanOrEqual(6);
      for (const e of v) {
        expect(e.term.length).toBeGreaterThan(2);
        expect(e.meaning.length).toBeGreaterThan(5);
      }
    }
  });

  it("every part has a model answer with an outline and a text of a realistic length", async () => {
    const { SPEAKING_PARTS } = await import("./schema/speaking");
    const { SPEAKING_MODELS } = await import("./schema/speakingModels");
    for (const p of SPEAKING_PARTS) {
      const model = SPEAKING_MODELS[p.id];
      expect(model.task.length, p.id).toBeGreaterThan(10);
      expect(model.outline.length, p.id).toBeGreaterThanOrEqual(3);
      const words = model.answer.split(/\s+/).length;
      expect(words, p.id).toBeGreaterThanOrEqual(p.id === "warmup" ? 25 : 90);
      expect(words, p.id).toBeLessThanOrEqual(260);
    }
  });
});
