import { parse } from "acorn";
import { simple } from "acorn-walk";

type Loop = { body: { start: number; end: number } };

/** Adds a check to every loop, so a loop that never ends stops itself. */
export function guardLoops(code: string, module = false): string {
  let tree;
  try {
    tree = parse(code, { ecmaVersion: "latest", sourceType: module ? "module" : "script", allowReturnOutsideFunction: true });
  } catch {
    return code; // the browser reports the syntax error
  }
  const inserts: { at: number; text: string; order: number }[] = [];
  const guard = (node: unknown) => {
    const { start, end } = (node as Loop).body;
    inserts.push({ at: start, text: "{ __loop(); ", order: start - end }, { at: end, text: " }", order: end - start });
  };
  simple(tree, { ForStatement: guard, ForInStatement: guard, ForOfStatement: guard, WhileStatement: guard, DoWhileStatement: guard });
  // At one position, an outer loop opens first and closes last.
  inserts.sort((a, b) => a.at - b.at || a.order - b.order);
  let out = "";
  let from = 0;
  for (const { at, text } of inserts) {
    out += code.slice(from, at) + text;
    from = at;
  }
  return out + code.slice(from);
}

/** The same for every script written into a page. The page is only parsed here, never run. */
export function guardPage(html: string): string {
  const page = new DOMParser().parseFromString(html, "text/html");
  for (const script of page.querySelectorAll("script:not([src])")) {
    const type = script.getAttribute("type") ?? "";
    if (type === "" || type === "module" || /javascript/i.test(type)) script.textContent = guardLoops(script.textContent ?? "", type === "module");
  }
  return `<!doctype html>${page.documentElement.outerHTML}`;
}
