"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createDemoRoom, explainError } from "@/lib/room-api";
import { ensureUser, isConfigured } from "@/lib/supabase";

export function TryDemo() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setProblem(null);
    try {
      await ensureUser();
      router.push(`/room/${await createDemoRoom("Demo host")}`);
    } catch (error) {
      setProblem(explainError(error));
      setBusy(false);
    }
  };
  return (
    <>
      <button className="btn btn-primary min-h-11 px-5 text-base" onClick={start} disabled={busy || !isConfigured}>
        {busy ? "Opening your room…" : "Try it now"}
      </button>
      {problem && <p role="alert" className="basis-full text-sm text-bad">{problem}</p>}
    </>
  );
}
