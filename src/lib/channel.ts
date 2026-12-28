import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

export type ChannelStatus = "connecting" | "online" | "offline";
export type Presence = { client: string; user: string };

type Options = {
  client: SupabaseClient;
  topic: string;
  clientId: string;
  userId: string;
  onMessage: (event: string, from: string, payload: Record<string, unknown>) => void;
  onStatus: (status: ChannelStatus) => void;
  onPresence: (present: Presence[]) => void;
  /** Someone arrived after us, as opposed to being here when we joined. */
  onArrive: (who: Presence) => void;
  /** Joining keeps failing. The room may have ended or we may have been removed. */
  onRefused: () => void;
};

/** One private Supabase channel per room, rebuilt with backoff if it breaks. */
export class RoomChannel {
  private channel: RealtimeChannel | null = null;
  private online = false;
  private closed = false;
  private failures = 0;
  private retry: ReturnType<typeof setTimeout> | null = null;
  sent = 0;
  received = 0;

  constructor(private o: Options) {}

  async open() {
    if (this.closed) return;
    this.o.onStatus(this.failures ? "offline" : "connecting");
    // Private channels check the user's token, so it must be set first.
    await this.o.client.realtime.setAuth();
    if (this.closed) return;

    const channel = this.o.client.channel(this.o.topic, {
      config: { private: true, broadcast: { self: false }, presence: { key: this.o.clientId } },
    });
    this.channel = channel;
    let synced = false;

    channel
      .on("broadcast", { event: "*" }, ({ event, payload }) => {
        this.received++;
        if (typeof payload?.from === "string" && payload.from !== this.o.clientId) {
          this.o.onMessage(event, payload.from, payload);
        }
      })
      .on("presence", { event: "sync" }, () => {
        synced = true;
        this.o.onPresence(this.present());
      })
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        const user = newPresences[0]?.user;
        if (synced && key !== this.o.clientId && typeof user === "string") this.o.onArrive({ client: key, user });
      })
      .subscribe((status) => {
        if (this.closed || this.channel !== channel) return;
        if (status === "SUBSCRIBED") {
          if (this.retry) clearTimeout(this.retry); // the library recovered by itself first
          this.retry = null;
          this.failures = 0;
          this.online = true;
          void channel.track({ user: this.o.userId });
          this.o.onStatus("online");
        } else {
          this.dropped();
        }
      });
  }

  private present(): Presence[] {
    const state = this.channel?.presenceState<{ user: string }>() ?? {};
    return Object.entries(state).map(([client, metas]) => ({ client, user: String(metas[0]?.user) }));
  }

  private dropped() {
    this.online = false;
    this.o.onStatus("offline");
    if (this.retry) return;
    this.failures++;
    if (this.failures % 3 === 0) this.o.onRefused();
    const wait = Math.min(1000 * 2 ** (this.failures - 1), 15000) * (0.75 + Math.random() / 2);
    this.retry = setTimeout(() => void this.rebuild(), wait);
  }

  /** Reconnect now, for example when the browser says the network is back. */
  async rebuild() {
    if (this.retry) clearTimeout(this.retry);
    this.retry = null;
    const old = this.channel;
    this.channel = null;
    this.online = false;
    if (old) await this.o.client.removeChannel(old);
    await this.open().catch(() => this.dropped());
  }

  /** The browser says the network is gone. A dead socket can take a minute to notice. */
  pause() {
    this.online = false;
    this.o.onStatus("offline");
  }

  /**
   * Returns false when offline. supabase-js would otherwise quietly fall back to
   * one HTTP request per message; our callers already know how to catch up.
   */
  send(event: string, payload: object): boolean {
    if (!this.online || !this.channel) return false;
    this.sent++;
    void this.channel.send({ type: "broadcast", event, payload: { ...payload, from: this.o.clientId } });
    return true;
  }

  close() {
    this.closed = true;
    this.online = false;
    if (this.retry) clearTimeout(this.retry);
    if (this.channel) void this.o.client.removeChannel(this.channel);
    this.channel = null;
  }
}
