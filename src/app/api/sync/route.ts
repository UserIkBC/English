import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncBodySchema } from "@/server/syncSchema";

/** Sube los intentos del dispositivo a la cuenta y devuelve todos los de la cuenta. */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const list = parsed.data.attempts;
  if (list.length) {
    await pool.query(
      `insert into attempt (id, user_id, item_id, type, level, correct, total, at)
       select * from unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::int[], $7::int[], $8::bigint[]) as t(id, user_id, item_id, type, level, correct, total, at)
       where not exists (select 1 from removed_result r where r.user_id = t.user_id and r.id = t.id)
       on conflict (id) do nothing`,
      [
        list.map((a) => a.uid),
        list.map(() => userId),
        list.map((a) => a.itemId),
        list.map((a) => a.type),
        list.map((a) => a.level),
        list.map((a) => a.correct),
        list.map((a) => a.total),
        list.map((a) => a.at),
      ],
    );
  }

  const { rows } = await pool.query(
    `select id as uid, item_id as "itemId", type, level, correct, total, at::float8 as at
     from attempt where user_id = $1 order by at`,
    [userId],
  );
  return Response.json({ attempts: rows });
}
