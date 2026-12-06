import { afterEach, describe, expect, it } from "vitest";
import { syncRows, type SendRowsFn } from "./rowSync";

type Row = { id: string; updatedAt: number };

/** Like the real routes: newest updatedAt wins, and every accepted write gets the next server sequence number. */
function seqServer(limit = 50) {
  const rows = new Map<string, Row & { seq: number }>();
  let seq = 0;
  const send: SendRowsFn<Row> = async (local, since) => {
    for (const r of local) if (r.updatedAt > (rows.get(r.id)?.updatedAt ?? -1)) rows.set(r.id, { ...r, seq: ++seq });
    const out = [...rows.values()].filter((r) => r.seq > since).sort((a, b) => a.seq - b.seq).slice(0, limit);
    return { rows: out.map((r) => ({ id: r.id, updatedAt: r.updatedAt })), cursor: out.length ? out[out.length - 1].seq : since };
  };
  return { send };
}

/** One device: its own rows and localStorage namespace. */
function device(name: string, send: SendRowsFn<Row>) {
  const local: Row[] = [];
  return {
    local,
    sync: () =>
      syncRows({
        key: `test-${name}`,
        local: [...local],
        idOf: (r) => r.id,
        send,
        put: async (rows) => {
          for (const r of rows) {
            const i = local.findIndex((x) => x.id === r.id);
            if (i >= 0) local[i] = r;
            else local.push(r);
          }
        },
      }),
  };
}

afterEach(() => localStorage.clear());

describe("syncRows", () => {
  it("a row uploaded later with an older device clock still reaches the other device", async () => {
    const server = seqServer();
    const a = device("a", server.send);
    const b = device("b", server.send);
    a.local.push({ id: "from-a", updatedAt: 11_000 });
    await a.sync();
    b.local.push({ id: "from-b", updatedAt: 10_000 });
    await b.sync();
    await a.sync();
    expect(a.local.map((r) => r.id).sort()).toEqual(["from-a", "from-b"]);
  });

  it("rows with the same updatedAt across a page boundary are all received", async () => {
    const server = seqServer(2);
    const a = device("a", server.send);
    for (let i = 0; i < 5; i++) a.local.push({ id: `r${i}`, updatedAt: 500 });
    for (let i = 0; i < 3; i++) await a.sync();
    const b = device("b", server.send);
    for (let i = 0; i < 4; i++) await b.sync();
    expect(b.local).toHaveLength(5);
  });
});
