import { describe, expect, it } from "vitest";
import { consumeAi, madridDay, usedToday, USAGE_SQL, type Query } from "./usage";

/** In-memory ai_usage table that understands the two statements usage.ts runs. */
function fakeQuery(): Query {
  const rows = new Map<string, number>();
  return async (sql, params) => {
    const [userId, day] = params as [string, string, number?];
    const key = `${userId}|${day}`;
    if (sql === USAGE_SQL.consume) {
      const limit = params[2] as number;
      const n = rows.get(key) ?? 0;
      if (n >= limit) return { rows: [] };
      rows.set(key, n + 1);
      return { rows: [{ count: n + 1 }] };
    }
    if (sql === USAGE_SQL.read) return { rows: rows.has(key) ? [{ count: rows.get(key) }] : [] };
    throw new Error(`unexpected sql: ${sql}`);
  };
}

const NOW = Date.UTC(2026, 11, 6, 12, 0);

describe("madridDay", () => {
  it("switches at Madrid midnight, not UTC", () => {
    expect(madridDay(Date.UTC(2026, 11, 6, 22, 59))).toBe("2026-12-06");
    expect(madridDay(Date.UTC(2026, 11, 6, 23, 0))).toBe("2026-12-07");
  });

  it("follows summer time", () => {
    expect(madridDay(Date.UTC(2026, 6, 1, 21, 59))).toBe("2026-07-01");
    expect(madridDay(Date.UTC(2026, 6, 1, 22, 0))).toBe("2026-07-02");
  });
});

describe("consumeAi", () => {
  it("refuses once the limit is reached and starts again the next day", async () => {
    const q = fakeQuery();
    for (let i = 0; i < 3; i++) expect((await consumeAi(q, "u", NOW, 3)).ok).toBe(true);
    expect(await consumeAi(q, "u", NOW, 3)).toEqual({ ok: false, used: 3 });
    expect((await consumeAi(q, "u", NOW + 86_400_000, 3)).ok).toBe(true);
  });

  it("counts each user separately", async () => {
    const q = fakeQuery();
    await consumeAi(q, "a", NOW, 1);
    expect((await consumeAi(q, "b", NOW, 1)).ok).toBe(true);
    expect(await usedToday(q, "a", NOW)).toBe(1);
    expect(await usedToday(q, "c", NOW)).toBe(0);
  });
});
