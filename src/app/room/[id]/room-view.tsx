"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon, Lockup, Mark } from "@/components/icons";
import { LanguageSelect } from "@/components/language-select";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import { Chat } from "@/components/room/chat";
import { Notes } from "@/components/room/notes";
import { RoomMenu } from "@/components/room/room-menu";
import { SharedEditor } from "@/components/room/shared-editor";
import { VideoCall } from "@/components/room/video-call";
import { TabBar, type Tab } from "@/components/tab-bar";
import { ViewMenu } from "@/components/view-menu";
import type { Language } from "@/lib/problems/types";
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
      <div className="mb-6 flex justify-center"><Lockup /></div>
      <h1 className="text-xl font-semibold">{title}</h1>
      {children && <div className="mt-2 text-mute">{children}</div>}
    </main>
  );
}

function Room({ session }: { session: RoomSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getState, session.getState);
  const [chosenTab, setTab] = useState<Tab>("code"); // phone: one panel at a time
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
  const { problem, language } = room;
  const talkOnly = language === "text"; // system design: nothing to run
  const tabs: Tab[] = ["problem", "code", ...(talkOnly ? [] : ["results" as const]), "chat", ...(host ? ["notes" as const] : [])];
  // The other person can switch to a problem without results while I look at them.
  const tab = tabs.includes(chosenTab) ? chosenTab : "code";
  const unread = tab === "chat" ? 0 : state.messages.slice(seen).filter((m) => m.user_id !== me.user_id).length;
  const show = (t: Tab) => (tab === t ? "" : "max-lg:hidden");
  const openTab = (t: Tab) => {
    setTab(t);
    setSeen(state.messages.length);
  };
  const run = () => {
    setTab("results");
    void session.run();
  };
  const languageProps = {
    problem, value: language, disabled: ended || !!state.running,
    onChange: (next: Language) => {
      setNotice("");
      session.changeLanguage(next).catch((e) => setNotice(explainError(e)));
    },
  };

  return (
    <div className="group flex h-dvh flex-col overflow-hidden" data-tab={tab} data-call={call.phase !== "idle"}>
      <header className="flex min-h-15 items-center gap-2 border-b border-line bg-panel pr-2 pl-3.5 md:min-h-14 md:gap-2.5 md:pr-3 md:pl-4">
        <Mark />
        <div className="min-w-0 flex-1 md:ml-1">
          <p className="truncate text-sm leading-[1.35] font-semibold">{room.title}</p>
          <p className="flex items-center gap-1.5 text-[13px] text-mute" data-testid="presence">
            <span className={`size-2 shrink-0 rounded-full ${state.peerOnline ? "bg-ok" : "border-[1.5px] border-edge"}`} aria-hidden />
            <span className="truncate">{!peer ? "Nobody has joined yet" : `${peerName} is ${state.peerOnline ? "online" : "offline"}`}</span>
          </p>
        </div>
        <span className="hidden items-center gap-1.5 text-[13px] text-mute sm:flex md:mr-2" data-testid="saved">
          {state.save === "saved" && <Icon name="saved" size={16} />}
          {state.save === "saving" ? "Saving…" : state.save === "error" ? "Not saved, retrying" : "Saved"}
        </span>
        <LanguageSelect {...languageProps} />
        <ViewMenu size className="max-md:hidden" />
        <button className="btn max-md:w-11 max-md:px-0" onClick={() => setMenu(true)}>
          <Icon name={host && !peer && !ended ? "invite" : "room"} /><span className="max-md:sr-only">{host && !peer && !ended ? "Invite" : "Room"}</span>
        </button>
        {!ended && call.phase === "idle" && (
          <button className="btn max-md:w-11 max-md:px-0" onClick={() => void session.joinCall()}><Icon name="join-call" /><span className="max-md:sr-only">Join call</span></button>
        )}
        {!talkOnly && (
          <button className="btn btn-primary" onClick={run} disabled={!!state.running}>
            <Icon name={state.running ? "busy" : "run"} /><span>Run<span className="max-md:sr-only"> tests</span></span>
          </button>
        )}
      </header>

      {ended ? (
        <p role="status" className="flex items-start gap-2.5 bg-raised px-4 py-2 text-sm"><Icon name="saved" />This interview has ended. Code and chat are read-only.</p>
      ) : status !== "online" ? (
        <p role="status" className="flex items-start gap-2.5 bg-raised px-4 py-2 text-sm text-warn" data-testid="offline">
          <Icon name={status === "connecting" ? "busy" : "offline"} />
          {status === "connecting" ? "Connecting…" : "Connection lost. Keep typing; your work is kept here and sent when you are back."}
        </p>
      ) : null}

      <main className="grid min-h-0 flex-1 lg:grid-cols-[clamp(17rem,25vw,21.25rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_minmax(0,.34fr)_minmax(0,.66fr)]">
        <div className={`min-h-0 flex-col border-line bg-panel lg:flex lg:border-r ${tab === "problem" || tab === "notes" ? "flex" : "max-lg:hidden"}`}>
          {host && (
            <div className="flex border-b border-line max-lg:hidden">
              {(["problem", "notes"] as const).map((t) => (
                <button key={t} aria-pressed={side === t} onClick={() => setSide(t)}
                  className={`h-10 flex-1 cursor-pointer border-b-2 text-sm font-medium ${side === t ? "border-accent" : "border-transparent text-mute hover:text-fg"}`}>{t === "problem" ? "Problem" : "Notes"}</button>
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
        <section aria-label="Code" className={`flex min-h-0 min-w-0 flex-col lg:col-start-2 lg:row-start-1 ${talkOnly ? "lg:row-span-3" : "lg:row-span-2"} ${show("code")}`}>
          <LanguageSelect strip {...languageProps} />
          {notice && <p role="alert" className="flex gap-2 border-b border-line bg-panel px-4 py-2 text-sm text-bad"><Icon name="alert" />{notice}</p>}
          <div className="min-h-0 flex-1">
            <SharedEditor key={`${textKey(room)}:${ended}`} session={session} readOnly={ended} />
          </div>
        </section>
        <section aria-label="Chat" className={`min-h-0 border-line bg-panel lg:col-start-1 lg:row-span-2 lg:row-start-2 lg:border-t lg:border-r ${show("chat")}`}>
          <Chat session={session} state={state} />
        </section>
        {!talkOnly && <section aria-label="Test results" className={`min-h-0 overflow-y-auto border-line bg-panel lg:col-start-2 lg:row-start-3 lg:border-t ${call.phase === "idle" ? "" : "lg:pr-70"} ${show("results")}`}>
          <ResultsPanel problem={problem} language={language} report={state.run?.report ?? null} busy={state.running} by={state.run?.by} page={state.run?.page} />
        </section>}
      </main>

      <TabBar tabs={tabs} tab={tab} onChange={openTab} unread={unread} />

      {call.phase !== "idle" && <VideoCall session={session} call={call} peerName={peerName} />}
      {menu && <RoomMenu session={session} state={state} onClose={() => setMenu(false)} />}
    </div>
  );
}
