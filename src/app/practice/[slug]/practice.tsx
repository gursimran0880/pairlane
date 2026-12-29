"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { Icon } from "@/components/icons";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import { TabBar, type Tab } from "@/components/tab-bar";
import { ViewMenu } from "@/components/view-menu";
import type { Problem } from "@/lib/problems";
import { runTests, type RunReport } from "@/lib/runner";

export function Practice({ problem }: { problem: Problem }) {
  const storageKey = `practice:${problem.slug}`;
  const code = useRef(problem.starterCode);
  const [initial, setInitial] = useState<{ doc: string; version: number } | null>(null);
  const [report, setReport] = useState<RunReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("code"); // phone: one panel at a time
  const show = (t: Tab) => (tab === t ? "" : "max-lg:hidden");

  useEffect(() => {
    // Read after mounting: the server cannot see this browser's storage.
    code.current = localStorage.getItem(storageKey) ?? problem.starterCode;
    setInitial({ doc: code.current, version: 0 });
  }, [storageKey, problem.starterCode]);

  const run = useCallback(async () => {
    setTab("results");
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
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex min-h-15 items-center gap-3 border-b border-line bg-panel pr-2 pl-3.5 md:min-h-14 md:pr-3 md:pl-4">
        <Link href="/practice" className="flex min-h-11 items-center gap-2 text-sm text-mute hover:text-fg"><Icon name="back" /><span className="max-md:sr-only">All problems</span></Link>
        <div className="ml-auto flex gap-2">
          <ViewMenu size />
          <button className="btn" onClick={reset}><Icon name="reset" /><span>Reset<span className="max-md:sr-only"> code</span></span></button>
          <button className="btn btn-primary" onClick={run} disabled={busy || !initial}><Icon name={busy ? "busy" : "run"} /><span>Run<span className="max-md:sr-only"> tests</span></span></button>
        </div>
      </header>
      <main className="grid min-h-0 flex-1 lg:grid-cols-[clamp(17rem,25vw,21.25rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section aria-label="Problem" className={`min-h-0 overflow-y-auto border-line bg-panel lg:row-span-2 lg:border-r ${show("problem")}`}>
          <ProblemPanel {...problem} />
        </section>
        <section aria-label="Code" className={`min-h-0 min-w-0 ${show("code")}`}>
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
        </section>
        <section aria-label="Test results" className={`min-h-0 overflow-y-auto border-line bg-panel lg:border-t ${show("results")}`}>
          <ResultsPanel tests={problem.tests} report={report} busy={busy} />
        </section>
      </main>
      <TabBar tabs={["problem", "code", "results"]} tab={tab} onChange={setTab} />
    </div>
  );
}
