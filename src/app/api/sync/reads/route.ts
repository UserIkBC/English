import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncReadsBodySchema } from "@/server/syncSchema";

/** Sube las historias leídas en el dispositivo y devuelve todas las de la cuenta. */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "No has iniciado sesión" }, { status: 401 });

  const parsed = syncReadsBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Datos no válidos" }, { status: 400 });

  const userId = session.user.id;
  const list = parsed.data.reads;
  if (list.length) {
    await pool.query(
      `insert into story_read (user_id, story_id, at)
       select $1, unnest($2::text[]), $3
       on conflict (user_id, story_id) do nothing`,
      [userId, list, Date.now()],
    );
  }

  const { rows } = await pool.query<{ story_id: string }>(`select story_id from story_read where user_id = $1 order by at`, [userId]);
  return Response.json({ reads: rows.map((r) => r.story_id) });
}
