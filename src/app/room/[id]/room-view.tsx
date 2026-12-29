"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LanguageBar } from "@/components/language-select";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import { Chat } from "@/components/room/chat";
import { Notes } from "@/components/room/notes";
import { RoomMenu } from "@/components/room/room-menu";
import { SharedEditor } from "@/components/room/shared-editor";
import { VideoCall } from "@/components/room/video-call";
import { explainError } from "@/lib/room-api";
import { RoomSession, textKey } from "@/lib/session";
import { isConfigured } from "@/lib/supabase";

export function RoomView({ id }: { id: string }) {
  const [session, setSession] = useState<RoomSession | null>(null);
  useEffect(() => {
    if (!isConfigured) return;
    const s = new RoomSession(id);
    // The session holds sockets and devices, so it lives and dies with the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(s);
    void s.start();
    return () => s.stop();
  }, [id]);
  if (!isConfigured) return <Message title="Not set up yet">Add the Supabase values to .env.local and restart.</Message>;
  if (!session) return <Message title="Opening the room…" />;
  return <Room session={session} />;
}

function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <main className="m-auto max-w-md p-6 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      {children && <div className="mt-2 text-mute">{children}</div>}
    </main>
  );
}

const TABS = ["problem", "code", "results", "chat", "notes"] as const;
type Tab = (typeof TABS)[number];
const LABEL: Record<Tab, string> = { problem: "Problem", code: "Code", results: "Results", chat: "Chat", notes: "Notes" };

