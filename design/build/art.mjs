// Draws the brand picture: two lit edges with one lane between them.
// Usage: node design/build/art.mjs   (needs `sharp`, which Next.js already installs)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { rgb } from "./tokens.mjs";
const sharp = createRequire(import.meta.url)("sharp");
mkdirSync(new URL("../art/", import.meta.url), { recursive: true });

const RAMP = [[0, "#1C1917"], [0.16, "#2B2724"], [0.34, "#54483F"], [0.52, "#8F7769"], [0.68, "#C3A392"], [0.82, "#E3CCBC"], [0.93, "#F4E8DA"], [1, "#FAF6EC"]].map(([t, h]) => [t, rgb(h)]);
const color = (t) => {
  t = Math.min(1, Math.max(0, t));
  const i = Math.max(1, RAMP.findIndex(([s]) => s >= t));
  const [a, A] = RAMP[i - 1], [b, B] = RAMP[i];
  const k = (t - a) / (b - a);
  return A.map((v, j) => v + (B[j] - v) * k);
};
const smooth = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const mix = (a, b, k) => a + (b - a) * k;

/**
 * `first(v)` and `second(v)` give each edge's position, left to right, at height v (0 top, 1 bottom).
 * Light rises towards an edge, then drops behind it, like two sheets of paper lying side by side.
 */
async function draw(name, W, H, { first, second, calm, middle, dark, crisp, peak = 1 }) {
  const px = Buffer.alloc(W * H * 3);
  const aspect = W / H;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const edge = (f) => ({ at: f(v), cos: 1 / Math.hypot(1, (f(v + 0.002) - f(v - 0.002)) / 0.004) });
    const e1 = edge(first), e2 = edge(second);
    // Edges are sharp for part of their length and melt away at the ends.
    const soft1 = 0.003 + 0.13 * smooth(0.08, 0.6, Math.abs(v - crisp[0]));
    const soft2 = 0.003 + 0.13 * smooth(0.06, 0.55, Math.abs(v - crisp[1]));
    for (let x = 0; x < W; x++) {
      const u = (x / W) * aspect;
      const d1 = (u - e1.at) * e1.cos, d2 = (u - e2.at) * e2.cos;
      const along = Math.min(1, Math.max(0, (u - e1.at) / (e2.at - e1.at)));
      const a = calm(v) + (peak - calm(v)) * Math.exp(Math.min(0, d1) / (peak < 1 ? 0.1 : 0.16));
      const b = mix(middle(v), peak < 1 ? 0.88 : 0.97, along ** 2.2);
      const c0 = mix(dark(v), dark(v) + 0.1, Math.exp(-Math.max(0, d2) / 0.3));
      const t = mix(mix(a, b, smooth(-soft1, soft1, d1)), c0, smooth(-soft2, soft2, d2));
      const c = color(t), n = (Math.random() + Math.random() - 1) * 1.6;
      for (let j = 0; j < 3; j++) px[(y * W + x) * 3 + j] = Math.min(255, Math.max(0, c[j] + n));
    }
  }
  const out = new URL(`../art/${name}.webp`, import.meta.url);
  const { size } = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 96 }).toFile(decodeURIComponent(out.pathname).replace(/^\/(\w:)/, "$1"));
  console.log(name, W, H, `${(size / 1024).toFixed(0)} KB`);
}

const s = (v) => smooth(-0.1, 1.1, v);
const wide = { first: (v) => 0.98 - 0.42 * s(v), second: (v) => 1.42 - 0.56 * s(v), crisp: [0.86, 0.14] };
const tall = { first: (v) => 0.44 - 0.46 * s(v), second: (v) => 0.92 - 0.72 * s(v), crisp: [0.62, 0.42] };
await Promise.all([
  // Night versions, for the dark theme: the page side is dark too, and only the edges are lit.
  draw("lanes-wide-dark", 1440, 900, { ...wide, peak: 0.66, calm: () => 0.012, middle: (v) => mix(0.08, 0.26, v), dark: (v) => mix(0.02, 0.2, v) }),
  draw("lanes-tall-dark", 800, 1000, { ...tall, peak: 0.66, calm: (v) => mix(0.16, 0.012, v), middle: (v) => mix(0.06, 0.24, v), dark: (v) => mix(0.02, 0.2, v) }),
  // Wide: calm ivory on the left for text, near-black on the right for the product.
  draw("lanes-wide", 1440, 900, {
    first: (v) => 0.98 - 0.42 * s(v), second: (v) => 1.42 - 0.56 * s(v),
    calm: (v) => mix(0.95, 0.985, v), middle: (v) => mix(0.6, 0.76, v), dark: (v) => mix(0.06, 0.4, v), crisp: [0.86, 0.14],
  }),
  // Tall: for phones and the side of the join page.
  draw("lanes-tall", 800, 1000, {
    first: (v) => 0.44 - 0.46 * s(v), second: (v) => 0.92 - 0.72 * s(v),
    calm: (v) => mix(0.8, 0.97, v), middle: (v) => mix(0.52, 0.74, v), dark: (v) => mix(0.06, 0.44, v), crisp: [0.62, 0.42],
  }),
]);
