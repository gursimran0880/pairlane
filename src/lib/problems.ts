export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type TestCase = { name: string; args: Json[]; expected: Json };
export type Problem = {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  statement: string;
  starterCode: string;
  functionName: string;
  tests: TestCase[];
};

/** The single source of truth. `npm run db:bundle` turns this list into SQL. */
export const PROBLEMS: Problem[] = [
  {
    slug: "two-sum",
    title: "Two sum",
    difficulty: "Easy",
    statement:
      "Given an array `nums` and a number `target`, return the indexes of the two numbers that add up to `target`, smaller index first.\n\nExactly one pair works, and you cannot use the same element twice.\n\nExample: `twoSum([2, 7, 11, 15], 9)` returns `[0, 1]`.",
    functionName: "twoSum",
    starterCode: "function twoSum(nums, target) {\n  // Write your solution here\n}\n",
    tests: [
      { name: "first two numbers", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { name: "pair in the middle", args: [[3, 2, 4], 6], expected: [1, 2] },
      { name: "same value twice", args: [[3, 3], 6], expected: [0, 1] },
      { name: "negative numbers", args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
    ],
  },
  {
    slug: "balanced-brackets",
    title: "Balanced brackets",
    difficulty: "Easy",
    statement:
      "Return `true` if every bracket in `text` is closed by the same type in the correct order.\n\nThe text contains only `(`, `)`, `[`, `]`, `{` and `}`. An empty string is balanced.\n\nExample: `isBalanced(\"([])\")` returns `true`, and `isBalanced(\"(]\")` returns `false`.",
    functionName: "isBalanced",
    starterCode: "function isBalanced(text) {\n  // Write your solution here\n}\n",
    tests: [
      { name: "nested", args: ["([]{})"], expected: true },
      { name: "wrong type", args: ["(]"], expected: false },
      { name: "wrong order", args: ["([)]"], expected: false },
      { name: "never closed", args: ["(("], expected: false },
      { name: "empty", args: [""], expected: true },
    ],
  },
  {
    slug: "longest-unique-run",
    title: "Longest unique run",
    difficulty: "Medium",
    statement:
      "Return the length of the longest stretch of neighbouring characters in `text` that has no repeats.\n\nExample: `longestUnique(\"abcabcbb\")` returns `3`, for `abc`.",
    functionName: "longestUnique",
    starterCode: "function longestUnique(text) {\n  // Write your solution here\n}\n",
    tests: [
      { name: "repeating pattern", args: ["abcabcbb"], expected: 3 },
      { name: "all the same", args: ["bbbbb"], expected: 1 },
      { name: "run in the middle", args: ["pwwkew"], expected: 3 },
      { name: "repeat outside the window", args: ["abba"], expected: 2 },
      { name: "empty", args: [""], expected: 0 },
    ],
  },
  {
    slug: "merge-intervals",
    title: "Merge intervals",
    difficulty: "Medium",
    statement:
      "Each item in `intervals` is a `[start, end]` pair. Merge all pairs that overlap or touch, and return the result sorted by start.\n\nExample: `mergeIntervals([[1, 3], [2, 6], [8, 10]])` returns `[[1, 6], [8, 10]]`.",
    functionName: "mergeIntervals",
    starterCode: "function mergeIntervals(intervals) {\n  // Write your solution here\n}\n",
    tests: [
      { name: "one overlap", args: [[[1, 3], [2, 6], [8, 10]]], expected: [[1, 6], [8, 10]] },
      { name: "touching", args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      { name: "unsorted input", args: [[[5, 7], [1, 2], [2, 4]]], expected: [[1, 4], [5, 7]] },
      { name: "one inside another", args: [[[1, 10], [2, 3]]], expected: [[1, 10]] },
      { name: "empty", args: [[]], expected: [] },
    ],
  },
  {
    slug: "trapped-rain",
    title: "Trapped rain",
    difficulty: "Hard",
    statement:
      "Each number in `heights` is the height of a wall one unit wide. Return how many units of water stay trapped between the walls after rain.\n\nExample: `trapRain([4, 2, 0, 3, 2, 5])` returns `9`.",
    functionName: "trapRain",
    starterCode: "function trapRain(heights) {\n  // Write your solution here\n}\n",
    tests: [
      { name: "several pools", args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { name: "one deep pool", args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      { name: "only rising", args: [[1, 2, 3]], expected: 0 },
      { name: "empty", args: [[]], expected: 0 },
    ],
  },
];

export const findProblem = (slug: string) => PROBLEMS.find((p) => p.slug === slug);
