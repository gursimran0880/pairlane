// Puts the Python and SQL engines where the app can serve them itself, so no
// code or address goes to somebody else's server when a person runs their code.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { RUNTIMES } from "../src/lib/runtimes.ts";

const root = new URL("../", import.meta.url);
const out = new URL("public/runtime/", root);
rmSync(out, { recursive: true, force: true });
for (const { folder, files, source } of Object.values(RUNTIMES)) {
  const name = source.split("/")[0];
  const { version } = JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, root), "utf8"));
  if (folder !== `${name}-${version}`) throw new Error(`Update the folder name in src/lib/runtimes.ts to ${name}-${version}.`);
  mkdirSync(new URL(`${folder}/`, out), { recursive: true });
  for (const file of Object.values(files)) cpSync(new URL(`node_modules/${source}/${file}`, root), new URL(`${folder}/${file}`, out));
  const license = ["LICENSE", "LICENSE.md"].map((f) => new URL(`node_modules/${name}/${f}`, root)).find((f) => existsSync(f));
  if (license) cpSync(license, new URL(`${folder}/LICENSE`, out));
}
console.log("Copied the Python and SQL engines.");
