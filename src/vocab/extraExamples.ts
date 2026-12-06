import { getDb, newUid } from "@/progress/db";
import { VOCAB_CHANGED } from "./deck";

/** An AI example sentence the user chose to keep for a word. Synced with the vocabulary. */
export type ExtraExample = { uid: string; itemId: string; sentence: string; at: number; updatedAt: number; deletedAt: number | null };

const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(VOCAB_CHANGED));
};

export async function saveExtraExample(itemId: string, sentence: string, now = Date.now()): Promise<string> {
  const db = await getDb();
  const uid = newUid();
  if (!db) return uid;
  await db.vocabExtraExamples.put({ uid, itemId, sentence, at: now, updatedAt: now, deletedAt: null });
  changed();
  return uid;
}

export async function deleteExtraExample(uid: string, now = Date.now()): Promise<void> {
  const db = await getDb();
  const e = await db?.vocabExtraExamples.get(uid);
  if (!db || !e) return;
  await db.vocabExtraExamples.put({ ...e, deletedAt: now, updatedAt: now });
  changed();
}

/** Live saved examples, oldest first; with an item id, only that word's. */
export async function getExtraExamples(itemId?: string): Promise<ExtraExample[]> {
  const db = await getDb();
  if (!db) return [];
  const all = itemId ? await db.vocabExtraExamples.where("itemId").equals(itemId).toArray() : await db.vocabExtraExamples.toArray();
  return all.filter((e) => e.deletedAt === null).sort((a, b) => a.at - b.at);
}
