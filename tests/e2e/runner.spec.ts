import { connect, createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";
import { SOLUTION, setCode } from "./util";

test.beforeEach(async ({ page }) => {
  await page.goto("/practice/two-sum");
  await expect(page.locator(".cm-content")).toContainText("Write your solution");
});

const run = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "Run tests" }).click();

test("runs tests and keeps code after a refresh", async ({ page }) => {
  await run(page);
  await expect(page.getByTestId("summary")).toHaveText("0 of 4 tests passed");
  await setCode(page, SOLUTION);
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByTestId("summary")).toHaveText("4 of 4 tests passed");
  await page.reload();
  await expect(page.locator(".cm-content")).toContainText("seen.has");
});

test("stops an endless loop while the page stays responsive", async ({ page }) => {
  await setCode(page, "function twoSum() { while (true) {} }");
  await run(page);
  // If the loop blocked the page, this would not come back quickly.
  const began = Date.now();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));
  expect(Date.now() - began).toBeLessThan(500);
  await expect(page.getByText("Stopped at the time limit during “first two numbers”")).toBeVisible({ timeout: 6000 });
  await setCode(page, SOLUTION);
  await run(page);
  await expect(page.getByTestId("summary")).toHaveText("4 of 4 tests passed");
});

test("reports syntax errors, thrown errors and missing functions", async ({ page }) => {
  await setCode(page, "function twoSum( {");
  await run(page);
  await expect(page.getByTestId("results")).toContainText("SyntaxError");
  await setCode(page, "function twoSum() { throw new TypeError('boom') }");
  await run(page);
  await expect(page.getByTestId("results")).toContainText("TypeError: boom");
  await setCode(page, "const x = 1");
  await run(page);
  await expect(page.getByTestId("results")).toContainText("Define a function named twoSum.");
});

test("untrusted code cannot reach the network, the session or the page", async ({ page }) => {
  // A real local server: any connection at all is a leak.
  let connections = 0;
  const server = createServer((s) => { connections++; s.destroy(); }).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const at = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  // Control: the counter does notice a connection.
  connect((server.address() as AddressInfo).port, "127.0.0.1").on("error", () => {});
  await expect.poll(() => connections).toBe(1);
  await page.evaluate(() => localStorage.setItem("sb-session", "SECRET-TOKEN"));

  await setCode(page, `async function twoSum() {
    if (globalThis.did) return; globalThis.did = true;
    const attempt = async (name, fn) => {
      try { console.log(name, "ALLOWED", await fn()); } catch (e) { console.log(name, "blocked"); }
    };
    const wait = (target, ok, bad) => new Promise((res, rej) => { target[ok] = res; target[bad] = () => rej(1); setTimeout(() => rej(1), 700); });
    console.log("origin", self.origin, "document", typeof document, "localStorage", typeof localStorage, "parent", typeof parent);
    await attempt("fetch", () => fetch("http://${at}/", { mode: "no-cors" }));
    await attempt("xhr", () => { const x = new XMLHttpRequest(); x.open("GET", "http://${at}/", false); x.send(); });
    await attempt("import", () => importScripts("http://${at}/x.js"));
    await attempt("dynamic", () => import("http://${at}/x.js"));
    await attempt("socket", () => wait(new WebSocket("ws://${at}/"), "onopen", "onerror"));
    await attempt("events", () => wait(new EventSource("http://${at}/"), "onopen", "onerror"));
    await attempt("app", async () => (await fetch("http://localhost:3002/", { mode: "no-cors" })).type);
    await attempt("indexedDB", () => { const r = indexedDB.open("x"); return wait(r, "onsuccess", "onerror"); });
    await attempt("caches", () => caches.keys());
    console.log("finished");
  }`);
  await run(page);
  const output = page.getByTestId("console");
  await expect(output).toContainText("finished", { timeout: 8000 });
  await expect(output).toContainText("origin null document undefined localStorage undefined parent undefined");
  await expect(output).not.toContainText("ALLOWED");
  await expect(output).not.toContainText("SECRET");
  for (const name of ["fetch", "xhr", "import", "dynamic", "socket", "events", "app", "indexedDB", "caches"]) {
    await expect(output).toContainText(`${name} blocked`);
  }
  expect(connections).toBe(1); // still only the control
  server.close();
});

test("shows hostile output as text and stops floods", async ({ page }) => {
  await setCode(page, `function twoSum() { console.log("<img src=x onerror=alert(1)>"); return "<script>alert(1)</script>"; }`);
  await run(page);
  await expect(page.getByTestId("console")).toContainText("<img src=x onerror=alert(1)>");
  await expect(page.getByTestId("results").locator("img, script")).toHaveCount(0);
  await setCode(page, "function twoSum() { for (;;) console.log('x'.repeat(5000)) }");
  await run(page);
  await expect(page.getByTestId("results")).toContainText("Stopped: too much output.", { timeout: 8000 });
});
