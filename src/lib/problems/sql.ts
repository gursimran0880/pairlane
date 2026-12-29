import { test, type Json, type Problem } from "./types.ts";

const SHOP = `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, day TEXT, total INTEGER);`;
const STAFF = `CREATE TABLE teams (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE staff (id INTEGER PRIMARY KEY, name TEXT, team_id INTEGER, manager_id INTEGER, pay INTEGER);`;

const values = (table: string, rows: Json[][]) =>
  rows.length
    ? `INSERT INTO ${table} VALUES\n${rows.map((r) => `  (${r.map((v) => (v === null ? "NULL" : typeof v === "string" ? `'${v}'` : v)).join(", ")})`).join(",\n")};`
    : "";
const shop = (customers: Json[][], orders: Json[][]) => [values("customers", customers), values("orders", orders)].filter(Boolean).join("\n");
const staff = (teams: Json[][], people: Json[][]) => [values("teams", teams), values("staff", people)].filter(Boolean).join("\n");

const PEOPLE = [[1, "Ana", "Lisbon"], [2, "Ben", "Leeds"], [3, "Chen", "Lisbon"]];
const start = { sql: "-- Write your query here\nSELECT 1;\n" };

export const SQL: Problem[] = [
  {
    slug: "sql-big-orders",
    title: "Big orders",
    category: "SQL",
    difficulty: "Easy",
    statement:
      "List every order of `100` or more. Return the customer name, the day and the total.\n\nPut the largest total first. For equal totals, put the earlier day first.",
    functionName: "query",
    starters: start,
    setup: SHOP,
    tests: [
      test("a few orders", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, 2, "2026-01-04", 250], [3, 1, "2026-01-05", 100]])],
        [["Ben", "2026-01-04", 250], ["Ana", "2026-01-05", 100]]),
      test("equal totals", [shop(PEOPLE, [[1, 3, "2026-02-09", 120], [2, 1, "2026-02-01", 120]])],
        [["Ana", "2026-02-01", 120], ["Chen", "2026-02-09", 120]]),
      test("none are big enough", [shop(PEOPLE, [[1, 1, "2026-01-03", 99]])], []),
    ],
  },
  {
    slug: "sql-no-orders",
    title: "Customers without orders",
    category: "SQL",
    difficulty: "Easy",
    statement:
      "Return the names of customers who have never ordered, in alphabetical order.\n\nSome orders came from guests, so their `customer_id` is `NULL`. Make sure they do not break your query.",
    functionName: "query",
    starters: start,
    setup: SHOP,
    tests: [
      test("one customer never ordered", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, 3, "2026-01-04", 20]])], [["Ben"]]),
      test("with a guest order", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, null, "2026-01-04", 20]])], [["Ben"], ["Chen"]]),
      test("everyone ordered", [shop([[1, "Ana", "Lisbon"]], [[1, 1, "2026-01-03", 40]])], []),
    ],
  },
  {
    slug: "sql-city-sales",
    title: "Sales by city",
    category: "SQL",
    difficulty: "Medium",
    statement:
      "For every city, return the city, the number of orders and the sum of their totals. Cities whose customers have not ordered must show `0` for both.\n\nPut the highest sum first. For equal sums, use alphabetical order.",
    functionName: "query",
    starters: start,
    setup: SHOP,
    tests: [
      test("two cities", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, 3, "2026-01-04", 20], [3, 2, "2026-01-04", 100]])], [["Leeds", 1, 100], ["Lisbon", 2, 60]]),
      test("a city without orders", [shop(PEOPLE, [[1, 1, "2026-01-03", 40]])], [["Lisbon", 1, 40], ["Leeds", 0, 0]]),
      test("no orders at all", [shop(PEOPLE, [])], [["Leeds", 0, 0], ["Lisbon", 0, 0]]),
    ],
  },
  {
    slug: "sql-loyal-customers",
    title: "Loyal customers",
    category: "SQL",
    difficulty: "Medium",
    statement:
      "Return the names of customers who ordered in at least `3` different months, with the number of months.\n\nDays look like `2026-01-31`. Put the highest number first, then use alphabetical order.",
    functionName: "query",
    starters: start,
    setup: SHOP,
    tests: [
      test("one loyal customer", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, 1, "2026-02-03", 40], [3, 1, "2026-03-03", 40], [4, 2, "2026-01-03", 40]])], [["Ana", 3]]),
      test("many orders in one month", [shop(PEOPLE, [[1, 2, "2026-01-01", 5], [2, 2, "2026-01-02", 5], [3, 2, "2026-01-03", 5]])], []),
      test("the same month in another year", [shop(PEOPLE, [[1, 3, "2024-01-01", 5], [2, 3, "2025-01-01", 5], [3, 3, "2026-01-01", 5]])], [["Chen", 3]]),
    ],
  },
  {
    slug: "sql-top-paid",
    title: "Highest paid in each team",
    category: "SQL",
    difficulty: "Medium",
    statement:
      "For each team, return the team name, the name of its highest paid person and their pay. If several people share the highest pay, return all of them.\n\nSort by team name, then by person. Leave out teams with no people.",
    functionName: "query",
    starters: start,
    setup: STAFF,
    tests: [
      test("two teams", [staff([[1, "Data"], [2, "App"]], [[1, "Ivy", 1, null, 90], [2, "Raj", 1, 1, 70], [3, "Kim", 2, null, 80]])], [["App", "Kim", 80], ["Data", "Ivy", 90]]),
      test("a shared first place", [staff([[1, "Data"]], [[1, "Zoe", 1, null, 90], [2, "Raj", 1, 1, 90], [3, "Kim", 1, 1, 10]])], [["Data", "Raj", 90], ["Data", "Zoe", 90]]),
      test("an empty team", [staff([[1, "Data"], [2, "Ops"]], [[1, "Ivy", 1, null, 90]])], [["Data", "Ivy", 90]]),
    ],
  },
  {
    slug: "sql-running-total",
    title: "Running total",
    category: "SQL",
    difficulty: "Medium",
    statement:
      "For each day with orders, return the day, the sum of that day and the running total of all days so far, oldest day first.\n\nSeveral orders can share a day. Try it with a window function.",
    functionName: "query",
    starters: start,
    setup: SHOP,
    tests: [
      test("three days", [shop(PEOPLE, [[1, 1, "2026-01-03", 40], [2, 2, "2026-01-01", 10], [3, 1, "2026-01-02", 5]])], [["2026-01-01", 10, 10], ["2026-01-02", 5, 15], ["2026-01-03", 40, 55]]),
      test("two orders on one day", [shop(PEOPLE, [[1, 1, "2026-01-01", 40], [2, 2, "2026-01-01", 10], [3, 2, "2026-01-09", 1]])], [["2026-01-01", 50, 50], ["2026-01-09", 1, 51]]),
      test("no orders", [shop(PEOPLE, [])], []),
    ],
  },
  {
    slug: "sql-org-chart",
    title: "Org chart",
    category: "SQL",
    difficulty: "Hard",
    statement:
      "Return everyone's name and level. People without a manager are on level `1`, the people they manage are on level `2`, and so on.\n\nSort by level, then by name. There can be any number of levels.",
    functionName: "query",
    starters: start,
    setup: STAFF,
    tests: [
      test("three levels", [staff([[1, "All"]], [[1, "Ivy", 1, null, 9], [2, "Raj", 1, 1, 8], [3, "Kim", 1, 2, 7], [4, "Bo", 1, 1, 7]])], [["Ivy", 1], ["Bo", 2], ["Raj", 2], ["Kim", 3]]),
      test("two people at the top", [staff([[1, "All"]], [[1, "Zoe", 1, null, 9], [2, "Ivy", 1, null, 9]])], [["Ivy", 1], ["Zoe", 1]]),
      test("five levels", [staff([[1, "All"]], [[5, "a", 1, null, 1], [4, "b", 1, 5, 1], [3, "c", 1, 4, 1], [2, "d", 1, 3, 1], [1, "e", 1, 2, 1]])], [["a", 1], ["b", 2], ["c", 3], ["d", 4], ["e", 5]]),
    ],
  },
];
