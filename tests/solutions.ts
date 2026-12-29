import type { Language } from "../src/lib/problems/index.ts";

/**
 * A working answer for every problem, to prove that each one can be solved.
 * Never import this from src: it must not reach the browser.
 * JavaScript answers are also valid TypeScript.
 */
export const SOLUTIONS: Record<string, Partial<Record<Language, string>>> = {
  "two-sum": {
    javascript: `function twoSum(nums, target) { const seen = new Map(); for (let i = 0; i < nums.length; i++) { if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i]; seen.set(nums[i], i); } }`,
    python: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen: return [seen[target - n], i]
        seen[n] = i`,
  },
  "balanced-brackets": {
    javascript: `function isBalanced(text) { const open = { ")": "(", "]": "[", "}": "{" }, stack = []; for (const c of text) { if (!open[c]) stack.push(c); else if (stack.pop() !== open[c]) return false; } return stack.length === 0; }`,
    python: `def is_balanced(text):
    pairs, stack = {")": "(", "]": "[", "}": "{"}, []
    for c in text:
        if c not in pairs: stack.append(c)
        elif not stack or stack.pop() != pairs[c]: return False
    return not stack`,
  },
  "longest-unique-run": {
    javascript: `function longestUnique(text) { const last = new Map(); let start = 0, best = 0; for (let i = 0; i < text.length; i++) { if (last.has(text[i])) start = Math.max(start, last.get(text[i]) + 1); last.set(text[i], i); best = Math.max(best, i - start + 1); } return best; }`,
    python: `def longest_unique(text):
    last, start, best = {}, 0, 0
    for i, c in enumerate(text):
        start = max(start, last.get(c, -1) + 1)
        last[c] = i
        best = max(best, i - start + 1)
    return best`,
  },
  "merge-intervals": {
    javascript: `function mergeIntervals(intervals) { const out = []; for (const [s, e] of intervals.sort((a, b) => a[0] - b[0])) { const last = out.at(-1); if (last && s <= last[1]) last[1] = Math.max(last[1], e); else out.push([s, e]); } return out; }`,
    python: `def merge_intervals(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
        else: out.append([s, e])
    return out`,
  },
  "trapped-rain": {
    javascript: `function trapRain(h) { let l = 0, r = h.length - 1, a = 0, b = 0, sum = 0; while (l < r) { a = Math.max(a, h[l]); b = Math.max(b, h[r]); if (a < b) sum += a - h[l++]; else sum += b - h[r--]; } return sum; }`,
    python: `def trap_rain(h):
    total = 0
    for i in range(len(h)):
        total += min(max(h[:i + 1]), max(h[i:])) - h[i]
    return total`,
  },
  "clean-palindrome": {
    javascript: `function isPalindrome(text) { const s = text.toLowerCase().replace(/[^a-z0-9]/g, ""); return s === [...s].reverse().join(""); }`,
    python: `def is_palindrome(text):
    s = [c for c in text.lower() if c.isascii() and c.isalnum()]
    return s == s[::-1]`,
  },
  "best-trade": {
    javascript: `function bestTrade(prices) { let low = Infinity, best = 0; for (const p of prices) { low = Math.min(low, p); best = Math.max(best, p - low); } return best; }`,
    python: `def best_trade(prices):
    low, best = float("inf"), 0
    for p in prices:
        low = min(low, p)
        best = max(best, p - low)
    return best`,
  },
  "group-anagrams": {
    javascript: `function groupAnagrams(words) { const groups = new Map(); for (const w of words) { const k = [...w].sort().join(""); groups.set(k, [...(groups.get(k) ?? []), w]); } return [...groups.values()]; }`,
    python: `def group_anagrams(words):
    groups = {}
    for w in words: groups.setdefault("".join(sorted(w)), []).append(w)
    return list(groups.values())`,
  },
  "product-of-others": {
    javascript: `function productOfOthers(nums) { const out = []; let p = 1; for (let i = 0; i < nums.length; i++) { out[i] = p; p *= nums[i]; } p = 1; for (let i = nums.length - 1; i >= 0; i--) { out[i] *= p; p *= nums[i]; } return out; }`,
    python: `def product_of_others(nums):
    out, p = [], 1
    for n in nums:
        out.append(p)
        p *= n
    p = 1
    for i in reversed(range(len(nums))):
        out[i] *= p
        p *= nums[i]
    return out`,
  },
  "count-islands": {
    javascript: `function countIslands(grid) { let n = 0; const sink = (r, c) => { if (!grid[r]?.[c]) return; grid[r][c] = 0; sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1); }; grid.forEach((row, r) => row.forEach((v, c) => { if (grid[r][c]) { n++; sink(r, c); } })); return n; }`,
    python: `def count_islands(grid):
    land = {(r, c) for r, row in enumerate(grid) for c, v in enumerate(row) if v}
    n = 0
    while land:
        n += 1
        stack = [land.pop()]
        while stack:
            r, c = stack.pop()
            for p in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if p in land:
                    land.remove(p)
                    stack.append(p)
    return n`,
  },
  "fewest-coins": {
    javascript: `function fewestCoins(coins, amount) { const best = [0]; for (let a = 1; a <= amount; a++) best[a] = Math.min(...coins.map((c) => (c <= a ? best[a - c] + 1 : Infinity))); return best[amount] === Infinity ? -1 : best[amount]; }`,
    python: `def fewest_coins(coins, amount):
    best = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        best[a] = min([best[a - c] + 1 for c in coins if c <= a], default=float("inf"))
    return -1 if best[amount] == float("inf") else best[amount]`,
  },
  "course-plan": {
    javascript: `function canFinish(count, rules) { const need = Array(count).fill(0), next = Array.from({ length: count }, () => []); for (const [a, b] of rules) { need[a]++; next[b].push(a); } const free = []; need.forEach((n, i) => { if (!n) free.push(i); }); for (const c of free) for (const a of next[c]) if (!--need[a]) free.push(a); return free.length === count; }`,
    python: `def can_finish(count, rules):
    done = set()
    for _ in range(count):
        done |= {c for c in range(count) if all(b in done for a, b in rules if a == c)}
    return len(done) == count`,
  },
  "top-words": {
    javascript: `function topWords(words, k) { const n = new Map(); for (const w of words) n.set(w, (n.get(w) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, k).map(([w]) => w); }`,
    python: `from collections import Counter

def top_words(words, k):
    n = Counter(words)
    return sorted(n, key=lambda w: (-n[w], w))[:k]`,
  },
  "recent-cache": {
    javascript: `class RecentCache { constructor(capacity) { this.capacity = capacity; this.items = new Map(); } get(key) { if (!this.items.has(key)) return -1; const v = this.items.get(key); this.items.delete(key); this.items.set(key, v); return v; } put(key, value) { this.items.delete(key); this.items.set(key, value); if (this.items.size > this.capacity) this.items.delete(this.items.keys().next().value); } }`,
    typescript: `class RecentCache { private items = new Map<number, number>(); constructor(private capacity: number) {} get(key: number): number { if (!this.items.has(key)) return -1; const v = this.items.get(key)!; this.items.delete(key); this.items.set(key, v); return v; } put(key: number, value: number): void { this.items.delete(key); this.items.set(key, value); if (this.items.size > this.capacity) this.items.delete(this.items.keys().next().value!); } }`,
    python: `from collections import OrderedDict

class RecentCache:
    def __init__(self, capacity):
        self.capacity, self.items = capacity, OrderedDict()

    def get(self, key):
        if key not in self.items: return -1
        self.items.move_to_end(key)
        return self.items[key]

    def put(self, key, value):
        self.items[key] = value
        self.items.move_to_end(key)
        if len(self.items) > self.capacity: self.items.popitem(last=False)`,
  },
  "edit-distance": {
    javascript: `function editDistance(source, target) { let row = [...target, 0].map((_, i) => i); for (let i = 1; i <= source.length; i++) { const next = [i]; for (let j = 1; j <= target.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (source[i - 1] === target[j - 1] ? 0 : 1)); row = next; } return row[target.length]; }`,
    python: `def edit_distance(source, target):
    row = list(range(len(target) + 1))
    for i, a in enumerate(source, 1):
        new = [i]
        for j, b in enumerate(target, 1):
            new.append(min(row[j] + 1, new[j - 1] + 1, row[j - 1] + (a != b)))
        row = new
    return row[-1]`,
  },
  "fix-pagination": {
    javascript: `function getPage(items, page, size) { const start = (page - 1) * size; return { items: items.slice(start, start + size), pages: Math.ceil(items.length / size) }; }`,
    python: `def get_page(items, page, size):
    start = (page - 1) * size
    return {"items": items[start:start + size], "pages": -(-len(items) // size)}`,
  },
  "fix-search": {
    javascript: `function findIndex(sorted, target) { let low = 0, high = sorted.length - 1; while (low <= high) { const m = Math.floor((low + high) / 2); if (sorted[m] === target) return m; if (sorted[m] < target) low = m + 1; else high = m - 1; } return -1; }`,
    python: `def find_index(sorted, target):
    low, high = 0, len(sorted) - 1
    while low <= high:
        m = (low + high) // 2
        if sorted[m] == target: return m
        if sorted[m] < target: low = m + 1
        else: high = m - 1
    return -1`,
  },
  "fix-seating": {
    javascript: `function bookSeats(rows, columns, bookings) { const grid = Array.from({ length: rows }, () => Array(columns).fill(0)); for (const [r, c] of bookings) if (r < rows && c < columns) grid[r][c] = 1; return grid; }`,
    python: `def book_seats(rows, columns, bookings):
    grid = [[0] * columns for _ in range(rows)]
    for r, c in bookings:
        if r < rows and c < columns: grid[r][c] = 1
    return grid`,
  },
  "fix-cart": {
    javascript: `function cartTotal(items, percentOff) { let sum = 0; for (const [, price, quantity, inStock] of items) if (inStock) sum += price * quantity; return Math.floor((sum * (100 - percentOff) + 50) / 100); }`,
    python: `def cart_total(items, percent_off):
    total = sum(price * quantity for _, price, quantity, in_stock in items if in_stock)
    return (total * (100 - percent_off) + 50) // 100`,
  },
  "fix-memory": {
    javascript: `function countWays(steps, jumps, memory = new Map()) { if (steps === 0) return 1; if (steps < 0) return 0; if (memory.has(steps)) return memory.get(steps); let ways = 0; for (const j of jumps) ways += countWays(steps - j, jumps, memory); memory.set(steps, ways); return ways; }`,
    python: `def count_ways(steps, jumps, memory=None):
    memory = {} if memory is None else memory
    if steps == 0: return 1
    if steps < 0: return 0
    if steps not in memory: memory[steps] = sum(count_ways(steps - j, jumps, memory) for j in jumps)
    return memory[steps]`,
  },
  "parse-query": {
    javascript: `function parseQuery(query) { const out = {}; const read = (s) => decodeURIComponent(s.replace(/\\+/g, " ")); for (const part of query.replace(/^\\?/, "").split("&")) { if (!part) continue; const at = part.indexOf("="); const name = read(at < 0 ? part : part.slice(0, at)), value = at < 0 ? "" : read(part.slice(at + 1)); out[name] = name in out ? [].concat(out[name], value) : value; } return out; }`,
  },
  debounce: {
    javascript: `function debounce(fn, delay) { let timer; const f = (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); }; f.cancel = () => clearTimeout(timer); return f; }`,
  },
  "event-emitter": {
    javascript: `class Emitter { all = new Map(); on(name, listener) { const item = { listener }; this.all.set(name, [...(this.all.get(name) ?? []), item]); return () => { this.all.set(name, this.all.get(name).filter((i) => i !== item)); }; } once(name, listener) { const off = this.on(name, (...v) => { off(); listener(...v); }); return off; } emit(name, ...values) { const list = this.all.get(name) ?? []; for (const i of list) i.listener(...values); return list.length; } }`,
  },
  "deep-copy": {
    javascript: `function deepCopy(value, seen = new Map()) { if (typeof value !== "object" || value === null) return value; if (value instanceof Date) return new Date(value); if (seen.has(value)) return seen.get(value); const out = Array.isArray(value) ? [] : {}; seen.set(value, out); for (const k of Object.keys(value)) out[k] = deepCopy(value[k], seen); return out; }`,
  },
  retry: {
    javascript: `async function retry(task, times, delay) { for (let i = 1; ; i++) { try { return await task(); } catch (e) { if (i >= times) throw e; await new Promise((r) => setTimeout(r, delay * 2 ** (i - 1))); } } }`,
  },
  "task-pool": {
    javascript: `async function runPool(tasks, limit) { const out = []; let next = 0, broken = false; const work = async () => { while (next < tasks.length && !broken) { const i = next++; try { out[i] = await tasks[i](); } catch (e) { broken = true; throw e; } } }; await Promise.all(Array.from({ length: limit }, work)); return out; }`,
  },
  "sql-big-orders": { sql: `SELECT c.name, o.day, o.total FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total >= 100 ORDER BY o.total DESC, o.day` },
  "sql-no-orders": { sql: `SELECT name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id) ORDER BY name` },
  "sql-city-sales": { sql: `SELECT c.city, COUNT(o.id), COALESCE(SUM(o.total), 0) AS s FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.city ORDER BY s DESC, c.city` },
  "sql-loyal-customers": { sql: `SELECT c.name, COUNT(DISTINCT substr(o.day, 1, 7)) AS months FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id HAVING months >= 3 ORDER BY months DESC, c.name` },
  "sql-top-paid": { sql: `SELECT t.name, s.name, s.pay FROM staff s JOIN teams t ON t.id = s.team_id WHERE s.pay = (SELECT MAX(pay) FROM staff x WHERE x.team_id = s.team_id) ORDER BY t.name, s.name` },
  "sql-running-total": { sql: `SELECT day, SUM(total), SUM(SUM(total)) OVER (ORDER BY day) FROM orders GROUP BY day ORDER BY day` },
  "sql-org-chart": { sql: `WITH RECURSIVE tree(id, name, level) AS (SELECT id, name, 1 FROM staff WHERE manager_id IS NULL UNION ALL SELECT s.id, s.name, t.level + 1 FROM staff s JOIN tree t ON s.manager_id = t.id) SELECT name, level FROM tree ORDER BY level, name` },
  "ui-counter": {
    html: `<p>Count: <strong id="count"></strong></p><button id="remove">Remove</button><button id="add">Add</button>
<script>
  let n = 0; const by = (id) => document.getElementById(id);
  const show = () => { by("count").textContent = n; by("remove").disabled = n === 0; by("add").disabled = n === 5; };
  by("add").onclick = () => { n++; show(); }; by("remove").onclick = () => { n--; show(); }; show();
</script>`,
  },
  "ui-todo": {
    html: `<form id="form"><label>New task <input id="task"></label><button>Add</button></form><ul id="list"></ul><p><span id="left">0</span> left</p>
<script>
  const list = document.querySelector("#list"), task = document.querySelector("#task");
  const count = () => { document.querySelector("#left").textContent = list.children.length; };
  document.querySelector("#form").addEventListener("submit", (e) => {
    e.preventDefault(); const text = task.value.trim(); if (!text) return;
    const li = document.createElement("li"), b = document.createElement("button"); b.textContent = "Delete"; b.onclick = () => { li.remove(); count(); };
    li.append(text, b); list.append(li); task.value = ""; count();
  });
</script>`,
  },
  "ui-tabs": {
    html: `<div role="tablist" aria-label="Account"><button role="tab" id="t1">Profile</button><button role="tab" id="t2">Billing</button><button role="tab" id="t3">Security</button></div>
<section role="tabpanel" id="p1">1</section><section role="tabpanel" id="p2">2</section><section role="tabpanel" id="p3">3</section>
<script>
  const tabs = [...document.querySelectorAll("[role=tab]")], panels = [...document.querySelectorAll("[role=tabpanel]")];
  const choose = (n) => tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === n)); t.tabIndex = i === n ? 0 : -1; panels[i].hidden = i !== n; });
  tabs.forEach((t, i) => { t.onclick = () => choose(i); t.onkeydown = (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!by) return; const n = (i + by + tabs.length) % tabs.length; choose(n); tabs[n].focus(); }; });
  choose(0);
</script>`,
  },
  "ui-sign-up": {
    html: `<form id="form" novalidate><input id="email"><div id="email-error"></div><input id="password" type="password"><div id="password-error"></div><button>Go</button></form><p id="done"></p>
<script>
  const by = (id) => document.getElementById(id);
  const rules = { email: (v) => (/^[^@]+@[^@]+$/.test(v) ? "" : "Enter an email like name@example.com."), password: (v) => (v.length >= 8 ? "" : "Use at least 8 characters.") };
  const mark = (id, message) => { by(id + "-error").textContent = message; if (message) by(id).setAttribute("aria-invalid", "true"); else by(id).removeAttribute("aria-invalid"); return message; };
  for (const id in rules) by(id).oninput = () => { if (!rules[id](by(id).value)) mark(id, ""); };
  by("form").onsubmit = (e) => { e.preventDefault(); const bad = Object.keys(rules).filter((id) => mark(id, rules[id](by(id).value))); if (bad.length) by(bad[0]).focus(); else by("done").textContent = "Welcome!"; };
</script>`,
  },
  "ui-card-grid": {
    html: `<style>* { box-sizing: border-box; } body { margin: 0; padding: 16px; } .card { border: 1px solid; padding: 12px; overflow-wrap: anywhere; } .cards { display: grid; gap: 16px; } @media (min-width: 500px) { .cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }</style>
<div class="cards"><article class="card"><h2>Fast</h2><p>Opens at once.</p></article><article class="card"><h2>Calm</h2><p>No pop-ups, no noise, and nothing that moves unless you ask for it.</p></article><article class="card"><h2>Clear</h2><p>Donaudampfschifffahrtsgesellschaftskapitaen</p></article><article class="card"><h2>Open</h2><p>Read the code.</p></article></div>`,
  },
};
