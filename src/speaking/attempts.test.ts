import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { resetDb } from "@/progress/db";
import { syncSpeakingBodySchema } from "@/server/syncSchema";
import { getSpeakings, saveSpeaking, syncSpeaking, type SpeakingAttempt } from "./attempts";
import type { SpeakingFeedback } from "./feedback";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const result: SpeakingFeedback = {
  transcript: "Hello there.",
  answeredTask: true,
  overall: { scale: 180, cefr: "C1" },
  criteria: { pronunciationFluency: { score: 4, comment: "a" }, languageResource: { score: 4, comment: "a" }, discourseManagement: { score: 4, comment: "a" } },
  errors: [],
  strengths: ["a"],
  improved: "Hello.",
  tips: ["a"],
};

describe("speaking attempts", () => {
  it("saves graded answers, newest first, in a shape the account accepts", async () => {
    await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 50, result, at: 1 }, 1);
    await saveSpeaking({ part: "argument", itemId: "s4-a", seconds: 80, result, at: 2 }, 2);
    const all = await getSpeakings();
    expect(all.map((s) => s.itemId)).toEqual(["s4-a", "s1-a"]);
    expect(syncSpeakingBodySchema.safeParse({ speakings: all, since: 0 }).success).toBe(true);
  });

  it("syncs both ways", async () => {
    await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 50, result, at: 1 }, 1);
    const remote: SpeakingAttempt = { uid: "remote-uid-123", part: "summary", itemId: "s2-a", seconds: 30, result, at: 5, updatedAt: 5 };
    let sent: SpeakingAttempt[] = [];
    const r = await syncSpeaking(async (rows) => {
      sent = rows;
      return { rows: [remote], cursor: 9 };
    });
    expect(r.ok).toBe(true);
    expect(sent.map((s) => s.itemId)).toEqual(["s1-a"]);
    expect((await getSpeakings()).map((s) => s.itemId)).toEqual(["s2-a", "s1-a"]);
  });
});
