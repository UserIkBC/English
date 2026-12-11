import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncRemovedBodySchema } from "@/server/syncSchema";

const TABLE = { attempt: "attempt", mock: "mock_result", writing: "writing_attempt", speaking: "speaking_attempt" } as const;

/**
 * Results the user deleted: stores them, deletes those rows from the account (so they leave the
 * progress everywhere) and returns every deletion of the account. The other sync routes refuse
 * to store a deleted result again.
 */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncRemovedBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const list = parsed.data.removed;
  if (list.length) {
    await pool.query(
      `insert into removed_result (user_id, id, kind, at)
       select $1, * from unnest($2::text[], $3::text[], $4::bigint[])
       on conflict (user_id, id) do nothing`,
      [userId, list.map((r) => r.uid), list.map((r) => r.kind), list.map((r) => r.at)],
    );
    for (const [kind, table] of Object.entries(TABLE)) {
      const ids = list.filter((r) => r.kind === kind).map((r) => r.uid);
      if (ids.length) await pool.query(`delete from ${table} where user_id = $1 and id = any($2::text[])`, [userId, ids]);
    }
  }
  const { rows } = await pool.query(`select id as uid, kind, at::float8 as at from removed_result where user_id = $1 order by at`, [userId]);
  return Response.json({ removed: rows });
}
