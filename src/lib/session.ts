import * as Y from "yjs";
import { Awareness } from "y-protocols/awareness";
import * as api from "./room-api";
import type { ChatMessage, Member, Room } from "./room-api";
import { Call, IDLE_CALL, type CallState } from "./call";
import { RoomChannel, type ChannelStatus } from "./channel";
import { Collab, seedText, type DocMessage } from "./collab";
import type { Language } from "./problems/types";
import { cleanReport, loadEngine, runCode, shareable, type RunReport, type Stage } from "./runner";
import { Snapshots } from "./snapshots";
import { supabase } from "./supabase";

export const COLORS = {
  // Names, not values: each person sees them in their own theme.
  interviewer: { color: "var(--person-interviewer)", colorLight: "color-mix(in srgb, var(--person-interviewer) 24%, transparent)" },
  candidate: { color: "var(--person-candidate)", colorLight: "color-mix(in srgb, var(--person-candidate) 24%, transparent)" },
} as const;

/** Prevents a paste that would make the document too big to save. */
export const MAX_CODE = 100_000;

export type RoomState = {
  phase: "loading" | "missing" | "ready" | "error";
  room: Room | null;
  me: Member | null;
  peer: Member | null;
  peerOnline: boolean;
  peerTyping: boolean;
  status: ChannelStatus;
  save: "saved" | "saving" | "error";
  /** The same person opened this room in another tab, which took over. */
  replaced: boolean;
  messages: ChatMessage[];
  invite: string | null;
  running: Stage | false;
  /** `page` is only set for my own runs: nobody else's page opens by itself. */
  run: { report: RunReport; by: string; key: string; page?: string } | null;
  call: CallState;
  latency: { median: number; max: number; samples: number } | null;
};

const START: RoomState = {
  phase: "loading", room: null, me: null, peer: null, peerOnline: false, peerTyping: false,
  status: "connecting", save: "saved", replaced: false, messages: [], invite: null,
  running: false, run: null, call: IDLE_CALL, latency: null,
};

/**
 * Everything one browser tab does in a room, independent of React. Components
 * read `state` through useSyncExternalStore and call the methods below.
 */
export class RoomSession {
  state: RoomState = START;
  readonly doc = new Y.Doc();
  readonly awareness = new Awareness(this.doc);
  readonly clientId = crypto.randomUUID();

  private listeners = new Set<() => void>();
  private channel: RoomChannel | null = null;
  private collab: Collab | null = null;
  private snapshots: Snapshots | null = null;
  private call: Call;
  private present = new Set<string>();
  private lastTyping = 0;
  private typingTimer: ReturnType<typeof setTimeout> | null = null;
  private pongs = new Map<number, () => void>();
  private stopped = false;

