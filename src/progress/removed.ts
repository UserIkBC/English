import { getDb } from "./db";
import { ATTEMPT_RECORDED } from "./attempts";
import { MOCK_RECORDED } from "./mocks";
import { SPEAKING_CHANGED } from "@/speaking/attempts";
import { WRITING_CHANGED } from "@/writing/attempts";

export type RemovedKind = "attempt" | "mock" | "writing" | "speaking";
/** A result the user deleted. Kept so the deletion reaches the account and every other device. */
export type Removed = { uid: string; kind: RemovedKind; at: number };

const EVENT: Record<RemovedKind, string> = { attempt: ATTEMPT_RECORDED, mock: MOCK_RECORDED, writing: WRITING_CHANGED, speaking: SPEAKING_CHANGED };
export const REMOVED_CHANGED = "english:removed-changed";

/** Deletes the rows with these uids from their tables on this device. `local:<id>` is a practice attempt never synced. */
async function deleteRows(items: { kind: RemovedKind; uid: string }[]): Promise<Set<RemovedKind>> {
  const db = await getDb();
  const touched = new Set<RemovedKind>();
  if (!db) return touched;
  for (const { kind, uid } of items) {
    let n = 0;
    if (kind === "attempt") {
      if (uid.startsWith("local:")) {
        const id = Number(uid.slice(6));
        if (Number.isInteger(id)) {
          await db.attempts.delete(id);
          n = 1;
        }
      } else n = await db.attempts.where("uid").equals(uid).delete();
    } else if (kind === "mock") n = await db.mocks.where("uid").equals(uid).delete();
    else if (kind === "writing") {
      n = (await db.writingAttempts.get(uid)) ? 1 : 0;
      await db.writingAttempts.delete(uid);
    } else {
      n = (await db.speakingAttempts.get(uid)) ? 1 : 0;
      await db.speakingAttempts.delete(uid);
    }
    if (n) touched.add(kind);
  }
  return touched;
}

function notify(kinds: Iterable<RemovedKind>) {
  if (typeof window === "undefined") return;
  for (const k of kinds) window.dispatchEvent(new Event(EVENT[k]));
  window.dispatchEvent(new Event(REMOVED_CHANGED));
}

/** Deletes results from your progress here and, at the next sync, from your account and other devices. */
export async function removeResults(items: { kind: RemovedKind; uid: string }[], now = Date.now()): Promise<void> {
  const db = await getDb();
  if (!db || !items.length) return;
  const touched = await deleteRows(items);
  const synced = items.filter((i) => !i.uid.startsWith("local:"));
  if (synced.length) await db.removed.bulkPut(synced.map((i) => ({ ...i, at: now })));
  notify(touched.size ? touched : items.map((i) => i.kind));
}

export async function getRemoved(): Promise<Removed[]> {
  const db = await getDb();
  return db ? db.removed.toArray() : [];
}

/** Sends this device's deletions and returns every deletion on the account. */
export type SendRemovedFn = (rows: Removed[]) => Promise<Removed[]>;

/** Runs before the other syncs, so a result deleted elsewhere is gone here before it can be uploaded again. */
export async function syncRemoved(send: SendRemovedFn): Promise<{ ok: boolean }> {
  try {
    const db = await getDb();
    if (!db) return { ok: false };
    const local = await db.removed.toArray();
    const remote = await send(local);
    const known = new Set(local.map((r) => r.uid));
    const fresh = remote.filter((r) => !known.has(r.uid));
    if (fresh.length) {
      await db.removed.bulkPut(fresh);
      const touched = await deleteRows(fresh);
      if (touched.size) notify(touched);
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export const sendRemovedToServer: SendRemovedFn = async (rows) => {
  const res = await fetch("/api/sync/removed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ removed: rows }) });
  if (!res.ok) throw new Error(`sync removed ${res.status}`);
  return ((await res.json()) as { removed: Removed[] }).removed;
};
