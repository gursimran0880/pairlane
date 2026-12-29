import type { Language, Problem } from "@/lib/problems/types";
import type { Cell, RunReport, Stage, Table, TestResult } from "@/lib/runner";
import { PagePreview } from "./page-preview";

type Props = {
  problem: Pick<Problem, "tests">;
  language: Language;
  report: RunReport | null;
  busy: Stage | false;
  by?: string;
  /** My own frontend answer, to show next to its results. */
  page?: string;
};

export function ResultsPanel({ problem: { tests }, language, report, busy, by, page }: Props) {
  if (busy) {
    return <p className="p-4 text-sm text-mute" role="status">{busy === "loading" ? `Getting ${language === "sql" ? "SQL" : "Python"} ready…` : "Running tests…"}</p>;
  }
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
          Stopped at the time limit{report.running >= 0 && <> during “{tests[report.running]?.name}”</>}. Look for {language === "sql" ? "a query" : "a loop"} that never ends.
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
              {result && !result.pass && <Detail language={language} args={test.args} expected={test.expected} result={result} />}
            </li>
          );
        })}
      </ul>

      {language === "html" && (
        <>
          <h3 className="mt-4 mb-2 font-medium">Preview</h3>
          {page !== undefined && report.outcome !== "timeout"
            ? <PagePreview key={page} page={page} />
            : <p className="text-mute">{report.outcome === "timeout" ? "The page never finished loading, so it is not shown." : "Run the tests yourself to see the page."}</p>}
        </>
      )}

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

function Detail({ language, args, expected, result }: { language: Language; args: unknown[]; expected: unknown; result: TestResult }) {
  if (language === "html") return <p className="mt-1 pl-16 break-words text-bad">{result.error}</p>;
  if (language === "sql") {
    const rows = expected as Cell[][];
    return (
      <div className="mt-2 grid gap-3 sm:pl-16">
        {result.error && <p className="font-mono text-xs break-words text-bad">{result.error}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Rows title="Expected" table={{ columns: [], rows, count: rows.length }} />
          {result.table && <Rows title="Got" table={result.table} />}
        </div>
        <details className="text-xs text-mute">
          <summary className="cursor-pointer">Data in this test</summary>
          <pre className="mt-1 font-mono whitespace-pre-wrap">{String(args[0])}</pre>
        </details>
      </div>
    );
  }
  return (
    <dl className="mt-1 grid grid-cols-[4.5rem_1fr] gap-x-2 pl-16 font-mono text-xs break-words text-mute">
      <dt>Input</dt><dd className="min-w-0">{args.map((a) => JSON.stringify(a)).join(", ")}</dd>
      <dt>Expected</dt><dd className="min-w-0">{JSON.stringify(expected)}</dd>
      <dt>{result.error ? "Error" : "Got"}</dt><dd className="min-w-0 whitespace-pre-wrap text-bad">{result.error ?? result.actual}</dd>
    </dl>
  );
}

function Rows({ title, table }: { title: string; table: Table }) {
  return (
    <div className="min-w-0">
      <h4 className="text-xs text-mute">{title}: {table.count === 1 ? "1 row" : `${table.count} rows`}</h4>
      {table.rows.length > 0 && (
        <div className="mt-1 overflow-x-auto rounded-md border border-line">
          <table className="w-full font-mono text-xs">
            {table.columns.length > 0 && (
              <thead><tr>{table.columns.map((c, i) => <th key={i} className="border-b border-line px-2 py-1 text-left font-medium text-mute">{c}</th>)}</tr></thead>
            )}
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>{row.map((v, j) => <td key={j} className={`px-2 py-1 ${v === null ? "text-mute" : ""}`}>{v === null ? "NULL" : String(v)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
