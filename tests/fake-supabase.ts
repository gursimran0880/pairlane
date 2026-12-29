/**
 * A stand-in for Supabase, for local browser tests without Docker or an account.
 * It runs the real migrations on an in-process Postgres and executes every
 * request as the calling user, so row-level security is the real thing. The
 * HTTP and WebSocket layers cover only what this app uses. Tokens are unsigned:
 * never expose this server. CI also runs the same browser tests on real Supabase.
 */
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { Db, type User } from "./db/harness.ts";

const PORT = Number(process.env.FAKE_SUPABASE_PORT ?? 54329);
const db = await Db.open();

// PGlite has one connection, so transactions must take turns.
let turn: Promise<unknown> = Promise.resolve();
const locked = <T>(work: () => Promise<T>): Promise<T> => {
  const next = turn.then(work, work);
  turn = next.catch(() => {});
  return next;
};

const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
const token = (user: User) => {
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: user.id, role: "authenticated", is_anonymous: user.anonymous, iat: now, exp: now + 3600 })}.x`;
};
const userFrom = (jwt?: string): User | null => {
  try {
    const c = JSON.parse(Buffer.from(jwt!.split(".")[1], "base64url").toString());
    return c.sub ? { id: c.sub, anonymous: c.is_anonymous } : null;
  } catch {
    return null;
  }
};
const session = (user: User) => ({
  access_token: token(user), token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: `${user.id}|${user.anonymous}`,
  user: { id: user.id, aud: "authenticated", role: "authenticated", is_anonymous: user.anonymous, app_metadata: {}, user_metadata: { user_name: "ivy" }, created_at: new Date().toISOString() },
});

// ---------------------------------------------------------------- REST

const LINKS: Record<string, { table: string; on: string; many: boolean }> = {
  problem: { table: "problems", on: "x.id = t.problem_id", many: false },
  members: { table: "room_members", on: "x.room_id = t.id", many: true },
};
const ident = (s: string) => {
  if (!/^[a-z_]+$/.test(s)) throw new Error(`bad identifier ${s}`);
  return s;
};

function columns(select: string) {
  return (select.match(/[a-z_]+:[a-z_]+\([^)]*\)|[a-z_]+/g) ?? []).map((part) => {
    const embed = part.match(/^([a-z_]+):[a-z_]+\((.*)\)$/);
    if (!embed) return `t.${ident(part)}`;
    const link = LINKS[embed[1]];
    const cols = embed[2].split(",").map((c) => {
      const [name, column] = c.trim().split(":"); // newName:column
      return column && /^[a-zA-Z]+$/.test(name) ? `x.${ident(column)} as "${name}"` : `x.${ident(name)}`;
    }).join(", ");
    const inner = `select ${cols} from public.${link.table} x where ${link.on}`;
    return link.many
      ? `coalesce((select json_agg(row_to_json(y)) from (${inner}) y), '[]'::json) as ${embed[1]}`
      : `(select row_to_json(y) from (${inner}) y) as ${embed[1]}`;
  }).join(", ");
}

function rest(url: URL, method: string, body: Record<string, unknown>): { sql: string; params: unknown[]; scalar?: boolean } {
  const path = url.pathname.replace("/rest/v1/", "");
  const params: unknown[] = [];
  const add = (v: unknown) => `$${params.push(v)}`;
  if (path.startsWith("rpc/")) {
    const args = Object.entries(body).map(([k, v]) => `${ident(k)} => ${add(v)}`).join(", ");
    return { sql: `select public.${ident(path.slice(4))}(${args}) as r`, params, scalar: true };
  }
  const table = ident(path);
  const cols = columns(url.searchParams.get("select") ?? "");
  if (method === "POST") {
    const keys = Object.keys(body).map(ident);
    return { sql: `insert into public.${table} as t (${keys}) values (${keys.map((k) => add(body[k]))}) returning ${cols || "1"}`, params };
  }
  const set = method === "PATCH" ? Object.keys(body).map((k) => `${ident(k)} = ${add(body[k])}`).join(", ") : "";
  const where = [...url.searchParams].filter(([k]) => !["select", "order", "limit", "columns"].includes(k)).map(([k, v]) => {
    const [, op, value] = v.match(/^(eq|gt)\.(.*)$/)!;
    return `t.${ident(k)} ${op === "eq" ? "=" : ">"} ${add(value)}`;
  });
  const filter = where.length ? ` where ${where.join(" and ")}` : "";
  if (method === "PATCH") return { sql: `update public.${table} as t set ${set}${filter}`, params };
  const [by, dir] = (url.searchParams.get("order") ?? "").split(".");
  const order = by ? ` order by t.${ident(by)} ${dir === "desc" ? "desc" : "asc"}` : "";
  const limit = url.searchParams.get("limit") ? ` limit ${Number(url.searchParams.get("limit"))}` : "";
  return { sql: `select ${cols} from public.${table} t${filter}${order}${limit}`, params };
}

const read = async (req: IncomingMessage) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : {};
};

const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const reply = (status: number, value?: unknown) => {
    res.writeHead(status, {
      "content-type": "application/json", "access-control-allow-origin": "*",
      "access-control-allow-headers": "*, authorization", "access-control-allow-methods": "*",
    });
    res.end(value === undefined ? undefined : JSON.stringify(value));
  };
  if (req.method === "OPTIONS") return reply(204);
  const url = new URL(req.url!, `http://localhost:${PORT}`);
  const user = userFrom(req.headers.authorization?.replace(/^Bearer /, ""));
  try {
    if (url.pathname === "/health") return reply(200, "ok");
    if (url.pathname === "/auth/v1/signup") return reply(200, session(await locked(() => db.user(true))));
    if (url.pathname === "/test/interviewer") return reply(200, session(await locked(() => db.user(false))));
    if (url.pathname === "/auth/v1/token") {
      const [id, anonymous] = String((await read(req)).refresh_token).split("|");
      return reply(200, session({ id, anonymous: anonymous === "true" }));
    }
    if (url.pathname === "/auth/v1/user") return user ? reply(200, session(user).user) : reply(401, {});
    if (url.pathname.startsWith("/auth/v1/")) return reply(204);
    if (!url.pathname.startsWith("/rest/v1/")) return reply(404, {});

    const q = rest(url, req.method!, req.method === "GET" ? {} : await read(req));
    // Each guest counts as a separate address, or the tests would limit each other.
    const rows = await locked(() => db.as(user, q.sql, q.params, { ip: user?.id }));
    if (q.scalar) return reply(200, rows[0].r === "" ? null : rows[0].r);
    if (req.headers.accept?.includes("vnd.pgrst.object")) {
      return rows.length === 1 ? reply(200, rows[0]) : reply(406, { code: "PGRST116", message: "not one row", details: `Results contain ${rows.length} rows` });
    }
    return req.method === "PATCH" ? reply(204) : reply(200, rows);
  } catch (error) {
    const e = error as { code?: string; message?: string };
    reply(e.code === "42501" ? 403 : 400, { code: e.code, message: e.message });
  }
});

