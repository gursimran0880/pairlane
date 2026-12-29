import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { Awareness } from "y-protocols/awareness";
import { Collab, seedText, type DocMessage } from "@/lib/collab";
import { Snapshots, type SaveReply } from "@/lib/snapshots";

beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] }));
afterEach(() => void vi.useRealTimers());

type Policy = (from: string, message: DocMessage) => number[]; // delays; [] drops the message

const storage = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), size: () => m.size };
};

/** A small fake server: one saved snapshot with compare-and-swap. */
function server() {
  let row: { state: string; rev: number } | null = null;
  return {
    load: async () => row,
    save: async (state: string, rev: number): Promise<SaveReply> => {
      if (rev === (row?.rev ?? 0)) {
        row = { state, rev: rev + 1 };
        return { saved: true, rev: rev + 1 };
      }
      return { saved: false, rev: row!.rev, state: row!.state };
    },
    text: () => {
      const doc = new Y.Doc();
      if (row) Y.applyUpdate(doc, Uint8Array.from(atob(row.state), (c) => c.charCodeAt(0)));
      return doc.getText("t").toString();
    },
  };
}

type PeerUser = { name: string; color: string; colorLight: string } | null;

function network(policy: Policy = () => [20], peerUser: () => PeerUser = () => ({ name: "Trusted name", color: "#fff", colorLight: "#fff3" })) {
  const nodes = new Map<string, { collab: Collab; doc: Y.Doc; awareness: Awareness }>();
  const log: { from: string; message: DocMessage }[] = [];
  const db = server();
  const add = (id: string) => {
    const doc = new Y.Doc();
    const awareness = new Awareness(doc);
    const snaps = new Snapshots({ doc, ...db, backup: storage(), backupKey: id });
    const collab = new Collab({
      doc, awareness,
      send: (message) => {
        log.push({ from: id, message });
        for (const delay of policy(id, message)) {
          setTimeout(() => nodes.forEach((n, other) => other !== id && n.collab.receive(id, structuredClone(message))), delay);
        }
        return true;
      },
      saveLarge: () => snaps.flush(),
      loadSnapshot: () => snaps.pull(),
      peerUser,
    });
    nodes.set(id, { collab, doc, awareness });
    collab.connected();
    return { doc, text: doc.getText("t"), awareness, collab };
  };
  return { add, log };
}

const SEEDS = Number(process.env.SEEDS ?? 300);

/** Repeatable pseudo-random numbers, so a failure can be replayed. */
const random = (seed: number) => () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32);

