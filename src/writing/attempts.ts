import type { WritingPart } from "@/content/schema/writing";
import { getDb, newUid } from "@/progress/db";
import { rowSender, syncRows, type SendRowsFn } from "@/progress/rowSync";
import { writingRowSchema } from "@/server/syncSchema";
import type { WritingFeedback } from "./feedback";

/** One writing: the text, and the AI feedback once it has been graded (null until then). */
export type WritingAttempt = {
  uid: string;
  part: WritingPart;
  promptId: string;
  text: string;
  words: number;
  durationMs: number;
  result: WritingFeedback | null;
  at: number;
  updatedAt: number;
};

export const WRITING_CHANGED = "english:writing-changed";

const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(WRITING_CHANGED));
};

/** Saves a writing (graded or not) and returns its uid. */
/**
 * Saves a writing. With `replace`, the same ungraded attempt is updated instead of adding a copy
 * (a graded one is never overwritten: a new attempt is made).
 */
export async function saveWriting(a: Omit<WritingAttempt, "uid" | "updatedAt">, now = Date.now(), replace?: string): Promise<string> {
  const db = await getDb();
  const old = replace ? await db?.writingAttempts.get(replace) : undefined;
  const uid = old && old.result === null ? old.uid : newUid();
  if (!db) return uid;
  await db.writingAttempts.put({ ...a, uid, updatedAt: now });
  changed();
  return uid;
}

export async function setWritingResult(uid: string, result: WritingFeedback, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.writingAttempts.update(uid, { result, updatedAt: now });
  changed();
}

/** Newest first. */
export async function getWritings(): Promise<WritingAttempt[]> {
  const db = await getDb();
  if (!db) return [];
  return (await db.writingAttempts.toArray()).sort((a, b) => b.at - a.at);
}

export async function syncWriting(send: SendRowsFn<WritingAttempt>): Promise<{ ok: boolean }> {
  const db = await getDb();
  if (!db) return { ok: false };
  const r = await syncRows({
    key: "writing-sync",
    local: await db.writingAttempts.toArray(),
    idOf: (w) => w.uid,
    send,
    put: async (rows) => {
      await db.writingAttempts.bulkPut(rows);
      changed();
    },
    valid: (w) => writingRowSchema.safeParse(w).success,
  });
  return { ok: r.ok };
}

export const sendWritingToServer = rowSender<WritingAttempt>("/api/sync/writing", "writings");
