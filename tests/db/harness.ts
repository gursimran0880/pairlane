/**
 * Runs the real migrations on one of two databases:
 *  - by default, an in-process Postgres (PGlite) with small stand-ins for the
 *    parts Supabase provides (auth.users, auth.uid(), realtime.messages);
 *  - with TEST_DATABASE_URL, a full local Supabase stack. GitHub Actions uses it.
 */
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

type Row = Record<string, unknown>;
type Raw = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[] }>; exec: (sql: string) => Promise<unknown>; end: () => Promise<void> };
export type User = { id: string; anonymous: boolean };

export const STAND_INS = `
create role anon nologin; create role authenticated nologin;
create schema auth; create schema realtime;
grant usage on schema auth, realtime, public to anon, authenticated;
create table auth.users (id uuid primary key, is_anonymous boolean not null default false, created_at timestamptz default now());
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
create table realtime.messages (id bigint generated always as identity, topic text, extension text, payload jsonb);
alter table realtime.messages enable row level security;
grant select, insert on realtime.messages to anon, authenticated;
create function realtime.topic() returns text language sql stable as
  $$ select nullif(current_setting('realtime.topic', true), '') $$;
-- Supabase historically grants everything on new tables. Copy the worst case,
-- so the tests prove our own revokes work.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
`;

export class Db {
  private constructor(private raw: Raw, readonly real: boolean) {}

  static async open(): Promise<Db> {
    const url = process.env.TEST_DATABASE_URL;
    if (url) {
      const client = new pg.Client({ connectionString: url });
      await client.connect();
      // The Supabase CLI has already applied the migrations.
      return new Db({ query: (s, p) => client.query(s, p), exec: (s) => client.query(s), end: () => client.end() }, true);
    }
    const lite = new PGlite();
    await lite.exec(STAND_INS);
    const dir = new URL("../../supabase/migrations/", import.meta.url);
    for (const file of readdirSync(dir).sort()) {
      if (file.includes("daily_cleanup")) continue; // needs the pg_cron extension
      await lite.exec(readFileSync(new URL(file, dir), "utf8"));
    }
    return new Db({ query: (s, p) => lite.query<Row>(s, p), exec: (s) => lite.exec(s), end: () => lite.close() }, false);
  }

  /** Runs as the database owner, bypassing row-level security. */
  async admin(sql: string, params: unknown[] = []) {
    return (await this.raw.query(sql, params)).rows;
  }

  async user(anonymous = false): Promise<User> {
    const id = randomUUID();
    await this.admin("insert into auth.users (id, is_anonymous) values ($1, $2)", [id, anonymous]);
    return { id, anonymous };
  }

  /** Runs one statement exactly as the Data API would for this user (null: no session). */
  async as(user: User | null, sql: string, params: unknown[] = [], opts: { topic?: string; ip?: string } = {}) {
    await this.raw.exec("begin");
    try {
      const role = user ? "authenticated" : "anon";
      const claims = user ? { sub: user.id, role, is_anonymous: user.anonymous } : { role };
      await this.raw.query(
        "select set_config('request.jwt.claims', $1, true), set_config('realtime.topic', $2, true), set_config('request.headers', $3, true)",
        [JSON.stringify(claims), opts.topic ?? "", JSON.stringify({ "cf-connecting-ip": opts.ip ?? randomUUID() })],
      );
      await this.raw.exec(`set local role ${role}`);
      const { rows } = await this.raw.query(sql, params);
      await this.raw.exec("commit");
      return rows;
    } catch (error) {
      await this.raw.exec("rollback");
      throw error;
    }
  }

  close() {
    return this.raw.end();
  }
}

export async function makeRoom(db: Db) {
  const interviewer = await db.user();
  const candidate = await db.user(true);
  const [{ id: room }] = (await db.as(interviewer, "select public.create_room('Screen', 'Ivy', 'two-sum') as id")) as { id: string }[];
  const [{ token }] = (await db.as(interviewer, "select token from public.room_invites where room_id = $1", [room])) as { token: string }[];
  const [{ r }] = await db.as(candidate, "select public.join_room($1, 'Cal') as r", [token]);
  if ((r as { status: string }).status !== "ok") throw new Error("candidate could not join");
  await db.as(interviewer, "update public.interviewer_notes set body = 'SECRET: weak on graphs' where room_id = $1", [room]);
  return { interviewer, candidate, room, token };
}
