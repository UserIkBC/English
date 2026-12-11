import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncWritingBodySchema } from "@/server/syncSchema";

/**
 * Uploads changed writings (the newest updatedAt wins) and returns the account's writings
 * written after the server cursor `since`, in write order, 50 at a time.
 */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncWritingBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const { writings, since } = parsed.data;
  if (writings.length) {
    await pool.query(
      `insert into writing_attempt (id, user_id, part, prompt_id, data, updated_at)
       select e->>'uid', $1, (e->>'part')::int, e->>'promptId', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
       where not exists (select 1 from removed_result r where r.user_id = $1 and r.id = e->>'uid')
       on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at, seq = nextval('sync_seq')
       where excluded.updated_at > writing_attempt.updated_at and writing_attempt.user_id = excluded.user_id`,
      [userId, JSON.stringify(writings)],
    );
  }
  const r = await pool.query(`select data, seq from writing_attempt where user_id = $1 and seq > $2 order by seq limit 50`, [userId, since]);
  const cursor = r.rows.length ? Number(r.rows[r.rows.length - 1].seq) : since;
  return Response.json({ writings: r.rows.map((x) => x.data), cursor });
}
