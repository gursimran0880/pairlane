import type { TestCase } from "@/lib/problems";
import type { RunReport } from "@/lib/runner";

type Props = { tests: TestCase[]; report: RunReport | null; busy: boolean; by?: string };

export function ResultsPanel({ tests, report, busy, by }: Props) {
  if (busy) return <p className="p-4 text-sm text-mute" role="status">Running tests…</p>;
  if (!report) return <p className="p-4 text-sm text-mute">Run the tests to see results here.</p>;

  const passed = report.results.filter((r) => r?.pass).length;
  return (
    <div className="p-4 text-sm" data-testid="results">
      <p role="status" className="font-medium">
        <span className={passed === tests.length ? "text-ok" : "text-bad"} data-testid="summary">
          {passed} of {tests.length} tests passed
        </span>
        {by && <span className="text-mute"> · run by {by}</span>}
      </p>
      {report.outcome === "timeout" && (
        <p className="mt-2 text-bad">
          Stopped at the time limit{report.running >= 0 && <> during “{tests[report.running]?.name}”</>}. Look for a loop that never ends.
        </p>
      )}
      {report.outcome === "error" && <p className="mt-2 font-mono break-words whitespace-pre-wrap text-bad">{report.message}</p>}

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {tests.map((test, i) => {
          const result = report.results[i];
          return (
            <li key={i} className="py-2">
              <div className="flex items-baseline gap-2">
                <span className={`w-14 shrink-0 ${!result ? "text-mute" : result.pass ? "text-ok" : "text-bad"}`}>
                  {!result ? "Not run" : result.pass ? "Passed" : "Failed"}
                </span>
                <span className="min-w-0 flex-1">{test.name}</span>
                {result && <span className="font-mono text-xs text-mute">{result.ms.toFixed(1)} ms</span>}
              </div>
              {result && !result.pass && (
                <dl className="mt-1 grid grid-cols-[4.5rem_1fr] gap-x-2 pl-16 font-mono text-xs break-words text-mute">
                  <dt>Input</dt><dd className="min-w-0">{test.args.map((a) => JSON.stringify(a)).join(", ")}</dd>
                  <dt>Expected</dt><dd className="min-w-0">{JSON.stringify(test.expected)}</dd>
                  <dt>{result.error ? "Error" : "Got"}</dt><dd className="min-w-0 text-bad">{result.error ?? result.actual}</dd>
                </dl>
              )}
            </li>
          );
        })}
      </ul>

      {report.logs.length > 0 && (
        <>
          <h3 className="mt-4 font-medium">Console</h3>
          <pre className="mt-1 max-h-60 overflow-auto font-mono text-xs whitespace-pre-wrap text-mute" data-testid="console">
            {report.logs.map((l) => l.text).join("\n")}
          </pre>
        </>
      )}
    </div>
  );
}
