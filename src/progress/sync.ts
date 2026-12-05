import type { Level } from "@/content/schema/reading";
import type { ExamType } from "@/content/schema/exam";
import { getDb } from "./db";

export type RemoteAttempt = {
  uid: string;
  itemId: string;
  type: ExamType;
  level: Level;
  correct: number;
  total: number;
  at: number;
};

/** Envía los intentos locales y recibe todos los de la cuenta. */
export type SendFn = (local: RemoteAttempt[]) => Promise<RemoteAttempt[]>;

/**
 * Sincroniza el progreso con la cuenta: sube lo local, baja lo que falte.
 * Si algo falla, los datos locales quedan como estaban.
 */
export async function syncAttempts(send: SendFn): Promise<{ ok: boolean; added: number }> {
  try {
    const db = await getDb();
    if (!db) return { ok: false, added: 0 };
    const local = (await db.attempts.toArray()).filter((a) => a.uid) as (RemoteAttempt & { id?: number })[];
    const remote = await send(local.map(({ uid, itemId, type, level, correct, total, at }) => ({ uid, itemId, type, level, correct, total, at })));
    const known = new Set(local.map((a) => a.uid));
    const missing = remote.filter((r) => !known.has(r.uid));
    if (missing.length) await db.attempts.bulkAdd(missing);
    return { ok: true, added: missing.length };
  } catch {
    return { ok: false, added: 0 };
  }
}

/** Envío real al servidor de la app. */
export const sendToServer: SendFn = async (local) => {
  const res = await fetch("/api/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attempts: local }),
  });
  if (!res.ok) throw new Error(`sync ${res.status}`);
  const data = (await res.json()) as { attempts: RemoteAttempt[] };
  return data.attempts;
};
