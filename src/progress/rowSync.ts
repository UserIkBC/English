/** A row that syncs by "newest updatedAt wins". */
export type SyncRow = { updatedAt: number };

/**
 * Sends rows changed since the last sync and receives the account's rows written after the
 * server cursor `since`, plus the cursor to ask from next time.
 */
export type SendRowsFn<T> = (rows: T[], since: number) => Promise<{ rows: T[]; cursor: number }>;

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
 * `<key>:cursor` — the server's write sequence up to which rows have been received. It comes from the
 *   server, not from device clocks, so a row uploaded late by a device with an older clock is still pulled.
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
  const cursorKey = `${opts.key}:cursor`;
  try {
    const sentMark = readMark(sentKey);
    const outgoing = opts.local
      .filter((r) => r.updatedAt >= sentMark && (opts.valid?.(r) ?? true))
      .sort((a, b) => a.updatedAt - b.updatedAt)
      .slice(0, BATCH);
    const { rows: remote, cursor } = await opts.send(outgoing, readMark(cursorKey));
    if (outgoing.length) {
      // A full batch may have left rows with the same updatedAt behind: send that instant again next time.
      const last = outgoing[outgoing.length - 1].updatedAt;
      writeMark(sentKey, outgoing.length === BATCH ? last : last + 1);
    }
    writeMark(cursorKey, Math.max(readMark(cursorKey), cursor));

    const byId = new Map(opts.local.map((r) => [opts.idOf(r), r]));
    const newer = remote.filter((r) => r.updatedAt > (byId.get(opts.idOf(r))?.updatedAt ?? -1));
    if (newer.length) await opts.put(newer);
    return { ok: true, received: newer.length };
  } catch {
    return { ok: false, received: 0 };
  }
}

/** POST helper for the row sync routes: `{ [field]: rows, since }` → `{ [field]: rows, cursor }`. */
export function rowSender<T>(url: string, field: string): SendRowsFn<T> {
  return async (rows, since) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: rows, since }),
    });
    if (!res.ok) throw new Error(`sync ${url} ${res.status}`);
    const body = (await res.json()) as Record<string, unknown>;
    return { rows: (body[field] as T[]) ?? [], cursor: Number(body.cursor) || since };
  };
}
