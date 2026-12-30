// Builds docs/Pairlane-architecture.pdf. Run: npm run guide
// Needs Chrome. Add --shots <folder> to also save every page as a picture.
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { diagram, file } from "./draw.mjs";
import { cover, note, pages1 } from "./pages-1.mjs";
import { pages2 } from "./pages-2.mjs";

const pages = [...pages1, ...pages2];
const FIRST = 3; // cover, contents, then the rest
const parts = [...new Set(pages.map((p) => p.part))];
const legend = diagram(168, (d) => {
  d.box("a", 0, 0, 122, 52, { t: "Maya", s: "interviewer", i: "person" }, "maya"); d.box("b", 139, 0, 122, 52, { t: "Sam", s: "candidate", i: "person" }, "sam"); d.box("c", 278, 0, 122, 52, { t: "Supabase", s: "in the cloud" }, "base"); d.box("e", 417, 0, 122, 52, { t: "Good result" }, "ok"); d.box("f", 556, 0, 122, 52, { t: "Problem" }, "bad");
  d.pill("s", 0, 84, 122, 46, { t: "Start here" }); d.box("g", 170, 82, 122, 50, { t: "A step" }); d.ask("q", 344, 78, 160, 58, "A question?"); d.pill("z", 556, 84, 122, 46, { t: "The end" }, "ok");
  d.arrow("s:r", "g:l"); d.arrow("g:r", "q:l"); d.arrow("q:r", "z:l", { label: "yes" }); d.text(0, 146, 678, "Follow the arrows. Pointed boxes are questions, and the word on the arrow is the answer.");
}, "What the colours and shapes mean");
const contents = `<section class="page"><h2>How to read this guide</h2>
<p class="lead">Each page explains one idea with one picture. Start at the front, or jump to whatever you want to know.</p>
<div class="body">${legend}${note("problem", "“For the curious” at the bottom of a page has the <b>technical names</b>, for readers who want to search for more. You can skip it and still understand everything.")}
<div class="toc">${parts.map((part) => `<div><h3>${part}</h3>${pages.map((p, k) => p.part === part ? `<a href="#p${k + FIRST}"><span>${p.title}</span><span>${k + FIRST}</span></a>` : "").join("")}</div>`).join("")}</div></div>
<p class="foot"><span>How Pairlane works</span><span>2</span></p></section>
<style>.toc { columns: 2; column-gap: 40px; } .toc > div { break-inside: avoid; padding-bottom: 14px; } .toc h3 { font-size: 15px; padding-bottom: 5px; border-bottom: 1px solid #c9b8a6; } .toc a { display: flex; justify-content: space-between; gap: 12px; padding: 2.5px 0; font-size: 13.5px; }</style>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>How Pairlane works</title><style>
@font-face { font-family: Figtree; src: url("${file("design/fonts/figtree-latin-wght-normal.woff2")}"); font-weight: 300 900; }
@font-face { font-family: "Geist Mono"; src: url("${file("design/fonts/geist-mono-latin-wght-normal.woff2")}"); font-weight: 100 900; }
</style><link rel="stylesheet" href="${file("docs/guide/guide.css")}"></head><body>${cover}${contents}${pages.map((p, k) => `
<section class="page" id="p${k + FIRST}"><h2>${p.title}</h2><p class="lead">${p.lead}</p><div class="body">${p.body()}${p.tech ? `<p class="tech"><b>For the curious.</b> ${p.tech}</p>` : ""}</div>
<p class="foot"><span>${p.part}</span><span>${k + FIRST}</span></p></section>`).join("")}</body></html>`;

const temp = new URL("./.guide.html", import.meta.url);
writeFileSync(temp, html);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.25 });
  await page.goto(temp.href);
  await page.evaluate(() => document.fonts.ready);
  // Text that does not fit is a mistake in the drawing, so say which.
  const problems = await page.evaluate(() => {
    const out = [], cut = (e) => e.textContent.trim().slice(0, 45), box = (e) => e.getBoundingClientRect();
    document.querySelectorAll(".page").forEach((p, n) => {
      const at = `page ${n + 1}: `, limit = box(p).top + 1123 - 50;
      const body = p.querySelector(".body");
      if (body && [...body.children].some((c) => c.tagName !== "STYLE" && box(c).bottom > limit)) out.push(`${at}too long by ${Math.round(Math.max(...[...body.children].filter((c) => c.tagName !== "STYLE").map((c) => box(c).bottom)) - limit)}`);
      p.querySelectorAll(".n").forEach((e) => { const inner = e.lastElementChild; if (inner && (box(inner).height > box(e).height - 4 || e.scrollWidth > e.clientWidth + 1)) out.push(`${at}box overflows: ${cut(e)}`); });
      p.querySelectorAll(".d").forEach((f) => {
        const all = [...f.querySelectorAll(".n > div, .lab, .txt, .zt, .num")];
        all.forEach((a, i) => { const r = box(a); if (r.right > box(f).right + 3 || r.left < box(f).left - 14 || r.bottom > box(f).bottom + 6) out.push(`${at}outside: ${cut(a)}`);
          all.slice(i + 1).forEach((b) => { const s = box(b); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) out.push(`${at}“${cut(a)}” over “${cut(b)}”`); }); });
        f.querySelectorAll(".lab").forEach((l) => { const r = box(l); f.querySelectorAll(".n").forEach((b) => { const s = box(b); if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 6 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 3) out.push(`${at}label “${cut(l)}” over box “${cut(b)}”`); }); });
      });
    });
    return out;
  });
  problems.forEach((p) => console.log(p));
  const shots = process.argv.indexOf("--shots");
  if (shots > 0) {
    const folder = process.argv[shots + 1];
    mkdirSync(folder, { recursive: true });
    const only = (process.argv[shots + 2] ?? "").split(",").filter(Boolean).map(Number);
    for (const [k, s] of (await page.locator(".page").all()).entries()) if (!only.length || only.includes(k + 1)) await s.screenshot({ path: `${folder}/p${String(k + 1).padStart(2, "0")}.png` });
  }
  const out = fileURLToPath(new URL("../Pairlane-architecture.pdf", import.meta.url));
  await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  console.log(`${pages.length + 2} pages: ${out}`);
  if (problems.length) process.exitCode = 1;
} finally {
  await browser.close();
  rmSync(temp);
}
