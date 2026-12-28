"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { explainError, joinRoom } from "@/lib/room-api";
import { ensureUser } from "@/lib/supabase";

const REFUSED = {
  not_found: "This link does not work any more. Ask the interviewer for a new one.",
  full: "Someone has already joined as the candidate. If that was you on another device or browser, ask the interviewer for a new link.",
  ended: "This interview has ended.",
  rate_limited: "Too many attempts. Wait ten minutes and try again.",
};

export function Join() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    // The token sits after "#", so it is never sent to the web server or its logs.
    const token = location.hash.slice(1);
    if (!token) return setProblem("This link is incomplete. Copy the whole link and try again.");
    setBusy(true);
    setProblem(null);
    try {
      await ensureUser();
      const reply = await joinRoom(token, name);
      if (reply.status === "ok") return router.replace(`/room/${reply.room_id}`);
      setProblem(REFUSED[reply.status]);
    } catch (error) {
      setProblem(explainError(error));
    }
    setBusy(false);
  };

  return (
    <main className="m-auto w-full max-w-sm p-6">
      <h1 className="text-2xl font-semibold">Join the interview</h1>
      <p className="mt-2 text-mute">No account needed. You choose when to turn on your camera and microphone, and calls are not recorded.</p>
      <form onSubmit={join} className="mt-6">
        <label htmlFor="name" className="text-sm font-medium">Your name</label>
        <input id="name" className="field mt-1" required maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary mt-4 min-h-11 w-full" disabled={busy || !name.trim()}>{busy ? "Joining…" : "Join"}</button>
      </form>
      {problem && <p role="alert" className="mt-4 text-sm text-bad">{problem}</p>}
    </main>
  );
}
