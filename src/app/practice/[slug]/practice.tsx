"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { LanguageBar } from "@/components/language-select";
import { ProblemPanel } from "@/components/problem-panel";
import { ResultsPanel } from "@/components/results-panel";
import { languagesOf, type Language, type Problem } from "@/lib/problems/types";
import { loadEngine, runCode, type RunReport, type Stage } from "@/lib/runner";

const keyFor = (slug: string, language: Language) => (language === "javascript" ? `practice:${slug}` : `practice:${slug}:${language}`);
type Open = { language: Language; doc: string; version: number };

export function Practice({ problem }: { problem: Problem }) {
  const code = useRef("");
  const [open, setOpen] = useState<Open | null>(null);
  const [run, setRun] = useState<{ report: RunReport; page: string } | null>(null);
  const [busy, setBusy] = useState<Stage | false>(false);
  const language = open?.language ?? languagesOf(problem)[0];
  const starter = problem.starters[language]!;

  const show = useCallback((next: Language) => {
    code.current = localStorage.getItem(keyFor(problem.slug, next)) ?? problem.starters[next]!;
    setOpen((o) => ({ language: next, doc: code.current, version: (o?.version ?? 0) + 1 }));
    setRun(null);
    if (next === "python" || next === "sql") loadEngine(next).catch(() => {}); // ready by the first run
  }, [problem]);

  useEffect(() => {
    // Read after mounting: the server cannot see this browser's storage.
    const offered = languagesOf(problem);
    const last = localStorage.getItem("practice-language") as Language;
    show(offered.includes(last) ? last : offered[0]);
  }, [problem, show]);

  const runTests = useCallback(async () => {
    if (language === "text") return;
    setBusy("running");
    const page = code.current;
    setRun({ report: await runCode({ language, code: page, problem }, setBusy), page });
    setBusy(false);
  }, [problem, language]);

  const reset = () => {
    if (!confirm("Replace your code with the starting code?")) return;
    localStorage.removeItem(keyFor(problem.slug, language));
    show(language);
  };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2">
        <Link href="/practice" className="text-sm text-mute hover:text-fg">All problems</Link>
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={reset}>Reset code</button>
          {language !== "text" && <button className="btn btn-primary" onClick={runTests} disabled={!!busy || !open}>Run tests</button>}
        </div>
      </header>
      <main className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(17rem,24rem)_1fr]">
        <section aria-label="Problem" className="border-line bg-panel max-lg:border-b lg:overflow-y-auto lg:border-r">
          <ProblemPanel {...problem} language={language} />
        </section>
        <div className={`grid min-w-0 grid-cols-[minmax(0,1fr)] lg:min-h-0 ${language === "text" ? "grid-rows-[75dvh] lg:grid-rows-1" : "grid-rows-[55dvh_auto] lg:grid-rows-[3fr_2fr]"}`}>
          <div className="flex min-h-0 flex-col">
            <LanguageBar problem={problem} value={language} disabled={!!busy} onChange={(next) => {
              localStorage.setItem("practice-language", next);
              show(next);
            }} />
            {open && (
              <div className="min-h-0 flex-1">
                <CodeEditor
                  key={open.version}
                  language={open.language}
                  tables={problem.setup}
                  initialDoc={open.doc}
                  onChange={(doc) => {
                    code.current = doc;
                    if (doc === starter) localStorage.removeItem(keyFor(problem.slug, language));
                    else localStorage.setItem(keyFor(problem.slug, language), doc);
                  }}
                  onRun={runTests}
                />
              </div>
            )}
          </div>
          {language !== "text" && (
            <section aria-label="Test results" className="border-t border-line bg-panel lg:overflow-y-auto">
              <ResultsPanel problem={problem} language={language} report={run?.report ?? null} busy={busy} page={run?.page} />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
