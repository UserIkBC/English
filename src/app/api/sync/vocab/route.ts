import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { pool } from "@/server/db";
import { syncVocabBodySchema } from "@/server/syncSchema";

/**
 * Uploads the device's vocabulary state and returns the account's.
 * Cards and own words: the newest updated_at wins. Reviews and reports: insert once by id.
 * The review log is not returned.
 */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: "Not signed in" }, { status: 401 });

  const parsed = syncVocabBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid data" }, { status: 400 });

  const userId = session.user.id;
  const { cards, reviews, custom, reports, prefs = [], extraExamples = [] } = parsed.data;
  const client = await pool.connect();
  try {
    await client.query("begin");
    if (cards.length) {
      await client.query(
        `insert into vocab_card (user_id, item_id, data, updated_at)
         select $1, e->>'itemId', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
         on conflict (user_id, item_id) do update set data = excluded.data, updated_at = excluded.updated_at
         where excluded.updated_at > vocab_card.updated_at`,
        [userId, JSON.stringify(cards)],
      );
    }
    if (custom.length) {
      await client.query(
        `insert into vocab_custom (user_id, id, data, updated_at)
         select $1, e->>'id', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
         on conflict (user_id, id) do update set data = excluded.data, updated_at = excluded.updated_at
         where excluded.updated_at > vocab_custom.updated_at`,
        [userId, JSON.stringify(custom)],
      );
    }
    if (reviews.length) {
      await client.query(
        `insert into vocab_review (id, user_id, item_id, at, rating, mode, correct)
         select * from unnest($1::text[], $2::text[], $3::text[], $4::bigint[], $5::text[], $6::text[], $7::boolean[])
         on conflict (id) do nothing`,
        [
          reviews.map((r) => r.uid),
          reviews.map(() => userId),
          reviews.map((r) => r.itemId),
          reviews.map((r) => r.at),
          reviews.map((r) => r.rating),
          reviews.map((r) => r.mode),
          reviews.map((r) => r.correct),
        ],
      );
    }
    if (reports.length) {
      await client.query(
        `insert into content_report (id, user_id, item_id, comment, at)
         select * from unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::bigint[])
         on conflict (id) do nothing`,
        [reports.map((r) => r.uid), reports.map(() => userId), reports.map((r) => r.itemId), reports.map((r) => r.comment), reports.map((r) => r.at)],
      );
    }
    if (prefs.length) {
      await client.query(
        `insert into user_pref (user_id, key, data, updated_at)
         select $1, e->>'key', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
         on conflict (user_id, key) do update set data = excluded.data, updated_at = excluded.updated_at
         where excluded.updated_at > user_pref.updated_at`,
        [userId, JSON.stringify(prefs)],
      );
    }
    if (extraExamples.length) {
      await client.query(
        `insert into vocab_extra_example (id, user_id, item_id, data, updated_at)
         select e->>'uid', $1, e->>'itemId', e, (e->>'updatedAt')::bigint from jsonb_array_elements($2::jsonb) e
         on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at
         where excluded.updated_at > vocab_extra_example.updated_at and vocab_extra_example.user_id = excluded.user_id`,
        [userId, JSON.stringify(extraExamples)],
      );
    }
    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }

  // The review log is upload-only: returning it would grow every response with every review.
  const [c, w, p, u, x] = await Promise.all([
    pool.query(`select data from vocab_card where user_id = $1`, [userId]),
    pool.query(`select data from vocab_custom where user_id = $1`, [userId]),
    pool.query(`select id as uid, item_id as "itemId", comment, at::float8 as at from content_report where user_id = $1 order by at`, [userId]),
    pool.query(`select data from user_pref where user_id = $1`, [userId]),
    pool.query(`select data from vocab_extra_example where user_id = $1`, [userId]),
  ]);
  return Response.json({
    cards: c.rows.map((x) => x.data),
    custom: w.rows.map((x) => x.data),
    reports: p.rows,
    prefs: u.rows.map((x) => x.data),
    extraExamples: x.rows.map((r) => r.data),
  });
}
