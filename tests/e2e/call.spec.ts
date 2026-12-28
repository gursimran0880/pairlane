import { expect, test, type Page } from "@playwright/test";
import { code, setCode, twoPeople } from "./util";

type People = Awaited<ReturnType<typeof twoPeople>>;
let p: People;
test.beforeEach(async ({ baseURL }) => { p = await twoPeople(baseURL!); });
test.afterEach(async () => { await p.close(); });

const joinCall = (page: Page) => page.getByRole("button", { name: "Join call" }).click();
const phase = (page: Page, value: string, timeout = 15_000) =>
  expect(page.getByTestId("call")).toHaveAttribute("data-phase", value, { timeout });

/** Proves media really arrives: decoded frames and received audio both increase. */
async function mediaFlows(page: Page) {
  const read = () => page.evaluate(async () => {
    const video = document.querySelector<HTMLVideoElement>('[data-testid="call"] video')!;
    const stream = video.srcObject as MediaStream;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    let loudest = 0;
    for (let i = 0; i < 25; i++) {
      await new Promise((r) => setTimeout(r, 60));
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      loudest = Math.max(loudest, ...samples.map(Math.abs));
    }
    await context.close();
    return { frames: video.getVideoPlaybackQuality().totalVideoFrames, loudest };
  });
  const before = await read();
  const after = await read();
  expect(after.frames).toBeGreaterThan(before.frames);
  expect(Math.max(before.loudest, after.loudest)).toBeGreaterThan(0.01);
}

test("two people see and hear each other, mute, turn the camera off and leave", async () => {
  const { host, guest } = p;
  await joinCall(host);
  await phase(host, "waiting");
  await joinCall(guest);
  await Promise.all([phase(host, "connected"), phase(guest, "connected")]);
  await Promise.all([mediaFlows(host), mediaFlows(guest)]);

  await guest.getByRole("button", { name: "Mute microphone" }).click();
  await expect(host.getByText("Cal is muted")).toBeVisible();
  await guest.getByRole("button", { name: "Turn camera off" }).click();
  await expect(host.getByText("Cal’s camera is off")).toBeVisible();
  await guest.getByRole("button", { name: "Turn camera on" }).click();
  await guest.getByRole("button", { name: "Unmute microphone" }).click();
  await expect(host.getByText("Cal’s camera is off")).toBeHidden();
  await mediaFlows(host);

  await guest.getByRole("button", { name: "Leave call" }).click();
  await phase(host, "waiting");
  await joinCall(guest);
  await Promise.all([phase(host, "connected"), phase(guest, "connected")]);
  expect(p.errors).toEqual([]);
});

test("joining at the same instant still connects", async () => {
  const { host, guest } = p;
  for (let round = 0; round < 4; round++) {
    await Promise.all([joinCall(host), joinCall(guest)]);
    await Promise.all([phase(host, "connected"), phase(guest, "connected")]);
    await Promise.all([host, guest].map((page) => page.getByRole("button", { name: "Leave call" }).click()));
  }
});

test("the call recovers when one person refreshes", async () => {
  const { host, guest } = p;
  await Promise.all([joinCall(host), joinCall(guest)]);
  await phase(host, "connected");
  await guest.reload();
  await phase(host, "waiting", 20_000);
  await joinCall(guest);
  await Promise.all([phase(host, "connected"), phase(guest, "connected")]);
});

test("a blocked direct call says so, and chat and code keep working", async () => {
  const { host, guest } = p;
  // Remove every route candidate, as a strict network would.
  for (const page of [host, guest]) {
    await page.evaluate(() => {
      RTCPeerConnection.prototype.addIceCandidate = async () => {};
      const set = RTCPeerConnection.prototype.setRemoteDescription;
      RTCPeerConnection.prototype.setRemoteDescription = function (this: RTCPeerConnection, d: RTCSessionDescriptionInit) {
        return Reflect.apply(set, this, [{ type: d.type, sdp: d.sdp?.replace(/a=candidate.*\r\n/g, "") }]);
      } as never;
    });
  }
  await Promise.all([joinCall(host), joinCall(guest)]);
  await expect(host.getByTestId("call-failed")).toContainText("No direct connection", { timeout: 32_000 });
  await expect(guest.getByTestId("call-failed")).toContainText("Chat and code still work", { timeout: 5000 });
  await setCode(guest, "// still editing");
  await expect(code(host)).toContainText("still editing");
  await guest.getByRole("textbox", { name: "Message" }).fill("still chatting");
  await guest.keyboard.press("Enter");
  await expect(host.getByTestId("messages")).toContainText("still chatting");
});
