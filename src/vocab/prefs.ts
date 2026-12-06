import { getDb } from "@/progress/db";
import { VOCAB_CHANGED } from "./deck";

/** A small preference saved on the device and synced with the account (newest updatedAt wins). */
export type PrefRow = { key: string; value: unknown; updatedAt: number };

export const PRACTICE_FILTERS_KEY = "practiceFilters";

export async function getPref<T>(key: string): Promise<T | undefined> {
  const db = await getDb();
  return (await db?.prefs.get(key))?.value as T | undefined;
}

export async function setPref(key: string, value: unknown, now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.prefs.put({ key, value, updatedAt: now });
  if (typeof window !== "undefined") window.dispatchEvent(new Event(VOCAB_CHANGED));
}
