"use strict";
/*
 * Runs untrusted code. This page has an opaque origin and no network (see the
 * Content-Security-Policy in next.config.ts), so it cannot reach the app's
 * storage, session, page or server. The code itself runs one level deeper, in a
 * worker, so an endless loop can be stopped by ending the worker. Every run
 * gets a new worker, so no run can affect the next one.
 *
 * This frame trusts nothing the worker says beyond "strings of limited size".
 */
(() => {
  const MAX_MESSAGES = 500;
  const MAX_TEXT = 2000;
  const MAX_ROWS = 200;

  // Becomes the JavaScript worker's source. It must not use anything from this scope.
  function workerMain(tests, functionName, resolveTarget, drive) {
    const post = self.postMessage.bind(self);
    const now = performance.now.bind(performance);
    const { stringify, parse } = JSON;

    const show = (value, depth = 0) => {
      if (typeof value === "string") return depth ? stringify(value) : value;
      if (typeof value === "function") return `[function ${value.name || "anonymous"}]`;
      if (typeof value === "bigint") return `${value}n`;
      if (value instanceof Error) return `${value.name}: ${value.message}`;
      if (value === null || typeof value !== "object") return Object.is(value, -0) ? "-0" : String(value);
      if (depth > 4) return "…";
      if (Array.isArray(value)) {
        const items = value.slice(0, 100).map((v) => show(v, depth + 1));
        if (value.length > 100) items.push("…");
        return `[${items.join(", ")}]`;
      }
      if (value instanceof Map) return `Map ${show([...value], depth + 1)}`;
      if (value instanceof Set) return `Set ${show([...value], depth + 1)}`;
      const keys = Object.keys(value).slice(0, 50);
      return `{${keys.map((k) => `${k}: ${show(value[k], depth + 1)}`).join(", ")}}`;
    };

    const same = (a, b) => {
      if (Object.is(a, b) || a === b) return true;
      if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
      if (Array.isArray(a) !== Array.isArray(b)) return false;
      const keys = Object.keys(a);
      return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
    };

    const log = (level) => (...args) => {
      let text;
      try { text = args.map((a) => show(a)).join(" "); } catch { text = "[could not display value]"; }
      post({ type: "log", level, text });
    };
    self.console = { log: log("log"), info: log("log"), debug: log("log"), warn: log("warn"), error: log("error") };

    return (async () => {
      let target;
      try {
        target = resolveTarget();
      } catch (error) {
        post({ type: "fatal", text: show(error) });
        return;
      }
      if (typeof target !== "function") {
        post({ type: "fatal", text: `Define ${functionName}.` });
        return;
      }
      for (let index = 0; index < tests.length; index++) {
        post({ type: "start", index });
        const args = parse(stringify(tests[index].args)); // a fresh copy each time
        const began = now();
        try {
          const actual = await (drive ? drive(target, ...args) : target(...args));
          const ms = now() - began;
          post({ type: "result", index, pass: same(actual, tests[index].expected), actual: show(actual, 1), ms });
        } catch (error) {
          post({ type: "result", index, pass: false, error: show(error), ms: now() - began });
        }
      }
      post({ type: "done" });
    })();
  }

  const script = (...parts) => URL.createObjectURL(new Blob(parts, { type: "text/javascript" }));
  const clip = (value) => (typeof value === "string" ? value.slice(0, MAX_TEXT) : undefined);
  const cell = (value) => (value === null || typeof value === "number" ? value : String(value).slice(0, 200));
  const cleanTable = (t) => {
    if (typeof t !== "object" || t === null || !Array.isArray(t.columns) || !Array.isArray(t.rows)) return undefined;
    return {
      columns: t.columns.slice(0, 30).map((c) => String(c).slice(0, 100)),
      rows: t.rows.slice(0, MAX_ROWS).map((r) => (Array.isArray(r) ? r.slice(0, 30).map(cell) : [])),
      count: Number.isFinite(t.count) ? Number(t.count) : 0,
    };
  };

  /** Python and SQL need an engine. It is compiled once and shared by later workers. */
  let engine = null;
  let warm = null;
  const boot = () => {
    const worker = new Worker(engine.url, { type: engine.type });
    const ready = new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => (data?.type === "ready" ? resolve() : data?.type === "fatal" && reject(new Error(clip(data.text))));
      worker.onerror = (e) => (e.preventDefault(), reject(new Error(clip(e.message) || "The language could not start.")));
    });
    ready.catch(() => {});
    worker.postMessage({ type: "init", files: engine.files });
    return { worker, ready };
  };
  const init = async (language, files) => {
    const compiled = await WebAssembly.compile(files.wasm);
    engine = language === "python"
      ? { type: "classic", url: script(files.worker), files: { module: compiled, stdlib: files.stdlib, lock: files.lock, loader: script(files.loader), engine: script(files.engine) } }
      : { type: "classic", url: script(files.engine, "\n", files.worker), files: { module: compiled } };
    warm = boot();
    await warm.ready;
  };

  async function run(port, { code, functionName, tests, driver, setup, timeoutMs }) {
    const results = tests.map(() => null);
    const logs = [];
    let running = -1;
    let messages = 0;
    let timer = 0;
    let worker = null;
    let finished = false;
    const finish = (outcome, message) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker?.terminate();
      if (engine) warm = boot(); // ready for the next run
      port.postMessage({ outcome, message, results, logs, running });
      port.close();
    };

    if (engine) {
      const next = warm ?? boot();
      warm = null;
      worker = next.worker;
      try {
        await next.ready;
      } catch (error) {
        return finish("error", error.message);
      }
    } else {
      // The code goes first and sees only worker globals. The helper that checks
      // results is defined after it, in a separate block.
      worker = new Worker(script(
        `${code}\n;(${workerMain})(${JSON.stringify(tests)}, ${JSON.stringify(functionName)}, ` +
        `() => typeof ${functionName} === "undefined" ? undefined : ${functionName}, ${driver || "null"});`,
      ));
    }

    worker.onerror = (e) => {
      e.preventDefault();
      finish("error", clip(e.message) || "The code could not be loaded.");
    };
    worker.onmessage = ({ data }) => {
      if (finished) return;
      if (++messages > MAX_MESSAGES) return finish("error", "Stopped: too much output.");
      if (typeof data !== "object" || data === null) return;
      const known = Number.isInteger(data.index) && data.index >= 0 && data.index < tests.length;
      if (data.type === "log") {
        logs.push({ level: ["warn", "error"].includes(data.level) ? data.level : "log", text: clip(data.text) ?? "" });
      } else if (data.type === "start" && known) {
        running = data.index;
      } else if (data.type === "result" && known) {
        results[data.index] = {
          pass: data.pass === true,
          actual: clip(data.actual),
          error: clip(data.error),
          table: cleanTable(data.table),
          ms: Number.isFinite(data.ms) ? Number(data.ms) : 0,
        };
      } else if (data.type === "fatal") {
        finish("error", clip(data.text) ?? "Error");
      } else if (data.type === "done") {
        finish("done");
      }
    };
    // The clock starts here, after the language has loaded.
    timer = setTimeout(() => finish("timeout"), Math.min(Math.max(Number(timeoutMs) || 0, 100), 10000));
    if (engine) worker.postMessage({ type: "run", job: { code, functionName, tests, driver, setup } });
  }

  addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const port = event.ports[0];
    if (event.data.type === "init") {
      init(event.data.language, event.data.files).then(
        () => port.postMessage({ ok: true }),
        (error) => port.postMessage({ ok: false, message: clip(String(error?.message ?? error)) }),
      );
    } else {
      void run(port, event.data.job);
    }
  });

  parent.postMessage({ type: "runner-ready" }, "*");
})();
