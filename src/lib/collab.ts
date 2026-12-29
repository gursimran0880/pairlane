import * as Y from "yjs";
import {
  Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, modifyAwarenessUpdate, removeAwarenessStates,
} from "y-protocols/awareness";
import { fromBase64, toBase64 } from "./base64";

/** Realtime broadcast accepts 256 KB on the free plan. Stay clear of it. */
export const MAX_PAYLOAD = 180_000;
/** At most five messages a second per person, cursor moves included. */
export const FLUSH_MS = 200;
const CHECK_MS = 1200;

export type DocMessage =
  /** Edits and cursor. `n` counts this sender's messages, so a gap is visible. */
  | { t: "edit"; n: number; u?: string; a?: string }
  /** "This is what I have." The receiver sends what is missing, and may ask back. */
  | { t: "sync"; n: number; sv: string; d: number; a?: string }
  /** Like sync, but quiet: answered only if the receiver is behind. */
  | { t: "check"; n: number; sv: string; d: number }
  /** The change was too big to broadcast. Load the saved snapshot instead. */
  | { t: "reload"; n: number };

type Options = {
  doc: Y.Doc;
  awareness: Awareness;
  /** Returns false if the message could not be sent. */
  send: (message: DocMessage) => boolean;
  /** Called when an update is too big to broadcast. Must save, then resolve. */
  saveLarge: () => Promise<void>;
  loadSnapshot: () => Promise<void>;
  /** Replaces whatever name and color the other side claims. */
  peerUser: () => { name: string; color: string; colorLight: string } | null;
};

/**
 * Keeps a Yjs document in step over an unreliable broadcast channel.
 *
 * Broadcast may drop messages. Yjs makes repeats and reordering harmless, so
 * the only job left is noticing loss: by a gap in the counter, or by a check
 * sent shortly after typing stops.
 */
export class Collab {
  private pending: Uint8Array[] = [];
  private cursorDirty = false;
  private sent = 0;
  private seen = new Map<string, number>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private checkTimer: ReturnType<typeof setTimeout> | null = null;
  private lastFlush = -Infinity;
  private lastSync = -Infinity;

  constructor(private o: Options) {
    o.doc.on("update", this.onDocUpdate);
    o.awareness.on("update", this.onAwareness);
  }

  destroy() {
    this.o.doc.off("update", this.onDocUpdate);
    this.o.awareness.off("update", this.onAwareness);
    if (this.flushTimer) clearTimeout(this.flushTimer);
    if (this.checkTimer) clearTimeout(this.checkTimer);
  }

  /** Call every time the channel comes up, including after a reconnect. */
  connected() {
    // Edits made while offline are covered by the sync exchange.
    this.pending = [];
    this.sync();
  }

  peerGone() {
    const others = [...this.o.awareness.getStates().keys()].filter((id) => id !== this.o.doc.clientID);
    removeAwarenessStates(this.o.awareness, others, this);
  }

  receive(from: string, message: DocMessage) {
    try {
      this.handle(from, message);
    } catch {
      // The other side is untrusted. A malformed message must not break editing.
      console.warn("Ignored a malformed document message");
    }
  }

  private handle(from: string, m: DocMessage) {
    const last = this.seen.get(from);
    const gap = last !== undefined && m.n > last + 1;
    if (last === undefined || m.n > last) this.seen.set(from, m.n);

    if (m.t === "edit") {
      if (m.u) Y.applyUpdate(this.o.doc, fromBase64(m.u), this);
      if (m.a) this.applyCursor(m.a);
      if (gap) this.sync();
    } else if (m.t === "sync" || m.t === "check") {
      const theirs = Y.decodeStateVector(fromBase64(m.sv));
      const mine = Y.decodeStateVector(Y.encodeStateVector(this.o.doc));
      const ahead = (a: Map<number, number>, b: Map<number, number>) =>
        [...a].some(([client, clock]) => clock > (b.get(client) ?? 0));
      if (m.t === "sync") {
        if (m.a) this.applyCursor(m.a);
        // Always answer a sync, so the other side also learns our cursor.
        this.emit({ u: Y.encodeStateAsUpdate(this.o.doc, fromBase64(m.sv)), cursor: true });
      }
      // A state vector counts insertions only. A lost deletion leaves the vectors
      // equal, so deletions are compared separately.
      // While we are ahead, our deletions differ simply because theirs lag, so a
      // sync does not ask back in that case: two busy typists would otherwise
      // trade syncs nonstop. A check, sent once per pause, always asks.
      const deletionsDiffer = m.d !== deletionHash(this.o.doc) && (m.t === "check" || !ahead(mine, theirs));
      if (ahead(theirs, mine) || deletionsDiffer) this.sync();
    } else if (m.t === "reload") {
      void this.o.loadSnapshot();
    }
  }

