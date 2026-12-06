import { getDb, newUid } from "./db";

export type MockKind = "reading" | "listening";

/** Resultado de un simulacro completo. */
export type MockResult = {
  id?: number;
  uid: string;
  kind: MockKind;
  /** Nota orientativa en la Cambridge English Scale. */
  score: number;
  cefr: string;
  correct: number;
  total: number;
  durationMs: number;
  at: number;
};

export const MOCK_RECORDED = "english:mock-recorded";

export async function recordMock(m: Omit<MockResult, "id" | "uid">): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    await db.mocks.add({ ...m, uid: newUid() });
    if (typeof window !== "undefined") window.dispatchEvent(new Event(MOCK_RECORDED));
    return true;
  } catch {
    return false;
  }
}

export async function getMocks(): Promise<MockResult[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    return await db.mocks.orderBy("at").toArray();
  } catch {
    return [];
  }
}

/** Último simulacro; con `kind`, el último de ese tipo. */
export async function latestMock(kind?: MockKind): Promise<MockResult | null> {
  const all = (await getMocks()).filter((m) => !kind || m.kind === kind);
  return all.length ? all[all.length - 1] : null;
}

export type SendMocksFn = (local: MockResult[]) => Promise<MockResult[]>;

/** Igual que los intentos: sube lo local, baja lo que falte; si falla, no toca nada. */
export async function syncMocks(send: SendMocksFn): Promise<{ ok: boolean; added: number }> {
  try {
    const db = await getDb();
    if (!db) return { ok: false, added: 0 };
    const local = await db.mocks.toArray();
    const remote = await send(local.map(withoutId));
    const known = new Set(local.map((m) => m.uid));
    const missing = remote.filter((r) => !known.has(r.uid)).map(withoutId);
    if (missing.length) await db.mocks.bulkAdd(missing);
    return { ok: true, added: missing.length };
  } catch {
    return { ok: false, added: 0 };
  }
}

export const sendMocksToServer: SendMocksFn = async (local) => {
  const res = await fetch("/api/sync/mocks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mocks: local }),
  });
  if (!res.ok) throw new Error(`sync mocks ${res.status}`);
  return ((await res.json()) as { mocks: MockResult[] }).mocks;
};

function withoutId(m: MockResult): MockResult {
  const copy = { ...m };
  delete copy.id;
  return copy;
}
