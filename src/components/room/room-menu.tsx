"use client";

import { useEffect, useRef, useState } from "react";
import { explainError, listProblems } from "@/lib/room-api";
import type { RoomSession, RoomState } from "@/lib/session";
import { Icon } from "../icons";
import { Select } from "../select";
import { ViewSettings } from "../view-menu";

export function RoomMenu({ session, state, onClose }: { session: RoomSession; state: RoomState; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { room, me, peer, invite, latency, call, status } = state;
  const [problems, setProblems] = useState<{ slug: string; title: string }[]>([]);
  const [notice, setNotice] = useState("");
  const [measuring, setMeasuring] = useState(false);
  const host = me?.role === "interviewer";
  const open = room?.status === "open";

  useEffect(() => {
    dialog.current?.showModal();
    if (host) listProblems().then(setProblems, () => {});
  }, [host]);

  const act = async (work: () => Promise<unknown>, done: string) => {
    setNotice("");
    try {
      await work();
      setNotice(done);
    } catch (error) {
      setNotice(explainError(error));
    }
  };

  const link = invite ? `${location.origin}/join#${invite}` : "";
  const { connectMs, mediaMs, rttMs, route } = call.metrics;

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="menu-title"
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="m-auto w-[min(28rem,calc(100vw-1.5rem))] rounded-panel border border-line bg-panel p-0 text-fg shadow-float backdrop:bg-[rgb(28_25_23/.66)] max-md:mb-0 max-md:w-full max-md:max-w-none max-md:rounded-b-none">
      <div className="space-y-6 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 id="menu-title" className="text-xl font-semibold break-words">{room?.title}</h2>
          <button className="btn" onClick={() => dialog.current?.close()}>Close</button>
        </div>

        {host && open && (
          <>
            <div>
              <label htmlFor="invite" className="text-sm font-semibold">Invite link</label>
              <p className="text-[13px] text-mute">Anyone with this link can take the candidate’s seat.</p>
              <div className="mt-2 flex gap-2">
                <input id="invite" className="field font-mono text-ellipsis" readOnly value={link} onFocus={(e) => e.target.select()} data-testid="invite" />
                <button className="btn md:min-h-10" onClick={() => act(() => navigator.clipboard.writeText(link), "Link copied.")}><Icon name="copy" />Copy</button>
              </div>
              <button className="btn mt-2" onClick={() => {
                if (confirm(peer ? `Remove ${peer.display_name} and create a new link?` : "Create a new link? The old one stops working.")) {
                  void act(() => session.resetInvite(), "New link created.");
                }
              }}>{peer ? `Remove ${peer.display_name} and replace link` : "Replace link"}</button>
            </div>
            <div>
              <label htmlFor="problem" className="text-sm font-semibold">Problem</label>
              <Select id="problem" className="mt-1.5" value={room.problem.slug}
                onChange={(e) => act(() => session.changeProblem(e.target.value), "Problem changed for both of you.")}>
                {problems.length === 0 && <option value={room.problem.slug}>{room.problem.title}</option>}
                {problems.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
              </Select>
              <p className="mt-1.5 text-[13px] text-mute">Each problem keeps its own code.</p>
            </div>
          </>
        )}

        {/* A phone has no room for this button in its top bar. */}
        <div className="md:hidden"><ViewSettings size /></div>

        <div>
          <h3 className="text-sm font-semibold">Connection</h3>
          <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 text-sm" data-testid="metrics">
            <dt className="text-mute">Call connected in</dt><dd>{connectMs !== undefined ? `${connectMs} ms` : "Not measured"}</dd>
            <dt className="text-mute">First video or sound in</dt><dd>{mediaMs !== undefined ? `${mediaMs} ms` : "Not measured"}</dd>
            <dt className="text-mute">Call round trip</dt><dd>{rttMs !== undefined ? `${rttMs} ms` : "Not measured"}</dd>
            <dt className="text-mute">Call route</dt><dd>{route ?? "Not measured"}</dd>
            <dt className="text-mute">Editor round trip, middle of {latency?.samples ?? 10}</dt>
            <dd>{latency ? (latency.samples ? `${latency.median} ms (slowest ${latency.max})` : "No reply") : "Not measured"}</dd>
          </dl>
          <button className="btn mt-3" disabled={measuring || status !== "online" || !state.peerOnline}
            onClick={async () => {
              setMeasuring(true);
              await session.measureLatency();
              setMeasuring(false);
            }}>{measuring ? "Measuring…" : "Measure editor round trip"}</button>
        </div>

        {host && open && (
          <button className="btn btn-danger" onClick={() => {
            if (confirm("End the interview for both of you? The code and chat become read-only.")) void act(() => session.end(), "Interview ended.");
          }}>End interview</button>
        )}
        <p role="status" className="min-h-5 text-sm">{notice}</p>
      </div>
    </dialog>
  );
}
