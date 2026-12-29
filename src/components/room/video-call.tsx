"use client";

import { useEffect, useRef, useState } from "react";
import type { CallState } from "@/lib/call";
import type { RoomSession } from "@/lib/session";
import { Icon, type IconName } from "../icons";

function Video({ stream, muted, mirrored, onStarted, className }: {
  stream: MediaStream; muted: boolean; mirrored?: boolean; onStarted?: () => void; className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const video = ref.current!;
    video.srcObject = stream;
    video.play().then(() => setBlocked(false), (e) => setBlocked(e?.name === "NotAllowedError"));
    return () => {
      video.srcObject = null;
    };
  }, [stream]);
  return (
    <>
      <video ref={ref} autoPlay playsInline muted={muted} onPlaying={onStarted}
        className={`${className} ${mirrored ? "-scale-x-100" : ""}`} />
      {blocked && !muted && (
        <button className="btn btn-primary absolute inset-0 m-auto h-fit w-fit" onClick={() => ref.current?.play().then(() => setBlocked(false))}>
          <Icon name="sound" />Turn on sound
        </button>
      )}
    </>
  );
}

const MESSAGE: Partial<Record<CallState["phase"], string>> = {
  starting: "Starting camera…",
  waiting: "Waiting for the other person to join the call",
  connecting: "Connecting…",
  reconnecting: "Connection lost. Reconnecting…",
};

const ICON: Partial<Record<CallState["phase"], IconName>> = { starting: "busy", waiting: "person", connecting: "busy", reconnecting: "busy" };

export function VideoCall({ session, call, peerName }: { session: RoomSession; call: CallState; peerName: string }) {
  const box = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);

  const place = (x: number, y: number) => {
    const { offsetWidth: w, offsetHeight: h } = box.current!;
    setAt({
      x: Math.min(Math.max(8, x), Math.max(8, innerWidth - w - 8)),
      y: Math.min(Math.max(8, y), Math.max(8, innerHeight - h - 8)),
    });
  };

  // Keep the panel on screen when the window shrinks or a phone rotates.
  useEffect(() => {
    if (!at) return;
    const onResize = () => place(at.x, at.y);
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, [at]);

  const startDrag = (down: React.PointerEvent<HTMLElement>) => {
    if ((down.target as HTMLElement).closest("button:not([data-drag])")) return;
    const rect = box.current!.getBoundingClientRect();
    const dx = down.clientX - rect.left;
    const dy = down.clientY - rect.top;
    const handle = down.currentTarget;
    handle.setPointerCapture(down.pointerId);
    const move = (e: PointerEvent) => place(e.clientX - dx, e.clientY - dy);
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  };

  const nudge = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (!step) return;
    e.preventDefault();
    const rect = box.current!.getBoundingClientRect();
    place(rect.left + step[0], rect.top + step[1]);
  };

  const showRemote = call.remote && call.phase === "connected";
  return (
    <section
      ref={box}
      aria-label="Video call"
      data-testid="call"
      data-phase={call.phase}
      data-connect-ms={call.metrics.connectMs}
      data-media-ms={call.metrics.mediaMs}
      data-rtt-ms={call.metrics.rttMs}
      data-route={call.metrics.route}
      // Starts where it hides the least: over the empty end of the results on a
      // laptop, and above the tabs (or the message field) on a phone.
      className={`tile fixed z-30 overflow-hidden md:w-64 ${call.phase === "failed" ? "w-75" : "w-[158px]"} ${
        at ? "" : "right-2.5 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] max-lg:group-data-[tab=chat]:bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:right-4 lg:bottom-4"
      }`}
      style={at ? { left: at.x, top: at.y } : undefined}
    >
      {call.phase === "failed" ? (
        <div role="alert" className="p-3.5 text-sm" data-testid="call-failed">
          <p className="flex items-center gap-2 font-semibold text-warn"><Icon name="no-direct" size={22} />No direct connection</p>
          <p className="mt-1.5 text-mute">
            One of the two networks blocks direct calls. Chat and code still work. Another network, such as home Wi-Fi, may help.
          </p>
          <div className="mt-3 flex gap-2">
            <button className="btn" onClick={session.retryCall}>Try again</button>
            <button className="btn btn-quiet" onClick={session.leaveCall}>Close</button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative aspect-video cursor-grab touch-none bg-ink active:cursor-grabbing" onPointerDown={startDrag}>
            {call.remote && (
              <Video stream={call.remote} muted={false} onStarted={session.mediaStarted}
                className={`h-full w-full object-cover ${showRemote && call.peerCam ? "" : "invisible"}`} />
            )}
            {(!showRemote || !call.peerCam) && (
              <p role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-3 pt-2 pb-5 text-center text-xs leading-tight text-mute md:text-[13px]">
                <Icon name={ICON[call.phase] ?? "camera-off"} size={20} className="max-md:hidden" />
                {MESSAGE[call.phase] ?? `${peerName}’s camera is off`}
              </p>
            )}
            {call.local && call.cam && (
              <div className="absolute right-1.5 bottom-1.5 w-[26%] overflow-hidden rounded-[6px] bg-ink ring-1 ring-ink">
                <Video stream={call.local} muted mirrored className="aspect-video w-full object-cover" />
              </div>
            )}
            {/* Always light on dark: it sits on a camera picture. */}
            {showRemote && (
              <span className="absolute bottom-1.5 left-1.5 flex max-w-[66%] items-center gap-1 rounded-[6px] bg-[rgb(28_25_23/.82)] px-2 py-0.5 text-xs font-medium text-[#faf6ec]">
                {!call.peerMic && <Icon name="mic-off" size={14} />}<span className="truncate">{call.peerMic ? peerName : `${peerName} is muted`}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 p-1.5 max-md:justify-between md:gap-1.5">
            <button className="btn btn-square" onClick={session.toggleMic} aria-pressed={!call.mic}
              aria-label={call.mic ? "Mute microphone" : "Unmute microphone"}><Icon name={call.mic ? "mic" : "mic-off"} /></button>
            <button className="btn btn-square" onClick={session.toggleCam} aria-pressed={!call.cam}
              aria-label={call.cam ? "Turn camera off" : "Turn camera on"}><Icon name={call.cam ? "camera" : "camera-off"} /></button>
            <button data-drag className="btn btn-quiet flex-1 cursor-grab gap-1 px-0 max-md:hidden" onPointerDown={startDrag} onKeyDown={nudge}
              aria-label="Move the video. Use the arrow keys."><Icon name="move" />Move</button>
            <button className="btn btn-danger px-2.5 max-md:w-11 max-md:px-0" onClick={session.leaveCall} aria-label="Leave call"><Icon name="leave-call" /><span className="max-md:hidden">Leave</span></button>
          </div>
          {call.mediaProblem && <p role="alert" className="border-t border-line p-2 text-xs text-warn">{call.mediaProblem}</p>}
        </>
      )}
    </section>
  );
}
