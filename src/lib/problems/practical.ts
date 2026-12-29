import { test, type Problem } from "./types.ts";

const both = (javascript: string, typescript: string): Problem["starters"] => ({ javascript, typescript });

export const PRACTICAL: Problem[] = [
  {
    slug: "parse-query",
    title: "Read a query string",
    category: "Practical JavaScript",
    difficulty: "Easy",
    statement:
      "Turn the part of a web address after `?` into an object, without using `URLSearchParams`.\n\nDecode `%20` and `+` as spaces. A name without `=` gets an empty string. A name that appears more than once gets a list.\n\nExample: `parseQuery(\"?tag=a&tag=b&page=2\")` returns `{ tag: [\"a\", \"b\"], page: \"2\" }`.",
    functionName: "parseQuery",
    starters: both(
      "function parseQuery(query) {\n  // Write your solution here\n}\n",
      "function parseQuery(query: string): Record<string, string | string[]> {\n  // Write your solution here\n}\n",
    ),
    tests: [
      test("two names", ["?page=2&sort=new"], { page: "2", sort: "new" }),
      test("repeated name", ["tag=a&tag=b&tag=c"], { tag: ["a", "b", "c"] }),
      test("spaces and symbols", ["?q=hello+big%20world%26more"], { q: "hello big world&more" }),
      test("no value", ["?debug&x="], { debug: "", x: "" }),
      test("value with an equals sign", ["?sum=1=1"], { sum: "1=1" }),
      test("empty", ["?"], {}),
    ],
  },
  {
    slug: "debounce",
    title: "Debounce",
    category: "Practical JavaScript",
    difficulty: "Medium",
    statement:
      "A search box should wait until the person stops typing.\n\n`debounce(fn, delay)` returns a new function. Calling it starts a timer of `delay` milliseconds, and calling it again restarts the timer. When the timer ends, `fn` runs once with the arguments of the last call.\n\nThe returned function also has a `cancel()` method that stops a waiting call.",
    functionName: "debounce",
    starters: both(
      "function debounce(fn, delay) {\n  // Write your solution here\n}\n",
      "function debounce<A extends unknown[]>(fn: (...args: A) => void, delay: number): ((...args: A) => void) & { cancel(): void } {\n  // Write your solution here\n}\n",
    ),
    drivers: {
      // Each step is [wait, value]. The value "cancel" cancels.
      javascript: "async (debounce, steps) => { const seen = []; const f = debounce((...a) => seen.push(a), 60); for (const [wait, ...a] of steps) { await new Promise((r) => setTimeout(r, wait)); if (a[0] === 'cancel') f.cancel(); else f(...a); } await new Promise((r) => setTimeout(r, 150)); return seen; }",
    },
    tests: [
      test("one call", [[[0, "a"]]], [["a"]]),
      test("quick calls run once, with the last value", [[[0, "a"], [5, "b"], [5, "c"]]], [["c"]]),
      test("a pause allows a second run", [[[0, "a"], [200, "b"]]], [["a"], ["b"]]),
      test("keeps every argument", [[[0, 1, 2, 3]]], [[1, 2, 3]]),
      test("cancel stops it", [[[0, "a"], [5, "cancel"]]], []),
    ],
  },
  {
    slug: "event-emitter",
    title: "Event emitter",
    category: "Practical JavaScript",
    difficulty: "Medium",
    statement:
      "Write a class that lets parts of an app listen to each other.\n\n`on(name, listener)` adds a listener and returns a function that removes it. `once(name, listener)` adds a listener that runs only the first time. `emit(name, ...values)` calls the listeners in the order they were added and returns how many it called.\n\nRemoving a listener while an event is being sent must not make another listener miss it.",
    functionName: "Emitter",
    starters: both(
      "class Emitter {\n  on(name, listener) {\n    // Write your solution here\n  }\n\n  once(name, listener) {}\n\n  emit(name, ...values) {}\n}\n",
      "type Listener = (...values: any[]) => void;\n\nclass Emitter {\n  on(name: string, listener: Listener): () => void {\n    // Write your solution here\n  }\n\n  once(name: string, listener: Listener): () => void {}\n\n  emit(name: string, ...values: unknown[]): number {}\n}\n",
    ),
    drivers: {
      javascript: "(Emitter, story) => { const e = new Emitter(), seen = [], hear = (n) => (...v) => { seen.push(n + ':' + v.join('+')); }; if (story === 'order') { e.on('x', hear('a')); e.on('x', hear('b')); e.on('y', hear('c')); seen.push(e.emit('x', 1, 2)); } if (story === 'remove') { const off = e.on('x', hear('a')); e.on('x', hear('b')); off(); off(); seen.push(e.emit('x', 1)); } if (story === 'once') { e.once('x', hear('a')); seen.push(e.emit('x', 1), e.emit('x', 2)); } if (story === 'nobody') seen.push(e.emit('constructor')); if (story === 'during') { const off = e.on('x', () => { seen.push('a'); off(); }); e.on('x', hear('b')); seen.push(e.emit('x', 1), e.emit('x', 2)); } return seen; }",
    },
    tests: [
      test("calls listeners in order", ["order"], ["a:1+2", "b:1+2", 2]),
      test("removes only its own listener", ["remove"], ["b:1", 1]),
      test("once runs one time", ["once"], ["a:1", 1, 0]),
      test("nobody is listening", ["nobody"], [0]),
      test("removing during an event", ["during"], ["a", "b:1", "b:2", 2, 1]),
    ],
  },
  {
    slug: "deep-copy",
    title: "Deep copy",
    category: "Practical JavaScript",
    difficulty: "Medium",
    statement:
      "Return a copy of `value` that shares nothing with the original. Handle objects, arrays, dates and plain values, and objects that contain themselves.\n\nDo not use `structuredClone` or JSON. The tests change the copy and check that the original stays the same.",
    functionName: "deepCopy",
    starters: both(
      "function deepCopy(value) {\n  // Write your solution here\n}\n",
      "function deepCopy<T>(value: T): T {\n  // Write your solution here\n}\n",
    ),
    drivers: {
      javascript: "(deepCopy, story, value) => { if (story === 'plain') return deepCopy(value); if (story === 'separate') { const o = { list: [{ n: 1 }] }, c = deepCopy(o); c.list[0].n = 2; c.list.push(3); return [o, c]; } if (story === 'date') { const d = new Date(0), c = deepCopy({ d }).d; return [c instanceof Date, c !== d, c.getTime()]; } if (story === 'undefined') { const c = deepCopy({ a: undefined }); return ['a' in c, c.a === undefined]; } const o = { name: 'loop' }; o.self = o; const c = deepCopy(o); return [c !== o, c.self === c, c.name]; }",
    },
    tests: [
      test("plain values", ["plain", { a: [1, "two", null, true] }], { a: [1, "two", null, true] }),
      test("nothing is shared", ["separate"], [{ list: [{ n: 1 }] }, { list: [{ n: 2 }, 3] }]),
      test("dates stay dates", ["date"], [true, true, 0]),
      test("keeps undefined", ["undefined"], [true, true]),
      test("an object that contains itself", ["loop"], [true, true, "loop"]),
    ],
  },
  {
    slug: "retry",
    title: "Try again later",
    category: "Practical JavaScript",
    difficulty: "Medium",
    statement:
      "Network requests sometimes fail for a moment.\n\n`retry(task, times, delay)` calls the async function `task`. If it fails, wait `delay` milliseconds and call it again, doubling the wait each time. After `times` calls, give up and throw the last error.\n\nReturn the first successful result.",
    functionName: "retry",
    starters: both(
      "async function retry(task, times, delay) {\n  // Write your solution here\n}\n",
      "async function retry<T>(task: () => Promise<T>, times: number, delay: number): Promise<T> {\n  // Write your solution here\n}\n",
    ),
    drivers: {
      javascript: "async (retry, failures, times) => { let calls = 0; const at = []; const task = async () => { at.push(performance.now()); if (++calls <= failures) throw new Error('fail ' + calls); return 'ok'; }; let result; try { result = await retry(task, times, 40); } catch (e) { result = e.message; } const waits = at.slice(1).map((t, i) => t - at[i]); return [result, calls, waits.every((w, i) => w >= 40 * 2 ** i - 5 && w < 40 * 2 ** i + 400)]; }",
    },
    tests: [
      test("works the first time", [0, 3], ["ok", 1, true]),
      test("works the third time", [2, 5], ["ok", 3, true]),
      test("gives up", [9, 3], ["fail 3", 3, true]),
      test("only one try", [1, 1], ["fail 1", 1, true]),
    ],
  },
  {
    slug: "task-pool",
    title: "Limited task pool",
    category: "Practical JavaScript",
    difficulty: "Hard",
    statement:
      "You have many files to upload but want only a few uploads at once.\n\n`runPool(tasks, limit)` gets a list of async functions. Run them all with at most `limit` running at any moment, and start the next one as soon as one finishes. Return the results in the order of the list.\n\nIf a task fails, throw its error and do not start any more tasks.",
    functionName: "runPool",
    starters: both(
      "async function runPool(tasks, limit) {\n  // Write your solution here\n}\n",
      "async function runPool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {\n  // Write your solution here\n}\n",
    ),
    drivers: {
      javascript: "async (runPool, times, limit, bad) => { let now = 0, most = 0, started = 0; const tasks = times.map((ms, i) => async () => { started++; most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, ms)); now--; if (i === bad) throw new Error('task ' + i); return i; }); try { const results = await runPool(tasks, limit); return { results, most }; } catch (e) { await new Promise((r) => setTimeout(r, 200)); return { error: e.message, started }; } }",
    },
    tests: [
      test("keeps the order", [[60, 10, 30], 3], { results: [0, 1, 2], most: 3 }),
      test("never more than the limit", [[20, 20, 20, 20, 20], 2], { results: [0, 1, 2, 3, 4], most: 2 }),
      test("one at a time", [[10, 10], 1], { results: [0, 1], most: 1 }),
      test("nothing to do", [[], 4], { results: [], most: 0 }),
      test("stops after a failure", [[20, 60, 20, 20, 20], 2, 0], { error: "task 0", started: 2 }),
    ],
  },
];
