"use strict";
/*
 * Shows one untrusted page. This document has an opaque origin and no network
 * (see the Content-Security-Policy in next.config.ts), and it is thrown away
 * after one use. With a check, it also tests the page and reports back.
 */
(() => {
  for (const name of ["RTCPeerConnection", "webkitRTCPeerConnection"]) delete window[name];

  // Becomes the source of a script that runs after the person's own.
  function runCheck(port, body) {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => [...document.querySelectorAll(s)];
    const find = (t) => {
      const el = typeof t === "string" ? $(t) : t;
      if (!el) throw new Error(`${typeof t === "string" ? t : "An element"} is missing.`);
      return el;
    };
    const helpers = {
      $: find, $$,
      text: (t) => find(t).textContent.trim(),
      click: (t) => find(t).click(),
      submit: (t) => find(t).requestSubmit(),
      key: (t, key) => find(t).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })),
      type: (t, value) => {
        const el = find(t);
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      },
      visible: (t) => find(t).getClientRects().length > 0 && getComputedStyle(find(t)).visibility === "visible",
      expect: (ok, message) => { if (!ok) throw new Error(message); },
      // The frame is this wide only when the app makes it so.
      width: (px) => new Promise((done) => {
        // The new size can arrive after the message that announces it.
        const until = performance.now() + 1000;
        const ready = () => (innerWidth === px || performance.now() > until ? done() : setTimeout(ready, 10));
        port.onmessage = ready;
        port.postMessage({ type: "width", px });
      }),
    };
    const problems = [];
    window.addEventListener("error", (e) => problems.push(e.message));
    body(helpers).then(
      () => port.postMessage({ type: "result", pass: problems.length === 0, error: problems[0] }),
      (e) => port.postMessage({ type: "result", pass: false, error: String(e?.message ?? e) }),
    );
  }

  addEventListener("message", (event) => {
    if (event.source !== parent) return;
    const port = event.ports[0];
    const { page, check } = event.data;
    const early = [];
    // The app adds a call to this to every loop. The timer only gets its turn
    // once the current piece of work is over, so this measures one piece.
    let began = 0;
    Object.defineProperty(window, "__loop", { value: () => {
      const now = performance.now();
      if (!began) {
        began = now;
        setTimeout(() => { began = 0; });
      } else if (now - began > 1000) throw new Error("Stopped: a loop ran for more than a second.");
    } });
    document.open();
    // Keeps errors thrown while the page loads, so a check can report them.
    window.onerror = (message) => void early.push(String(message));
    if (check !== undefined) {
      // Browsers ignore focus() in a frame that nobody has clicked, so remember it.
      let focused = null;
      const remember = (element) => { focused = element; };
      HTMLElement.prototype.focus = function () { remember(this); };
      Object.defineProperty(document, "activeElement", { get: () => (focused?.isConnected ? focused : document.body) });
    }
    document.write(page);
    if (check !== undefined) {
      const script = document.createElement("script");
      window.__check = { port, early };
      script.textContent =
        `{ const { port, early } = window.__check; delete window.__check; ` +
        `if (early.length) port.postMessage({ type: "result", pass: false, error: early[0] }); else ` +
        `(${runCheck})(port, async ({ $, $$, text, click, submit, key, type, visible, expect, width }) => { ${check} }); }`;
      document.body.append(script);
    }
    document.close();
  }, { once: true });

  parent.postMessage({ type: "web-ready" }, "*");
})();
