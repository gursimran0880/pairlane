import * as Y from "yjs";
import { fromBase64, toBase64 } from "./base64";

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

const IDLE_MS = 1500;
const MAX_WAIT_MS = 5000;

/**
 * Saves the whole document after edits, plus a copy in this browser until the
 * server confirms. Each person saves only after their own edits.
 */
export class Snapshots {
  private rev = 0;
  private dirtySince = 0;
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
    // Only this person's own edits: "remote" and channel updates are theirs to save.
    if (origin === "remote" || origin === "seed" || (typeof origin === "object" && origin !== null && "receive" in origin)) return;
    this.version++;
    this.dirtySince ||= Date.now();
    this.keepBackup();
    if (this.timer) clearTimeout(this.timer);
    const wait = Math.min(IDLE_MS, Math.max(0, this.dirtySince + MAX_WAIT_MS - Date.now()));
    this.timer = setTimeout(() => void this.flush().catch(() => {}), wait);
  };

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
        if (version === this.version) {
          this.dirtySince = 0;
          this.o.backup.removeItem(this.o.backupKey);
          this.o.onStatus?.("saved");
          return;
        }
      }
      throw new Error("Could not save: too many conflicts");
    } catch (error) {
      this.o.onStatus?.("error");
      if (this.timer) clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.flush().catch(() => {}), MAX_WAIT_MS);
      throw error;
    }
  }
}
