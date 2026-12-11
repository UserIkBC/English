// Crea o actualiza las tablas en la base de datos.
// Uso: npm run db:migrate (lee DATABASE_URL de .env.local)
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "../src/server/auth";
import { pool } from "../src/server/db";

async function main() {
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(authOptions);
  console.log(`Better Auth: ${toBeCreated.length} tablas nuevas, ${toBeAdded.length} con campos nuevos`);
  await runMigrations();

  await pool.query(`
    create table if not exists attempt (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      item_id text not null,
      type text not null,
      level text not null,
      correct int not null,
      total int not null,
      at bigint not null
    );
    create index if not exists attempt_user_idx on attempt (user_id);
  `);
  console.log("Tabla attempt lista");

  await pool.query(`
    create table if not exists mock_result (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      kind text not null,
      score int not null,
      cefr text not null,
      correct int not null,
      total int not null,
      duration_ms int not null,
      at bigint not null
    );
    create index if not exists mock_result_user_idx on mock_result (user_id);
  `);
  console.log("Tabla mock_result lista");

  await pool.query(`
    create table if not exists story_read (
      user_id text not null references "user"(id) on delete cascade,
      story_id text not null,
      at bigint not null,
      primary key (user_id, story_id)
    );
  `);
  console.log("Tabla story_read lista");

  await pool.query(`
    create table if not exists vocab_card (
      user_id text not null references "user"(id) on delete cascade,
      item_id text not null,
      data jsonb not null,
      updated_at bigint not null,
      primary key (user_id, item_id)
    );
    create table if not exists vocab_review (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      item_id text not null,
      at bigint not null,
      rating text not null,
      mode text not null,
      correct boolean not null
    );
    create index if not exists vocab_review_user_idx on vocab_review (user_id);
    create table if not exists vocab_custom (
      user_id text not null references "user"(id) on delete cascade,
      id text not null,
      data jsonb not null,
      updated_at bigint not null,
      primary key (user_id, id)
    );
    create table if not exists content_report (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      item_id text not null,
      comment text not null,
      at bigint not null
    );
    create index if not exists content_report_user_idx on content_report (user_id);
  `);
  console.log("Tablas de vocabulario listas");

  await pool.query(`
    create table if not exists user_pref (
      user_id text not null references "user"(id) on delete cascade,
      key text not null,
      data jsonb not null,
      updated_at bigint not null,
      primary key (user_id, key)
    );
  `);
  console.log("Tabla user_pref lista");

  await pool.query(`
    create table if not exists ai_usage (
      user_id text not null references "user"(id) on delete cascade,
      day text not null,
      count int not null,
      primary key (user_id, day)
    );
    create table if not exists writing_attempt (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      part int not null,
      prompt_id text not null,
      data jsonb not null,
      updated_at bigint not null
    );
    create index if not exists writing_attempt_user_idx on writing_attempt (user_id);
    create table if not exists ai_chat (
      user_id text not null references "user"(id) on delete cascade,
      id text not null,
      data jsonb not null,
      updated_at bigint not null,
      primary key (user_id, id)
    );
    create table if not exists vocab_extra_example (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      item_id text not null,
      data jsonb not null,
      updated_at bigint not null
    );
    create index if not exists vocab_extra_example_user_idx on vocab_extra_example (user_id);
  `);
  console.log("Tablas ai_usage, writing_attempt, ai_chat y vocab_extra_example listas");
  // Write order assigned by the server: the sync cursor (device clocks can't be trusted for it).
  await pool.query(`
    create sequence if not exists sync_seq;
    alter table writing_attempt add column if not exists seq bigint not null default nextval('sync_seq');
    alter table ai_chat add column if not exists seq bigint not null default nextval('sync_seq');
    create index if not exists writing_attempt_seq_idx on writing_attempt (user_id, seq);
    create index if not exists ai_chat_seq_idx on ai_chat (user_id, seq);
  `);
  console.log("Cursor de sincronización (sync_seq) listo");
  await pool.query(`
    create table if not exists note (
      user_id text not null references "user"(id) on delete cascade,
      id text not null,
      data jsonb not null,
      updated_at bigint not null,
      seq bigint not null default nextval('sync_seq'),
      primary key (user_id, id)
    );
    create index if not exists note_seq_idx on note (user_id, seq);
  `);
  console.log("Tabla note lista");
  await pool.query(`
    create table if not exists speaking_attempt (
      user_id text not null references "user"(id) on delete cascade,
      id text not null,
      data jsonb not null,
      updated_at bigint not null,
      seq bigint not null default nextval('sync_seq'),
      primary key (user_id, id)
    );
    create index if not exists speaking_attempt_seq_idx on speaking_attempt (user_id, seq);
  `);
  console.log("Tabla speaking_attempt lista");
  await pool.query(`
    create table if not exists removed_result (
      user_id text not null references "user"(id) on delete cascade,
      id text not null,
      kind text not null,
      at bigint not null,
      primary key (user_id, id)
    );
  `);
  console.log("Tabla removed_result lista");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
