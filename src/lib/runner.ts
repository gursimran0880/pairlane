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
