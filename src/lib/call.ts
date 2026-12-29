import { STUN_URLS } from "./ice";

export type CallPhase =
  | "idle" // not in the call
  | "starting" // asking for camera and microphone
  | "waiting" // in the call, alone
  | "connecting"
  | "connected"
  | "reconnecting"
  | "failed"; // no direct route between the two networks

export type CallMetrics = {
  /** From both people being ready to the direct connection opening. */
  connectMs?: number;
  /** From both people being ready to the first remote video frame or sound track. */
  mediaMs?: number;
  /** Round trip on the direct path. */
  rttMs?: number;
  /** For example "host to srflx". Never includes an address. */
  route?: string;
};

export type CallState = {
  phase: CallPhase;
  mic: boolean;
  cam: boolean;
  peerMic: boolean;
  peerCam: boolean;
  mediaProblem: string | null;
  local: MediaStream | null;
  remote: MediaStream | null;
  metrics: CallMetrics;
};

export const IDLE_CALL: CallState = {
  phase: "idle", mic: false, cam: false, peerMic: false, peerCam: false,
  mediaProblem: null, local: null, remote: null, metrics: {},
};

type Signal =
  | { k: "hi"; reply: boolean; mic: boolean; cam: boolean }
  | { k: "sdp"; to: string; sid: string; link: string; sdp: RTCSessionDescriptionInit }
  | { k: "ice"; to: string; sid: string; list: RTCIceCandidateInit[] }
  | { k: "restart"; to: string }
  | { k: "state"; mic: boolean; cam: boolean }
  | { k: "bye" };

const VIDEO: MediaTrackConstraints = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 24, max: 30 }, facingMode: "user" };
const AUDIO: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const RESEND_MS = 6000;
const CONNECT_LIMIT_MS = 25000;
const RECONNECT_LIMIT_MS = 40000;

/**
 * A two-person call.
 *
 * Only one side ever makes offers: whoever has the higher client id. The other
 * side answers, and asks for a restart when it needs one. With one offerer, two
 * offers can never cross, so no rollback logic is needed.
 */
export class Call {
  private state: CallState = IDLE_CALL;
  private pc: RTCPeerConnection | null = null;
  private peer: string | null = null;
  /** Names one offer, so late candidates are matched to the right one. */
  private sid = "";
  /** Names the offerer's RTCPeerConnection, so a replaced one is noticed. */
  private link = "";
  /** The offer last answered, so a repeat of it gets the same answer again. */
  private answered = "";
  private offeredAt = 0;
  /** When both descriptions were last in place. 0 until the first time. */
  private settledAt = 0;
  private early: RTCIceCandidateInit[] = [];
  private outbox: RTCIceCandidateInit[] = [];
  private outboxTimer: ReturnType<typeof setTimeout> | null = null;
  private resend: ReturnType<typeof setInterval> | null = null;
  private limit: ReturnType<typeof setTimeout> | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private readyAt = 0;
  private work: Promise<unknown> = Promise.resolve();
  private joinId = 0;

  constructor(
    private me: string,
    private signal: (message: Signal) => boolean,
    private onState: (state: CallState) => void,
    /** Is this browser still in the room? */
    private isPresent: (client: string) => boolean,
  ) {}

  // ------------------------------------------------------------- actions

  async join() {
    if (this.state.phase !== "idle") return;
    const id = ++this.joinId;
    this.set({ ...IDLE_CALL, phase: "starting" });
    const { stream, problem } = await openMedia();
    if (id !== this.joinId) return stream.getTracks().forEach((t) => t.stop());
    this.set({
      phase: "waiting",
      local: stream,
      mic: stream.getAudioTracks().length > 0,
      cam: stream.getVideoTracks().length > 0,
      mediaProblem: problem,
    });
    this.hello(false);
  }

  leave() {
    this.joinId++;
    if (this.state.phase !== "idle") this.signal({ k: "bye" });
    this.abandon();
    this.state.local?.getTracks().forEach((t) => t.stop());
    this.set(IDLE_CALL);
  }

  /** Try again after a failure. */
  retry() {
    if (this.state.phase !== "failed") return;
    this.abandon();
    this.set({ phase: "waiting", metrics: {} });
    this.hello(false);
  }

  async toggleMic() {
    const track = this.state.local?.getAudioTracks()[0];
    if (!track) return this.addDevice("audio");
    track.enabled = !track.enabled;
    this.set({ mic: track.enabled });
    this.announce();
  }

