import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Db, makeRoom, type User } from "./harness";

let db: Db;
let room: string, token: string;
let interviewer: User, candidate: User, stranger: User;

beforeAll(async () => {
  db = await Db.open();
  ({ interviewer, candidate, room, token } = await makeRoom(db));
  stranger = await db.user();
});
afterAll(() => db.close());

const status = (rows: Record<string, unknown>[]) => (rows[0].r as { status: string }).status;

describe("interviewer notes", () => {
  it("can be read by the interviewer (so the tests below are not passing by accident)", async () => {
    const rows = await db.as(interviewer, "select body from public.interviewer_notes where room_id = $1", [room]);
    expect(rows).toEqual([{ body: "SECRET: weak on graphs" }]);
  });

  it("cannot be read by the candidate, by any route", async () => {
    expect(await db.as(candidate, "select * from public.interviewer_notes")).toEqual([]);
    expect(await db.as(candidate, "select count(*)::int as n from public.interviewer_notes")).toEqual([{ n: 0 }]);
    expect(
      await db.as(candidate, "select n.body from public.rooms r join public.interviewer_notes n on n.room_id = r.id"),
    ).toEqual([]);
  });

  it("cannot be changed, created or deleted by the candidate", async () => {
    // Even a write that matches no rows must not reveal anything.
    expect(await db.as(candidate, "update public.interviewer_notes set body = 'x' returning body")).toEqual([]);
    await expect(db.as(candidate, "delete from public.interviewer_notes")).rejects.toThrow(/permission denied/);
    await expect(
      db.as(candidate, "insert into public.interviewer_notes (room_id, body) values ($1, 'x')", [room]),
    ).rejects.toThrow(/permission denied/);
    const [row] = await db.admin("select body from public.interviewer_notes where room_id = $1", [room]);
    expect(row.body).toBe("SECRET: weak on graphs");
  });

  it("cannot be read by strangers, another interviewer or signed-out visitors", async () => {
    const other = await makeRoom(db);
    for (const user of [stranger, other.interviewer]) {
      expect(await db.as(user, "select * from public.interviewer_notes where room_id = $1", [room])).toEqual([]);
    }
    await expect(db.as(null, "select * from public.interviewer_notes")).rejects.toThrow(/permission denied/);
  });

  it("cannot be reached by promoting yourself", async () => {
    await expect(db.as(candidate, "update public.room_members set role = 'interviewer'")).rejects.toThrow(/permission denied/);
    await expect(
      db.as(stranger, "insert into public.room_members (room_id, user_id, role, display_name) values ($1, $2, 'interviewer', 'x')", [room, stranger.id]),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("rooms", () => {
  it("shows a room's data only to its members", async () => {
    for (const table of ["rooms", "room_members", "messages", "room_snapshots", "room_invites"]) {
      expect(await db.as(stranger, `select * from public.${table}`), table).toEqual([]);
      await expect(db.as(null, `select * from public.${table}`), table).rejects.toThrow(/permission denied/);
    }
    expect(await db.as(candidate, "select id from public.rooms")).toEqual([{ id: room }]);
  });

  it("hides the invite token from the candidate", async () => {
    expect(await db.as(candidate, "select * from public.room_invites")).toEqual([]);
  });

  it("lets only the interviewer control the room", async () => {
    for (const call of ["set_problem($1, 'merge-intervals')", "reset_invite($1)", "end_room($1)"]) {
      await expect(db.as(candidate, `select public.${call}`, [room]), call).rejects.toThrow(/not allowed/);
      await expect(db.as(stranger, `select public.${call}`, [room]), call).rejects.toThrow(/not allowed/);
      await expect(db.as(null, `select public.${call}`, [room]), call).rejects.toThrow(/permission denied/);
    }
  });

  it("lets both people choose a language the problem offers, and nobody else", async () => {
    const own = await makeRoom(db);
    const language = async () => (await db.admin("select language from public.rooms where id = $1", [own.room]))[0].language;
    const choose = (user: User | null, l: string) => db.as(user, "select public.set_language($1, $2)", [own.room, l]);
    expect(await language()).toBe("javascript");
    await choose(own.candidate, "python");
    expect(await language()).toBe("python");
    await choose(own.interviewer, "typescript");
    expect(await language()).toBe("typescript");
    await expect(choose(own.candidate, "sql")).rejects.toThrow(/unknown language/);
    await expect(choose(own.candidate, "'; drop table rooms")).rejects.toThrow(/unknown language/);
    await expect(choose(stranger, "python")).rejects.toThrow(/not allowed/);
    await expect(choose(null, "python")).rejects.toThrow(/permission denied/);

    // A new problem keeps the language if it can.
    const problem = (slug: string) => db.as(own.interviewer, "select public.set_problem($1, $2)", [own.room, slug]);
    await problem("merge-intervals");
    expect(await language()).toBe("typescript");
    await problem("sql-big-orders");
    expect(await language()).toBe("sql");
    await problem("two-sum");
    expect(await language()).toBe("javascript");

    await db.as(own.interviewer, "select public.end_room($1)", [own.room]);
    await expect(choose(own.candidate, "python")).rejects.toThrow(/not allowed/);
  });

  it("does not let guests create real rooms", async () => {
    await expect(db.as(candidate, "select public.create_room('x', 'x', 'two-sum')")).rejects.toThrow(/sign in/);
  });

  it("keeps internal functions and tables out of reach", async () => {
    await expect(db.as(stranger, "select private.daily_cleanup()")).rejects.toThrow(/permission denied/);
    await expect(db.as(stranger, "select private.allow('x', 1, interval '1 day')")).rejects.toThrow(/permission denied/);
    await expect(db.as(stranger, "select * from private.rate_limits")).rejects.toThrow(/permission denied/);
  });

  it("has two seats, and lets a member come back", async () => {
    expect(status(await db.as(stranger, "select public.join_room($1, 'Third') as r", [token]))).toBe("full");
    expect(status(await db.as(candidate, "select public.join_room($1, 'Cal') as r", [token]))).toBe("ok");
    expect(await db.admin("select count(*)::int as n from public.room_members where room_id = $1", [room])).toEqual([{ n: 2 }]);
  });

  it("strips characters that could disguise a name", async () => {
    const r = await makeRoom(db);
    await db.as(r.interviewer, "select public.reset_invite($1)", [r.room]);
    const [{ token: t }] = await db.as(r.interviewer, "select token from public.room_invites where room_id = $1", [r.room]);
    const guest = await db.user(true);
    await db.as(guest, "select public.join_room($1, $2)", [t, "\u202eevil\u0007\u200b name"]);
    const [m] = await db.admin("select display_name from public.room_members where user_id = $1", [guest.id]);
    expect(m.display_name).toBe("evil name");
  });
});

describe("messages", () => {
  it("are saved under the sender's own identity", async () => {
    await db.as(candidate, "insert into public.messages (room_id, body) values ($1, 'hello')", [room]);
    expect(await db.as(interviewer, "select user_id, body from public.messages where room_id = $1", [room])).toEqual([
      { user_id: candidate.id, body: "hello" },
    ]);
    await expect(
      db.as(candidate, "insert into public.messages (room_id, body, user_id) values ($1, 'fake', $2)", [room, interviewer.id]),
    ).rejects.toThrow(/permission denied/);
  });

  it("cannot be sent by strangers, edited, deleted or oversized", async () => {
    await expect(db.as(stranger, "insert into public.messages (room_id, body) values ($1, 'x')", [room])).rejects.toThrow(/row-level security/);
    await expect(db.as(candidate, "update public.messages set body = 'x'")).rejects.toThrow(/permission denied/);
    await expect(db.as(candidate, "delete from public.messages")).rejects.toThrow(/permission denied/);
    await expect(
      db.as(candidate, "insert into public.messages (room_id, body) values ($1, $2)", [room, "x".repeat(2001)]),
    ).rejects.toThrow(/check constraint/);
  });

  it("are limited to 30 a minute", async () => {
    const r = await makeRoom(db);
    const send = () => db.as(r.candidate, "insert into public.messages (room_id, body) values ($1, 'x')", [r.room]);
    for (let i = 0; i < 30; i++) await send();
    await expect(send()).rejects.toThrow(/rate_limited/);
  });
});

describe("snapshots", () => {
  const save = async (user: User, r: string, state: string, rev: number) =>
    (await db.as(user, "select public.save_snapshot($1, $2, $3) as r", [r, state, rev]))[0].r as {
      saved: boolean; rev: number; state?: string;
    };

  it("never let one save silently overwrite another", async () => {
    const r = await makeRoom(db);
    expect(await save(r.interviewer, r.room, "A", 0)).toEqual({ saved: true, rev: 1 });
    expect(await save(r.candidate, r.room, "B", 0)).toEqual({ saved: false, rev: 1, state: "A" });
    expect(await save(r.candidate, r.room, "A+B", 1)).toEqual({ saved: true, rev: 2 });
    expect(await save(r.interviewer, r.room, "stale", 1)).toEqual({ saved: false, rev: 2, state: "A+B" });
  });

  it("cannot be saved by strangers or grow without limit", async () => {
    await expect(save(stranger, room, "x", 0)).rejects.toThrow(/not allowed/);
    await expect(save(candidate, room, "x".repeat(700_001), 0)).rejects.toThrow(/check constraint/);
  });
});

describe("private Realtime channels", () => {
  const send = (user: User | null, topic: string, extension = "broadcast") =>
    db.as(user, "insert into realtime.messages (topic, extension) values ($1, $2)", [topic, extension], { topic });

  it("accept members and refuse everyone else", async () => {
    const topic = `room:${room}:1`;
    await expect(send(candidate, topic)).resolves.toBeDefined();
    await expect(send(interviewer, topic, "presence")).resolves.toBeDefined();
    await expect(send(stranger, topic)).rejects.toThrow(/row-level security/);
    await expect(send(null, topic)).rejects.toThrow(/row-level security/);
    expect(await db.as(stranger, "select * from realtime.messages", [], { topic })).toEqual([]);
  });

  it("refuse malformed topics and a stale channel number", async () => {
    for (const topic of [`room:${room}:2`, `room:${room}`, `room:${room}:1:x`, "room:%:1", "", `x-room:${room}:1`]) {
      await expect(send(candidate, topic), topic).rejects.toThrow(/row-level security/);
    }
  });

  it("lock out a removed candidate and a used link at once", async () => {
    const r = await makeRoom(db);
    await db.as(r.interviewer, "select public.reset_invite($1)", [r.room]);
    await expect(send(r.candidate, `room:${r.room}:1`)).rejects.toThrow(/row-level security/);
    await expect(send(r.candidate, `room:${r.room}:2`)).rejects.toThrow(/row-level security/);
    await expect(send(r.interviewer, `room:${r.room}:2`)).resolves.toBeDefined();
    expect(await db.as(r.candidate, "select * from public.rooms where id = $1", [r.room])).toEqual([]);
    expect(status(await db.as(r.candidate, "select public.join_room($1, 'x') as r", [r.token]))).toBe("not_found");
  });

  it("close when the interview ends or expires", async () => {
    const r = await makeRoom(db);
    await db.as(r.interviewer, "select public.end_room($1)", [r.room]);
    await expect(send(r.candidate, `room:${r.room}:2`)).rejects.toThrow(/row-level security/);
    await expect(db.as(r.candidate, "insert into public.messages (room_id, body) values ($1, 'x')", [r.room])).rejects.toThrow(/row-level security/);
    expect(await db.as(r.candidate, "select status from public.rooms")).toEqual([{ status: "ended" }]);

    const e = await makeRoom(db);
    await db.admin("update public.rooms set expires_at = now() - interval '1 second' where id = $1", [e.room]);
    await expect(send(e.candidate, `room:${e.room}:1`)).rejects.toThrow(/row-level security/);
  });
});

describe("limits and daily reset", () => {
  it("counts failed token guesses even though they join nothing", async () => {
    const guesser = await db.user(true);
    const guess = async () => status(await db.as(guesser, "select public.join_room('nope', 'x') as r"));
    for (let i = 0; i < 20; i++) expect(await guess()).toBe("not_found");
    expect(await guess()).toBe("rate_limited");
  });

  it("limits demo rooms per person and per address", async () => {
    const demo = (user: User, ip: string) => db.as(user, "select public.create_demo_room('Dee') as id", [], { ip });
    const one = await db.user(true);
    for (let i = 0; i < 5; i++) await demo(one, `a${one.id}`);
    await expect(demo(one, "elsewhere")).rejects.toThrow(/rate_limited/);
    const ip = `b${one.id}`;
    for (let i = 0; i < 10; i++) await demo(await db.user(true), ip);
    await expect(demo(await db.user(true), ip)).rejects.toThrow(/rate_limited/);
  });

  it("deletes expired rooms and leftover guests, and keeps the rest", async () => {
    const guest = await db.user(true);
    const [{ id }] = await db.as(guest, "select public.create_demo_room('Dee') as id");
    await db.admin("update public.rooms set expires_at = now() - interval '1 second' where id = $1", [id]);
    await db.admin("update auth.users set created_at = now() - interval '3 days' where id = any($1)", [[guest.id, candidate.id]]);
    await db.admin("select private.daily_cleanup()");
    expect(await db.admin("select id from public.rooms where id = $1", [id])).toEqual([]);
    expect(await db.admin("select id from auth.users where id = $1", [guest.id])).toEqual([]);
    expect(await db.admin("select id from public.rooms where id = $1", [room])).toHaveLength(1);
    expect(await db.admin("select id from auth.users where id = $1", [candidate.id])).toHaveLength(1);
  });
});
