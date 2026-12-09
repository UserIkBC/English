import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import { syncWritingBodySchema } from "@/server/syncSchema";
import type { WritingFeedback } from "./feedback";
import {
  getWritings,
  saveWriting,
  setWritingResult,
  syncWriting,
  type WritingAttempt,
} from "./attempts";

afterEach(async () => {
  localStorage.clear();
  await resetDb();
  await Dexie.delete("english");
});

const fb: WritingFeedback = {
  overall: { scale: 181, cefr: "C1" },
  criteria: {
    content: { score: 4, comment: "a" },
    communicativeAchievement: { score: 4, comment: "a" },
    organisation: { score: 4, comment: "a" },
    language: { score: 4, comment: "a" },
  },
  errors: [],
  strengths: ["a"],
  nextLevel: ["a", "b"],
};
const base = {
  part: 2 as const,
  promptId: "w2-remote-work",
  text: "Some text here.",
  words: 3,
  durationMs: 1000,
  result: null,
  at: 100,
};

/** Keeps rows like the real route: newest updatedAt wins; returns rows newer than `since`. */
function fakeServer(initial: WritingAttempt[] = []) {
  const rows = new Map(initial.map((r) => [r.uid, r]));
  const sent: WritingAttempt[][] = [];
  const send = async (local: WritingAttempt[], since: number) => {
    sent.push(structuredClone(local));
    for (const r of local)
      if (r.updatedAt > (rows.get(r.uid)?.updatedAt ?? -1)) rows.set(r.uid, r);
    {
      const out = [...rows.values()]
        .filter((r) => r.updatedAt > since)
        .sort((a, b) => a.updatedAt - b.updatedAt);
      return {
        rows: out,
        cursor: Math.max(since, ...out.map((r) => r.updatedAt)),
      };
    }
  };
  return { rows, sent, send };
}

describe("writing attempts", () => {
  it("a writing saved offline gets its result later and keeps its uid", async () => {
    const uid = await saveWriting(base, 100);
    await setWritingResult(uid, fb, 200);
    const [w] = await getWritings();
    expect(w.uid).toBe(uid);
    expect(w.result?.overall.cefr).toBe("C1");
    expect(w.updatedAt).toBe(200);
  });

  it("lists the newest first", async () => {
    await saveWriting({ ...base, at: 1 }, 1);
    await saveWriting({ ...base, at: 5 }, 5);
    expect((await getWritings()).map((w) => w.at)).toEqual([5, 1]);
  });

  it("syncs both ways and a graded remote copy replaces an ungraded local one", async () => {
    const uid = await saveWriting(base, 100);
    const server = fakeServer([
      { ...base, uid: "remote-uid-1", updatedAt: 50, at: 50 },
    ]);
    expect((await syncWriting(server.send)).ok).toBe(true);
    expect(server.rows.get(uid)).toBeTruthy();
    expect((await getWritings()).map((w) => w.uid).sort()).toEqual(
      [uid, "remote-uid-1"].sort(),
    );

    server.rows.set(uid, {
      ...server.rows.get(uid)!,
      result: fb,
      updatedAt: 300,
    });
    await syncWriting(server.send);
    expect(
      (await getWritings()).find((w) => w.uid === uid)?.result?.overall.scale,
    ).toBe(181);
  });

  it("only sends rows changed since the last sync", async () => {
    await saveWriting(base, 100);
    const server = fakeServer();
    await syncWriting(server.send);
    await syncWriting(server.send);
    expect(server.sent[1]).toHaveLength(0);
  });

  it("writing sync rejects a text over 4000 characters", () => {
    const row = {
      ...base,
      uid: "abcdefgh",
      updatedAt: 1,
      text: "x".repeat(4001),
    };
    expect(
      syncWritingBodySchema.safeParse({ writings: [row], since: 0 }).success,
    ).toBe(false);
    expect(
      syncWritingBodySchema.safeParse({
        writings: [{ ...row, text: "ok" }],
        since: 0,
      }).success,
    ).toBe(true);
  });

  it("is stored in Dexie (v7 since notes were added)", async () => {
    const db = (await getDb())!;
    expect(db.verno).toBe(7);
    expect(db.tables.map((t) => t.name)).toContain("writingAttempts");
  });
});
