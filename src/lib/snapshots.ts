import * as Y from "yjs";
import { fromBase64, toBase64 } from "./base64";
import { Collab } from "./collab";

export type SaveReply = { saved: boolean; rev: number; state?: string | null };
type Backup = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Options = {
  doc: Y.Doc;
  save: (state: string, rev: number) => Promise<SaveReply>;
  load: () => Promise<{ state: string; rev: number } | null>;
  backup: Backup;
  backupKey: string;
  onStatus?: (status: "saved" | "saving" | "error") => void;
};

/** How long to wait for a pause, and at most, before saving. */
const OWN = { idle: 1500, max: 5000 };
/** Edits by the other person are normally saved by them. This is the safety net. */
const RECEIVED = { idle: 8000, max: 20000 };

/**
 * Saves the whole document after edits, plus a copy in this browser until the
 * server confirms. Whoever typed saves first; the other side saves later in case
 * the author left before their own save finished.
 */
export class Snapshots {
  private rev = 0;
  private dirtySince = 0;
  private saveAt = Infinity;
  private version = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;

  constructor(private o: Options) {}

  /** Loads the saved document, then anything this browser had not sent yet. */
  async start() {
    await this.pull();
    const backup = this.o.backup.getItem(this.o.backupKey);
    this.o.doc.on("update", this.onUpdate);
    if (backup) {
      try {
        Y.applyUpdate(this.o.doc, fromBase64(backup), "backup");
      } catch {
        this.o.backup.removeItem(this.o.backupKey);
      }
    }
  }

  async pull() {
    const found = await this.o.load();
    if (!found) return;
    this.rev = found.rev;
    Y.applyUpdate(this.o.doc, fromBase64(found.state), "remote");
  }

  destroy() {
    this.o.doc.off("update", this.onUpdate);
    if (this.timer) clearTimeout(this.timer);
  }

  private onUpdate = (_: Uint8Array, origin: unknown) => {
    // "remote" came from the server and "seed" can be rebuilt by anyone.
    if (origin === "remote" || origin === "seed") return;
    const received = origin instanceof Collab;
    this.version++;
    this.dirtySince ||= Date.now();
    this.keepBackup();
    if (!received) this.o.onStatus?.("saving");
    const { idle, max } = received ? RECEIVED : OWN;
    const now = Date.now();
    const next = Math.min(now + idle, Math.max(now, this.dirtySince + max));
    // An edit of mine that is due soon is not postponed by one I receive.
    this.schedule(received ? Math.min(next, this.saveAt) : next);
  };

  private schedule(at: number) {
    if (this.timer) clearTimeout(this.timer);
    this.saveAt = at;
    this.timer = setTimeout(() => void this.flush().catch(() => {}), Math.max(0, at - Date.now()));
  }

  async flushIfDirty() {
    if (this.dirtySince) await this.flush().catch(() => {});
  }

  private keepBackup() {
    try {
      this.o.backup.setItem(this.o.backupKey, toBase64(Y.encodeStateAsUpdate(this.o.doc)));
    } catch {
      // Storage can be full or disabled. The server copy still happens.
    }
  }

  /** Saves now. Resolves once the server has a state that includes ours. */
  flush(): Promise<void> {
    this.running ??= this.saveLoop().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async saveLoop() {
    if (this.timer) clearTimeout(this.timer);
    this.saveAt = Infinity;
    this.o.onStatus?.("saving");
    try {
      for (let attempt = 0; attempt < 6; attempt++) {
        const version = this.version;
        const reply = await this.o.save(toBase64(Y.encodeStateAsUpdate(this.o.doc)), this.rev);
        this.rev = reply.rev;
        if (!reply.saved) {
          // Someone saved first. Merge their state, then try again.
          if (reply.state) Y.applyUpdate(this.o.doc, fromBase64(reply.state), "remote");
          continue;
        }
        if (version !== this.version) {
          // More was typed while this save was on its way. It gets its own save.
          this.dirtySince = Date.now();
          this.schedule(Date.now() + OWN.idle);
          return;
        }
        this.dirtySince = 0;
        this.o.backup.removeItem(this.o.backupKey);
        this.o.onStatus?.("saved");
        return;
      }
      throw new Error("Could not save: too many conflicts");
    } catch (error) {
      this.o.onStatus?.("error");
      this.schedule(Date.now() + OWN.max);
      throw error;
    }
  }
}