  async toggleCam() {
    const track = this.state.local?.getVideoTracks()[0];
    if (!track) return this.addDevice("video");
    // Stop the device, not just the picture, so the camera light goes out.
    track.stop();
    this.state.local!.removeTrack(track);
    this.set({ cam: false });
    this.announce();
    await this.sender("video")?.replaceTrack(null);
  }

  private async addDevice(kind: "audio" | "video") {
    const id = this.joinId;
    try {
      const fresh = await navigator.mediaDevices.getUserMedia(kind === "video" ? { video: VIDEO } : { audio: AUDIO });
      const track = fresh.getTracks()[0];
      const local = this.state.local;
      if (id !== this.joinId || !local || local.getTracks().some((t) => t.kind === kind)) return track.stop();
      local.addTrack(track);
      this.set({ mediaProblem: null, ...(kind === "video" ? { cam: true } : { mic: true }) });
      this.announce();
      await this.sender(kind)?.replaceTrack(track);
    } catch (error) {
      this.set({ mediaProblem: explainMediaError(error, kind) });
    }
  }

  // ------------------------------------------------- signals from the room

  receive(from: string, raw: unknown) {
    const m = raw as Signal;
    if (this.state.phase === "idle" || this.state.phase === "starting" || !m || typeof m !== "object") return;
    // One at a time: descriptions and candidates must be applied in order.
    this.work = this.work.then(() => this.handle(from, m)).catch((e) => console.warn("Call signal ignored:", String(e)));
  }

  private async handle(from: string, m: Signal) {
    if (m.k === "hi") {
      // A hello means a fresh start, unless it just answers ours.
      const underway = m.reply && from === this.peer && this.state.phase === "connecting";
      if (!underway) this.startPeer(from);
      this.set({ peerMic: m.mic === true, peerCam: m.cam === true });
      if (underway) return;
      if (!m.reply) this.hello(true);
      if (this.offers) await this.offer();
      return;
    }
    if (from !== this.peer) {
      // They think we are still connected, but we gave up on them. Start over.
      if (this.state.phase === "waiting" && "to" in m && m.to === this.me) this.hello(false);
      return;
    }
    if (m.k === "state") this.set({ peerMic: m.mic === true, peerCam: m.cam === true });
    if (m.k === "bye") {
      this.closePeer();
      this.set({ phase: "waiting", metrics: {} });
    }
    if (!("to" in m) || m.to !== this.me || !this.pc) return;

    if (m.k === "restart" && this.offers) await this.renew();
    if (m.k === "sdp") {
      if (m.sdp.type === "offer" && !this.offers) {
        // If both people joined at once, the offerer may have replaced its
        // connection. A new one cannot be negotiated on top of the old.
        if (this.link && this.link !== m.link) {
          const { peerMic, peerCam } = this.state;
          this.startPeer(from);
          this.set({ peerMic, peerCam });
        }
        const pc = this.pc;
        if (m.sid === this.answered && pc.signalingState === "stable") {
          // Our answer was lost or slow. Send the same one, now with candidates.
          this.signal({ k: "sdp", to: from, sid: m.sid, link: this.link, sdp: pc.localDescription!.toJSON() });
          return;
        }
        this.link = m.link;
        this.sid = m.sid;
        await pc.setRemoteDescription(m.sdp);
        for (const t of pc.getTransceivers()) {
          t.direction = "sendrecv";
          await t.sender.replaceTrack(this.track(t.receiver.track.kind));
        }
        await pc.setLocalDescription();
        if (pc !== this.pc) return;
        this.answered = this.sid;
        this.settled();
        this.signal({ k: "sdp", to: from, sid: this.sid, link: this.link, sdp: pc.localDescription!.toJSON() });
        await this.flushEarly();
      } else if (m.sdp.type === "answer" && this.offers && m.sid === this.sid && this.pc.signalingState === "have-local-offer") {
        const pc = this.pc;
        await pc.setRemoteDescription(m.sdp);
        if (pc !== this.pc) return;
        this.settled();
        await this.flushEarly();
      }
    }
    if (m.k === "ice" && Array.isArray(m.list)) {
      if (m.sid !== this.sid || !this.pc.remoteDescription) this.early.push(...m.list.slice(0, 50));
      else for (const c of m.list) await this.pc.addIceCandidate(c).catch(() => {});
    }
  }

  private async flushEarly() {
    const list = this.early;
    this.early = [];
    // Candidates left over from an older attempt are rejected here, harmlessly.
    for (const c of list) await this.pc?.addIceCandidate(c).catch(() => {});
  }

