import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { STAND_INS } from "./harness";
import { PROBLEMS } from "@/lib/problems";

it("supabase/setup.sql, the file people paste, sets up a complete database", async () => {
  const db = new PGlite();
  await db.exec(STAND_INS);
  const sql = readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8");
  const [main, cron] = sql.split("-- ===== 0003_daily_cleanup.sql");
  expect(cron).toContain("cron.schedule");
  await db.exec(main);
  const { rows } = await db.query("select slug, tests from public.problems order by position");
  expect(rows).toEqual(PROBLEMS.map(({ slug, tests }) => ({ slug, tests })));
  const open = await db.query("select tablename from pg_tables where schemaname in ('public', 'private') and not rowsecurity");
  expect(open.rows).toEqual([]);
  await db.close();
});
