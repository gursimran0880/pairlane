"use client";

import { useEffect, useRef, useState } from "react";
import { explainError } from "@/lib/room-api";
import type { RoomSession, RoomState } from "@/lib/session";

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
      <div ref={list} role="log" aria-label="Messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" data-testid="messages">
        {messages.length === 0 && <p className="text-sm text-mute">No messages yet.</p>}
        {messages.map((m) => {
          const mine = m.user_id === me?.user_id;
          return (
            <div key={`${m.user_id}:${m.id}`}>
              <p className="text-xs text-mute">
                <span className={mine ? "" : "font-medium text-fg"}>{mine ? "You" : (peer?.display_name ?? "Former guest")}</span> {time(m.created_at)}
              </p>
              <p className="text-sm break-words whitespace-pre-wrap">{m.body}</p>
            </div>
          );
        })}
      </div>
      <p className="h-5 px-4 text-xs text-mute" aria-live="polite" data-testid="typing">
        {peerTyping && `${peer?.display_name ?? "Guest"} is typing…`}
      </p>
      {problem && <p role="alert" className="px-4 pb-1 text-xs text-bad">{problem}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <input className="field" aria-label="Message" placeholder={open ? "Message" : "The interview has ended"} maxLength={2000} value={draft}
          disabled={!open} autoComplete="off"
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value) session.typing();
          }} />
        <button className="btn min-h-10" disabled={!open || sending || !draft.trim()}>Send</button>
      </form>
    </div>
  );
}
