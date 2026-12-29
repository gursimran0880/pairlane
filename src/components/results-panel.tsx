import type { Language, Problem } from "@/lib/problems/types";
import type { Cell, RunReport, Stage, Table, TestResult } from "@/lib/runner";
import { Icon } from "./icons";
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
  if (busy === "loading") {
    return (
      <div className="p-4 text-sm" role="status">
        <p className="flex items-center gap-2 text-[15px] font-semibold"><Icon name="busy" size={20} />Getting {language === "sql" ? "SQL" : "Python"} ready…</p>
        <p className="mt-1 pl-7 text-mute">The first run takes longer. You can keep typing.</p>
      </div>
    );
  }
  if (busy) return <p className="flex items-center gap-2 p-4 text-sm text-mute" role="status"><Icon name="busy" />Running tests…</p>;
  if (!report) return <p className="p-4 text-sm text-mute">Run the tests to see results here.</p>;

  const passed = report.results.filter((r) => r?.pass).length;
  return (
    <div className={`p-4 text-sm ${language === "html" ? "lg:grid lg:h-full lg:grid-cols-2 lg:gap-5" : ""}`} data-testid="results">
      <div className="min-w-0">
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
          <span>Stopped at the time limit{report.running >= 0 && <> during “{tests[report.running]?.name}”</>}. Look for {language === "sql" ? "a query" : "a loop"} that never ends.</span>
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
                <Detail language={language} args={test.args} expected={test.expected} result={result} />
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

      {language === "html" && (
        <div className="flex min-w-0 flex-col max-lg:mt-4">
          <h3 className="mb-2 flex items-center gap-2 text-[15px] font-semibold"><Icon name="preview" />Preview</h3>
          {page !== undefined && report.outcome !== "timeout"
            ? <PagePreview key={page} page={page} />
            : <p className="text-mute">{report.outcome === "timeout" ? "The page never finished loading, so it is not shown." : "Run the tests yourself to see the page."}</p>}
        </div>
      )}
    </div>
  );
}

function Detail({ language, args, expected, result }: { language: Language; args: unknown[]; expected: unknown; result: TestResult }) {
  if (language === "html") return <p className="mt-1.5 pl-6.5 break-words text-bad lg:pl-24">{result.error}</p>;
  if (language === "sql") {
    const rows = expected as Cell[][];
    return (
      <div className="mt-2 grid gap-3 lg:pl-24">
        {result.error && <p className="font-mono text-[13px] break-words text-bad">{result.error}</p>}
        <div className="flex flex-wrap items-start gap-3">
          {result.table && <Rows title="Your result" table={result.table} />}
          <Rows title="Expected" table={{ columns: [], rows, count: rows.length }} />
        </div>
        <details className="text-[13px] text-mute">
          <summary className="cursor-pointer">Data in this test</summary>
          <pre className="mt-1 font-mono whitespace-pre-wrap">{String(args[0])}</pre>
        </details>
      </div>
    );
  }
  return (
    <dl className="mt-1.5 grid grid-cols-[4.75rem_1fr] gap-x-2 gap-y-0.5 pl-6.5 font-mono text-[13px] break-words text-mute lg:pl-24">
      <dt>Input</dt><dd className="min-w-0 text-fg">{args.map((a) => JSON.stringify(a)).join(", ")}</dd>
      <dt>Expected</dt><dd className="min-w-0 text-fg">{JSON.stringify(expected)}</dd>
      <dt>{result.error ? "Error" : "Got"}</dt><dd className="min-w-0 whitespace-pre-wrap text-bad">{result.error ?? result.actual}</dd>
    </dl>
  );
}

function Rows({ title, table }: { title: string; table: Table }) {
  const cell = "border-line px-2.5 py-1 not-last:border-r";
  return (
    <div className="max-w-full min-w-0">
      <h4 className="text-[13px] font-semibold">{title} <span className="ml-1 font-normal text-mute">{table.count === 1 ? "1 row" : `${table.count} rows`}</span></h4>
      {table.rows.length > 0 && (
        <div className="mt-1 overflow-x-auto rounded-lg border border-line">
          <table className="min-w-full font-mono text-[13px]">
            {table.columns.length > 0 && (
              <thead className="bg-raised"><tr>{table.columns.map((c, i) => <th key={i} className={`${cell} border-b text-left font-semibold`}>{c}</th>)}</tr></thead>
            )}
            <tbody className="divide-y divide-line">
              {table.rows.map((row, i) => (
                <tr key={i}>{row.map((v, j) => <td key={j} className={`${cell} ${v === null ? "text-mute" : ""}`}>{v === null ? "NULL" : String(v)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
