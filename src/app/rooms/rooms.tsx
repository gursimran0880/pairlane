"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ProblemPicker } from "@/components/problem-picker";
import { LANGUAGES, type Language } from "@/lib/problems/types";
import { createRoom, explainError, listProblems, listRooms, setLanguage, type ProblemInfo } from "@/lib/room-api";
import { isConfigured, supabase } from "@/lib/supabase";

export function Rooms() {
  const [user, setUser] = useState<User | null | undefined>(isConfigured ? undefined : null);
  useEffect(() => {
    if (!isConfigured) return;
    // Also fires once with the current session, and after returning from GitHub.
    const { data } = supabase().auth.onAuthStateChange((_, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-mute hover:text-fg">Pairlane</Link>
        {user && !user.is_anonymous && <button className="text-sm text-mute hover:text-fg" onClick={() => supabase().auth.signOut()}>Sign out</button>}
      </div>
      <h1 className="mt-6 text-2xl font-semibold">Your interviews</h1>
      {user === undefined ? <p className="mt-4 text-mute">Loading…</p> : user && !user.is_anonymous ? <Dashboard user={user} /> : <SignIn />}
    </main>
  );
}

function SignIn() {
  const [problem, setProblem] = useState<string | null>(null);
  const signIn = async () => {
    const { error } = await supabase().auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${location.origin}/rooms` } });
    if (error) setProblem(explainError(error));
  };
  return (
    <div className="mt-4">
      <p className="text-mute">Interviewers sign in so their rooms and private notes are saved. Candidates never need an account.</p>
      <button className="btn btn-primary mt-6 min-h-11" onClick={signIn} disabled={!isConfigured}>Sign in with GitHub</button>
      {problem && <p role="alert" className="mt-3 text-sm text-bad">{problem}</p>}
    </div>
  );
}

function Dashboard({ user }: { user: User }) {
  const router = useRouter();
  const [rooms, setRooms] = useState<Awaited<ReturnType<typeof listRooms>> | null>(null);
  const [problems, setProblems] = useState<ProblemInfo[]>([]);
  const [picked, setPicked] = useState<ProblemInfo | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    listRooms().then(setRooms, (e) => setProblem(explainError(e)));
    listProblems().then((all) => {
      setProblems(all);
      setPicked(all[0]);
    }, (e) => setProblem(explainError(e)));
  }, []);

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!picked) return;
    setBusy(true);
    try {
      const name = String(user.user_metadata.user_name ?? "Interviewer");
      const room = await createRoom(String(form.get("title")), name, picked.slug);
      const language = String(form.get("language")) as Language;
      if (language !== picked.languages[0]) await setLanguage(room, language);
      router.push(`/room/${room}`);
    } catch (error) {
      setProblem(explainError(error));
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={create} className="mt-6 grid gap-3 rounded-lg border border-line bg-panel p-4 sm:grid-cols-2">
        <label className="text-sm font-medium">Title<input name="title" className="field mt-1 font-normal" required maxLength={80} placeholder="Frontend screen" /></label>
        <div className="text-sm font-medium">
          <label htmlFor="problem">Problem</label>
          <div className="mt-1"><ProblemPicker id="problem" problems={problems} value={picked} onPick={setPicked} /></div>
        </div>
        <label className="text-sm font-medium">Language
          <select key={picked?.slug} name="language" className="field mt-1 font-normal">
            {picked?.languages.map((l) => <option key={l} value={l}>{LANGUAGES[l]}</option>)}
          </select>
        </label>
        <button className="btn btn-primary min-h-10 sm:self-end" disabled={busy || !picked}>Create room</button>
      </form>
      {problem && <p role="alert" className="mt-3 text-sm text-bad">{problem}</p>}
      {rooms?.length === 0 && <p className="mt-8 text-mute">No interviews yet. Create a room to get an invite link.</p>}
      <ul className="mt-8 divide-y divide-line">
        {rooms?.map((r) => {
          const candidate = r.members.find((m) => m.role === "candidate")?.display_name;
          const over = r.status !== "open" || Date.parse(r.expires_at) < openedAt;
          return (
            <li key={r.id}>
              <Link href={`/room/${r.id}`} className="block py-3 hover:text-accent">
                <span className="flex justify-between gap-4">
                  <span className="min-w-0 truncate font-medium">{r.title}</span>
                  <span className="shrink-0 text-sm text-mute">{over ? "Ended" : "Open"}</span>
                </span>
                <span className="text-sm text-mute">{r.problem.title} · {candidate ?? "No candidate yet"} · {new Date(r.created_at).toLocaleDateString()}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rooms && rooms.length > 0 && <p className="mt-6 text-sm text-mute">Rooms are deleted 30 days after they are created.</p>}
    </>
  );
}
