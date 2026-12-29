export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export const LANGUAGES = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  sql: "SQL",
  html: "HTML, CSS and JS",
  text: "Written answer",
} as const;
export type Language = keyof typeof LANGUAGES;

export const CATEGORIES = ["Algorithms", "Debugging", "Practical JavaScript", "SQL", "Frontend", "System design"] as const;
export type Category = (typeof CATEGORIES)[number];
export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/**
 * What a test holds depends on the language:
 * - functions: `args` for the call and the `expected` return value
 * - sql: `args[0]` is SQL that fills the tables, `expected` is the list of rows
 * - html: `args[0]` is JavaScript that throws when the page does not behave
 */
export type TestCase = { name: string; args: Json[]; expected: Json };

export type Problem = {
  slug: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  statement: string;
  /** The function or class to define, as JavaScript spells it. */
  functionName: string;
  /** Starting code. Its keys are the languages this problem offers. */
  starters: Partial<Record<Language, string>>;
  tests: TestCase[];
  /**
   * For answers that plain values cannot test, such as a class or a callback:
   * code that uses the answer and returns a value to compare.
   */
  drivers?: { javascript?: string; python?: string };
  /** The tables of an SQL problem. */
  setup?: string;
};

export const languagesOf = (p: Pick<Problem, "starters">) =>
  (Object.keys(LANGUAGES) as Language[]).filter((l) => p.starters[l] !== undefined);

/** Python names functions like_this. Classes keep their name. */
export const entryName = (functionName: string, language: Language) =>
  language === "python" && /^[a-z]/.test(functionName)
    ? functionName.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
    : functionName;

const snake = (name: string) => entryName(name, "python");

/** Empty starting code in the three general languages. */
export function starters(name: string, params: Record<string, string>, returns: string): Problem["starters"] {
  const names = Object.keys(params);
  const typed = names.map((n) => `${n}: ${params[n]}`).join(", ");
  return {
    javascript: `function ${name}(${names.join(", ")}) {\n  // Write your solution here\n}\n`,
    typescript: `function ${name}(${typed}): ${returns} {\n  // Write your solution here\n}\n`,
    python: `def ${snake(name)}(${names.map(snake).join(", ")}):\n    # Write your solution here\n    pass\n`,
  };
}

export const test = (name: string, args: Json[], expected: Json): TestCase => ({ name, args, expected });
