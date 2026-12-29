import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { transform } from "sucrase";
import { CATEGORIES, languagesOf, PROBLEMS, type Problem } from "../../src/lib/problems/index.ts";
import type { RunReport } from "../../src/lib/runner.ts";
import { SOLUTIONS } from "../solutions";

const strip = (code: string) => transform(code, { transforms: ["typescript"], disableESTransforms: true }).code;

/** Loads the app's own runner into a page of the app, so many answers can run in one visit. */
async function openRunner(page: Page) {
  await page.route("**/__test/**", (route) => {
    const file = new URL(route.request().url()).pathname.replace("/__test/", "");
    if (file.startsWith("npm/")) return route.fulfill({ contentType: "text/javascript", body: readFileSync(`node_modules/${file.slice(4)}/dist/${file.slice(4) === "acorn" ? "acorn" : "walk"}.mjs`, "utf8") });
    // The browser needs whole addresses where the app has short names.
    const body = strip(readFileSync(`src/lib/${/\.ts$/.test(file) ? file : `${file}.ts`}`, "utf8")).replace(/from "(acorn[a-z-]*)"/g, `from "/__test/npm/$1"`);
    return route.fulfill({ contentType: "text/javascript", body });
  });
  await page.goto("/");
  return (language: string, code: string, problem: Problem) =>
    page.evaluate(async ([language, code, problem]: string[]) => {
      const { runCode } = await import(/* @vite-ignore */ `${location.origin}/__test/runner.ts`);
      return runCode({ language, code, problem });
    }, [language === "typescript" ? "javascript" : language, language === "typescript" ? strip(code) : code, problem as unknown as string]) as Promise<RunReport>;
}

const groups = CATEGORIES.flatMap((category) => {
  const problems = PROBLEMS.filter((p) => p.category === category && p.tests.length);
  const python = problems.filter((p) => p.starters.python);
  // Python takes longer, so it runs in small parts next to the others.
  const parts = Array.from({ length: Math.ceil(python.length / 4) }, (_, i) => ({ kind: `Python, part ${i + 1}`, problems: python.slice(i * 4, i * 4 + 4) }));
  return [...parts, { kind: "other languages", problems }];
}).filter(({ problems }) => problems.length);

for (const { kind, problems } of groups) {
  test(`${problems[0].category} problems can be solved (${kind})`, async ({ page }) => {
    test.setTimeout(180_000);
    const run = await openRunner(page);
    const wrong: string[] = [];
    for (const problem of problems) {
      for (const language of languagesOf(problem).filter((l) => (l === "python") === (kind !== "other languages"))) {
        const answers = SOLUTIONS[problem.slug];
        const solution = answers?.[language] ?? (language === "typescript" ? answers?.javascript : undefined);
        if (!solution) { wrong.push(`${problem.slug} ${language}: no solution`); continue; }
        const good = await run(language, solution, problem);
        if (good.outcome !== "done" || !good.results.every((r) => r?.pass)) {
          const i = good.results.findIndex((r) => !r?.pass);
          wrong.push(`${problem.slug} ${language}: ${good.outcome} ${good.message ?? ""} "${problem.tests[i]?.name}" ${JSON.stringify(good.results[i])}`);
        }
        const start = await run(language, problem.starters[language]!, problem);
        if (start.results.every((r) => r?.pass)) wrong.push(`${problem.slug} ${language}: the starting code already passes`);
      }
    }
    expect(wrong).toEqual([]);
  });
}
