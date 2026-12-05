import { READING_TYPES, type Level, type ReadingType } from "@/content/schema/reading";
import { getDb, newUid, resetDb } from "./db";

export type Attempt = {
  id?: number;
  /** Identificador único del intento (también en la cuenta). */
  uid?: string;
  itemId: string;
  type: ReadingType;
  level: Level;
  correct: number;
  total: number;
  at: number;
};

export async function storageAvailable(): Promise<boolean> {
  return (await getDb()) !== null;
}

export const ATTEMPT_RECORDED = "english:attempt-recorded";

export async function recordAttempt(a: Omit<Attempt, "id" | "uid">): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    await db.attempts.add({ ...a, uid: newUid() });
    if (typeof window !== "undefined") window.dispatchEvent(new Event(ATTEMPT_RECORDED));
    return true;
  } catch {
    return false;
  }
}

export async function getAttempts(): Promise<Attempt[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    return await db.attempts.orderBy("at").toArray();
  } catch {
    return [];
  }
}

export function statsByType(attempts: Attempt[]): Record<ReadingType, { items: number; accuracy: number | null }> {
  const out = {} as Record<ReadingType, { items: number; accuracy: number | null }>;
  for (const t of READING_TYPES) {
    const mine = attempts.filter((a) => a.type === t.id);
    const total = mine.reduce((n, a) => n + a.total, 0);
    const correct = mine.reduce((n, a) => n + a.correct, 0);
    out[t.id] = {
      items: new Set(mine.map((a) => a.itemId)).size,
      accuracy: total === 0 ? null : Math.round((correct / total) * 100),
    };
  }
  return out;
}

/** Solo para tests. */
export async function _resetDbForTests() {
  await resetDb();
}
