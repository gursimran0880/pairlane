import { devices, expect, test } from "@playwright/test";
import { code, join, twoPeople } from "./util";

test("works on a phone-sized screen", async ({ baseURL, browser }) => {
  const p = await twoPeople(baseURL!);
  await p.guest.close();
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
  // Free the seat so the phone can take it.
  p.host.on("dialog", (d) => d.accept());
  await p.host.getByRole("button", { name: "Room" }).click();
  await p.host.getByRole("button", { name: /Remove Cal/ }).click();
  await expect(p.host.getByTestId("invite")).not.toHaveValue(p.link);
  const link = await p.host.getByTestId("invite").inputValue();

  const context = await browser.newContext({ baseURL, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, permissions: ["camera", "microphone"] });
  const phone = await context.newPage();
  await join(phone, link, "Phone");
  await expect(phone.getByTestId("presence")).toHaveText("Demo host is online");

  const noSidewaysScroll = () => phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await noSidewaysScroll()).toBe(true);
  // The code area is the largest thing on screen.
  const editor = (await phone.getByTestId("editor").boundingBox())!;
  expect(editor.width * editor.height).toBeGreaterThan(0.6 * viewport!.width * viewport!.height);

  await code(phone).tap();
  await phone.keyboard.insertText("// typed on a phone\n");
  await expect(code(p.host)).toContainText("typed on a phone");
  for (const [tab, text] of [["Problem", "Two sum"], ["Chat", "No messages yet"], ["Results", "Run the tests"]]) {
    await phone.getByRole("navigation").getByRole("button", { name: tab }).tap();
    await expect(phone.getByText(text, { exact: false }).first()).toBeVisible();
    expect(await noSidewaysScroll()).toBe(true);
  }
  // Every button in the header and tab bar is big enough to tap.
  for (const b of await phone.locator("header button, nav button").all()) {
    expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(36);
  }

  // The video can be dragged and stays on screen.
  await phone.getByRole("button", { name: "Join call" }).tap();
  const call = phone.getByTestId("call");
  await expect(call).toHaveAttribute("data-phase", "waiting");
  const before = (await call.boundingBox())!;
  await phone.mouse.move(before.x + 40, before.y + 30);
  await phone.mouse.down();
  await phone.mouse.move(-200, 500, { steps: 5 });
  await phone.mouse.up();
  const after = (await call.boundingBox())!;
  expect(after.x).toBeGreaterThanOrEqual(0);
  expect(after.y).toBeGreaterThan(before.y + 100);
  await context.close();
  await p.close();
});

test("a third person cannot join, and a stranger cannot listen in", async ({ baseURL }) => {
  const p = await twoPeople(baseURL!);
  const context = await p.host.context().browser()!.newContext({ baseURL });
  const third = await context.newPage();
  await join(third, p.link, "Third");
  await expect(third.getByRole("alert").first()).toContainText("already joined as the candidate");
  await third.goto(p.host.url());
  await expect(third.getByText("You are not in this room")).toBeVisible();
  await p.close();
});
