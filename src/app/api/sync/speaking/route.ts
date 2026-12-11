import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncSpeakingBodySchema } from "@/server/syncSchema";

/**
 * Uploads graded Speaking answers (the newest updatedAt wins) and returns
 * the account's answers written after the server cursor `since`, in write order, 20 at a time.
 */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncSpeakingBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const { speakings, since } = parsed.data;
  if (speakings.length) {
    await pool.query(
      `insert into speaking_attempt (user_id, id, data, updated_at)
       select $1, e->>'uid', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
       where not exists (select 1 from removed_result r where r.user_id = $1 and r.id = e->>'uid')
       on conflict (user_id, id) do update set data = excluded.data, updated_at = excluded.updated_at, seq = nextval('sync_seq')
       where excluded.updated_at > speaking_attempt.updated_at`,
      [userId, JSON.stringify(speakings)],
    );
  }
  const r = await pool.query(`select data, seq from speaking_attempt where user_id = $1 and seq > $2 order by seq limit 20`, [userId, since]);
  const cursor = r.rows.length ? Number(r.rows[r.rows.length - 1].seq) : since;
  return Response.json({ speakings: r.rows.map((x) => x.data), cursor });
}
