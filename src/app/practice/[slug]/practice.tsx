"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import type { Problem } from "@/lib/problems";
import { runTests, type RunReport } from "@/lib/runner";

export function Practice({ problem }: { problem: Problem }) {
  const storageKey = `practice:${problem.slug}`;
  const code = useRef(problem.starterCode);
  const [initial, setInitial] = useState<{ doc: string; version: number } | null>(null);
  const [report, setReport] = useState<RunReport | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Read after mounting: the server cannot see this browser's storage.
    code.current = localStorage.getItem(storageKey) ?? problem.starterCode;
    setInitial({ doc: code.current, version: 0 });
  }, [storageKey, problem.starterCode]);

  const run = useCallback(async () => {
    setBusy(true);
    setReport(await runTests(code.current, problem.functionName, problem.tests));
    setBusy(false);
  }, [problem]);

  const reset = () => {
    if (!confirm("Replace your code with the starting code?")) return;
    code.current = problem.starterCode;
    localStorage.removeItem(storageKey);
    setInitial((i) => ({ doc: problem.starterCode, version: (i?.version ?? 0) + 1 }));
    setReport(null);
  };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2">
        <Link href="/practice" className="text-sm text-mute hover:text-fg">All problems</Link>
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={reset}>Reset code</button>
          <button className="btn btn-primary" onClick={run} disabled={busy || !initial}>Run tests</button>
        </div>
      </header>
      <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(17rem,24rem)_1fr]">
        <section aria-label="Problem" className="border-line bg-panel max-lg:border-b lg:overflow-y-auto lg:border-r">
          <ProblemPanel {...problem} />
        </section>
        <div className="grid min-w-0 grid-rows-[55dvh_auto] lg:min-h-0 lg:grid-rows-[3fr_2fr]">
          <div className="min-h-0">
            {initial && (
              <CodeEditor
                key={initial.version}
                initialDoc={initial.doc}
                onChange={(doc) => {
                  code.current = doc;
                  localStorage.setItem(storageKey, doc);
                }}
                onRun={run}
              />
            )}
          </div>
          <section aria-label="Test results" className="border-t border-line bg-panel lg:overflow-y-auto">
            <ResultsPanel tests={problem.tests} report={report} busy={busy} />
          </section>
        </div>
      </main>
    </div>
  );
}
