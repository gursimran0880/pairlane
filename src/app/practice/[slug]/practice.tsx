"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { Icon } from "@/components/icons";
import { LanguageSelect } from "@/components/language-select";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import { TabBar, type Tab } from "@/components/tab-bar";
import { ViewMenu } from "@/components/view-menu";
import { languagesOf, type Language, type Problem } from "@/lib/problems/types";
import { loadEngine, runCode, type RunReport, type Stage } from "@/lib/runner";

const keyFor = (slug: string, language: Language) => (language === "javascript" ? `practice:${slug}` : `practice:${slug}:${language}`);
type Open = { language: Language; doc: string; version: number };

export function Practice({ problem }: { problem: Problem }) {
  const code = useRef("");
  const [open, setOpen] = useState<Open | null>(null);
  const [run, setRun] = useState<{ report: RunReport; page: string } | null>(null);
  const [busy, setBusy] = useState<Stage | false>(false);
  const [tab, setTab] = useState<Tab>("code"); // phone: one panel at a time
  const show = (t: Tab) => (tab === t ? "" : "max-lg:hidden");
  const language = open?.language ?? languagesOf(problem)[0];

  const load = useCallback((next: Language) => {
    code.current = localStorage.getItem(keyFor(problem.slug, next)) ?? problem.starters[next]!;
    setOpen((o) => ({ language: next, doc: code.current, version: (o?.version ?? 0) + 1 }));
    setRun(null);
    if (next === "python" || next === "sql") loadEngine(next).catch(() => {}); // ready by the first run
  }, [problem]);

  useEffect(() => {
    // Read after mounting: the server cannot see this browser's storage.
    const offered = languagesOf(problem);
    const last = localStorage.getItem("practice-language") as Language;
    load(offered.includes(last) ? last : offered[0]);
  }, [problem, load]);

  const runTests = useCallback(async () => {
    if (language === "text") return;
    setTab("results");
    setBusy("running");
    const page = code.current;
    setRun({ report: await runCode({ language, code: page, problem }, setBusy), page });
    setBusy(false);
  }, [problem, language]);

  const reset = () => {
    if (!confirm("Replace your code with the starting code?")) return;
    localStorage.removeItem(keyFor(problem.slug, language));
    load(language);
  };

  const languageProps = {
    problem, value: language, disabled: !!busy,
    onChange: (next: Language) => {
      localStorage.setItem("practice-language", next);
      load(next);
    },
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex min-h-15 items-center gap-3 border-b border-line bg-panel pr-2 pl-3.5 md:min-h-14 md:pr-3 md:pl-4">
        <Link href="/practice" className="flex min-h-11 items-center gap-2 text-sm text-mute hover:text-fg"><Icon name="back" /><span className="max-md:sr-only">All problems</span></Link>
        <div className="ml-auto flex gap-2">
          <LanguageSelect {...languageProps} />
          <ViewMenu size />
          <button className="btn" onClick={reset}><Icon name="reset" /><span>Reset<span className="max-md:sr-only"> code</span></span></button>
          {language !== "text" && (
            <button className="btn btn-primary" onClick={runTests} disabled={!!busy || !open}><Icon name={busy ? "busy" : "run"} /><span>Run<span className="max-md:sr-only"> tests</span></span></button>
          )}
        </div>
      </header>
      <main className="grid min-h-0 flex-1 lg:grid-cols-[clamp(17rem,25vw,21.25rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section aria-label="Problem" className={`min-h-0 overflow-y-auto border-line bg-panel lg:row-span-2 lg:border-r ${show("problem")}`}>
          <ProblemPanel {...problem} language={language} />
        </section>
        <section aria-label="Code" className={`flex min-h-0 min-w-0 flex-col ${language === "text" ? "lg:row-span-2" : ""} ${show("code")}`}>
          <LanguageSelect strip {...languageProps} />
          {open && (
            <div className="min-h-0 flex-1">
              <CodeEditor
                key={open.version}
                language={open.language}
                tables={problem.setup}
                initialDoc={open.doc}
                onChange={(doc) => {
                  code.current = doc;
                  if (doc === problem.starters[language]) localStorage.removeItem(keyFor(problem.slug, language));
                  else localStorage.setItem(keyFor(problem.slug, language), doc);
                }}
                onRun={runTests}
              />
            </div>
          )}
        </section>
        {language !== "text" && (
          <section aria-label="Test results" className={`min-h-0 overflow-y-auto border-line bg-panel lg:border-t ${show("results")}`}>
            <ResultsPanel problem={problem} language={language} report={run?.report ?? null} busy={busy} page={run?.page} />
          </section>
        )}
      </main>
      <TabBar tabs={language === "text" ? ["problem", "code"] : ["problem", "code", "results"]} tab={tab} onChange={setTab} />
    </div>
  );
}
