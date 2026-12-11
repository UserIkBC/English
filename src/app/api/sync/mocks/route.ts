import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncMocksBodySchema } from "@/server/syncSchema";

/** Sube los resultados de simulacros del dispositivo y devuelve todos los de la cuenta. */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncMocksBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const list = parsed.data.mocks;
  if (list.length) {
    await pool.query(
      `insert into mock_result (id, user_id, kind, score, cefr, correct, total, duration_ms, at)
       select * from unnest($1::text[], $2::text[], $3::text[], $4::int[], $5::text[], $6::int[], $7::int[], $8::int[], $9::bigint[]) as t(id, user_id, kind, score, cefr, correct, total, duration_ms, at)
       where not exists (select 1 from removed_result r where r.user_id = t.user_id and r.id = t.id)
       on conflict (id) do nothing`,
      [
        list.map((m) => m.uid),
        list.map(() => userId),
        list.map((m) => m.kind),
        list.map((m) => m.score),
        list.map((m) => m.cefr),
        list.map((m) => m.correct),
        list.map((m) => m.total),
        list.map((m) => m.durationMs),
        list.map((m) => m.at),
      ],
    );
  }

  const { rows } = await pool.query(
    `select id as uid, kind, score, cefr, correct, total, duration_ms as "durationMs", at::float8 as at
     from mock_result where user_id = $1 order by at`,
    [userId],
  );
  return Response.json({ mocks: rows });
}