  constructor(readonly roomId: string) {
    this.call = new Call(
      this.clientId,
      (m) => this.channel?.send("call", { m }) ?? false,
      (call) => this.set({ call }),
      (client) => this.present.has(client),
    );
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getState = () => this.state;

  private set(change: Partial<RoomState>) {
    if (this.stopped) return;
    this.state = { ...this.state, ...change };
    this.listeners.forEach((l) => l());
  }

  // ------------------------------------------------------------- lifecycle

  async start() {
    try {
      const { data } = await supabase().auth.getSession();
      const room = data.session ? await api.getRoom(this.roomId) : null;
      if (!data.session || !room) return this.set({ phase: "missing" });
      const me = room.members.find((m) => m.user_id === data.session!.user.id);
      if (!me) return this.set({ phase: "missing" });

      this.snapshots = new Snapshots({
        doc: this.doc,
        load: () => api.getSnapshot(this.roomId),
        save: (state, rev) => api.saveSnapshot(this.roomId, state, rev),
        backup: localStorage,
        backupKey: `room-backup:${this.roomId}`,
        onStatus: (save) => this.set({ save }),
      });
      const [messages, invite] = await Promise.all([
        api.getMessages(this.roomId),
        me.role === "interviewer" ? api.getInvite(this.roomId) : null,
        this.snapshots.start(),
      ]);
      if (this.stopped) return;

      this.awareness.setLocalStateField("user", { name: me.display_name, ...COLORS[me.role] });
      this.collab = new Collab({
        doc: this.doc,
        awareness: this.awareness,
        send: (m) => this.channel?.send("doc", { m }) ?? false,
        saveLarge: () => this.snapshots!.flush(),
        loadSnapshot: () => this.snapshots!.pull(),
        peerUser: () => {
          const peer = this.state.peer;
          return peer && { name: peer.display_name, ...COLORS[peer.role] };
        },
      });
      this.set({ messages, invite });
      this.applyRoom(room, me);
      this.set({ phase: "ready" });
      addEventListener("online", this.networkBack);
      addEventListener("offline", this.networkGone);
      addEventListener("pagehide", this.leaving);
    } catch (error) {
      console.error(error);
      this.set({ phase: "error" });
    }
  }

  stop() {
    this.call.leave();
    this.channel?.close();
    this.collab?.destroy();
    this.snapshots?.destroy();
    this.awareness.destroy();
    removeEventListener("online", this.networkBack);
    removeEventListener("offline", this.networkGone);
    removeEventListener("pagehide", this.leaving);
    this.stopped = true;
  }

  private networkBack = () => void this.channel?.rebuild();
  private networkGone = () => this.channel?.pause();
  private leaving = () => this.call.leave();

  private applyRoom(room: Room, me: Member) {
    const before = this.state.room;
    const knewPeer = this.state.peer?.user_id;
    const peer = room.members.find((m) => m.user_id !== me.user_id) ?? null;
    this.set({ room, me, peer });
    const key = textKey(room);
    seedText(this.doc, key, room.problem.starters[room.language] ?? "");
    if (this.state.run && this.state.run.key !== key) this.set({ run: null });
    // Get it ready while people read the problem.
    if (room.language === "python" || room.language === "sql") loadEngine(room.language).catch(() => {});

    const live = room.status === "open" && Date.parse(room.expires_at) > Date.now();
    if (!live) {
      this.call.leave();
      this.channel?.close();
      this.channel = null;
      this.set({ status: "offline", peerOnline: false });
    } else if (!this.channel || before?.epoch !== room.epoch) {
      this.connect(room, me);
    } else if (peer && peer.user_id !== knewPeer) {
      this.collab?.sync();
    }
  }

  private connect(room: Room, me: Member) {
    this.channel?.close();
    this.present.clear();
    this.channel = new RoomChannel({
      client: supabase(),
      topic: `room:${room.id}:${room.epoch}`,
      clientId: this.clientId,
      userId: me.user_id,
      onMessage: (event, from, payload) => this.receive(event, from, payload),
      onStatus: (status) => {
        this.set({ status, ...(status !== "online" && { peerOnline: false, peerTyping: false }) });
        if (status === "online") this.cameOnline();
      },
      onPresence: (present) => {
        const now = new Set(present.filter((p) => p.client !== this.clientId).map((p) => p.client));
        const gone = [...this.present].filter((client) => !now.has(client));
        this.present = now;
        gone.forEach((client) => this.call.peerLeft(client));
        // Their last edits may exist only here now.
        if (gone.length) void this.snapshots?.flushIfDirty();
        const others = present.filter((p) => p.user !== me.user_id);
        this.set({ peerOnline: others.length > 0, ...(others.length === 0 && { peerTyping: false }) });
        if (others.length === 0) this.collab?.peerGone();
        else if (!this.state.peer) void this.refresh(); // a candidate just joined
      },
      onArrive: (who) => {
        if (who.user === me.user_id) this.replacedElsewhere();
      },
      onRefused: () => void this.refresh(),
    });
    void this.channel.open();
  }

  private cameOnline() {
    this.collab?.connected();
    this.call.channelUp();
    void this.refresh();
    void this.catchUpMessages();
  }

  private replacedElsewhere() {
    this.call.leave();
    this.channel?.close();
    this.channel = null;
    this.set({ replaced: true, status: "offline", peerOnline: false });
  }

  /** Re-reads the room, which is the authority on members, problem and status. */
  private async refresh() {
    try {
      const room = await api.getRoom(this.roomId);
      const me = room?.members.find((m) => m.user_id === this.state.me?.user_id);
      if (this.stopped || this.state.replaced) return;
      if (!room || !me) {
        this.call.leave();
        this.channel?.close();
        this.channel = null;
        return this.set({ phase: "missing" });
      }
      this.applyRoom(room, me);
    } catch {
      // Offline. The next reconnect refreshes again.
    }
  }

  private async catchUpMessages() {
    try {
      const last = this.state.messages.at(-1)?.id ?? 0;
      this.addMessages(await api.getMessages(this.roomId, last));
    } catch {}
  }

  private addMessages(incoming: ChatMessage[]) {
    if (!incoming.length) return;
    const merged = new Map(this.state.messages.map((m) => [`${m.user_id}:${m.id}`, m]));
    for (const m of incoming) merged.set(`${m.user_id}:${m.id}`, m);
    this.set({ messages: [...merged.values()].sort((a, b) => a.id - b.id) });
  }

  // ------------------------------------------------------ incoming messages

  private receive(event: string, from: string, p: Record<string, unknown>) {
    const peer = this.state.peer;
    if (event === "doc") this.collab?.receive(from, p.m as DocMessage);
    else if (event === "call") this.call.receive(from, p.m);
    else if (event === "room") void this.refresh();
    else if (event === "chat" && peer) {
      // Labelled as the other person whatever it claims, so nobody can put
      // words in my mouth. The database holds the authoritative copy.
      const { id, body, at } = p;
      if (Number.isSafeInteger(id) && typeof body === "string" && typeof at === "string") {
        this.addMessages([{ id: id as number, body: body.slice(0, 2000), created_at: at, user_id: peer.user_id }]);
        this.set({ peerTyping: false });
      }
    } else if (event === "typing") {
      this.set({ peerTyping: true });
      if (this.typingTimer) clearTimeout(this.typingTimer);
      this.typingTimer = setTimeout(() => this.set({ peerTyping: false }), 4000);
    } else if (event === "run" && this.state.room) {
      const report = cleanReport(p.report, this.state.room.problem.tests.length);
      const key = textKey(this.state.room);
      if (report && p.key === key) this.set({ run: { report, key, by: peer?.display_name ?? "Guest" } });
    } else if (event === "ping") this.channel?.send("pong", { to: from, n: p.n });
    else if (event === "pong" && p.to === this.clientId) this.pongs.get(Number(p.n))?.();
  }

  // --------------------------------------------------------------- actions

  text() {
    return this.doc.getText(textKey(this.state.room!));
  }

  typing() {
    if (Date.now() - this.lastTyping < 2500) return;
    this.lastTyping = Date.now();
    this.channel?.send("typing", {});
  }

  async sendChat(body: string) {
    const saved = await api.sendMessage(this.roomId, body);
    this.addMessages([saved]);
    this.lastTyping = 0;
    this.channel?.send("chat", { id: saved.id, body: saved.body, at: saved.created_at });
  }

  async run() {
    const { room, me, running } = this.state;
    if (!room || running || room.language === "text") return;
    this.set({ running: "running" });
    const { problem, language } = room;
    const key = textKey(room);
    const code = this.text().toString();
    const report = await runCode({ language, code, problem }, (running) => this.set({ running }));
    this.set({ running: false });
    // The problem or language may have changed while the code was running.
    if (textKey(this.state.room!) !== key) return;
    this.set({ run: { report, key, by: me!.display_name, page: language === "html" ? code : undefined } });
    this.channel?.send("run", { key, report: shareable(report) });
  }

  async changeProblem(slug: string) {
    await api.setProblem(this.roomId, slug);
    await this.tellRoom();
  }

  async changeLanguage(language: Language) {
    await api.setLanguage(this.roomId, language);
    await this.tellRoom();
  }

  /** Removes the candidate and replaces the link. */
  async resetInvite() {
    await api.resetInvite(this.roomId);
    await this.tellRoom();
    this.set({ invite: await api.getInvite(this.roomId) });
  }

  async end() {
    await this.snapshots?.flush().catch(() => {});
    await api.endRoom(this.roomId);
    await this.tellRoom();
  }

  /** Tells the other side to re-read the room, before we change channels ourselves. */
  private async tellRoom() {
    this.channel?.send("room", {});
    await this.refresh();
  }

  joinCall = () => this.call.join();
  leaveCall = () => this.call.leave();
  retryCall = () => this.call.retry();
  toggleMic = () => this.call.toggleMic();
  toggleCam = () => this.call.toggleCam();
  mediaStarted = () => this.call.mediaStarted();

  /** Round trip to the other browser and back through Supabase, ten times. */
  async measureLatency() {
    const samples: number[] = [];
    for (let n = 1; n <= 10; n++) {
      const began = performance.now();
      const ok = await new Promise<boolean>((resolve) => {
        this.pongs.set(n, () => resolve(true));
        setTimeout(() => resolve(false), 2000);
        if (!this.channel?.send("ping", { n })) resolve(false);
      });
      this.pongs.delete(n);
      if (ok) samples.push(performance.now() - began);
      await new Promise((r) => setTimeout(r, 100));
    }
    samples.sort((a, b) => a - b);
    this.set({
      latency: {
        samples: samples.length,
        median: Math.round(samples[Math.floor(samples.length / 2)] ?? 0),
        max: Math.round(samples.at(-1) ?? 0),
      },
    });
  }
}

/** Every language of a problem has its own text. JavaScript was first, so its name is short. */
export const textKey = ({ problem, language }: Pick<Room, "problem" | "language">) =>
  language === "javascript" ? `code:${problem.slug}` : `code:${problem.slug}:${language}`;
