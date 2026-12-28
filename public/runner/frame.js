"use strict";
/*
 * Runs untrusted code. This page has an opaque origin and no network (see the
 * Content-Security-Policy in next.config.ts), so it cannot reach the app's
 * storage, session, page or server. The code itself runs one level deeper, in a
 * worker, so an endless loop can be stopped by ending the worker.
 *
 * This frame trusts nothing the worker says beyond "strings of limited size".
 */
(() => {
  const MAX_MESSAGES = 500;
  const MAX_TEXT = 2000;

  // Becomes the worker's source. It must not use anything from this scope.
  function workerMain(tests, functionName, resolveTarget) {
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
        post({ type: "fatal", text: `Define a function named ${functionName}.` });
        return;
      }
      for (let index = 0; index < tests.length; index++) {
        post({ type: "start", index });
        const args = parse(stringify(tests[index].args)); // a fresh copy each time
        const began = now();
        try {
          const actual = await target(...args);
          const ms = now() - began;
          post({ type: "result", index, pass: same(actual, tests[index].expected), actual: show(actual, 1), ms });
        } catch (error) {
          post({ type: "result", index, pass: false, error: show(error), ms: now() - began });
        }
      }
      post({ type: "done" });
    })();
  }

  let worker = null;
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
  };
  const clip = (value) => (typeof value === "string" ? value.slice(0, MAX_TEXT) : undefined);

  addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const port = event.ports[0];
    const { code, functionName, tests, timeoutMs } = event.data;
    stop();

    const results = tests.map(() => null);
    const logs = [];
    let running = -1;
    let messages = 0;
    const finish = (outcome, message) => {
      stop();
      port.postMessage({ outcome, message, results, logs, running });
      port.close();
    };

    // The code goes first and sees only worker globals. The helper that checks
    // results is defined after it, in a separate block.
    const source =
      `${code}\n;(${workerMain})(${JSON.stringify(tests)}, ${JSON.stringify(functionName)}, ` +
      `() => typeof ${functionName} === "undefined" ? undefined : ${functionName});`;
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    worker = new Worker(url);
    worker.onerror = (e) => {
      e.preventDefault();
      finish("error", clip(e.message) || "The code could not be loaded.");
    };
    worker.onmessage = ({ data }) => {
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
          ms: Number.isFinite(data.ms) ? Number(data.ms) : 0,
        };
      } else if (data.type === "fatal") {
        finish("error", clip(data.text) ?? "Error");
      } else if (data.type === "done") {
        finish("done");
      }
    };
    timer = setTimeout(() => finish("timeout"), Math.min(Math.max(Number(timeoutMs) || 0, 100), 10000));
  });

  parent.postMessage({ type: "runner-ready" }, "*");
})();
