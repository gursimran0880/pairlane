"use client";

import { useEffect, useRef, useState } from "react";
import { explainError } from "@/lib/room-api";
import type { RoomSession, RoomState } from "@/lib/session";
import { Icon } from "../icons";

const time = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export function Chat({ session, state }: { session: RoomSession; state: RoomState }) {
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const { messages, me, peer, peerTyping, room } = state;
  const open = room?.status === "open";
  const host = me?.role === "interviewer";

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length, peerTyping]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setProblem(null);
    try {
      await session.sendChat(body);
      setDraft("");
    } catch (error) {
      setProblem(`Not sent. ${explainError(error)}`);
    }
    setSending(false);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <h2 className="px-4 pt-2.5 text-sm font-semibold max-lg:hidden">Chat</h2>
      <div ref={list} role="log" aria-label="Messages" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3.5 lg:py-1.5 lg:before:mt-auto" data-testid="messages">
        {messages.length === 0 && <p className="text-sm text-mute">No messages yet.</p>}
        {messages.map((m) => {
          const mine = m.user_id === me?.user_id;
          const name = mine ? "You" : (peer?.display_name ?? "Former guest");
          return (
            <div key={`${m.user_id}:${m.id}`} className="flex gap-2.5">
              {/* The same colour as this person's cursor. */}
              <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg text-xs font-semibold text-on-person ${mine === host ? "bg-interviewer" : "bg-candidate"}`}>{[...name][0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-[1.4] text-mute"><span className="font-semibold text-fg">{name}</span> {time(m.created_at)}</p>
                <p className="text-[15px] break-words whitespace-pre-wrap lg:text-sm">{m.body}</p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="h-5.5 shrink-0 truncate px-4 text-[13px] text-mute" aria-live="polite" data-testid="typing">
        {peerTyping && `${peer?.display_name ?? "Guest"} is typing…`}
      </p>
      {problem && <p role="alert" className="flex gap-2 px-4 pb-1 text-[13px] text-bad"><Icon name="alert" />{problem}</p>}
      <form onSubmit={send} className="flex gap-2 px-3 pt-1.5 pb-3">
        <input className="field" aria-label="Message" placeholder={open ? "Message" : "The interview has ended"} maxLength={2000} value={draft}
          disabled={!open} autoComplete="off"
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value) session.typing();
          }} />
        <button className="btn md:min-h-10" disabled={!open || sending || !draft.trim()}><Icon name="send" />Send</button>
      </form>
    </div>
  );
}