function Room({ session }: { session: RoomSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getState, session.getState);
  const [tab, setTab] = useState<Tab>("code"); // phone: one panel at a time
  const [side, setSide] = useState<"problem" | "notes">("problem"); // laptop: left column
  const [menu, setMenu] = useState(false);
  const [seen, setSeen] = useState(0);
  const [notice, setNotice] = useState("");
  const { phase, room, me, peer, status, call } = state;

  if (phase === "loading") return <Message title="Opening the room…" />;
  if (phase === "error") {
    return <Message title="Could not open the room"><p>Check your connection.</p><button className="btn mt-4" onClick={() => location.reload()}>Try again</button></Message>;
  }
  if (phase === "missing" || !room || !me) {
    return (
      <Message title="You are not in this room">
        <p>It may have expired, or you may need the invite link again.</p>
        <Link href="/" className="btn mt-4">Go to the start page</Link>
      </Message>
    );
  }
  if (state.replaced) {
    return (
      <Message title="Open in another tab">
        <p>You opened this room somewhere else, so this tab stopped.</p>
        <button className="btn mt-4" onClick={() => location.reload()}>Use this tab</button>
      </Message>
    );
  }

  const host = me.role === "interviewer";
  const ended = room.status !== "open";
  const peerName = peer?.display_name ?? "Guest";
  const unread = tab === "chat" ? 0 : state.messages.slice(seen).filter((m) => m.user_id !== me.user_id).length;
  const { problem, language } = room;
  const talkOnly = language === "text"; // system design: nothing to run
  const show = (t: Tab) => (tab === t ? "" : "max-lg:hidden");
  const run = () => {
    setTab("results");
    void session.run();
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-center gap-2 border-b border-line bg-panel px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{room.title}</p>
          <p className="flex items-center gap-1.5 truncate text-xs text-mute" data-testid="presence">
            <span className={`size-2 shrink-0 rounded-full ${state.peerOnline ? "bg-ok" : "bg-line"}`} aria-hidden />
            {!peer ? "Nobody has joined yet" : `${peerName} is ${state.peerOnline ? "online" : "offline"}`}
          </p>
        </div>
        <span className="hidden text-xs text-mute sm:inline" data-testid="saved">
          {state.save === "saving" ? "Saving…" : state.save === "error" ? "Not saved, retrying" : "Saved"}
        </span>
        <button className="btn" onClick={() => setMenu(true)}>{host && !peer && !ended ? "Invite" : "Room"}</button>
        {!ended && call.phase === "idle" && <button className="btn" onClick={() => void session.joinCall()}>Join call</button>}
        {!talkOnly && <button className="btn btn-primary" onClick={run} disabled={!!state.running}><span>Run<span className="max-sm:sr-only"> tests</span></span></button>}
      </header>

      {ended ? (
        <p role="status" className="border-b border-line bg-raised px-4 py-1.5 text-sm">This interview has ended. Code and chat are read-only.</p>
      ) : status !== "online" ? (
        <p role="status" className="border-b border-line bg-raised px-4 py-1.5 text-sm text-accent" data-testid="offline">
          {status === "connecting" ? "Connecting…" : "Connection lost. Keep typing; your work is kept here and sent when you are back."}
        </p>
      ) : null}

      <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(16rem,21rem)_1fr_minmax(15rem,18rem)] lg:grid-rows-[3fr_2fr]">
        <div className={`min-h-0 flex-col border-line bg-panel lg:row-span-2 lg:flex lg:border-r ${tab === "problem" || tab === "notes" ? "flex" : "max-lg:hidden"}`}>
          {host && (
            <div className="flex border-b border-line max-lg:hidden">
              {(["problem", "notes"] as const).map((t) => (
                <button key={t} aria-pressed={side === t} onClick={() => setSide(t)}
                  className={`flex-1 border-b-2 py-2 text-sm ${side === t ? "border-accent" : "border-transparent text-mute hover:text-fg"}`}>{LABEL[t]}</button>
              ))}
            </div>
          )}
          <section aria-label="Problem" className={`min-h-0 flex-1 overflow-y-auto ${tab === "problem" ? "" : "max-lg:hidden"} ${side === "problem" ? "" : "lg:hidden"}`}>
            <ProblemPanel {...problem} language={language} />
          </section>
          {host && (
            <section aria-label="Notes" className={`min-h-0 flex-1 ${tab === "notes" ? "" : "max-lg:hidden"} ${side === "notes" ? "" : "lg:hidden"}`}>
              <Notes roomId={room.id} />
            </section>
          )}
        </div>
        <section aria-label="Code" className={`flex min-h-0 min-w-0 flex-col ${talkOnly ? "lg:row-span-2" : ""} ${show(talkOnly && tab === "results" ? "results" : "code")}`}>
          <LanguageBar problem={problem} value={language} disabled={ended || !!state.running} onChange={(next) => {
            setNotice("");
            session.changeLanguage(next).catch((e) => setNotice(explainError(e)));
          }} />
          {notice && <p role="alert" className="border-b border-line bg-panel px-3 py-1.5 text-sm text-bad">{notice}</p>}
          <div className="min-h-0 flex-1">
            <SharedEditor key={`${textKey(room)}:${ended}`} session={session} readOnly={ended} />
          </div>
        </section>
        <section aria-label="Chat" className={`min-h-0 border-line bg-panel lg:row-span-2 lg:border-l ${show("chat")}`}>
          <Chat session={session} state={state} />
        </section>
        {!talkOnly && (
          <section aria-label="Test results" className={`min-h-0 overflow-y-auto border-line bg-panel lg:col-start-2 lg:border-t ${show("results")}`}>
            <ResultsPanel problem={problem} language={language} report={state.run?.report ?? null} busy={state.running} by={state.run?.by} page={state.run?.page} />
          </section>
        )}
      </main>

      <nav aria-label="Panels" className="flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
        {TABS.filter((t) => (host || t !== "notes") && !(talkOnly && t === "results")).map((t) => (
          <button key={t} aria-current={tab === t ? "page" : undefined}
            onClick={() => {
              setTab(t);
              setSeen(state.messages.length);
            }}
            className={`min-h-11 flex-1 border-t-2 text-sm ${tab === t ? "border-accent" : "border-transparent text-mute"}`}>
            {LABEL[t]}{t === "chat" && unread > 0 && <span className="ml-1 rounded-full bg-accent px-1.5 text-xs text-ink">{unread}</span>}
          </button>
        ))}
      </nav>

      {call.phase !== "idle" && <VideoCall session={session} call={call} peerName={peerName} />}
      {menu && <RoomMenu session={session} state={state} onClose={() => setMenu(false)} />}
    </div>
  );
}
