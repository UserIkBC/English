import "server-only";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Query = (sql: string, params: unknown[]) => Promise<{ rows: any[] }>;

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });

/** The day (YYYY-MM-DD) in Madrid: the AI limit starts again at Madrid midnight. */
export function madridDay(now: number): string {
  return DAY.format(new Date(now));
}

export const USAGE_SQL = {
  consume: `insert into ai_usage (user_id, day, count) values ($1, $2, 1)
    on conflict (user_id, day) do update set count = ai_usage.count + 1
    where ai_usage.count < $3
    returning count`,
  read: `select count from ai_usage where user_id = $1 and day = $2`,
  refund: `update ai_usage set count = greatest(count - $3, 0) where user_id = $1 and day = $2`,
} as const;

/** Counts one AI call if the user still has room today. */
export async function consumeAi(q: Query, userId: string, now: number, limit: number): Promise<{ ok: boolean; used: number }> {
  if (limit <= 0) return { ok: false, used: 0 };
  const r = await q(USAGE_SQL.consume, [userId, madridDay(now), limit]);
  if (r.rows.length) return { ok: true, used: Number(r.rows[0].count) };
  return { ok: false, used: await usedToday(q, userId, now) };
}

export async function usedToday(q: Query, userId: string, now: number): Promise<number> {
  const r = await q(USAGE_SQL.read, [userId, madridDay(now)]);
  return r.rows.length ? Number(r.rows[0].count) : 0;
}

/** Gives back calls that produced nothing (the request failed), so they don't count towards today's limit. */
export async function refundAi(q: Query, userId: string, now: number, calls: number): Promise<void> {
  if (calls > 0) await q(USAGE_SQL.refund, [userId, madridDay(now), calls]);
}