// ------------------------------------------------------------ Realtime

type Member = { socket: WebSocket; joinRef: string; key: string; meta?: Record<string, unknown> };
const rooms = new Map<string, Set<Member>>();

const allowed = async (user: User | null, topic: string) => {
  try {
    await locked(() => db.as(user, "insert into realtime.messages (topic, extension) values ($1, 'broadcast')", [topic], { topic }));
    return true;
  } catch {
    return false;
  }
};

const wss = new WebSocketServer({ server, path: "/realtime/v1/websocket" });
wss.on("connection", (socket) => {
  const joined = new Map<string, Member>();
  const text = (m: unknown[]) => socket.readyState === 1 && socket.send(JSON.stringify(m));
  const presence = (topic: string, diff: object) => {
    for (const m of rooms.get(topic) ?? []) m.socket.send(JSON.stringify([null, null, topic, "presence_diff", diff]));
  };
  const leave = (topic: string) => {
    const m = joined.get(topic);
    if (!m) return;
    joined.delete(topic);
    rooms.get(topic)?.delete(m);
    if (m.meta) presence(topic, { joins: {}, leaves: { [m.key]: { metas: [m.meta] } } });
  };

  socket.on("message", async (raw: Buffer, binary) => {
    if (binary) {
      // The client's compact broadcast frame: kind 3, then five lengths and an encoding.
      const [, joinLen, refLen, topicLen, eventLen, metaLen, encoding] = raw;
      let at = 7 + joinLen + refLen;
      const topicBytes = raw.subarray(at, (at += topicLen));
      const eventBytes = raw.subarray(at, (at += eventLen));
      at += metaLen;
      const payload = raw.subarray(at);
      const topic = topicBytes.toString();
      const me = joined.get(topic);
      if (!me || payload.length > 256_000) return;
      const frame = Buffer.concat([Buffer.from([4, topicLen, eventLen, 0, encoding]), topicBytes, eventBytes, payload]);
      for (const m of rooms.get(topic) ?? []) if (m !== me && m.socket.readyState === 1) m.socket.send(frame);
      return;
    }
    const [joinRef, ref, topic, event, payload] = JSON.parse(raw.toString());
    const ok = (response = {}) => text([joinRef, ref, topic, "phx_reply", { status: "ok", response }]);
    if (event === "heartbeat") ok();
    if (event === "phx_leave") {
      leave(topic);
      ok();
    }
    if (event === "phx_join") {
      const user = userFrom(payload.access_token);
      if (!payload.config.private || !(await allowed(user, topic.replace(/^realtime:/, "")))) {
        return text([joinRef, ref, topic, "phx_reply", { status: "error", response: { reason: "Unauthorized: You do not have permissions to read from this Channel topic" } }]);
      }
      const member = { socket, joinRef, key: payload.config.presence?.key || randomUUID() };
      joined.set(topic, member);
      if (!rooms.has(topic)) rooms.set(topic, new Set());
      ok({ postgres_changes: [] });
      const state: Record<string, unknown> = {};
      for (const m of rooms.get(topic)!) if (m.meta) state[m.key] = { metas: [m.meta] };
      rooms.get(topic)!.add(member);
      text([null, null, topic, "presence_state", state]);
    }
    if (event === "presence" && payload.event === "track") {
      const me = joined.get(topic);
      if (!me) return;
      me.meta = { ...payload.payload, phx_ref: randomUUID() };
      ok();
      presence(topic, { joins: { [me.key]: { metas: [me.meta] } }, leaves: {} });
    }
  });
  socket.on("close", () => [...joined.keys()].forEach(leave));
});

server.listen(PORT, "127.0.0.1", () => console.log(`Fake Supabase on http://127.0.0.1:${PORT}`));
