// The mockups. One set of markup per screen; mock.css adapts it to laptop and phone widths.
// Interface wording is the app's own. Names, messages and dates are samples.
import { icon } from "./icons.mjs";
import { mark } from "./logo.mjs";
import { syntax } from "./tokens.mjs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const brandMark = (dark, size = 24) => `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 16 16" aria-hidden="true">${mark(dark ? "#FAF6EC" : "#3A3732", dark ? "#E3BBA8" : "#C79C88")}</svg>`;
export const lockup = (dark, h = 26) => `<span class="lockup">${brandMark(dark, h)}<svg height="${h}" viewBox="19.6 0 44.500 16" role="img" aria-label="Pairlane"><use href="#word"/></svg></span>`;

// ---- Code ----
const RULES = [
  ["comment", /^\/\/.*/], ["string", /^"[^"]*"/], ["number", /^\b(\d+|true|false|undefined|null)\b/],
  ["keyword", /^\b(function|const|let|for|of|in|if|else|return|new)\b/], ["type", /^\b[A-Z]\w*/],
  ["function", /^\w+(?=\()/], ["property", /^(?<=\.)\w+/], ["operator", /^[=!<>+\-*/?:&|]+/], ["text", /^\w+/], ["text", /^\s+|^./],
];
/** ⟦me⟧ and ⟦sam⟧ in the source mark the two cursors. */
export function highlight(line) {
  let out = "", i = 0;
  while (i < line.length) {
    const cur = line.slice(i).match(/^⟦(\w+)⟧/);
    if (cur) {
      out += cur[1] === "me" ? `<span class="caret"></span>` : `<span class="caret peer"><b>${cur[1][0].toUpperCase() + cur[1].slice(1)}</b></span>`;
      i += cur[0].length;
      continue;
    }
    for (const [name, re] of RULES) {
      const m = name === "property" ? (line[i - 1] === "." && line.slice(i).match(/^\w+(?!\w*\()/)) : line.slice(i).match(re);
      if (!m || (name === "keyword" && line[i - 1] === ".")) continue;
      out += name === "text" ? esc(m[0]) : `<span style="color:${syntax[name][0]}">${esc(m[0])}</span>`;
      i += m[0].length;
      break;
    }
  }
  return out;
}
export const code = (src, { active, label = "Code editor" } = {}) =>
  `<div class="code" role="img" aria-label="${label}">${src.split("\n").map((l, i) => `<div class="ln${i + 1 === active ? " on" : ""}"><i>${i + 1}</i><span>${highlight(l) || " "}</span></div>`).join("")}</div>`;

export const TWO_SUM = `function twoSum(nums, target) {
  const seen = new Map();
  nums.forEach((n, i) => seen.set(n, i));

  for (let i = 0; i < nums.length; i++) {⟦sam⟧
    const j = seen.get(target - nums[i]);
    if (j !== undefined) return [i, j];⟦me⟧
  }
}
`;
const BRACKETS = `function isBalanced(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const open = [];

  for (const char of text) {
    if (!(char in pairs)) open.push(char);
    else if (open.pop() !== pairs[char]) return false;
  }
  return open.length === 0;⟦me⟧
}
`;

// ---- Shared pieces ----
export const btn = (label, { kind = "", ic, only, cls = "", attrs = "" } = {}) =>
  `<button type="button" class="btn ${kind} ${only ? "square" : ""} ${cls}" ${only ? `aria-label="${label}"` : ""} ${attrs}>${ic ? icon(ic, 18) : ""}${only ? "" : `<span>${label}</span>`}</button>`;
const LEVEL = { Easy: 1, Medium: 2, Hard: 3 };
export const level = (d) => `<span class="level">${icon(`level-${LEVEL[d]}`, 18)}${d}</span>`;
export const notice = (kind, ic, text, attrs = "") => `<p class="notice ${kind}" ${attrs}>${icon(ic, 18)}<span>${text}</span></p>`;

const PROBLEM = {
  two: `<h2>Two sum</h2>${level("Easy")}
    <p>Given an array <code>nums</code> and a number <code>target</code>, return the indexes of the two numbers that add up to <code>target</code>, smaller index first.</p>
    <p>Exactly one pair works, and you cannot use the same element twice.</p>
    <p>Example: <code>twoSum([2, 7, 11, 15], 9)</code> returns <code>[0, 1]</code>.</p>`,
  brackets: `<h2>Balanced brackets</h2>${level("Easy")}
    <p>Return <code>true</code> if every bracket in <code>text</code> is closed by the same type in the correct order.</p>
    <p>The text contains only <code>(</code>, <code>)</code>, <code>[</code>, <code>]</code>, <code>{</code> and <code>}</code>. An empty string is balanced.</p>
    <p>Example: <code>isBalanced("([])")</code> returns <code>true</code>, and <code>isBalanced("(]")</code> returns <code>false</code>.</p>`,
};

const T = (name, ms, state = "passed", extra = "") => ({ name, ms, state, extra });
// Both result sets were produced by running these programs in the live app.
export const RUN_FAIL = [
  T("first two numbers", "0.1"),
  T("pair in the middle", "0.0", "failed", `<dl><dt>Input</dt><dd>[3,2,4], 6</dd><dt>Expected</dt><dd>[1,2]</dd><dt>Got</dt><dd class="bad">[0, 0]</dd></dl>`),
  T("same value twice", "0.0"), T("negative numbers", "0.0"),
];
const RUN_PASS = [T("nested", "0.1"), T("wrong type", "0.0"), T("wrong order", "0.0"), T("never closed", "0.0"), T("empty", "0.1")];
const WORD = { passed: "Passed", failed: "Failed", "not-run": "Not run" };
export const row = (t) => `<li><div><span class="state ${t.state}">${icon(t.state, 18)}${WORD[t.state]}</span><span class="name">${t.name}</span>${t.ms ? `<span class="ms">${t.ms} ms</span>` : ""}</div>${t.extra}</li>`;
export const results = (tests, by) => {
  const ok = tests.filter((t) => t.state === "passed").length, all = ok === tests.length;
  return `<div class="results"><p class="sum"><span class="${all ? "ok" : "bad"}">${icon(all ? "passed" : "failed", 20)}${ok} of ${tests.length} tests passed</span>${by ? `<span class="mute"> · run by ${by}</span>` : ""}</p><ul>${tests.map(row).join("")}</ul></div>`;
};

const who = (id) => `<span class="who ${id}" aria-hidden="true">${id === "sam" ? "S" : "Y"}</span>`;
export const message = (id, time, text) => `<div class="msg">${who(id)}<div><p class="by"><b>${id === "sam" ? "Sam" : "You"}</b> ${time}</p><p>${text}</p></div></div>`;
const CHAT = [
  message("you", "10:04", "Hi Sam. Take a minute to read the problem first."),
  message("sam", "10:06", "Thanks! I'll store every index in a map."),
  message("you", "10:11", "What does the second test tell you?"),
  message("sam", "10:12", "It pairs the 3 with itself. I'll skip that case."),
].join("");
export const composer = (value = "", { off, focus } = {}) => `<form class="composer" onsubmit="return false"><input class="field ${focus ? "is-focus" : ""}" aria-label="Message" placeholder="${off ? "The interview has ended" : "Message"}" value="${value}" ${off ? "disabled" : ""}>${btn("Send", { ic: "send", attrs: value ? "" : "disabled" })}</form>`;
const chat = `<div class="chat"><h2 class="cap">Chat</h2><div class="log">${CHAT}</div><p class="typing">Sam is typing…</p>${composer()}</div>`;

const notes = `<div class="notes"><label for="notes-ID">Private notes</label><p class="mute small">${icon("notes", 16)}Only you can read these. The candidate cannot.</p>
  <textarea id="notes-ID" class="field">Read the problem out loud before typing.