  /** The signalling channel is back after a break. */
  channelUp() {
    if (this.state.phase === "waiting") this.hello(false);
    else if (this.state.phase === "reconnecting" || this.state.phase === "connecting") this.nudge();
  }

  /** The other browser vanished from the room. */
  peerLeft(client: string) {
    if (client === this.peer && this.pc && this.pc.connectionState !== "connected") {
      this.abandon();
      this.set({ phase: "waiting", metrics: {} });
    }
  }

  // ------------------------------------------------------------ connection

  private get offers() {
    return this.peer !== null && this.me > this.peer;
  }

  private startPeer(peer: string) {
    this.closePeer();
    this.peer = peer;
    this.readyAt = performance.now();
    const pc = new RTCPeerConnection({ iceServers: STUN_URLS.map((urls) => ({ urls })), bundlePolicy: "max-bundle" });
    this.pc = pc;
    const remote = new MediaStream();
    this.set({ phase: "connecting", remote, metrics: {} });

    pc.ontrack = ({ track }) => {
      remote.addTrack(track);
      this.set({ remote });
    };
    pc.onicecandidate = ({ candidate }) => {
      if (!candidate) return;
      this.outbox.push(candidate.toJSON());
      // Group candidates that arrive together into one message.
      this.outboxTimer ??= setTimeout(() => {
        this.outboxTimer = null;
        this.signal({ k: "ice", to: peer, sid: this.sid, list: this.outbox.splice(0) });
      }, 50);
    };
    pc.onconnectionstatechange = () => {
      if (this.pc === pc) this.connectionChanged(pc.connectionState);
    };
    if (this.offers) {
      this.link = crypto.randomUUID();
      for (const kind of ["audio", "video"] as const) {
        const t = pc.addTransceiver(kind, { direction: "sendrecv" });
        void t.sender.replaceTrack(this.track(kind));
      }
    }
    // Broadcast can lose a message, so repeat the attempt until it works.
    this.resend = setInterval(() => this.nudge(), RESEND_MS);
    this.setLimit(CONNECT_LIMIT_MS);
  }

  private connectionChanged(connection: RTCPeerConnectionState) {
    if (connection === "connected") {
      this.clearTimers();
      const connectMs = this.state.metrics.connectMs ?? Math.round(performance.now() - this.readyAt);
      this.set({ phase: "connected", metrics: { ...this.state.metrics, connectMs } });
      void this.measure();
      this.poll = setInterval(() => void this.measure(), 5000);
    } else if ((connection === "disconnected" || connection === "failed") && this.state.phase !== "failed") {
      if (this.peer && !this.isPresent(this.peer)) return this.peerLeft(this.peer);
      if (this.state.phase === "connected") {
        this.clearTimers();
        this.set({ phase: "reconnecting" });
        this.setLimit(RECONNECT_LIMIT_MS);
        // Brief drops often heal by themselves; a restart costs a round trip.
        this.resend = setInterval(() => this.nudge(), 4000);
        if (connection === "disconnected") return;
      }
      this.nudge();
    }
  }

  private nudge() {
    if (!this.pc || !this.peer) return;
    if (this.offers) this.work = this.work.then(() => this.renew()).catch(() => {});
    else this.signal({ k: "restart", to: this.peer });
  }

  /**
   * Repeats or restarts an attempt that has not connected yet. A slow device can
   * need several seconds to answer. A new offer would make that answer useless,
   * so send the same one again and give a finished exchange time to connect.
   */
  private async renew() {
    const pc = this.pc;
    if (!pc || !this.peer) return;
    const now = performance.now();
    const stale = this.state.phase === "reconnecting" && now - this.offeredAt > 2 * RESEND_MS;
    if (pc.signalingState === "have-local-offer" && !stale) {
      this.signal({ k: "sdp", to: this.peer, sid: this.sid, link: this.link, sdp: pc.localDescription!.toJSON() });
    } else if (this.state.phase === "reconnecting" || now - this.settledAt > RESEND_MS - 500) {
      await this.offer(true);
    }
  }

  /** Both descriptions are in place, so the search for a route starts now. */
  private settled() {
    const first = !this.settledAt;
    this.settledAt = performance.now();
    if (!first || this.state.phase !== "connecting") return;
    if (this.limit) clearTimeout(this.limit);
    this.setLimit(CONNECT_LIMIT_MS);
  }

