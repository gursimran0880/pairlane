import { entryName, type Language, type Problem } from "./problems/types.ts";
import { RUNTIMES, type EngineLanguage } from "./runtimes.ts";

export type Cell = string | number | null;
export type Table = { columns: string[]; rows: Cell[][]; count: number };
export type TestResult = { pass: boolean; actual?: string; error?: string; table?: Table; ms: number };
export type RunReport = {
  outcome: "done" | "timeout" | "error";
  message?: string;
  results: (TestResult | null)[];
  logs: { level: "log" | "warn" | "error"; text: string }[];
  /** Index of the test that was running when the run stopped, or -1. */
  running: number;
};
export type Stage = "loading" | "running";
type Job = { language: Language; code: string; problem: Pick<Problem, "functionName" | "tests" | "drivers" | "setup"> };

export const TIME_LIMIT_MS = 3000;
const failed = (message: string, tests: number): RunReport => ({
  outcome: "error", message, results: Array.from({ length: tests }, () => null), logs: [], running: -1,
});

/** Runs untrusted code away from this page. The two halves are in public/runner. */
export async function runCode({ language, code, problem }: Job, onStage?: (stage: Stage) => void, timeoutMs = TIME_LIMIT_MS): Promise<RunReport> {
  const { functionName, tests, drivers, setup } = problem;
  if (language === "html") return runPage(code, tests.map((t) => String(t.args[0])), timeoutMs);
  let source = code;
  if (language === "typescript") {
    const { transform } = await import("sucrase");
    try {
      // Removes the types and keeps every line where it was.
      source = transform(code, { transforms: ["typescript"], disableESTransforms: true }).code;
    } catch (error) {
      return failed(`SyntaxError: ${error instanceof Error ? error.message : error}`, tests.length);
    }
  }
  const needsEngine = language === "python" || language === "sql";
  let frame: Frame;
  try {
    if (needsEngine) onStage?.("loading");
    frame = needsEngine ? await loadEngine(language) : await openFrame();
  } catch (error) {
    return failed(error instanceof Error ? error.message : "The code runner did not start. Try again.", tests.length);
  }
  onStage?.("running");
  const job = {
    code: source, functionName: entryName(functionName, language), tests, setup, timeoutMs,
    driver: language === "python" ? drivers?.python : drivers?.javascript,
  };
  // The backstop covers a frame that stops responding. Python may still be
  // getting its next worker ready, which has its own, longer limit.
  const report = await frame.ask<RunReport>({ type: "run", job }, timeoutMs + (needsEngine ? 45_000 : 10_000));
  if (!needsEngine || !report) frame.close();
  if (needsEngine && !report) engines.delete(language);
  return report ?? failed("The code runner did not respond. Try again.", tests.length);
}

// ------------------------------------------------------------------- frames

/**
 * Loops stop themselves (see loop-guard.ts), but a page can still hang on
 * purpose. Browsers keep a removed frame's process for a few seconds to use it
 * again, and a new frame would join the stuck one. So give it time to end.
 */
const PROCESS_REST_MS = 5000;
let stuckAt = -Infinity;
async function rested() {
  const rest = stuckAt + PROCESS_REST_MS - performance.now();
  if (rest > 0) await new Promise((r) => setTimeout(r, rest));
}

type Frame = { ask: <T>(message: object, limitMs: number) => Promise<T | null>; close: () => void };

async function openFrame(): Promise<Frame> {
  await rested();
  return new Promise((resolve, reject) => {
    const element = document.createElement("iframe");
    element.setAttribute("sandbox", "allow-scripts"); // never allow-same-origin
    element.title = "Code runner";
    element.hidden = true;
    const close = () => element.remove();
    const limit = setTimeout(() => {
      close();
      reject(new Error("The code runner did not start. Try again."));
    }, 15_000);
    const onReady = (event: MessageEvent) => {
      if (event.source !== element.contentWindow || event.data?.type !== "runner-ready") return;
      removeEventListener("message", onReady);
      clearTimeout(limit);
      resolve({
        close,
        ask: (message, limitMs) => new Promise((done) => {
          const { port1, port2 } = new MessageChannel();
          const end = (value: never | null) => {
            clearTimeout(timer);
            port1.close();
            done(value);
          };
          const timer = setTimeout(() => end(null), limitMs);
          port1.onmessage = (event) => end(event.data);
          // An opaque origin can only be addressed as "*". The reply comes back
          // on a private port that only this frame receives.
          element.contentWindow!.postMessage(message, "*", [port2]);
        }),
      });
    };
    addEventListener("message", onReady);
    element.src = "/runner/index.html";
    document.body.append(element);
  });
}

/**
 * Python and SQL keep their frame, because loading them takes a while. The code
 * still gets a new worker every time. The sandbox has no network, so this page
 * downloads the files and hands them over.
 */
