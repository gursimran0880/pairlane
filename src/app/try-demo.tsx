"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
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
      <button className="btn btn-primary btn-big" onClick={start} disabled={busy || !isConfigured}>
        {busy ? "Opening your room…" : "Try it now"}
      </button>
      {problem && <p role="alert" className="flex basis-full gap-2 text-sm text-bad"><Icon name="alert" />{problem}</p>}
    </>
  );
}
