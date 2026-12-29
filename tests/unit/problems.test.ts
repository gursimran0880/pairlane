import { transform } from "sucrase";
import { describe, expect, it } from "vitest";
import { CATEGORIES, entryName, languagesOf, PROBLEMS } from "@/lib/problems";
import { guardLoops } from "@/lib/loop-guard";
import { cleanReport, shareable, type RunReport } from "@/lib/runner";

describe("problems", () => {
  it("have their own name and fit the database", () => {
    expect(new Set(PROBLEMS.map((p) => p.slug)).size).toBe(PROBLEMS.length);
    for (const p of PROBLEMS) {
      expect(p.slug, p.slug).toMatch(/^[a-z0-9-]{1,60}$/);
      expect(p.statement.length, p.slug).toBeLessThan(10000);
      expect(p.statement.split("`").length % 2, `${p.slug}: unclosed code`).toBe(1);
      expect(languagesOf(p).length, p.slug).toBeGreaterThan(0);
      expect(p.tests.length > 2, p.slug).toBe(p.category !== "System design");
      expect(new Set(p.tests.map((t) => t.name)).size, p.slug).toBe(p.tests.length);
    }
    for (const c of CATEGORIES) expect(PROBLEMS.filter((p) => p.category === c).length, c).toBeGreaterThan(3);
  });

  it("start with valid TypeScript that keeps its line numbers", () => {
    for (const p of PROBLEMS.filter((p) => p.starters.typescript)) {
      const { code } = transform(p.starters.typescript!, { transforms: ["typescript"], disableESTransforms: true });
      expect(code.split("\n").length, p.slug).toBe(p.starters.typescript!.split("\n").length);
      expect(() => new Function(code), p.slug).not.toThrow();
    }
  });

  it("use Python names in Python", () => {
    expect(entryName("productOfOthers", "python")).toBe("product_of_others");
    expect(entryName("RecentCache", "python")).toBe("RecentCache");
    expect(entryName("productOfOthers", "typescript")).toBe("productOfOthers");
  });
});

describe("a report from the other person", () => {
  const table = (rows: unknown[]) => ({ outcome: "done", results: [{ pass: true, table: { columns: ["a"], rows, count: rows.length }, ms: 1 }], logs: [], running: 0 });
  it("keeps only plain cells", () => {
    const clean = cleanReport({ ...table([[1, null, "x", { evil: 1 }, "y".repeat(999)]]), extra: "no" }, 1)!;
    expect(clean).not.toHaveProperty("extra");
    expect(clean.results[0]!.table!.rows[0].slice(0, 4)).toEqual([1, null, "x", "[object Object]"]);
    expect(clean.results[0]!.table!.rows[0][4]).toHaveLength(200);
  });
  it("survives nonsense", () => {
    for (const t of [5, "x", [], { rows: 5 }, { rows: [5, null], columns: {} }]) {
      expect(() => cleanReport({ outcome: "done", results: [{ pass: true, table: t }], logs: 7 }, 1)).not.toThrow();
    }
  });
  it("never sends a huge table", () => {
    const big = table(Array.from({ length: 200 }, () => ["z".repeat(200), "z".repeat(200)])) as unknown as RunReport;
    expect(JSON.stringify(shareable({ ...big, results: Array(6).fill(big.results[0]) })).length).toBeLessThan(60_000);
  });
});

describe("the loop guard", () => {
  const run = (code: string) => {
    let left = 1000;
    const loop = () => { if (!left--) throw new Error("stopped"); };
    return new Function("__loop", guardLoops(code))(loop);
  };
  it("stops every kind of endless loop", () => {
    for (const code of ["for (;;);", "while (true) {}", "do {} while (1)", "a: for (;;) { for (;;) continue a; }", "for (;;) try { throw 1 } catch {}", "for (const x of (function* () { while (1) yield 1 })());", "if (1) while (1); else 0"]) {
      expect(() => run(code), code).toThrow("stopped");
    }
  });
  it("does not change what a normal loop does", () => {
    expect(run("let n = 0; for (let i = 0; i < 3; i++) for (const j of [1, 2]) n += i * j; return n;")).toBe(9);
    expect(run("let s = ''; out: for (const a in { x: 1, y: 2 }) { while (true) { s += a; if (a === 'x') continue out; break out; } } return s;")).toBe("xy");
    expect(run("let i = 0; do i++; while (i < 5); return i;")).toBe(5);
    expect(run("const f = []; for (let i = 0; i < 2; i++) f.push(() => { let k = 0; while (k < i) k++; return k; }); return f.map((g) => g());")).toEqual([0, 1]);
  });
  it("leaves broken code alone", () => {
    expect(guardLoops("for (")).toBe("for (");
  });
});