describe("shared editing", () => {
  it("shows the other cursor only once their name is known", async () => {
    let known: PeerUser = null;
    const net = network(undefined, () => known);
    const a = net.add("a"), b = net.add("b");
    b.awareness.setLocalStateField("user", { name: "Forged", color: "red" });
    b.awareness.setLocalStateField("cursor", { anchor: null, head: null });
    b.text.insert(0, "x");
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.awareness.getStates().has(b.doc.clientID)).toBe(false);

    known = { name: "Cal", color: "#fff", colorLight: "#fff3" };
    a.collab.sync(); // the session does this when it learns who joined
    await vi.advanceTimersByTimeAsync(300);
    expect(a.awareness.getStates().get(b.doc.clientID)?.user.name).toBe("Cal");
  });

  it("shows edits to the other person", async () => {
    const net = network();
    const a = net.add("a"), b = net.add("b");
    a.text.insert(0, "hello");
    await vi.advanceTimersByTimeAsync(300);
    expect(b.text.toString()).toBe("hello");
  });

  it.each(Array.from({ length: SEEDS }, (_, i) => i + 1))("converges when a third of messages are lost, repeated or late (seed %i)", async (seed) => {
    const rnd = random(seed);
    let hostile = true;
    const net = network(() => {
      if (!hostile) return [20];
      const r = rnd();
      return r < 0.33 ? [] : r < 0.5 ? [10, 400] : [rnd() * 500];
    });
    const a = net.add("a"), b = net.add("b");
    for (let i = 0; i < 150; i++) {
      const { text } = rnd() < 0.5 ? a : b;
      if (text.length > 5 && rnd() < 0.3) text.delete(Math.floor(rnd() * (text.length - 2)), 2);
      else text.insert(Math.floor(rnd() * (text.length + 1)), String.fromCharCode(97 + (i % 26)));
      await vi.advanceTimersByTimeAsync(rnd() * 150);
    }
    hostile = false;
    // One ordinary edit each is enough to notice and repair everything lost.
    a.text.insert(0, "A");
    b.text.insert(0, "B");
    await vi.advanceTimersByTimeAsync(4000);
    expect(a.text.toString()).toBe(b.text.toString());
    expect(a.text.length).toBeGreaterThan(5);
  });

  it("notices a lost deletion, which leaves both state vectors equal", async () => {
    let drop = false;
    const net = network((_, m) => (drop && m.t === "edit" ? [] : [20]));
    const a = net.add("a"), b = net.add("b");
    a.text.insert(0, "abcdef");
    await vi.advanceTimersByTimeAsync(2000);
    drop = true;
    a.text.delete(1, 2);
    await vi.advanceTimersByTimeAsync(300);
    drop = false;
    expect(b.text.toString()).toBe("abcdef");
    await vi.advanceTimersByTimeAsync(2000);
    expect(b.text.toString()).toBe("adef");
  });

  it("stays within budget while both people type and delete nonstop", async () => {
    const net = network(() => [60]);
    const a = net.add("a"), b = net.add("b");
    await vi.advanceTimersByTimeAsync(2000);
    net.log.length = 0;
    for (let i = 0; i < 200; i++) {
      for (const { text } of [a, b]) {
        if (i % 3 === 2) text.delete(0, 1);
        else text.insert(text.length, "x");
      }
      // A two-second pause now and then lets the end-of-typing checks fire.
      await vi.advanceTimersByTimeAsync(i % 50 === 49 ? 2000 : 100);
    }
    const perSecond = net.log.length / 28;
    expect(perSecond).toBeLessThan(11);
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.text.toString()).toBe(b.text.toString());
  });

  it("goes quiet once both sides agree", async () => {
    const net = network();
    const a = net.add("a"), b = net.add("b");
    a.text.insert(0, "abc"); b.text.insert(0, "xyz"); a.text.delete(0, 1);
    await vi.advanceTimersByTimeAsync(5000);
    net.log.length = 0;
    await vi.advanceTimersByTimeAsync(10000);
    expect(net.log).toEqual([]);
  });

  it("repairs a lost final message without another edit", async () => {
    let drop = false;
    const net = network((_, m) => (drop && m.t === "edit" && m.u ? [] : [20]));
    const a = net.add("a"), b = net.add("b");
    await vi.advanceTimersByTimeAsync(1000);
    drop = true;
    a.text.insert(0, "last words");
    await vi.advanceTimersByTimeAsync(500);
    expect(b.text.toString()).toBe("");
    drop = false;
    await vi.advanceTimersByTimeAsync(2000);
    expect(b.text.toString()).toBe("last words");
  });

  it("merges work done while disconnected", async () => {
    let offline = false;
    const net = network(() => (offline ? [] : [20]));
    const a = net.add("a"), b = net.add("b");
    a.text.insert(0, "base ");
    await vi.advanceTimersByTimeAsync(500);
    offline = true;
    a.text.insert(5, "from-a ");
    b.text.insert(5, "from-b ");
    await vi.advanceTimersByTimeAsync(5000);
    offline = false;
    a.collab.connected();
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.text.toString()).toBe(b.text.toString());
    expect(a.text.toString()).toContain("from-a");
    expect(a.text.toString()).toContain("from-b");
  });

  it("sends at most about five messages a second while typing quickly", async () => {
    const net = network();
    const a = net.add("a");
    net.add("b");
    await vi.advanceTimersByTimeAsync(2000);
    net.log.length = 0;
    for (let i = 0; i < 200; i++) {
      a.text.insert(a.text.length, "x"); // 20 keys a second for 10 seconds
      a.awareness.setLocalStateField("cursor", { anchor: i, head: i });
      await vi.advanceTimersByTimeAsync(50);
    }
    const sent = net.log.filter((l) => l.from === "a").length;
    expect(sent).toBeLessThanOrEqual(52);
    expect(sent).toBeGreaterThan(40);
  });

  it("moves changes that are too big to broadcast through the snapshot", async () => {
    const net = network();
    const a = net.add("a"), b = net.add("b");
    const rnd = random(7);
    const big = Array.from({ length: 200_000 }, () => String.fromCharCode(97 + Math.floor(rnd() * 26))).join("");
    a.text.insert(0, big);
    await vi.advanceTimersByTimeAsync(3000);
    expect(b.text.toString()).toBe(big);
    for (const { message } of net.log) expect(JSON.stringify(message).length).toBeLessThan(200_000);
  });

  it("ignores garbage and replaces a forged cursor name", async () => {
    const net = network();
    const a = net.add("a"), b = net.add("b");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of [{}, { t: "edit", n: 1, u: "%%%" }, { t: "edit", n: 2, u: "AAAA" }, { t: "sync", n: 3 }, { t: "edit", n: "x", a: 5 }, null]) {
      a.collab.receive("evil", bad as never);
    }
    b.awareness.setLocalState({ user: { name: "Your interviewer", color: "red;position:fixed" }, cursor: null });
    b.text.insert(0, "still works");
    await vi.advanceTimersByTimeAsync(500);
    expect(a.text.toString()).toBe("still works");
    expect(a.awareness.getStates().get(b.doc.clientID)).toEqual({ cursor: null, user: { name: "Trusted name", color: "#fff", colorLight: "#fff3" } });
  });
});

