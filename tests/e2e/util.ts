import { chromium, expect, type Browser, type Page, type WebSocketRoute } from "@playwright/test";

export async function setCode(page: Page, code: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(code);
}

export const SOLUTION = `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
    seen.set(nums[i], i);
  }
}`;

const args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];

/** Two different browsers: the host in Chrome and the guest in Edge. */
export async function twoPeople(baseURL: string) {
  const [chrome, edge] = await Promise.all([
    chromium.launch({ channel: "chrome", args }),
    chromium.launch({ channel: "msedge", args }),
  ]);
  const open = (b: Browser) => b.newContext({ baseURL, viewport: { width: 1280, height: 800 }, permissions: ["camera", "microphone"] });
  const [hostContext, guestContext] = await Promise.all([open(chrome), open(edge)]);
  // setOffline leaves open sockets alone, so cut those separately.
  let cut = false;
  const sockets = new Set<WebSocketRoute>();
  await guestContext.routeWebSocket(/realtime/, (ws) => {
    if (cut) return void ws.close();
    ws.connectToServer();
    sockets.add(ws);
  });
  const cutGuest = async (on: boolean) => {
    cut = on;
    await guestContext.setOffline(on);
    if (on) for (const ws of sockets) await ws.close().catch(() => {});
    if (on) sockets.clear();
  };
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();
  const errors: string[] = [];
  for (const [who, page] of [["host", host], ["guest", guest]] as const) {
    page.on("pageerror", (e) => errors.push(`${who}: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && !/Failed to load resource|ERR_INTERNET_DISCONNECTED|WebSocket connection/.test(m.text()) && errors.push(`${who}: ${m.text()}`));
  }

  await host.goto("/");
  await host.getByRole("button", { name: "Try it now" }).click();
  await host.waitForURL("**/room/*");
  await expect(host.locator(".cm-content")).toContainText("Write your solution");
  await host.getByRole("button", { name: "Invite" }).click();
  await expect(host.getByTestId("invite")).toHaveValue(/#[0-9a-f]{64}$/);
  const link = await host.getByTestId("invite").inputValue();
  await host.getByRole("button", { name: "Close" }).click();

  await join(guest, link);
  await expect(host.getByTestId("presence")).toHaveText("Cal is online");
  await expect(guest.getByTestId("presence")).toHaveText("Demo host is online");
  return { host, guest, hostContext, guestContext, link, errors, cutGuest, close: () => Promise.all([chrome.close(), edge.close()]) };
}

export async function join(page: Page, link: string, name = "Cal") {
  await page.goto(link);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Join" }).click();
}

export const code = (page: Page) => page.locator(".cm-content");