Chose a map right away, explained why it beats two loops.

Bug: matches an element with itself. Found it from the second test without a hint.</textarea><p class="mute small saved">${icon("saved", 16)}Saved</p></div>`;

// ---- Video ----
// Drawn stand-ins for camera pictures: no real person is shown.
const portrait = (v) => {
  const [wall, light, shirt, skin, hair] = v === "sam" ? ["#7A675C", "#C3A392", "#E6D8C8", "#C79C88", "#2B2724"] : ["#54483F", "#8F7769", "#A9C7D8", "#D9B49F", "#5B3F33"];
  return `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="${wall}"/><path d="M0 0h52L18 90H0Z" fill="${light}" opacity=".55"/><rect x="118" y="14" width="30" height="22" rx="2" fill="${light}" opacity=".5"/>
    <path d="M36 90c2-18 18-25 44-25s42 7 44 25Z" fill="${shirt}"/><path d="M71 52h18v14c0 6-18 6-18 0Z" fill="${skin}"/><path d="M71 57c5 5 13 5 18 0v5c-5 4-13 4-18 0Z" fill="#1C1917" opacity=".18"/><ellipse cx="80" cy="40" rx="15.500" ry="18.500" fill="${skin}"/>
    ${v === "sam" ? `<path d="M63.500 40c-2-17 7-24 17-24s18 7 16 24c-2-8-5-12-9-13-7 2-16 1-19-1-3 3-4 8-5 14Z" fill="${hair}"/>` : `<path d="M61 56c-4-24 2-41 19-41s23 17 19 41c-3-4-5-10-5-19-4-2-8-6-10-10-3 6-10 10-18 11 0 8-2 14-5 18Z" fill="${hair}"/>`}</svg>`;
};
export function tile(state = "connected", { style = "" } = {}) {
  if (state === "failed")
    return `<section class="tile" role="alert" aria-label="Video call" style="${style}"><div class="failed"><p class="head">${icon("no-direct", 22)}No direct connection</p>
      <p class="mute">One of the two networks blocks direct calls. Chat and code still work. Another network, such as home Wi-Fi, may help.</p><div class="row">${btn("Try again")}${btn("Close", { kind: "quiet" })}</div></div></section>`;
  const text = { starting: "Starting camera…", waiting: "Waiting for the other person to join the call", connecting: "Connecting…", reconnecting: "Connection lost. Reconnecting…", "camera-off": "Sam’s camera is off" }[state];
  const spin = ["starting", "connecting", "reconnecting"].includes(state), live = !text;
  return `<section class="tile" aria-label="Video call" style="${style}"><div class="pic">${live ? portrait("sam") : `<p class="say">${icon(spin ? "busy" : state === "waiting" ? "person" : "camera-off", 22)}${text}</p>`}
      ${live ? `<span class="tag">${state === "muted" ? `${icon("mic-off", 14)}Sam is muted` : "Sam"}</span>` : ""}${state === "sound" ? btn("Turn on sound", { kind: "primary", ic: "sound", cls: "mid" }) : ""}
      ${state === "starting" ? "" : `<span class="self">${portrait("you")}</span>`}</div>
    <div class="bar">${btn("Mute microphone", { ic: "mic", only: 1 })}${btn("Turn camera off", { ic: "camera", only: 1 })}${btn("Move", { ic: "move", kind: "quiet", cls: "grip", attrs: `aria-label="Move the video. Use the arrow keys."` })}${btn("Leave", { ic: "leave-call", kind: "danger", cls: "leave", attrs: `aria-label="Leave call"` })}</div></section>`;
}

const TABS = [["problem", "Problem"], ["code", "Code"], ["results", "Results"], ["chat", "Chat"], ["notes", "Notes"]];
export const tabbar = (on, names = TABS.map((t) => t[0]), unread = 0) =>
  `<nav class="tabbar" aria-label="Panels">${TABS.filter(([k]) => names.includes(k)).map(([k, l]) => `<button type="button" ${k === on ? 'aria-current="page"' : ""}>${icon(k, 20)}<span>${l}</span>${k === "chat" && unread ? `<em aria-label="${unread} unread">${unread}</em>` : ""}</button>`).join("")}</nav>`;
export const sideTabs = (on) => `<div class="tabs">${["problem", "notes"].map((k) => `<button type="button" aria-pressed="${k === on}">${k === "problem" ? "Problem" : "Notes"}</button>`).join("")}</div>`;

let uid = 0;
/** `side` is the left column on a laptop, `tab` the one open panel on a phone. */
function room({ side = "problem", tab = "code", call = "connected", unread = 0 }) {
  return `<div class="screen-in dark room" data-tab="${tab}">
    <header class="top">${brandMark(true, 24)}<div class="title"><p>Frontend screen</p><p class="presence"><span class="dot"></span>Sam is online</p></div>
      <span class="save">${icon("saved", 16)}Saved</span>${btn("Room", { ic: "room" })}${btn(`Run<span class="wide"> tests</span>`, { kind: "primary", ic: "run" })}</header>
    <main class="panes">
      <section class="pane side" aria-label="Problem and notes">${sideTabs(side)}<div class="problem" ${side === "notes" ? "data-off" : ""}>${PROBLEM.two}</div><div class="notes-wrap" ${side === "problem" ? "data-off" : ""}>${notes.replaceAll("ID", ++uid)}</div></section>
      <section class="pane editor" aria-label="Code">${code(TWO_SUM, { active: 7 })}</section>
      <section class="pane chat-wrap" aria-label="Chat">${chat}</section>
      <section class="pane out" aria-label="Test results">${results(RUN_FAIL, "Sam")}</section>
    </main>${tabbar(tab, undefined, unread)}${tile(call)}</div>`;
}

function practice({ tab = "code" }) {
  return `<div class="screen-in dark room solo" data-tab="${tab}">
    <header class="top"><a href="#" class="back">${icon("back", 18)}All problems</a><span class="grow"></span>${btn(`Reset<span class="wide"> code</span>`, { ic: "reset" })}${btn(`Run<span class="wide"> tests</span>`, { kind: "primary", ic: "run" })}</header>
    <main class="panes"><section class="pane side" aria-label="Problem"><div class="problem">${PROBLEM.brackets}</div></section>
      <section class="pane editor" aria-label="Code">${code(BRACKETS, { active: 9 })}</section>
      <section class="pane out" aria-label="Test results">${results(RUN_PASS)}</section></main>${tabbar(tab, ["problem", "code", "results"])}</div>`;
}

const home = () => `<div class="screen-in light home"><div class="art" aria-hidden="true"></div>
  <header class="site">${lockup(false)}${btn("Interviewer sign-in", { ic: "sign-in" })}</header>
  <main><div class="pitch"><h1>Live coding interviews in one browser tab</h1>
    <p class="lead">Talk, chat and edit the same code. Tests run in your own browser. Candidates join from a link, with no account.</p>
    <div class="row">${btn("Try it now", { kind: "primary big" })}${btn("Practice alone", { kind: "big" })}</div>
    <p class="mute small">The demo opens a private room with a problem loaded. Use its invite link on a second device to be both people. It is deleted after a day.</p></div>
    <div class="peek dark" aria-hidden="true"><div class="peek-code">${code(TWO_SUM, { active: 7 })}<p class="peek-sum"><span class="bad">${icon("failed", 18)}3 of 4 tests passed</span><span class="mute"> · run by Sam</span></p></div>${tile("connected")}</div></main>
  <footer><a href="#">${icon("network", 18)}Test your network</a><span>Calls are never recorded.</span></footer></div>`;

const join = () => `<div class="screen-in light join"><div class="art" aria-hidden="true"></div><main>${lockup(false)}
  <div class="form"><h1>Join the interview</h1><p class="mute">No account needed. You choose when to turn on your camera and microphone, and calls are not recorded.</p>
  <label>Your name<input class="field is-focus" value="Sam" autocomplete="off"></label>${btn("Join", { kind: "primary big" })}</div></main></div>`;

const ROOMS = [["Backend screen", "Merge intervals", "", "12/29/2026", 1], ["Frontend screen", "Two sum", "Sam", "12/28/2026", 1], ["Second round", "Trapped rain", "Priya", "12/22/2026", 0], ["Intern screen", "Balanced brackets", "Leo", "12/18/2026", 0]];
const rooms = () => `<div class="screen-in light rooms"><header class="site">${lockup(false)}<button type="button" class="link">Sign out</button></header>
  <main><h1>Your interviews</h1><form class="create" onsubmit="return false"><label>Title<input class="field" placeholder="Frontend screen"></label>
    <label>Problem<span class="select"><select class="field"><option>Two sum (Easy)</option></select>${icon("down", 18)}</span></label>${btn("Create room", { kind: "primary", ic: "plus" })}</form>
    <ul class="list">${ROOMS.map(([t, p, c, d, open]) => `<li><a href="#"><span class="t">${t}</span><span class="m">${p} · ${c || "No candidate yet"} · ${d}</span><span class="chip ${open ? "open" : ""}">${open ? `<span class="dot"></span>Open` : "Ended"}</span>${icon("next", 18)}</a></li>`).join("")}</ul>
    <p class="mute small">Rooms are deleted 30 days after they are created.</p></main></div>`;

// id: [group, caption, width, height ("auto" shows the whole scrolling page), html]
const L = [1366, 768], P = [390, 844];
export const screens = {
  "home-laptop": ["Home", "Laptop", ...L, home()],
  "home-phone": ["Home", "Phone, whole page", 390, "auto", home()],
  "room-laptop": ["Interview room", "Laptop, problem open", ...L, room({})],
  "room-notes-laptop": ["Interview room", "Laptop, private notes open", ...L, room({ side: "notes" })],
  "room-code-phone": ["Interview room", "Code", ...P, room({ tab: "code", unread: 2 })],
  "room-chat-phone": ["Interview room", "Chat", ...P, room({ tab: "chat" })],
  "room-results-phone": ["Interview room", "Results", ...P, room({ tab: "results" })],
  "room-notes-phone": ["Interview room", "Notes", ...P, room({ tab: "notes" })],
  "no-direct-laptop": ["No direct connection", "Laptop", ...L, room({ call: "failed" })],
  "no-direct-phone": ["No direct connection", "Phone", ...P, room({ call: "failed" })],
  "join-laptop": ["Join by invite", "Laptop", ...L, join()],
  "join-phone": ["Join by invite", "Phone", ...P, join()],
  "rooms-laptop": ["Your interviews", "Laptop", ...L, rooms()],
  "rooms-phone": ["Your interviews", "Phone", ...P, rooms()],
  "practice-laptop": ["Solo practice", "Laptop", ...L, practice({})],
  "practice-code-phone": ["Solo practice", "Code", ...P, practice({ tab: "code" })],
  "practice-problem-phone": ["Solo practice", "Problem", ...P, practice({ tab: "problem" })],
};
