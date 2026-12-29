import type { TestCase } from "@/lib/problems";
import type { RunReport } from "@/lib/runner";
import { Icon } from "./icons";

type Props = { tests: TestCase[]; report: RunReport | null; busy: boolean; by?: string };

export function ResultsPanel({ tests, report, busy, by }: Props) {
  if (busy) return <p className="flex items-center gap-2 p-4 text-sm text-mute" role="status"><Icon name="busy" />Running tests…</p>;
  if (!report) return <p className="p-4 text-sm text-mute">Run the tests to see results here.</p>;

  const passed = report.results.filter((r) => r?.pass).length;
  return (
    <div className="p-4 text-sm" data-testid="results">
      <p role="status" className="flex flex-wrap items-center text-[15px] font-semibold">
        <Icon name={passed === tests.length ? "passed" : "failed"} size={20} className={`mr-2 ${passed === tests.length ? "text-ok" : "text-bad"}`} />
        <span className={passed === tests.length ? "text-ok" : "text-bad"} data-testid="summary">
          {passed} of {tests.length} tests passed
        </span>
        {by && <span className="text-sm font-normal whitespace-pre text-mute"> · run by {by}</span>}
      </p>
      {report.outcome === "timeout" && (
        <p className="mt-2 flex gap-2 text-bad">
          <Icon name="time" />
          <span>Stopped at the time limit{report.running >= 0 && <> during “{tests[report.running]?.name}”</>}. Look for a loop that never ends.</span>
        </p>
      )}
      {report.outcome === "error" && <p className="mt-2 font-mono break-words whitespace-pre-wrap text-bad">{report.message}</p>}

      <ul className="mt-2.5 divide-y divide-line border-y border-line">
        {tests.map((test, i) => {
          const result = report.results[i];
          return (
            <li key={i} className="py-2.5 lg:py-1.5">
              <div className="flex items-center gap-3">
                <span className={`flex w-21 shrink-0 items-center gap-1.5 ${!result ? "text-mute" : result.pass ? "text-ok" : "font-semibold text-bad"}`}>
                  <Icon name={!result ? "not-run" : result.pass ? "passed" : "failed"} />
                  {!result ? "Not run" : result.pass ? "Passed" : "Failed"}
                </span>
                <span className="min-w-0 flex-1">{test.name}</span>
                {result && <span className="font-mono text-[13px] text-mute">{result.ms.toFixed(1)} ms</span>}
              </div>
              {result && !result.pass && (
                <dl className="mt-1.5 grid grid-cols-[4.75rem_1fr] gap-x-2 gap-y-0.5 pl-6.5 font-mono text-[13px] break-words text-mute lg:pl-24">
                  <dt>Input</dt><dd className="min-w-0 text-fg">{test.args.map((a) => JSON.stringify(a)).join(", ")}</dd>
                  <dt>Expected</dt><dd className="min-w-0 text-fg">{JSON.stringify(test.expected)}</dd>
                  <dt>{result.error ? "Error" : "Got"}</dt><dd className="min-w-0 text-bad">{result.error ?? result.actual}</dd>
                </dl>
              )}
            </li>
          );
        })}
      </ul>

      {report.logs.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">Console</h3>
          <pre className="mt-1 max-h-60 overflow-auto font-mono text-[13px] whitespace-pre-wrap text-mute" data-testid="console">
            {report.logs.map((l) => l.text).join("\n")}
          </pre>
        </>
      )}
    </div>
  );
}
