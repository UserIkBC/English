import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncNotesBodySchema } from "@/server/syncSchema";

/**
 * Uploads changed notes (the newest updatedAt wins, deletions included) and returns
 * the account's notes written after the server cursor `since`, in write order, 20 at a time.
 */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncNotesBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const { notes, since } = parsed.data;
  if (notes.length) {
    await pool.query(
      `insert into note (user_id, id, data, updated_at)
       select $1, e->>'id', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
       on conflict (user_id, id) do update set data = excluded.data, updated_at = excluded.updated_at, seq = nextval('sync_seq')
       where excluded.updated_at > note.updated_at`,
      [userId, JSON.stringify(notes)],
    );
  }
  const r = await pool.query(`select data, seq from note where user_id = $1 and seq > $2 order by seq limit 20`, [userId, since]);
  const cursor = r.rows.length ? Number(r.rows[r.rows.length - 1].seq) : since;
  return Response.json({ notes: r.rows.map((x) => x.data), cursor });
}
