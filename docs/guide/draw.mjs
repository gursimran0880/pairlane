// Small drawing kit for the guide: boxes are HTML (so text wraps), arrows are SVG.
import { readFileSync } from "node:fs";

const root = new URL("../../", import.meta.url);
export const file = (path) => new URL(path, root).href;
export const icon = (name) => readFileSync(new URL(`design/icons/${name}.svg`, root), "utf8").replace(/\n/g, "").replace("<svg", '<svg class="i" aria-hidden="true"');
export const logo = readFileSync(new URL("design/logo/lockup.svg", root), "utf8");

const COLORS = {
  paper: ["#fffdf8", "#8c7d6e"], maya: ["#e3edf2", "#2f6580"], sam: ["#f8ead0", "#8a5700"],
  base: ["#f5e3da", "#8a5546"], dark: ["#3a3732", "#3a3732"], soft: ["#f2e9dc", "#c9b8a6"],
  ok: ["#dcefe9", "#0b6a5a"], bad: ["#fbe4df", "#b3261e"], none: ["none", "none"],
};
const INK = "#3a3732";

/** A drawing. `draw` receives the tools below; all numbers are pixels, 678 wide. */
export function diagram(height, draw, label) {
  const nodes = {}, zones = [], shapes = [], lines = [], html = [];
  const inner = ({ t, s, i }) => `${i ? icon(i) : ""}<div>${t ? `<b>${t}</b>` : ""}${s ? `<span>${s}</span>` : ""}</div>`;
  const place = (x, y, w, h, cls, body, extra = "") => html.push(`<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}">${body}</div>`);
  const d = {
    zone(id, x, y, w, h, title, kind = "soft", at = "top") {
      nodes[id] = { x, y, w, h };
      const [fill, edge] = COLORS[kind];
      zones.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" fill-opacity="${kind === "dark" ? 1 : 0.55}" stroke="${edge}" stroke-width="1.5"/>`);
      if (title) html.push(`<div class="zt zt-${kind}" style="left:${x + 16}px;top:${at === "top" ? y + 9 : y + h - 30}px;width:${w - 32}px">${title}</div>`);
    },
    box(id, x, y, w, h, content, kind = "paper") {
      nodes[id] = { x, y, w, h };
      const [fill, edge] = COLORS[kind];
      shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${edge}" stroke-width="1.5"/>`);
      place(x, y, w, h, `n n-${kind}${content.i ? " has-i" : ""}${content.left ? " left" : ""}`, inner(content));
    },
    /** Where a flowchart starts or ends. */
    pill(id, x, y, w, h, content, kind = "dark") {
      nodes[id] = { x, y, w, h };
      const [fill, edge] = COLORS[kind];
      shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${edge}" stroke-width="1.5"/>`);
      place(x + 10, y, w - 20, h, `n n-${kind}${content.i ? " has-i" : ""}`, inner(content));
    },
    /** A question. Pointed left and right. */
    ask(id, x, y, w, h, t) {
      nodes[id] = { x, y, w, h };
      const p = 24;
      shapes.push(`<path d="M${x + p} ${y}H${x + w - p}L${x + w} ${y + h / 2}L${x + w - p} ${y + h}H${x + p}L${x} ${y + h / 2}Z" fill="#fff6d8" stroke="#7a5400" stroke-width="1.5" stroke-linejoin="round"/>`);
      place(x + p - 4, y, w - 2 * p + 8, h, "n n-ask", inner({ t }));
    },
    text(x, y, w, body, cls = "") { html.push(`<div class="txt ${cls}" style="left:${x}px;top:${y}px;width:${w}px">${body}</div>`); },
    num(x, y, n, kind = "dark") { html.push(`<div class="num num-${kind}" style="left:${x - 11}px;top:${y - 11}px">${n}</div>`); },
    raw(svg) { shapes.push(svg); },
    line(x1, y1, x2, y2, o = {}) { zones.push(`<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${o.color ?? "#c9b8a6"}" stroke-width="${o.width ?? 1.5}" ${o.dash ? 'stroke-dasharray="4 5"' : ""}/>`); },
    /** arrow("a:b", "b:t") goes from the bottom of a to the top of b. ":+20" shifts it. Or give points. */
    arrow(from, to, o = {}) {
      const end = (v) => {
        if (Array.isArray(v)) return { x: v[0], y: v[1], side: v[2] };
        const [id, side, shift = "0"] = v.split(":");
        const n = nodes[id], by = Number(shift);
        if (!n) throw new Error(`No node ${id}`);
        return {
          t: { x: n.x + n.w / 2 + by, y: n.y }, b: { x: n.x + n.w / 2 + by, y: n.y + n.h },
          l: { x: n.x, y: n.y + n.h / 2 + by }, r: { x: n.x + n.w, y: n.y + n.h / 2 + by },
        }[side] && { ...{ t: { x: n.x + n.w / 2 + by, y: n.y }, b: { x: n.x + n.w / 2 + by, y: n.y + n.h }, l: { x: n.x, y: n.y + n.h / 2 + by }, r: { x: n.x + n.w, y: n.y + n.h / 2 + by } }[side], side };
      };
      const a = end(from), b = end(to);
      const flat = (s) => s === "l" || s === "r";
      let pts;
      if (o.via) pts = [a, ...o.via.map(([x, y]) => ({ x, y })), b];
      else if (a.x === b.x || a.y === b.y) pts = [a, b];
      else if (flat(a.side) && flat(b.side)) { const m = o.mid ?? (a.x + b.x) / 2; pts = [a, { x: m, y: a.y }, { x: m, y: b.y }, b]; }
      else if (!flat(a.side) && !flat(b.side)) { const m = o.mid ?? (a.y + b.y) / 2; pts = [a, { x: a.x, y: m }, { x: b.x, y: m }, b]; }
      else pts = [a, flat(a.side) ? { x: b.x, y: a.y } : { x: a.x, y: b.y }, b];
      const color = o.color ?? INK, size = 8;
      const back = (p, q, by) => { const l = Math.hypot(p.x - q.x, p.y - q.y) || 1; return { x: p.x + (q.x - p.x) * by / l, y: p.y + (q.y - p.y) * by / l }; };
      const head = (tip, prev) => {
        const m = back(tip, prev, size + 1), dx = (tip.x - m.x) / (size + 1), dy = (tip.y - m.y) / (size + 1);
        lines.push(`<path d="M${tip.x} ${tip.y}L${m.x - dy * 5} ${m.y + dx * 5}L${m.x + dy * 5} ${m.y - dx * 5}Z" fill="${color}"/>`);
      };
      const n = pts.length;
      if (!o.plain) head(pts[n - 1], pts[n - 2]);
      if (o.both) head(pts[0], pts[1]);
      const path = pts.slice();
      if (!o.plain) path[n - 1] = back(pts[n - 1], pts[n - 2], size - 1);
      if (o.both) path[0] = back(pts[0], pts[1], size - 1);
      let dd = `M${path[0].x} ${path[0].y}`;
      for (let k = 1; k < n - 1; k++) {
        const r = Math.min(10, Math.hypot(path[k].x - path[k - 1].x, path[k].y - path[k - 1].y) / 2, Math.hypot(path[k + 1].x - path[k].x, path[k + 1].y - path[k].y) / 2);
        const p = back(path[k], path[k - 1], r), q = back(path[k], path[k + 1], r);
        dd += `L${p.x} ${p.y}Q${path[k].x} ${path[k].y} ${q.x} ${q.y}`;
      }
      dd += `L${path[n - 1].x} ${path[n - 1].y}`;
      lines.unshift(`<path d="${dd}" fill="none" stroke="${color}" stroke-width="${o.width ?? 1.75}" ${o.dash ? 'stroke-dasharray="5 5"' : ""}/>`);
      if (o.label) {
        let best = 0, len = -1;
        for (let k = 0; k < n - 1; k++) { const l = Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].y - pts[k].y); if (l > len) { len = l; best = k; } }
        const seg = o.seg ?? best, f = o.at ?? 0.5;
        const x = pts[seg].x + (pts[seg + 1].x - pts[seg].x) * f + (o.dx ?? 0), y = pts[seg].y + (pts[seg + 1].y - pts[seg].y) * f + (o.dy ?? 0);
        html.push(`<div class="lab${Math.abs(o.dy ?? 0) > 12 && !o.solid ? " off" : ""}" style="left:${x}px;top:${y}px;${o.w ? `width:${o.w}px;white-space:normal;` : ""}${o.color ? `color:${o.color};` : ""}">${o.label}</div>`);
      }
    },
  };
  draw(d);
  return `<figure class="d" role="img" aria-label="${label}" style="height:${height}px"><svg class="ds" width="678" height="${height}" viewBox="0 0 678 ${height}" aria-hidden="true">${zones.join("")}${shapes.join("")}${lines.join("")}</svg>${html.join("")}</figure>`;
}
