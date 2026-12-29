import { expect, test } from "@playwright/test";
import { SOLUTION, code, join, setCode, twoPeople } from "./util";

type People = Awaited<ReturnType<typeof twoPeople>>;
let p: People;
test.beforeEach(async ({ baseURL }) => { p = await twoPeople(baseURL!); });
test.afterEach(async () => { await p.close(); });

test("two browsers edit together, see cursors, run tests and survive a refresh", async () => {
  const { host, guest } = p;
  await setCode(guest, SOLUTION);
  await expect(code(host)).toContainText("seen.set(nums[i], i)");
  await expect(host.locator(".cm-ySelectionInfo")).toHaveText("Cal");

  // Both type at the same moment, at opposite ends.
  await code(host).press("ControlOrMeta+Home");
  await code(guest).press("ControlOrMeta+End");
  await Promise.all([host.keyboard.type("// from host\n", { delay: 30 }), guest.keyboard.type("\n// from guest", { delay: 30 })]);
  const read = (page: typeof host) => page.locator(".cm-line").evaluateAll((lines) =>
    lines.map((l) => { const c = l.cloneNode(true) as HTMLElement; c.querySelectorAll(".cm-ySelectionCaret").forEach((e) => e.remove()); return c.textContent; }).join("\n"));
  await expect.poll(async () => (await read(host)) === (await read(guest))).toBe(true);
  expect(await read(host)).toContain("// from host");
  expect(await read(host)).toContain("// from guest");
  expect((await read(host)).match(/function twoSum/g)).toHaveLength(1);

  await guest.getByRole("button", { name: "Run tests" }).click();
  await expect(guest.getByTestId("summary")).toHaveText("4 of 4 tests passed");
  await expect(host.getByTestId("results")).toContainText("4 of 4 tests passed · run by Cal");

  // Undo must not touch the other person's work.
  await code(host).press("ControlOrMeta+z");
  await expect(code(guest)).toContainText("// from guest");

  // Refresh right after typing, before the save timer.
  await code(guest).press("ControlOrMeta+End");
  await guest.keyboard.type(" last");
  await guest.reload();
  await expect(code(guest)).toContainText("// from guest last");
  await expect(code(host)).toContainText("// from guest last");

  // The guest types and closes at once, then the host refreshes alone.
  await code(guest).press("ControlOrMeta+End");
  await guest.keyboard.type(" bye");
  await expect(code(host)).toContainText("last bye");
  await guest.goto("about:blank");
  await expect(host.getByTestId("presence")).toHaveText("Cal is offline");
  await expect(host.getByTestId("saved")).toHaveText("Saved");
  await host.reload();
  await expect(code(host)).toContainText("// from guest last bye");
  expect(p.errors).toEqual([]);
});

test("chat, typing indicator, hostile text and history", async () => {
  const { host, guest } = p;
  await guest.getByRole("textbox", { name: "Message" }).pressSequentially("hel", { delay: 40 });
  await expect(host.getByTestId("typing")).toHaveText("Cal is typing…");
  await guest.getByRole("textbox", { name: "Message" }).fill("<img src=x onerror=alert(1)> hi");
  await guest.getByRole("button", { name: "Send" }).click();
  await expect(host.getByTestId("messages")).toContainText("<img src=x onerror=alert(1)> hi");
  await expect(host.getByTestId("messages").locator("img")).toHaveCount(0);
  await expect(host.getByTestId("typing")).toHaveText("");
  await host.reload();
  await expect(host.getByTestId("messages")).toContainText("hi");
  await expect(guest.getByRole("button", { name: "Notes" })).toHaveCount(0);
});

test("the host controls the problem, the seat and the ending", async ({ baseURL }) => {
  const { host, guest, link } = p;
  await setCode(guest, "// two sum work");
  await expect(code(host)).toContainText("two sum work");

  await host.getByRole("button", { name: "Notes" }).click();
  await host.getByLabel("Private notes").fill("SECRET-NOTE");
  await expect(host.getByText("Saved", { exact: true }).last()).toBeVisible();

  await host.getByRole("button", { name: "Room" }).click();
  await host.locator("#problem").click();
  await host.getByRole("button", { name: /^Merge intervals/ }).click();
  await host.getByRole("button", { name: "Use this problem" }).click();
  await expect(guest.getByRole("heading", { name: "Merge intervals" })).toBeVisible();
  await expect(code(guest)).toContainText("function mergeIntervals");
  await host.locator("#problem").click();
  await host.getByRole("button", { name: /^Two sum/ }).click();
  await host.getByRole("button", { name: "Use this problem" }).click();
  await expect(code(guest)).toContainText("two sum work");

  // Removing the candidate locks them out, and their old link is dead.
  host.on("dialog", (d) => d.accept());
  await host.getByRole("button", { name: /Remove Cal/ }).click();
  await expect(guest.getByText("You are not in this room")).toBeVisible();
  await join(guest, link);
  await expect(guest.getByRole("alert").first()).toContainText("does not work any more");

  await expect(host.getByTestId("invite")).not.toHaveValue(link);
  await join(guest, await host.getByTestId("invite").inputValue(), "Cal two");
  await expect(guest).toHaveURL(/\/room\//);
  await expect(code(guest)).toContainText("two sum work");

  await host.getByRole("button", { name: "End interview" }).click();
  await expect(guest.getByText("This interview has ended")).toBeVisible();
  await expect(guest.getByRole("textbox", { name: "Message" })).toBeDisabled();
  expect(await guest.content()).not.toContain("SECRET-NOTE");
  expect(baseURL).toBeTruthy();
});

test("work done offline is merged after reconnecting", async () => {
  const { host, guest, cutGuest } = p;
  await setCode(host, "start\n");
  await expect(code(guest)).toContainText("start");
  await cutGuest(true);
  await expect(guest.getByTestId("offline")).toBeVisible();
  await code(guest).press("ControlOrMeta+End");
  await guest.keyboard.type("guest-offline");
  await code(host).press("ControlOrMeta+Home");
  await host.keyboard.type("host-meanwhile ");
  await guest.waitForTimeout(3000);
  expect(await code(host).textContent()).not.toContain("guest-offline");
  await cutGuest(false);
  await expect(code(host)).toContainText("guest-offline", { timeout: 20_000 });
  await expect(code(guest)).toContainText("host-meanwhile");
});

test("a second tab takes over from the first", async () => {
  const { guest, guestContext } = p;
  const second = await guestContext.newPage();
  await second.goto(guest.url());
  await expect(second.getByTestId("presence")).toHaveText("Demo host is online");
  await expect(guest.getByText("Open in another tab")).toBeVisible();
});
