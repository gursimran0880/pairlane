import type { TestCase } from "./problems";

export type TestResult = { pass: boolean; actual?: string; error?: string; ms: number };
export type RunReport = {
  outcome: "done" | "timeout" | "error";
  message?: string;
  results: (TestResult | null)[];
  logs: { level: "log" | "warn" | "error"; text: string }[];
  /** Index of the test that was running when the run stopped, or -1. */
  running: number;
};

export const TIME_LIMIT_MS = 3000;

/**
 * Runs code in a new sandboxed iframe that is thrown away afterwards, so no
 * run can affect the next one. See public/runner/frame.js for the other half.
 */
export function runTests(code: string, functionName: string, tests: TestCase[], timeoutMs = TIME_LIMIT_MS): Promise<RunReport> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts"); // never allow-same-origin
    frame.title = "Code runner";
    frame.hidden = true;
    const { port1, port2 } = new MessageChannel();

    const finish = (report: RunReport) => {
      clearTimeout(backstop);
      removeEventListener("message", onReady);
      port1.close();
      frame.remove();
      resolve(report);
    };
    const failed = (message: string): RunReport => ({
      outcome: "error", message, results: tests.map(() => null), logs: [], running: -1,
    });
    // In case the frame itself never loads or stops responding.
    const backstop = setTimeout(() => finish(failed("The code runner did not respond. Try again.")), timeoutMs + 10000);

    const onReady = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.data?.type !== "runner-ready") return;
      removeEventListener("message", onReady);
      // An opaque origin can only be addressed as "*". The reply comes back on
      // a private port that only this frame receives.
      frame.contentWindow!.postMessage({ code, functionName, tests, timeoutMs }, "*", [port2]);
    };
    port1.onmessage = (event) => finish(event.data as RunReport);
    addEventListener("message", onReady);
    frame.src = "/runner/index.html";
    document.body.append(frame);
  });
}

/** Rebuilds a report that arrived from the other person, keeping only known fields. */
export function cleanReport(raw: unknown, testCount: number): RunReport | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.outcome !== "done" && r.outcome !== "timeout" && r.outcome !== "error") return null;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 2000) : undefined);
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    outcome: r.outcome,
    message: text(r.message),
    running: Number.isInteger(r.running) ? Number(r.running) : -1,
    results: Array.from({ length: testCount }, (_, i) => {
      const t = list(r.results)[i] as Record<string, unknown> | null | undefined;
      if (typeof t !== "object" || t === null) return null;
      return { pass: t.pass === true, actual: text(t.actual), error: text(t.error), ms: Number.isFinite(t.ms) ? Number(t.ms) : 0 };
    }),
    logs: list(r.logs).slice(0, 100).map((l) => ({
      level: l?.level === "warn" || l?.level === "error" ? l.level : "log",
      text: text(l?.text) ?? "",
    })),
  };
}

/** Trims a report so it fits comfortably in one broadcast. */
export function shareable(report: RunReport): RunReport {
  let room = 20_000;
  const logs = report.logs.slice(0, 100).filter((l) => (room -= l.text.length) > 0);
  return { ...report, logs };
}
