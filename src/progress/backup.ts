import { z } from "zod";
import { getDb } from "./db";
import { REVIEWS_SENT_KEY } from "@/vocab/sync";
import { SYNCED } from "@/account/AccountSync";

/** Tables copied to the backup file. Attempts and mocks have local auto-increment ids: they merge by uid. */
const BY_UID = ["attempts", "mocks"] as const;
const BY_KEY = [
  "vocabCards",
  "vocabReviews",
  "vocabCustom",
  "contentReports",
  "prefs",
  "writingAttempts",
  "aiChats",
  "vocabExtraExamples",
  "notes",
  "speakingAttempts",
  "removed",
] as const;
const TABLES = [...BY_UID, ...BY_KEY] as const;
type TableName = (typeof TABLES)[number];

const STORIES_KEY = "english:read-stories";
/** Watermarks of the account sync: cleared after a restore so the restored rows are uploaded again. */
const SENT_MARKS = ["ai-chats-sync:sent", "notes-sync:sent", "writing-sync:sent", "speaking-sync:sent", REVIEWS_SENT_KEY];

export type Backup = {
  app: "english";
  version: 1;
  exportedAt: number;
  tables: Partial<Record<TableName, Record<string, unknown>[]>>;
  readStories: string[];
};

const backupSchema = z.object({
  app: z.literal("english"),
  version: z.literal(1),
  exportedAt: z.number().optional(),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
  readStories: z.array(z.string()).optional(),
});

/** Everything saved on this device, as one JSON-ready object. */
export async function exportBackup(now = Date.now()): Promise<Backup> {
  const db = await getDb();
  const tables: Backup["tables"] = {};
  if (db) {
    for (const t of TABLES) tables[t] = (await db.table(t).toArray()) as Record<string, unknown>[];
  }
  let readStories: string[] = [];
  try {
    const raw = JSON.parse(localStorage.getItem(STORIES_KEY) ?? "[]");
    if (Array.isArray(raw)) readStories = raw.filter((x): x is string => typeof x === "string");
  } catch {}
  return { app: "english", version: 1, exportedAt: now, tables, readStories };
}

function updatedAt(row: Record<string, unknown> | undefined): number {
  return typeof row?.updatedAt === "number" ? row.updatedAt : -1;
}

/**
 * Restores a backup by merging it with what is on this device: nothing is deleted, rows already
 * here are kept unless the backup has a newer version, and attempts/mocks are never duplicated.
 */
export async function importBackup(raw: unknown): Promise<{ ok: boolean; added: number }> {
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, added: 0 };
  const db = await getDb();
  if (!db) return { ok: false, added: 0 };
  const data = parsed.data;
  let added = 0;
  try {
    await db.transaction("rw", [...TABLES], async () => {
      // Results deleted here or in the backup stay deleted.
      const removed = new Set<unknown>([...(await db.table("removed").toArray()).map((r) => r.uid), ...(data.tables.removed ?? []).map((r) => r.uid)]);
      for (const t of BY_UID) {
        const table = db.table(t);
        for (const row of data.tables[t] ?? []) {
          if (typeof row.uid !== "string" || removed.has(row.uid)) continue;
          if (await table.where("uid").equals(row.uid).count()) continue;
          const { id: _id, ...rest } = row;
          void _id;
          await table.add(rest);
          added++;
        }
      }
      for (const t of BY_KEY) {
        const table = db.table(t);
        const key = table.schema.primKey.keyPath as string;
        for (const row of data.tables[t] ?? []) {
          const id = row[key];
          if (typeof id !== "string" && typeof id !== "number") continue;
          if (t !== "removed" && removed.has(row.uid)) continue;
          const current = (await table.get(id)) as Record<string, unknown> | undefined;
          if (current && updatedAt(row) <= updatedAt(current)) continue;
          await table.put(row);
          added++;
        }
      }
    });
  } catch {
    return { ok: false, added: 0 };
  }

  try {
    const stories = new Set<string>([...JSON.parse(localStorage.getItem(STORIES_KEY) ?? "[]"), ...(data.readStories ?? [])]);
    localStorage.setItem(STORIES_KEY, JSON.stringify([...stories]));
    for (const k of SENT_MARKS) localStorage.removeItem(k);
  } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SYNCED));
  return { ok: true, added };
}
