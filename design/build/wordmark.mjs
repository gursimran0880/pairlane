// Turns the word "Pairlane" into outlines once, so the logo never needs a font file.
// Usage: node design/build/wordmark.mjs <node_modules with opentype.js and wawoff2> <figtree-latin-600-normal.woff2>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const load = createRequire(pathToFileURL(process.argv[2] + "/").href);
const opentype = load("opentype.js");
const bytes = Buffer.from(await load("wawoff2").decompress(readFileSync(process.argv[3])));
const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const size = font.unitsPerEm, track = -0.022 * size;
let x = 0, d = "";
const glyphs = font.stringToGlyphs("Pairlane");
glyphs.forEach((g, i) => {
  d += g.getPath(x, 0, size).toPathData(0);
  x += g.advanceWidth + track + (glyphs[i + 1] ? font.getKerningValue(g, glyphs[i + 1]) : 0);
});
writeFileSync(new URL("./wordmark.json", import.meta.url), JSON.stringify({ font: "Figtree SemiBold, SIL Open Font License 1.1", unitsPerEm: size, advance: Math.round(x - track), d }) + "\n");
console.log("advance", x, "units", size, "path", d.length);