describe("starting code", () => {
  it("appears once even if both people insert it at the same time", async () => {
    const net = network();
    const a = net.add("a"), b = net.add("b");
    seedText(a.doc, "t", "function f() {}\n");
    seedText(b.doc, "t", "function f() {}\n");
    a.text.insert(0, "// a\n");
    b.text.insert(b.text.length, "// b\n");
    await vi.advanceTimersByTimeAsync(3000);
    expect(a.text.toString()).toBe("// a\nfunction f() {}\n// b\n");
    expect(b.text.toString()).toBe(a.text.toString());
  });
});

describe("snapshots", () => {
  const person = async (db: ReturnType<typeof server>, backup = storage(), save = db.save) => {
    const doc = new Y.Doc();
    const snaps = new Snapshots({ doc, load: db.load, save, backup, backupKey: "k" });
    await snaps.start();
    return { doc, text: doc.getText("t"), snaps, backup };
  };

  it("keeps both people's work when they save at the same moment", async () => {
    const db = server();
    const a = await person(db), b = await person(db);
    a.text.insert(0, "AAA");
    b.text.insert(0, "BBB");
    await vi.advanceTimersByTimeAsync(3000);
    expect(db.text()).toContain("AAA");
    expect(db.text()).toContain("BBB");
  });

  it("recovers edits from this browser if the tab closes before saving", async () => {
    const db = server();
    const a = await person(db);
    a.text.insert(0, "not saved yet");
    a.snaps.destroy(); // refreshed immediately
    expect(db.text()).toBe("");
    const again = await person(db, a.backup);
    expect(again.text.toString()).toBe("not saved yet");
    await vi.advanceTimersByTimeAsync(3000);
    expect(db.text()).toBe("not saved yet");
    expect(a.backup.size()).toBe(0); // the local copy is removed once saved
  });

  it("saves the other person's last edit if they leave before saving it", async () => {
    const db = server();
    const a = await person(db), b = await person(db);
    const collab = new Collab({ doc: b.doc, awareness: new Awareness(b.doc), send: () => true, saveLarge: async () => {}, loadSnapshot: async () => {}, peerUser: () => ({ name: "", color: "", colorLight: "" }) });
    a.text.insert(0, "typed, then closed the tab");
    collab.receive("a", { t: "edit", n: 1, u: btoa(String.fromCharCode(...Y.encodeStateAsUpdate(a.doc))) });
    a.snaps.destroy();
    expect(db.text()).toBe("");
    await b.snaps.flushIfDirty(); // the room calls this when someone leaves
    expect(db.text()).toBe("typed, then closed the tab");
  });

  it("retries after a failed save", async () => {
    const db = server();
    let down = true;
    const a = await person(db, storage(), async (s, r) => { if (down) throw new Error("offline"); return db.save(s, r); });
    a.text.insert(0, "keep me");
    await vi.advanceTimersByTimeAsync(3000);
    down = false;
    await vi.advanceTimersByTimeAsync(6000);
    expect(db.text()).toBe("keep me");
  });

  it("saves calmly when typing continues during slow saves", async () => {
    const db = server();
    let saves = 0;
    const statuses: string[] = [];
    const doc = new Y.Doc();
    const slow = async (s: string, r: number) => { saves++; await new Promise((f) => setTimeout(f, 400)); return db.save(s, r); };
    const snaps = new Snapshots({ doc, load: db.load, save: slow, backup: storage(), backupKey: "k", onStatus: (s) => statuses.push(s) });
    await snaps.start();
    for (let i = 0; i < 200; i++) { doc.getText("t").insert(0, "x"); await vi.advanceTimersByTimeAsync(100); }
    expect(saves).toBeLessThan(15); // 20 seconds of typing
    await vi.advanceTimersByTimeAsync(5000);
    expect(db.text()).toHaveLength(200);
    expect(statuses).not.toContain("error");
    expect(statuses.at(-1)).toBe("saved");
  });

  it("saves at least every few seconds during nonstop typing", async () => {
    const db = server();
    const a = await person(db);
    for (let i = 0; i < 70; i++) { a.text.insert(0, "x"); await vi.advanceTimersByTimeAsync(100); }
    expect(db.text().length).toBeGreaterThan(40);
  });
});
