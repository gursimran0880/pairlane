// The one place colours are defined. build.mjs turns this into tokens.css,
// the swatches on the page and the contrast table.

export const reference = { ivory: "#FAF6EC", sand: "#E6D8C8", taupe: "#A89A8C", umber: "#3A3732" };

// name: [dark, light, role]. Names marked * already exist in globals.css.
export const colors = {
  ink:     ["#1C1917", "#FAF6EC", "Page background, code background", true],
  panel:   ["#25211E", "#FFFDF8", "Side panels, header, cards", true],
  raised:  ["#302B27", "#F2E9DC", "Buttons, notices, inline code", true],
  line:    ["#3F3934", "#E6D8C8", "Dividers only, never the sole edge of a control", true],
  edge:    ["#8A7D70", "#8C7D6E", "Borders of buttons and fields", false],
  fg:      ["#FAF6EC", "#3A3732", "Text", true],
  mute:    ["#B9AB9D", "#6A5E54", "Secondary text", true],
  accent:  ["#E3BBA8", "#8A5546", "Selected tab, caret, links, unread count", true],
  primary: ["#E6D8C8", "#3A3732", "Main button fill", false],
  "on-primary": ["#1C1917", "#FAF6EC", "Text on the main button", false],
  focus:   ["#FAF6EC", "#3A3732", "Focus ring", false],
  ok:      ["#84D8C0", "#0B6A5A", "Passed, online", true],
  bad:     ["#FF7D6C", "#B3261E", "Failed, errors, leave and end", true],
  warn:    ["#EBC572", "#7A5400", "Connection lost, device problems", false],
};

// name: [dark, light, what it colours]
export const syntax = {
  text:     ["#FAF6EC", "#3A3732", "Names, punctuation"],
  keyword:  ["#EBA98F", "#9A3B22", "function, const, return"],
  function: ["#F3D3A2", "#6E5200", "Function and method names"],
  string:   ["#A9CFA0", "#35672F", "Strings"],
  number:   ["#E7BE6A", "#8F4E00", "Numbers, true, false, null"],
  type:     ["#CDB2DA", "#74438C", "Classes such as Map"],
  property: ["#D9C9B8", "#5F4F42", "Object properties"],
  operator: ["#B9AB9D", "#6A5E54", "Operators, brackets"],
  comment:  ["#A0917F", "#786A5C", "Comments"],
  gutter:   ["#8A7D70", "#8C7D6E", "Line numbers (decorative, 3:1)"],
};

// The two people keep one hue each: cursor, name tag and chat badge.
export const people = { interviewer: ["#A9C7D8", "#2F6580"], candidate: ["#EDC27C", "#8A5700"], "on-person": ["#1C1917", "#FAF6EC"] };

const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const lum = (h) => rgb(h).map(lin).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [foreground, backgrounds, minimum, what it is]
export const pairs = [
  ["fg", ["ink", "panel", "raised"], 4.5, "Text"],
  ["mute", ["ink", "panel", "raised"], 4.5, "Secondary text"],
  ["accent", ["ink", "panel", "raised"], 4.5, "Links, selected tab"],
  ["ok", ["ink", "panel", "raised"], 4.5, "Passed"],
  ["bad", ["ink", "panel", "raised"], 4.5, "Failed"],
  ["warn", ["ink", "panel", "raised"], 4.5, "Warnings"],
  ["on-primary", ["primary"], 4.5, "Main button label"],
  ["edge", ["ink", "panel", "raised"], 3, "Button and field borders"],
  ["focus", ["ink", "panel", "raised"], 3, "Focus ring"],
  ["primary", ["ink", "panel"], 3, "Main button against page"],
];

export function contrast() {
  const rows = [];
  for (const [theme, i] of [["Dark", 0], ["Light", 1]])
    for (const [fg, bgs, min, what] of pairs)
      rows.push({ theme, what, fg, min, values: bgs.map((bg) => ({ bg, ratio: ratio(colors[fg][i], colors[bg][i]) })) });
  for (const [theme, i] of [["Dark code", 0], ["Light code", 1]]) {
    for (const [name, c] of Object.entries(syntax))
      rows.push({ theme, what: c[2], fg: name, min: name === "gutter" ? 3 : 4.5, values: [{ bg: "ink", ratio: ratio(c[i], colors.ink[i]) }] });
    for (const name of ["interviewer", "candidate"]) {
      rows.push({ theme, what: `Name on the ${name}'s tag`, fg: "on-person", min: 4.5, values: [{ bg: name, ratio: ratio(people["on-person"][i], people[name][i]) }] });
      rows.push({ theme, what: `The ${name}'s cursor`, fg: name, min: 3, values: [{ bg: "ink", ratio: ratio(people[name][i], colors.ink[i]) }] });
    }
  }
  return rows;
}

// Machado et al. 2009, full severity, applied in linear light.
const CVD = {
  "Red-blind": [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  "Green-blind": [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  "Blue-blind": [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const oklab = (l) => {
  const [r, g, b] = l.map((v) => Math.min(1, Math.max(0, v)));
  const m = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]]
    .map(([x, y, z]) => Math.cbrt(x * r + y * g + z * b));
  return [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]]
    .map(([x, y, z]) => x * m[0] + y * m[1] + z * m[2]);
};
const dist = (a, b) => 100 * Math.hypot(...a.map((v, i) => v - b[i]));
/** OKLab distance x100 between ok and bad, for normal and colour-blind vision. */
export function okVersusBad() {
  const see = (hex, m) => {
    const l = rgb(hex).map(lin);
    return oklab(m ? m.map((row) => row.reduce((s, v, i) => s + v * l[i], 0)) : l);
  };
  return ["Typical", ...Object.keys(CVD)].map((v) => ({
    vision: v,
    dark: dist(see(colors.ok[0], CVD[v]), see(colors.bad[0], CVD[v])),
    light: dist(see(colors.ok[1], CVD[v]), see(colors.bad[1], CVD[v])),
  }));
}
