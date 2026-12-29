// Logo geometry. The mark sits on a 16-unit grid, so it lands on whole pixels at 16, 32 and 48.

/** One text cursor with its name tag, as an SVG path. */
function cursor({ x, y, bar, tagW, tagH, height, r, inner }) {
  const b = Math.min(r, bar / 2), n = (v) => +v.toFixed(3);
  const p = (...v) => v.map(n).join(" ");
  return `M${p(x, y + r)}A${p(r, r)} 0 0 1 ${p(x + r, y)}H${n(x + tagW - r)}A${p(r, r)} 0 0 1 ${p(x + tagW, y + r)}V${n(y + tagH - r)}A${p(r, r)} 0 0 1 ${p(x + tagW - r, y + tagH)}H${n(x + bar + inner)}A${p(inner, inner)} 0 0 0 ${p(x + bar, y + tagH + inner)}V${n(y + height - b)}A${p(b, b)} 0 0 1 ${p(x, y + height - b)}Z`;
}

/** Two cursors: the second is the first, turned half way round. `box` is the square they fill. */
export function twoCursors(g, first, second, size) {
  const d = cursor(g);
  return `<path fill="${first}" d="${d}"/><path fill="${second}" transform="rotate(180 ${size / 2} ${size / 2})" d="${d}"/>`;
}

export const GRID = { x: 1, y: 1, bar: 3, tagW: 9, tagH: 6, height: 14, r: 1.6, inner: 0.6 };
// Inside the app tile there are only 12 units, so the parts are redrawn, not shrunk.
export const TILE = { x: 2, y: 2, bar: 2, tagW: 8, tagH: 5, height: 12, r: 1.1, inner: 0.4 };

const ROSE = "#C79C88", UMBER = "#3A3732", IVORY = "#FAF6EC", LIT = "#E3BBA8", INK = "#1C1917";
const svg = (box, body, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${extra}>${body}</svg>\n`;

export const mark = (a, b) => twoCursors(GRID, a, b, 16);
const tile = (r) => `<rect width="16" height="16" rx="${r}" fill="${INK}"/>${twoCursors(TILE, IVORY, LIT, 16)}`;

// Concept 2: one tab, split by one lane.
export const sharedEdge = (a, b) =>
  `<path fill="${a}" d="M4 16A12 12 0 0 1 16 4H29.2C29.2 21 14.200 27 14.200 44A11 11 0 0 1 4 32Z"/><path fill="${b}" d="M33.800 4A12 12 0 0 1 44 16V32A12 12 0 0 1 32 44H18.800C18.800 27 33.800 21 33.800 4Z"/>`;
// Concept 3: a letter P made of two lanes.
export const laneP = (a, b) =>
  `<path stroke="${a}" stroke-width="8" stroke-linecap="round" fill="none" d="M14 8.500V39.500"/><path stroke="${b}" stroke-width="8" stroke-linecap="round" fill="none" d="M26 8.500h.5a9.500 9.500 0 0 1 0 19H26"/>`;

/** Mark plus outlined wordmark. The wordmark's cap height matches the first cursor's name tag to its foot. */
function lockup(word, a, b, ink) {
  const h = 16, scale = 0.0128 * (1000 / word.unitsPerEm), x = 19.6;
  const width = +(x + word.advance * scale + 0.4).toFixed(2);
  return svg(`0 0 ${width} ${h}`, `<title>Pairlane</title>${mark(a, b)}<path fill="${ink}" transform="translate(${x} 12.450) scale(${scale})" d="${word.d}"/>`);
}

export const logoFiles = (word) => ({
  "mark.svg": svg("0 0 16 16", `<title>Pairlane</title>${mark(UMBER, ROSE)}`),
  "mark-on-dark.svg": svg("0 0 16 16", `<title>Pairlane</title>${mark(IVORY, LIT)}`),
  "mark-single-colour.svg": svg("0 0 16 16", `<title>Pairlane</title>${mark("currentColor", "currentColor")}`),
  "lockup.svg": lockup(word, UMBER, ROSE, UMBER),
  "lockup-on-dark.svg": lockup(word, IVORY, LIT, IVORY),
  "lockup-single-colour.svg": lockup(word, "currentColor", "currentColor", "currentColor"),
  "favicon.svg": svg("0 0 16 16", tile(3.6)),
  "app-icon.svg": svg("0 0 16 16", tile(0)),
  "concept-2-shared-edge.svg": svg("0 0 48 48", sharedEdge(UMBER, ROSE)),
  "concept-3-lane-p.svg": svg("0 0 48 48", laneP(UMBER, ROSE)),
});
