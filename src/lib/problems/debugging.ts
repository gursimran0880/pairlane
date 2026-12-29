import { test, type Problem } from "./types.ts";

/** The starting code runs, but gives wrong answers. */
export const DEBUGGING: Problem[] = [
  {
    slug: "fix-pagination",
    title: "Fix the last page",
    category: "Debugging",
    difficulty: "Easy",
    statement:
      "Customers say the last page of results is sometimes missing, and that page 1 skips the first items.\n\n`getPage(items, page, size)` should return the items of one page and the number of pages. Pages count from 1.\n\nFind and fix the bugs. Say out loud how you found each one.",
    functionName: "getPage",
    starters: {
      javascript: "function getPage(items, page, size) {\n  const start = page * size;\n  const pages = Math.floor(items.length / size);\n  return { items: items.slice(start, start + size), pages };\n}\n",
      typescript: "function getPage(items: number[], page: number, size: number): { items: number[]; pages: number } {\n  const start = page * size;\n  const pages = Math.floor(items.length / size);\n  return { items: items.slice(start, start + size), pages };\n}\n",
      python: "def get_page(items, page, size):\n    start = page * size\n    pages = len(items) // size\n    return {\"items\": items[start:start + size], \"pages\": pages}\n",
    },
    tests: [
      test("first page", [[1, 2, 3, 4], 1, 2], { items: [1, 2], pages: 2 }),
      test("short last page", [[1, 2, 3, 4, 5], 3, 2], { items: [5], pages: 3 }),
      test("past the end", [[1, 2], 5, 2], { items: [], pages: 1 }),
      test("no items", [[], 1, 10], { items: [], pages: 0 }),
    ],
  },
  {
    slug: "fix-search",
    title: "Fix the endless search",
    category: "Debugging",
    difficulty: "Easy",
    statement:
      "This binary search sometimes never finishes, and sometimes misses the last item.\n\n`findIndex(sorted, target)` should return the position of `target` in a sorted list without repeats, or `-1`.\n\nRun the tests first. A test that never finishes is stopped at the time limit.",
    functionName: "findIndex",
    starters: {
      javascript: "function findIndex(sorted, target) {\n  let low = 0;\n  let high = sorted.length - 1;\n  while (low < high) {\n    const middle = Math.floor((low + high) / 2);\n    if (sorted[middle] === target) return middle;\n    if (sorted[middle] < target) low = middle;\n    else high = middle - 1;\n  }\n  return -1;\n}\n",
      typescript: "function findIndex(sorted: number[], target: number): number {\n  let low = 0;\n  let high = sorted.length - 1;\n  while (low < high) {\n    const middle = Math.floor((low + high) / 2);\n    if (sorted[middle] === target) return middle;\n    if (sorted[middle] < target) low = middle;\n    else high = middle - 1;\n  }\n  return -1;\n}\n",
      python: "def find_index(sorted, target):\n    low = 0\n    high = len(sorted) - 1\n    while low < high:\n        middle = (low + high) // 2\n        if sorted[middle] == target:\n            return middle\n        if sorted[middle] < target:\n            low = middle\n        else:\n            high = middle - 1\n    return -1\n",
    },
    tests: [
      test("only one item", [[7], 7], 0),
      test("in the middle", [[1, 3, 5, 7, 9], 5], 2),
      test("the last item", [[1, 3, 5, 7], 7], 3),
      test("missing", [[1, 3, 5], 4], -1),
      test("empty list", [[], 1], -1),
    ],
  },
  {
    slug: "fix-seating",
    title: "Fix the seating plan",
    category: "Debugging",
    difficulty: "Medium",
    statement:
      "Booking one seat marks the whole column as taken.\n\n`bookSeats(rows, columns, bookings)` should return a grid of `0` for free and `1` for taken. Each booking is a `[row, column]` pair, counted from 0. Ignore bookings outside the room.\n\nFix the code, then explain why it went wrong.",
    functionName: "bookSeats",
    starters: {
      javascript: "function bookSeats(rows, columns, bookings) {\n  const grid = Array(rows).fill(Array(columns).fill(0));\n  for (const [row, column] of bookings) {\n    if (row <= rows && column <= columns) grid[row][column] = 1;\n  }\n  return grid;\n}\n",
      typescript: "function bookSeats(rows: number, columns: number, bookings: [number, number][]): number[][] {\n  const grid = Array(rows).fill(Array(columns).fill(0));\n  for (const [row, column] of bookings) {\n    if (row <= rows && column <= columns) grid[row][column] = 1;\n  }\n  return grid;\n}\n",
      python: "def book_seats(rows, columns, bookings):\n    grid = [[0] * columns] * rows\n    for row, column in bookings:\n        if row <= rows and column <= columns:\n            grid[row][column] = 1\n    return grid\n",
    },
    tests: [
      test("one booking", [2, 3, [[0, 1]]], [[0, 1, 0], [0, 0, 0]]),
      test("two bookings", [2, 2, [[0, 0], [1, 1]]], [[1, 0], [0, 1]]),
      test("just outside the room", [1, 2, [[1, 0], [0, 2]]], [[0, 0]]),
      test("no bookings", [1, 1, []], [[0]]),
    ],
  },
  {
    slug: "fix-cart",
    title: "Fix the shopping cart",
    category: "Debugging",
    difficulty: "Medium",
    statement:
      "Support reports two problems: removing sold-out items leaves some behind, and totals are off by a cent.\n\nEach item is `[name, priceInCents, quantity, inStock]`. `cartTotal(items, percentOff)` should skip items that are not in stock, take the discount off the whole sum, and return whole cents, rounding halves up.\n\nExample: `cartTotal([[\"pen\", 105, 1, true]], 10)` returns `95`, because 94.5 rounds up.",
    functionName: "cartTotal",
    starters: {
      javascript: "function cartTotal(items, percentOff) {\n  for (let i = 0; i < items.length; i++) {\n    if (!items[i][3]) items.splice(i, 1);\n  }\n  let total = 0;\n  for (const [, price, quantity] of items) {\n    total += Math.floor((price * quantity * (100 - percentOff)) / 100);\n  }\n  return total;\n}\n",
      typescript: "type Item = [name: string, price: number, quantity: number, inStock: boolean];\n\nfunction cartTotal(items: Item[], percentOff: number): number {\n  for (let i = 0; i < items.length; i++) {\n    if (!items[i][3]) items.splice(i, 1);\n  }\n  let total = 0;\n  for (const [, price, quantity] of items) {\n    total += Math.floor((price * quantity * (100 - percentOff)) / 100);\n  }\n  return total;\n}\n",
      python: "def cart_total(items, percent_off):\n    for item in items:\n        if not item[3]:\n            items.remove(item)\n    total = 0\n    for name, price, quantity, in_stock in items:\n        total += price * quantity * (100 - percent_off) // 100\n    return total\n",
    },
    tests: [
      test("no discount", [[["pen", 150, 2, true]], 0], 300),
      test("two sold-out items in a row", [[["a", 100, 1, false], ["b", 200, 1, false], ["c", 300, 1, true]], 0], 300),
      test("discount on the whole sum", [[["a", 5, 1, true], ["b", 5, 1, true]], 10], 9),
      test("halves round up", [[["pen", 105, 1, true]], 10], 95),
      test("empty cart", [[], 20], 0),
    ],
  },
  {
    slug: "fix-memory",
    title: "Fix the mixed-up answers",
    category: "Debugging",
    difficulty: "Hard",
    statement:
      "This function counts the ways to climb `steps` stairs when you can take any of the `jumps` at a time. It remembers answers to stay fast.\n\nEach call is right on its own, but the second of two calls is often wrong. The tests call it several times in a row and collect the answers.\n\nExample: `countWays(3, [1, 2])` returns `3`: 1+1+1, 1+2 and 2+1.",
    functionName: "countWays",
    starters: {
      javascript: "const memory = {};\n\nfunction countWays(steps, jumps) {\n  if (steps === 0) return 1;\n  if (steps < 0) return 0;\n  if (memory[steps]) return memory[steps];\n  let ways = 0;\n  for (const jump of jumps) ways += countWays(steps - jump, jumps);\n  memory[steps] = ways;\n  return ways;\n}\n",
      typescript: "const memory: Record<number, number> = {};\n\nfunction countWays(steps: number, jumps: number[]): number {\n  if (steps === 0) return 1;\n  if (steps < 0) return 0;\n  if (memory[steps]) return memory[steps];\n  let ways = 0;\n  for (const jump of jumps) ways += countWays(steps - jump, jumps);\n  memory[steps] = ways;\n  return ways;\n}\n",
      python: "def count_ways(steps, jumps, memory={}):\n    if steps == 0:\n        return 1\n    if steps < 0:\n        return 0\n    if steps in memory:\n        return memory[steps]\n    ways = 0\n    for jump in jumps:\n        ways += count_ways(steps - jump, jumps, memory)\n    memory[steps] = ways\n    return ways\n",
    },
    drivers: {
      javascript: "(countWays, calls) => calls.map(([steps, jumps]) => countWays(steps, jumps))",
      python: "def drive(count_ways, calls):\n    return [count_ways(steps, jumps) for steps, jumps in calls]\n",
    },
    tests: [
      test("one call", [[[3, [1, 2]]]], [3]),
      test("different jumps", [[[4, [1, 2]], [4, [1, 3]], [4, [2]]]], [5, 3, 1]),
      test("still fast", [[[60, [1, 2]]]], [2504730781961]),
      test("impossible, then possible", [[[3, [2]], [3, [3]]]], [0, 1]),
    ],
  },
];