  private async offer(iceRestart = false) {
    const pc = this.pc;
    if (!pc || !this.peer) return;
    this.sid = crypto.randomUUID();
    if (iceRestart) pc.restartIce();
    await pc.setLocalDescription(await pc.createOffer({ iceRestart }));
    if (pc !== this.pc) return;
    this.offeredAt = performance.now();
    this.signal({ k: "sdp", to: this.peer, sid: this.sid, link: this.link, sdp: pc.localDescription!.toJSON() });
  }

  private setLimit(ms: number) {
    this.limit = setTimeout(() => {
      this.abandon();
      this.set({ phase: "failed", remote: null });
    }, ms);
  }

  private clearTimers() {
    if (this.resend) clearInterval(this.resend);
    if (this.poll) clearInterval(this.poll);
    if (this.limit) clearTimeout(this.limit);
    this.resend = this.poll = this.limit = null;
  }

  /**
   * Ends the attempt from outside the signal queue. A step still running on a
   * closed connection may never finish, so later signals must not wait for it.
   */
  private abandon() {
    this.closePeer();
    this.work = Promise.resolve();
  }

  private closePeer() {
    this.clearTimers();
    if (this.outboxTimer) clearTimeout(this.outboxTimer);
    this.outboxTimer = null;
    this.outbox = [];
    this.early = [];
    this.sid = "";
    this.link = "";
    this.answered = "";
    this.offeredAt = 0;
    this.settledAt = 0;
    this.peer = null;
    if (this.pc) {
      this.pc.onconnectionstatechange = this.pc.onicecandidate = this.pc.ontrack = null;
      this.pc.close();
    }
    this.pc = null;
    if (this.state.remote) this.set({ remote: null, peerMic: false, peerCam: false });
  }

  // --------------------------------------------------------------- helpers

  /** Called by the video element when the first remote media plays. */
  mediaStarted() {
    if (this.state.metrics.mediaMs === undefined && this.readyAt) {
      this.set({ metrics: { ...this.state.metrics, mediaMs: Math.round(performance.now() - this.readyAt) } });
    }
  }

  private async measure() {
    const pc = this.pc;
    if (!pc) return;
    const stats = await pc.getStats();
    if (pc !== this.pc) return;
    const byId = new Map<string, Record<string, unknown>>();
    stats.forEach((s) => byId.set(s.id, s));
    const all = [...byId.values()];
    const transport = all.find((s) => s.type === "transport" && s.selectedCandidatePairId);
    const pair = transport
      ? byId.get(transport.selectedCandidatePairId as string)
      : all.find((s) => s.type === "candidate-pair" && s.nominated && s.state === "succeeded");
    if (!pair) return;
    const type = (id: unknown) => byId.get(id as string)?.candidateType ?? "unknown";
    const rtt = pair.currentRoundTripTime;
    this.set({
      metrics: {
        ...this.state.metrics,
        rttMs: typeof rtt === "number" ? Math.round(rtt * 1000 * 10) / 10 : undefined,
        route: `${type(pair.localCandidateId)} to ${type(pair.remoteCandidateId)}`,
      },
    });
  }

  private hello(reply: boolean) {
    this.signal({ k: "hi", reply, mic: this.state.mic, cam: this.state.cam });
  }

  private announce() {
    this.signal({ k: "state", mic: this.state.mic, cam: this.state.cam });
  }

  private track(kind: string) {
    return this.state.local?.getTracks().find((t) => t.kind === kind) ?? null;
  }

  private sender(kind: string) {
    return this.pc?.getTransceivers().find((t) => t.receiver.track.kind === kind)?.sender;
  }

  private set(change: Partial<CallState>) {
    this.state = { ...this.state, ...change };
    this.onState(this.state);
  }
}

async function openMedia(): Promise<{ stream: MediaStream; problem: string | null }> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { stream: new MediaStream(), problem: "This page needs HTTPS to use the camera and microphone." };
  }
  try {
    return { stream: await navigator.mediaDevices.getUserMedia({ audio: AUDIO, video: VIDEO }), problem: null };
  } catch (error) {
    // A missing or busy camera should not cost the person their microphone.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO });
      return { stream, problem: explainMediaError(error, "video") };
    } catch (audioError) {
      return { stream: new MediaStream(), problem: `${explainMediaError(audioError, "audio")} You can still see and hear the other person.` };
    }
  }
}

function explainMediaError(error: unknown, kind: "audio" | "video") {
  const device = kind === "video" ? "camera" : "microphone";
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return `Your browser is blocking the ${device}. Allow it in the site settings, then turn it on.`;
  if (name === "NotFoundError") return `No ${device} was found.`;
  if (name === "NotReadableError") return `Another app is using the ${device}.`;
  return `The ${device} could not start.`;
}
