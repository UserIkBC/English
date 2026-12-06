/** A row that syncs by "newest updatedAt wins". */
export type SyncRow = { updatedAt: number };

/** Sends rows changed since the last sync and receives rows the account changed after `since`. */
export type SendRowsFn<T> = (rows: T[], since: number) => Promise<T[]>;

const BATCH = 20;

function readMark(key: string): number {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function writeMark(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value));
  } catch {}
}

/**
 * Two watermarks in localStorage keep requests small:
 * `<key>:sent` — local rows with updatedAt at or above it still need sending (at most 20 per sync, oldest first);
 * `<key>:pulled` — newest updatedAt received from the account.
 * Incoming rows replace local ones only when newer. If sending fails, nothing changes.
 */
export async function syncRows<T extends SyncRow>(opts: {
  key: string;
  local: T[];
  idOf: (row: T) => string;
  send: SendRowsFn<T>;
  put: (rows: T[]) => Promise<void>;
  valid?: (row: T) => boolean;
}): Promise<{ ok: boolean; received: number }> {
  const sentKey = `${opts.key}:sent`;
  const pulledKey = `${opts.key}:pulled`;
  try {
    const sentMark = readMark(sentKey);
    const outgoing = opts.local
      .filter((r) => r.updatedAt >= sentMark && (opts.valid?.(r) ?? true))
      .sort((a, b) => a.updatedAt - b.updatedAt)
      .slice(0, BATCH);
    const remote = await opts.send(outgoing, readMark(pulledKey));
    if (outgoing.length) writeMark(sentKey, outgoing[outgoing.length - 1].updatedAt + 1);
    if (remote.length) writeMark(pulledKey, Math.max(readMark(pulledKey), ...remote.map((r) => r.updatedAt)));

    const byId = new Map(opts.local.map((r) => [opts.idOf(r), r]));
    const newer = remote.filter((r) => r.updatedAt > (byId.get(opts.idOf(r))?.updatedAt ?? -1));
    if (newer.length) await opts.put(newer);
    return { ok: true, received: newer.length };
  } catch {
    return { ok: false, received: 0 };
  }
}

/** POST helper for the row sync routes: `{ [field]: rows, since }` → `{ [field]: rows }`. */
export function rowSender<T>(url: string, field: string): SendRowsFn<T> {
  return async (rows, since) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: rows, since }),
    });
    if (!res.ok) throw new Error(`sync ${url} ${res.status}`);
    return ((await res.json()) as Record<string, T[]>)[field];
  };
}
