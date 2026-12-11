import type { SpeakingPartId } from "@/content/schema/speaking";
import { getDb, newUid } from "@/progress/db";
import { rowSender, syncRows, type SendRowsFn } from "@/progress/rowSync";
import { speakingRowSchema } from "@/server/syncSchema";
import type { SpeakingFeedback } from "./feedback";

/** One graded Speaking answer. The audio is not kept: only what the examiner said about it. */
export type SpeakingAttempt = {
  uid: string;
  part: SpeakingPartId;
  itemId: string;
  seconds: number;
  result: SpeakingFeedback;
  at: number;
  updatedAt: number;
};

export const SPEAKING_CHANGED = "english:speaking-changed";
const changed = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SPEAKING_CHANGED));
};

export async function saveSpeaking(a: Omit<SpeakingAttempt, "uid" | "updatedAt">, now = Date.now()): Promise<string> {
  const uid = newUid();
  const db = await getDb();
  if (!db) return uid;
  await db.speakingAttempts.put({ ...a, uid, updatedAt: now });
  changed();
  return uid;
}

/** Newest first. */
export async function getSpeakings(): Promise<SpeakingAttempt[]> {
  const db = await getDb();
  if (!db) return [];
  return (await db.speakingAttempts.toArray()).sort((a, b) => b.at - a.at);
}

export async function syncSpeaking(send: SendRowsFn<SpeakingAttempt>): Promise<{ ok: boolean }> {
  const db = await getDb();
  if (!db) return { ok: false };
  const r = await syncRows({
    key: "speaking-sync",
    local: await db.speakingAttempts.toArray(),
    idOf: (s) => s.uid,
    send,
    put: async (rows) => {
      await db.speakingAttempts.bulkPut(rows);
      changed();
    },
    valid: (s) => speakingRowSchema.safeParse(s).success,
  });
  return { ok: r.ok };
}

export const sendSpeakingToServer = rowSender<SpeakingAttempt>("/api/sync/speaking", "speakings");
