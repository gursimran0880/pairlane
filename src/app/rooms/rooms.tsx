"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Icon } from "@/components/icons";
import { ProblemPicker } from "@/components/problem-picker";
import { Select } from "@/components/select";
import { SiteHeader } from "@/components/site-header";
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
    <>
      <SiteHeader>
        {user && !user.is_anonymous && <button className="min-h-11 cursor-pointer text-[15px] font-medium underline-offset-4 hover:underline" onClick={() => supabase().auth.signOut()}>Sign out</button>}
      </SiteHeader>
      <main className="mx-auto w-full max-w-[960px] flex-1 px-5 py-4 md:px-6 md:py-8">
        <h1 className="page-title">Your interviews</h1>
        {user === undefined ? <p className="mt-4 text-mute">Loading…</p> : user && !user.is_anonymous ? <Dashboard user={user} /> : <SignIn />}
      </main>
    </>
  );
}

function SignIn() {
  const [problem, setProblem] = useState<string | null>(null);
  const signIn = async () => {
    const { error } = await supabase().auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${location.origin}/rooms` } });
    if (error) setProblem(explainError(error));
  };
  return (
    <div className="mt-3 max-w-lg">
      <p className="text-base text-mute">Interviewers sign in so their rooms and private notes are saved. Candidates never need an account.</p>
      <button className="btn btn-primary btn-big mt-6" onClick={signIn} disabled={!isConfigured}><Icon name="sign-in" />Sign in with GitHub</button>
      {problem && <p role="alert" className="mt-3 flex gap-2 text-sm text-bad"><Icon name="alert" />{problem}</p>}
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
      <form onSubmit={create} className="mt-5 grid gap-3.5 rounded-panel border border-line bg-panel p-4 md:mt-6 md:grid-cols-[1fr_1fr_11rem_auto] md:items-end md:p-5">
        <label className="text-sm font-semibold">Title<input name="title" className="field mt-1.5 font-normal md:min-h-11" required maxLength={80} placeholder="Frontend screen" /></label>
        <div className="min-w-0 text-sm font-semibold">
          <label htmlFor="problem">Problem</label>
          <div className="mt-1.5"><ProblemPicker id="problem" className="md:min-h-11" problems={problems} value={picked} onPick={setPicked} /></div>
        </div>
        <label className="text-sm font-semibold">Language
          <Select key={picked?.slug} name="language" className="mt-1.5 font-normal md:min-h-11">
            {picked?.languages.map((l) => <option key={l} value={l}>{LANGUAGES[l]}</option>)}
          </Select>
        </label>
        <button className="btn btn-primary md:min-h-11" disabled={busy || !picked}><Icon name="plus" />Create room</button>
      </form>
      {problem && <p role="alert" className="mt-3 flex gap-2 text-sm text-bad"><Icon name="alert" />{problem}</p>}
      {rooms?.length === 0 && <p className="mt-7 text-mute">No interviews yet. Create a room to get an invite link.</p>}
      <ul className={`mt-7 ${rooms?.length ? "border-t border-line" : ""}`}>
        {rooms?.map((r) => {
          const candidate = r.members.find((m) => m.role === "candidate")?.display_name;
          const over = r.status !== "open" || Date.parse(r.expires_at) < openedAt;
          return (
            <li key={r.id}>
              <Link href={`/room/${r.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 border-b border-line px-1 py-3.5 hover:bg-raised md:grid-cols-[1.2fr_2fr_84px_18px] md:py-4">
                <span className="truncate text-base font-semibold">{r.title}</span>
                <span className={`flex items-center gap-1.5 rounded-full bg-raised px-2.5 py-0.5 text-[13px] max-md:row-span-2 md:order-1 md:justify-self-start ${over ? "text-mute" : "text-ok"}`}>
                  {!over && <span className="size-2 rounded-full bg-ok" />}{over ? "Ended" : "Open"}
                </span>
                <Icon name="next" className="order-2 text-mute max-md:hidden" />
                <span className="truncate text-sm text-mute">{r.problem.title} · {candidate ?? "No candidate yet"} · {new Date(r.created_at).toLocaleDateString()}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rooms && rooms.length > 0 && <p className="mt-6 text-sm text-mute">Rooms are deleted 30 days after they are created.</p>}
    </>
  );
}
