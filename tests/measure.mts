/**
 * Measures the running app with Chrome as host and Edge as guest on this computer:
 *   npm run measure                          (local test server)
 *   npm run measure -- https://your-site     (deployed site and real Supabase)
 * Both browsers share one clock, so one-way delays are exact. Both also share one
 * network, so call times do not represent two people in different places.
 */
import { twoPeople } from "./e2e/util.ts";

const base = process.argv[2] ?? "http://localhost:3012";
const ROUNDS = Number(process.env.ROUNDS ?? 10);
const p = await twoPeople(base);
const { host, guest } = p;

const summary = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const at = (q: number) => Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))]);
  return { n: s.length, median: at(0.5), p95: at(0.95), max: Math.round(s.at(-1)!) };
};

// ---------------------------------------------------------------- calls
const joinCall = (page: typeof host) => page.getByRole("button", { name: "Join call" }).click();
const calls: Record<string, { connect: number[]; media: number[] }> = {};
let route = "";
for (const mode of ["one after the other", "at the same moment"]) {
  const got = (calls[mode] = { connect: [] as number[], media: [] as number[] });
  for (let i = 0; i < ROUNDS; i++) {
    if (mode === "at the same moment") await Promise.all([joinCall(host), joinCall(guest)]);
    else {
      await joinCall(host);
      await host.locator('[data-phase="waiting"]').waitFor();
      await joinCall(guest);
    }
    for (const page of [host, guest]) {
      const call = page.locator('[data-testid="call"][data-phase="connected"][data-media-ms]');
      await call.waitFor({ timeout: 40_000 });
      got.connect.push(Number(await call.getAttribute("data-connect-ms")));
      got.media.push(Number(await call.getAttribute("data-media-ms")));
      route = (await call.getAttribute("data-route")) ?? route;
    }
    await Promise.all([host, guest].map((page) => page.getByRole("button", { name: "Leave call" }).click()));
    await host.waitForTimeout(150);
  }
}

// ----------------------------------------------------------- keystrokes
// Record when each side first shows the nth "q"; neither name contains one.
for (const page of [host, guest]) {
  await page.evaluate(() => {
    const w = window as unknown as { seen: number[] };
    w.seen = [];
    const content = document.querySelector(".cm-content")!;
    new MutationObserver(() => {
      const count = content.textContent!.split("q").length - 1;
      while (w.seen.length < count) w.seen.push(performance.timeOrigin + performance.now());
    }).observe(content, { childList: true, characterData: true, subtree: true });
  });
}
const keys: Record<string, number[]> = {};
let start = 0;
for (const [label, count, gap] of [["single keys", 40, 400], ["steady typing", 150, 80]] as const) {
  await guest.locator(".cm-content").press("ControlOrMeta+End");
  await guest.waitForTimeout(500);
  for (let i = 0; i < count; i++) {
    await guest.keyboard.type("q");
    await guest.waitForTimeout(gap);
  }
  await host.waitForFunction((n) => (window as unknown as { seen: number[] }).seen.length >= n, start + count);
  const [h, g] = await Promise.all([host, guest].map((page) => page.evaluate(() => (window as unknown as { seen: number[] }).seen)));
  keys[label] = h.slice(start, start + count).map((t, i) => t - g[start + i]);
  start += count;
}

// The very first call also starts the browser's camera and sound systems.
const first = calls["one after the other"];
const [firstConnect, firstMedia] = [first.connect.splice(0, 2), first.media.splice(0, 2)].map((v) => Math.max(...v));

console.log(JSON.stringify({
  site: new URL(base).host, date: new Date().toISOString().slice(0, 10), route,
  firstCallAfterOpeningBrowserMs: { connect: firstConnect, media: firstMedia },
  callConnectMs: Object.fromEntries(Object.entries(calls).map(([k, v]) => [k, summary(v.connect)])),
  callFirstMediaMs: Object.fromEntries(Object.entries(calls).map(([k, v]) => [k, summary(v.media)])),
  keystrokeToOtherScreenMs: Object.fromEntries(Object.entries(keys).map(([k, v]) => [k, summary(v)])),
}, null, 2));
await p.close();