const engines = new Map<EngineLanguage, Promise<Frame>>();
export function loadEngine(language: EngineLanguage): Promise<Frame> {
  const known = engines.get(language);
  if (known) return known;
  const starting = (async () => {
    const { folder, files } = RUNTIMES[language];
    const download = async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("The language could not be downloaded. Try again.");
      return /\.(wasm|zip)$/.test(url) ? response.arrayBuffer() : response.text();
    };
    const [frame, worker, ...contents] = await Promise.all([
      openFrame(), download(`/runner/${language}.js`), ...Object.values(files).map((f) => download(`/runtime/${folder}/${f}`)),
    ]);
    const named = Object.fromEntries(Object.keys(files).map((key, i) => [key, contents[i]]));
    const reply = await frame.ask<{ ok: boolean; message?: string }>({ type: "init", language, files: { worker, ...named } }, 60_000);
    if (reply?.ok) return frame;
    frame.close();
    throw new Error(reply?.message ?? "The language took too long to start. Try again.");
  })();
  engines.set(language, starting);
  starting.catch(() => engines.delete(language));
  return starting;
}

// ---------------------------------------------------------- frontend answers

/** Loads an untrusted page into a new sandboxed frame. Returns its reply port. */
export async function openPage(element: HTMLIFrameElement, page: string, check?: string): Promise<MessagePort> {
  const { guardPage } = await import("./loop-guard");
  const guarded = guardPage(page);
  await rested();
  return new Promise((resolve) => {
    element.setAttribute("sandbox", "allow-scripts allow-forms"); // never allow-same-origin
    const onReady = (event: MessageEvent) => {
      if (event.source !== element.contentWindow || event.data?.type !== "web-ready") return;
      removeEventListener("message", onReady);
      const { port1, port2 } = new MessageChannel();
      resolve(port1);
      element.contentWindow!.postMessage({ page: guarded, check }, "*", [port2]);
    };
    addEventListener("message", onReady);
    element.src = "/runner/web.html";
  });
}

/** Tests a page. Every check gets its own copy, out of sight. */
async function runPage(page: string, checks: string[], timeoutMs: number): Promise<RunReport> {
  const report: RunReport = { outcome: "done", results: checks.map(() => null), logs: [], running: -1 };
  for (const [index, check] of checks.entries()) {
    const element = document.createElement("iframe");
    element.title = "Page test";
    element.setAttribute("aria-hidden", "true");
    element.tabIndex = -1;
    element.style.cssText = "position:fixed;left:0;top:0;width:700px;height:600px;border:0;opacity:0;pointer-events:none;z-index:-1";
    document.body.append(element);
    const began = performance.now();
    const result = await new Promise<TestResult | null>((resolve) => {
      // The real limit only starts once the frame is ready.
      let limit = setTimeout(() => resolve(null), timeoutMs + 10_000);
      void openPage(element, page, check).then((port) => {
        clearTimeout(limit);
        limit = setTimeout(() => resolve(null), timeoutMs);
        port.onmessage = ({ data }) => {
          if (data?.type === "width" && Number.isFinite(data.px)) {
            element.style.width = `${Math.min(Math.max(data.px, 200), 1600)}px`;
            port.postMessage(0);
          } else if (data?.type === "result") {
            clearTimeout(limit);
            port.close();
            resolve({ pass: data.pass === true, error: typeof data.error === "string" ? data.error.slice(0, 2000) : undefined, ms: performance.now() - began });
          }
        };
      });
    });
    element.remove();
    if (!result) {
      stuckAt = performance.now();
      return { ...report, outcome: "timeout", running: index };
    }
    report.results[index] = result;
  }
  return report;
}

// ------------------------------------------------------------ shared reports

/** Rebuilds a report that arrived from the other person, keeping only known fields. */
export function cleanReport(raw: unknown, testCount: number): RunReport | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.outcome !== "done" && r.outcome !== "timeout" && r.outcome !== "error") return null;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, 2000) : undefined);
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  const cell = (v: unknown): Cell => (v === null || typeof v === "number" ? v : String(v).slice(0, 200));
  const table = (v: unknown): Table | undefined => {
    if (typeof v !== "object" || v === null) return undefined;
    const t = v as Record<string, unknown>;
    return {
      columns: list(t.columns).slice(0, 30).map((c) => String(c).slice(0, 100)),
      rows: list(t.rows).slice(0, 200).map((row) => list(row).slice(0, 30).map(cell)),
      count: Number.isFinite(t.count) ? Number(t.count) : 0,
    };
  };
  return {
    outcome: r.outcome,
    message: text(r.message),
    running: Number.isInteger(r.running) ? Number(r.running) : -1,
    results: Array.from({ length: testCount }, (_, i) => {
      const t = list(r.results)[i] as Record<string, unknown> | null | undefined;
      if (typeof t !== "object" || t === null) return null;
      return { pass: t.pass === true, actual: text(t.actual), error: text(t.error), table: table(t.table), ms: Number.isFinite(t.ms) ? Number(t.ms) : 0 };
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
  const results = report.results.map((r) => {
    if (!r?.table) return r;
    const rows = r.table.rows.slice(0, 20);
    return { ...r, table: JSON.stringify(rows).length < 6000 ? { ...r.table, rows } : { ...r.table, rows: [] } };
  });
  return { ...report, results, logs };
}
