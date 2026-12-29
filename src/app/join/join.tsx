"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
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
    <div className="flex flex-1 flex-col md:grid md:grid-cols-2">
      <div className="art-tall h-[220px] shrink-0 md:order-2 md:h-auto" aria-hidden />
      <div className="flex flex-col">
        <SiteHeader />
        <main className="w-full px-5 pt-4 pb-8 md:my-auto md:px-14 md:pb-24">
          <div className="md:mx-auto md:max-w-[400px]">
            <h1 className="page-title">Join the interview</h1>
            <p className="mt-3 text-base text-mute">No account needed. You choose when to turn on your camera and microphone, and calls are not recorded.</p>
            <form onSubmit={join} className="mt-7">
              <label htmlFor="name" className="text-sm font-semibold">Your name</label>
              <input id="name" className="field mt-1.5 min-h-12 md:min-h-12 md:text-base" required maxLength={40} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn btn-primary btn-big mt-4 w-full" disabled={busy || !name.trim()}>{busy ? "Joining…" : "Join"}</button>
            </form>
            {problem && <p role="alert" className="mt-4 flex gap-2 text-sm text-bad"><Icon name="alert" />{problem}</p>}
          </div>
        </main>
      </div>
    </div>
  );
}