  private applyCursor(encoded: string) {
    // The editor never redraws a cursor label for a new name alone, so wait until
    // the name is known. The session then syncs, which brings the cursor again.
    const user = this.o.peerUser();
    if (!user) return;
    const safe = modifyAwarenessUpdate(fromBase64(encoded), (state: { cursor?: unknown } | null) =>
      state && { cursor: state.cursor ?? null, user },
    );
    applyAwarenessUpdate(this.o.awareness, safe, this);
  }

  private onDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === this || origin === "remote") return;
    this.pending.push(update);
    this.schedule();
  };

  private onAwareness = (_: unknown, origin: unknown) => {
    if (origin === this) return;
    this.cursorDirty = true;
    this.schedule();
  };

  private schedule() {
    // The first change after a pause goes out at once; the rest are grouped.
    this.flushTimer ??= setTimeout(this.flush, Math.max(0, this.lastFlush + FLUSH_MS - performance.now()));
  }

  private flush = () => {
    this.flushTimer = null;
    this.lastFlush = performance.now();
    const u = this.pending.length ? Y.mergeUpdates(this.pending) : undefined;
    this.pending = [];
    this.emit({ u, cursor: this.cursorDirty });
    this.cursorDirty = false;
    if (u) {
      if (this.checkTimer) clearTimeout(this.checkTimer);
      this.checkTimer = setTimeout(() => {
        this.checkTimer = null;
        this.o.send({ t: "check", n: ++this.sent, ...this.have() });
      }, CHECK_MS);
    }
  };

  private emit({ u, cursor }: { u?: Uint8Array; cursor: boolean }) {
    const encoded = u && toBase64(u);
    if (encoded && encoded.length > MAX_PAYLOAD) {
      void this.o.saveLarge().then(() => this.o.send({ t: "reload", n: ++this.sent }), () => {});
      return;
    }
    this.o.send({ t: "edit", n: ++this.sent, u: encoded, a: cursor ? this.cursor() : undefined });
  }

  sync() {
    // A burst of gaps needs one repair, not one per gap.
    if (performance.now() - this.lastSync < 500) {
      this.checkTimer ??= setTimeout(() => {
        this.checkTimer = null;
        this.sync();
      }, 600);
      return;
    }
    this.lastSync = performance.now();
    this.o.send({ t: "sync", n: ++this.sent, ...this.have(), a: this.cursor() });
  }

  private have() {
    return { sv: toBase64(Y.encodeStateVector(this.o.doc)), d: deletionHash(this.o.doc) };
  }

  private cursor() {
    return toBase64(encodeAwarenessUpdate(this.o.awareness, [this.o.doc.clientID]));
  }
}

/**
 * Inserts starting code so that two people doing it at the same time produce
 * one copy, not two. Both build the same Yjs update from the same fixed client
 * id, and applying an identical update twice changes nothing.
 */
export function seedText(doc: Y.Doc, key: string, text: string) {
  if (doc.getText(key).length > 0) return;
  const seed = new Y.Doc();
  seed.clientID = hash(`${key}\n${text}`);
  seed.getText(key).insert(0, text);
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(seed), "seed");
  seed.destroy();
}

/** A fingerprint of everything deleted, the same on both sides whatever the arrival order. */
export function deletionHash(doc: Y.Doc): number {
  const { clients } = Y.createDeleteSetFromStructStore(doc.store);
  return hash(
    [...clients]
      .sort(([a], [b]) => a - b)
      .map(([client, runs]) => `${client}:${runs.map((run) => `${run.clock}+${run.len}`).join(",")}`)
      .join(";"),
  );
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
