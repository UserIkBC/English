import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { getDb, resetDb } from "@/progress/db";
import { syncVocabBodySchema } from "@/server/syncSchema";
import { deleteExtraExample, getExtraExamples, saveExtraExample, type ExtraExample } from "./extraExamples";
import { REVIEWS_SENT_KEY, syncVocab, type VocabPayload, type VocabRemote } from "./sync";

afterEach(async () => {
  localStorage.removeItem(REVIEWS_SENT_KEY);
  await resetDb();
  await Dexie.delete("english");
});

describe("saved AI examples", () => {
  it("saves, lists by item and deletes", async () => {
    const uid = await saveExtraExample("v-pv-put-off", "They put the meeting off.", 10);
    await saveExtraExample("v-pv-get-by", "We get by.", 11);
    expect((await getExtraExamples("v-pv-put-off")).map((e) => e.sentence)).toEqual(["They put the meeting off."]);
    await deleteExtraExample(uid, 20);
    expect(await getExtraExamples("v-pv-put-off")).toEqual([]);
    expect(await getExtraExamples()).toHaveLength(1);
  });

  it("extra examples sync both ways and deletions travel", async () => {
    const uid = await saveExtraExample("v-pv-put-off", "They put it off.", 10);
    const remote: ExtraExample = { uid: "remote-1x", itemId: "v-pv-get-by", sentence: "We get by.", at: 5, updatedAt: 5, deletedAt: null };
    let sent: VocabPayload | null = null;
    const send = async (p: VocabPayload): Promise<VocabRemote> => {
      sent = p;
      return { cards: [], custom: [], reports: [], extraExamples: [remote, { ...p.extraExamples![0], deletedAt: 30, updatedAt: 30 }] };
    };
    await syncVocab(send);
    expect(sent!.extraExamples!.map((e) => e.uid)).toEqual([uid]);
    const db = (await getDb())!;
    expect((await db.vocabExtraExamples.get(uid))?.deletedAt).toBe(30);
    expect((await getExtraExamples()).map((e) => e.uid)).toEqual(["remote-1x"]);
  });

  it("old clients without extraExamples are still accepted", () => {
    expect(syncVocabBodySchema.safeParse({ cards: [], reviews: [], custom: [], reports: [] }).success).toBe(true);
    const ex = { uid: "abcdefgh", itemId: "v-x", sentence: "s", at: 1, updatedAt: 1, deletedAt: null };
    expect(syncVocabBodySchema.safeParse({ cards: [], reviews: [], custom: [], reports: [], extraExamples: [ex] }).success).toBe(true);
    expect(syncVocabBodySchema.safeParse({ cards: [], reviews: [], custom: [], reports: [], extraExamples: [{ ...ex, sentence: "x".repeat(1001) }] }).success).toBe(false);
  });
});
