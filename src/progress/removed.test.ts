import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "./db";
import { getAttempts, recordAttempt } from "./attempts";
import { getMocks, recordMock } from "./mocks";
import { getSpeakings, saveSpeaking } from "@/speaking/attempts";
import { getWritings, saveWriting } from "@/writing/attempts";
import { syncRemovedBodySchema } from "@/server/syncSchema";
import { getRemoved, removeResults, syncRemoved } from "./removed";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const speakingResult = {
  transcript: "x",
  answeredTask: true,
  overall: { scale: 150, cefr: "B1" },
  criteria: { pronunciationFluency: { score: 1, comment: "a" }, languageResource: { score: 1, comment: "a" }, discourseManagement: { score: 1, comment: "a" } },
  errors: [],
  strengths: ["a"],
  improved: "x",
  tips: ["a"],
};

describe("removing results", () => {
  it("deletes speaking answers, writings, mocks and practice attempts and remembers them for the account", async () => {
    const s = await saveSpeaking({ part: "presentation", itemId: "s1-a", seconds: 5, result: speakingResult, at: 1 });
    const keep = await saveSpeaking({ part: "argument", itemId: "s4-a", seconds: 5, result: speakingResult, at: 2 });
    const w = await saveWriting({ part: 1, promptId: "w1-a", text: "hi", words: 1, durationMs: 1, result: null, at: 3 });
    await recordMock({ kind: "reading", score: 150, cefr: "B1", correct: 1, total: 9, durationMs: 1, at: 4 });
    await recordAttempt({ itemId: "r-mc-5-0001", type: "r-mc-5", level: "C1", correct: 0, total: 5, at: 5 });
    const mock = (await getMocks())[0].uid;
    const attempt = (await getAttempts())[0].uid!;

    await removeResults(
      [
        { kind: "speaking", uid: s },
        { kind: "writing", uid: w },
        { kind: "mock", uid: mock },
        { kind: "attempt", uid: attempt },
      ],
      10,
    );
    expect((await getSpeakings()).map((x) => x.uid)).toEqual([keep]);
    expect(await getWritings()).toEqual([]);
    expect(await getMocks()).toEqual([]);
    expect(await getAttempts()).toEqual([]);
    const removed = await getRemoved();
    expect(removed).toHaveLength(4);
    expect(syncRemovedBodySchema.safeParse({ removed }).success).toBe(true);
  });

  it("sync sends what was removed here and deletes here what was removed on another device", async () => {
    await removeResults([{ kind: "mock", uid: "local-gone-1" }], 1);
    await recordAttempt({ itemId: "r-mc-5-0001", type: "r-mc-5", level: "C1", correct: 0, total: 5, at: 5 });
    const other = (await getAttempts())[0].uid!;
    let sent: unknown[] = [];
    const r = await syncRemoved(async (rows) => {
      sent = rows;
      return [...rows, { uid: other, kind: "attempt", at: 2 }];
    });
    expect(r.ok).toBe(true);
    expect(sent).toEqual([{ uid: "local-gone-1", kind: "mock", at: 1 }]);
    expect(await getAttempts()).toEqual([]);
    expect((await getRemoved()).map((x) => x.uid).sort()).toEqual(["local-gone-1", other].sort());
  });

  it("a practice attempt saved only on this device (no uid) can still be deleted", async () => {
    const db = (await getDb())!;
    await db.attempts.add({ itemId: "r-mc-5-0002", type: "r-mc-5", level: "C1", correct: 1, total: 5, at: 1 });
    const id = (await db.attempts.toArray())[0].id!;
    await removeResults([{ kind: "attempt", uid: `local:${id}` }], 2);
    expect(await getAttempts()).toEqual([]);
    expect(await getRemoved()).toEqual([]);
  });
});
