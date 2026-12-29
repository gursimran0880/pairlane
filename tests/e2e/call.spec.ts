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

/** Makes WebRTC as slow as it can be on a weak or busy device. */
const slowDown = (page: Page, ms: number) => page.evaluate((ms) => {
  const pc = RTCPeerConnection.prototype;
  const wait = () => new Promise((r) => setTimeout(r, ms));
  type Step = (this: RTCPeerConnection, d?: RTCLocalSessionDescriptionInit) => Promise<void>;
  const local = pc.setLocalDescription as Step, remote = pc.setRemoteDescription as Step;
  pc.setLocalDescription = async function (this: RTCPeerConnection, d?: RTCLocalSessionDescriptionInit) { await wait(); return local.call(this, d); };
  pc.setRemoteDescription = async function (this: RTCPeerConnection, d?: RTCLocalSessionDescriptionInit) { await wait(); return remote.call(this, d); };
}, ms);

test("slow devices still connect", async () => {
  const { host, guest } = p;
  await Promise.all([slowDown(host, 3200), slowDown(guest, 3200)]);
  await Promise.all([joinCall(host), joinCall(guest)]);
  await Promise.all([phase(host, "connected", 40_000), phase(guest, "connected", 40_000)]);
});

test("leaving while the call is being set up does not break the next one", async () => {
  const { host, guest } = p;
  await Promise.all([slowDown(host, 1000), slowDown(guest, 1000)]);
  await Promise.all([joinCall(host), joinCall(guest)]);
  await Promise.all([phase(host, "connecting", 20_000), phase(guest, "connecting", 20_000)]);
  await host.waitForTimeout(500);
  await Promise.all([host, guest].map((page) => page.getByRole("button", { name: "Leave call" }).click()));
  await Promise.all([joinCall(host), joinCall(guest)]);
  await Promise.all([phase(host, "connected", 30_000), phase(guest, "connected", 30_000)]);
});

test("a blocked direct call says so, and chat and code keep working", async () => {
  test.slow(); // it waits out a 25 second limit on purpose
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
  // Opening the camera can take a browser several seconds. The call's own time
  // limit starts after that, so the wait for its message must too.
  await Promise.all([phase(host, "connecting", 20_000), phase(guest, "connecting", 20_000)]);
  await expect(host.getByTestId("call-failed")).toContainText("No direct connection", { timeout: 32_000 });
  await expect(guest.getByTestId("call-failed")).toContainText("Chat and code still work", { timeout: 5000 });
  await setCode(guest, "// still editing");
  await expect(code(host)).toContainText("still editing");
  await guest.getByRole("textbox", { name: "Message" }).fill("still chatting");
  await guest.keyboard.press("Enter");
  await expect(host.getByTestId("messages")).toContainText("still chatting");
});
