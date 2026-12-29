import { colors, syntax, reference } from "./tokens.mjs";
import { icon, icons } from "./icons.mjs";
import { sharedEdge, laneP } from "./logo.mjs";
import { screens, btn, notice, tile, tabbar, sideTabs, message, composer, results, row, level, code, langMenu, themePick, sizePick, RUN_FAIL, gettingPython, pythonFailed, sqlError, sqlCompare, prompts } from "./screens.mjs";

const shot = (id) => {
  const [group, cap, w, h] = screens[id];
  return `<figure class="shot ${w < 500 ? "phone" : ""}"><div class="frame"><div class="screen" data-screen="${id}" data-w="${w}" data-h="${h}"></div></div><figcaption><span>${cap}</span><a href="#${id}" aria-label="Open at full size: ${group}, ${cap}">Full size</a></figcaption></figure>`;
};
const swatches = (i) => `<ul class="sw ${i ? "" : "d"}">${Object.entries(colors).map(([n, c]) => `<li><i style="background:${c[i]}"></i><span><code>${n}</code>${c[3] ? "" : " <em>new</em>"}</span><code>${c[i]}</code><span>${c[2]}</span></li>`).join("")}</ul>`;
const f = (n) => (Math.floor(n * 100) / 100).toFixed(2);
const themeTable = (rows, title) => `<div><h4>${title}</h4><table><thead><tr><th>Use</th><th class="num">ink</th><th class="num">panel</th><th class="num">raised</th><th class="num">needs</th></tr></thead><tbody>${rows.map((r) => {
  const v = Object.fromEntries(r.values.map((x) => [x.bg, x.ratio]));
  return `<tr><td>${r.what}${v.primary ? " (on the button)" : ""}</td>${v.primary ? `<td class="num" colspan="3">${f(v.primary)}</td>` : ["ink", "panel", "raised"].map((b) => `<td class="num">${v[b] ? f(v[b]) : "n/a"}</td>`).join("")}<td class="num">${r.min}</td></tr>`;
}).join("")}</tbody></table></div>`;
const cell = (html, label) => `<div>${html}<small>${label}</small></div>`;
const buttons = (theme, name) => `<div class="set ${theme}"><h4>${name}</h4><div class="cells">
  ${cell(btn("Run tests", { kind: "primary", ic: "run" }), "Main")}${cell(btn("Run tests", { kind: "primary is-hover", ic: "run" }), "Hover")}${cell(btn("Run tests", { kind: "primary is-focus", ic: "run" }), "Focus")}${cell(btn("Opening your room…", { kind: "primary", attrs: "disabled" }), "Busy")}
  ${cell(btn("Join call", { ic: "join-call" }), "Standard")}${cell(btn("Join call", { kind: "is-hover", ic: "join-call" }), "Hover")}${cell(btn("Join call", { kind: "is-focus", ic: "join-call" }), "Focus")}${cell(btn("Join call", { kind: "is-active", ic: "join-call" }), "Pressed")}${cell(btn("Send", { attrs: "disabled", ic: "send" }), "Disabled")}
  ${cell(btn("End interview", { kind: "danger" }), "Danger")}${cell(btn("End interview", { kind: "danger is-hover" }), "Hover")}${cell(btn("Close", { kind: "quiet" }), "Quiet")}${cell(btn("Mute microphone", { ic: "mic", only: 1 }), "Icon only")}</div></div>`;
const fields = (theme, name) => `<div class="set ${theme}"><h4>${name}</h4><div class="fields">
  ${cell(`<input class="field" aria-label="Empty field" placeholder="Frontend screen">`, "Empty")}${cell(`<input class="field is-hover" aria-label="Hovered field" placeholder="Frontend screen">`, "Hover")}${cell(`<input class="field is-focus" aria-label="Focused field" value="Frontend">`, "Focus")}
  ${cell(`<span class="select"><select class="field" aria-label="Problem"><option>Two sum (Easy)</option></select>${icon("down", 18)}</span>`, "Drop-down")}${cell(`<input class="field" aria-label="Disabled field" placeholder="The interview has ended" disabled>`, "Disabled")}${cell(`<input class="field is-bad" aria-label="Field with a problem" value="Sam">`, "Problem, always with a message")}</div></div>`;

const TYPE = [
  ["Live coding interviews", "font:600 56px/1.04 var(--font-sans);letter-spacing:-.03em", "Display 56/1.04, 600. Home only; 42 on a phone"],
  ["Join the interview", "font:600 36px/1.1 var(--font-sans);letter-spacing:-.02em", "Page title 36/1.1, 600; 32 on a phone"],
  ["Two sum", "font:600 18px/1.3 var(--font-sans)", "Heading 18/1.3, 600"],
  ["Return the indexes of the two numbers that add up to the target.", "font:400 15px/1.55 var(--font-sans)", "Reading 15/1.55, 400; 16 on a phone"],
  ["Run tests, Saved, Sam is online", "font:500 14px/1.5 var(--font-sans)", "Interface 14/1.5, 400 to 600; notes in 13"],
  ["const seen = new Map();", "font:400 14px/1.65 var(--font-mono)", "Code 14/1.65; 16 on a phone, so iPhones do not zoom in"],
];
const FILES = [
  ["src/app/globals.css", "New colour values, radii, shadow, the <code>.light</code> block, button and field styles. Keep <code>design/</code> out of Tailwind’s scan with <code>@source not</code>."],
  ["src/app/layout.tsx", "Load Figtree in place of Geist with <code>next/font</code> (served from your own site). Set the saved theme before the page draws, so it never flashes the wrong colours."],
  ["src/components/view-menu.tsx (new)", "Theme and code size, saved in this browser."],
  ["src/app/favicon.ico", "Replaced. Add <code>icon.svg</code> and <code>apple-icon.png</code> beside it."],
  ["src/components/icons.tsx", "Two icons become the full set, plus the mark and lockup."],
  ["src/app/page.tsx, try-demo.tsx", "Home page. The four pictures (30 to 48 KB each, a visitor loads one) go in <code>public/</code>."],
  ["src/app/join/page.tsx, join.tsx", "Join page."],
  ["src/app/rooms/page.tsx, rooms.tsx", "Your interviews, including the sign-in state."],
  ["src/app/practice/page.tsx, nettest/net-test.tsx", "Practice list and network test."],
  ["src/app/practice/[slug]/practice.tsx", "Solo practice. On a phone: one panel at a time with tabs."],
  ["src/app/room/[id]/room-view.tsx", "Room layout: chat moves under the problem so code gets the width. Phone tabs get icons."],
  ["src/components/room/video-call.tsx", "Video tile, call controls, new starting corner on a phone."],
  ["src/components/room/chat.tsx, notes.tsx, room-menu.tsx", "Name badges, saved mark, icons, dialog corners."],
  ["src/components/problem-panel.tsx, results-panel.tsx", "Difficulty bars; pass and fail icons beside the words."],
  ["src/components/code-editor.tsx, room/shared-editor.tsx", "Editor colours and syntax theme, name tag shape."],
  ["src/lib/session.ts", "The two cursor colours."],
];

const LANG_FILES = [
  ["src/lib/problems.ts, supabase/", "Starting code for each language, and the room’s chosen language."],
  ["src/lib/session.ts, room-api.ts", "Separate shared code for each problem and language; switching for both people."],
  ["src/lib/runner.ts, public/runner/frame.js, next.config.ts", "Running the tests in each language."],
  ["src/components/code-editor.tsx, room-view.tsx, practice.tsx", "Colouring for each language, and the selector itself."],
  ["src/components/problem-picker.tsx (new)", "Search, category and difficulty. Used by the practice page, creating a room and the room menu."],
  ["src/components/results-panel.tsx", "SQL tables and the Python loading message."],
  ["src/components/preview.tsx, answer.tsx (new)", "The live preview for frontend problems, and the writing area with prompts for system design."],
];
const SAMPLE = `// Longest stretch with no repeated character
function longestUnique(text) {
  const last = new Map();
  let start = 0, best = 0;⟦sam⟧

  for (let i = 0; i < text.length; i++) {
    const seen = last.get(text[i]);
    if (seen !== undefined && seen >= start) start = seen + 1;
    last.set(text[i], i);
    best = Math.max(best, i - start + 1);
  }
  return best;
}

console.log(longestUnique("abcabcbb") === 3);⟦me⟧`;
const flip = `<span class="set3" role="group" aria-label="Mockup theme">${["Mixed", "Light", "Dark"].map((n, i) => `<button type="button" data-set="${n.toLowerCase()}" aria-pressed="${!i}">${n}</button>`).join("")}</span>`;

export function page({ css, word, logos, contrast, vision, weak }) {
  const inline = (n, a = "") => logos[n].replace("<svg", `<svg ${a}`).replace(/<title>.*?<\/title>/, "").trim();
  const c = (body, s, box = 48) => `<svg width="${s}" height="${s}" viewBox="0 0 ${box} ${box}" fill="none" aria-hidden="true">${body}</svg>`;
  const concept = (big, title, text) => `<div class="concept"><div class="sizes">${big}</div><h4>${title}</h4><p class="soft">${text}</p></div>`;
  const two = (s) => inline("mark.svg", `width="${s}" height="${s}" aria-hidden="true"`);
  const by = (t) => contrast.filter((r) => r.theme === t);
  const group = (title, text, ids, cls = "") => `<div class="group ${cls}"><h3>${title}</h3><p class="sub soft">${text}</p>${ids.map(([k, l]) => `<div class="shots ${k}">${l.map(shot).join("")}</div>`).join("")}</div>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Pairlane design system</title>
<meta name="claude:search" content="Design system, logo options, icon set and screen mockups for Pairlane, a live coding interview website. Warm ivory, rose-taupe and umber palette. Open any mockup at full size; see colour tokens, contrast figures, component states and the code theme. Also called a style guide or brand sheet.">
<meta name="viewport" content="width=device-width"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(logos["favicon.svg"].trim())}"><style>
${css}
</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><path id="word" fill="currentColor" transform="translate(19.6 12.450) scale(.0128)" d="${word.d}"/></svg>
<div class="doc">
<header class="hero"><div class="in"><div><h1>Pairlane design system</h1><p>Logo, icons, colours and mockups to approve before any app code changes.</p></div>${inline("favicon.svg", 'class="big" aria-hidden="true"')}</div></header>
<nav class="nav" aria-label="Sections">${[["logo", "Logo"], ["mockups", "Mockups"], ["colour", "Colour"], ["type", "Type and shape"], ["states", "States"], ["editor", "Code theme"], ["icons", "Icons"], ["adopt", "Adopting it"]].map(([h, t]) => `<a href="#${h}">${t}</a>`).join("")}</nav>

<section class="band" id="logo"><div class="in"><h2>Logo</h2><p class="sub">Three original ideas. The first is the one to use.</p>
<div class="pick"><div class="plate">${inline("mark-on-dark.svg", 'aria-label="Two cursors mark" role="img"')}</div><div class="why"><h3>Two cursors</h3><p>Two text cursors, each with its name tag, exactly as two people appear in the shared editor. Turned to face each other they lock into one square, and the space between them is a lane.</p><p>The first cursor also happens to read as a P, but the idea does not depend on the name, so the mark survives a rename. It is drawn on a 16-unit grid, so its edges land on whole pixels at 16, 32 and 48.</p></div></div>
<div class="grid g3" style="margin-top:20px">
${concept(two(96) + two(32) + two(16), "1. Two cursors (recommended)", "Specific to this product. Strong at 16 px and in one colour.")}
${concept([96, 32, 16].map((s) => c(sharedEdge("#3A3732", "#C79C88"), s)).join(""), "2. Shared edge", "One tab split by one curved lane. Closest to the palette’s mood, but says less about code and could belong to many products.")}
${concept([96, 32, 16].map((s) => c(laneP("#3A3732", "#C79C88"), s)).join(""), "3. Lane P", "Two lanes that make a P. Simple, but thin at 16 px and useless if the name changes.")}</div>
<div class="locks"><div>${inline("lockup.svg")}<p class="soft">On light</p></div><div class="d">${inline("lockup-on-dark.svg")}<p>On dark</p></div><div class="o">${inline("lockup-single-colour.svg")}<p>Single colour, takes any text colour</p></div></div>
<div class="tabsample"><div class="strip l"><span>${inline("favicon.svg")}Pairlane</span></div><div class="strip k"><span>${inline("favicon.svg")}Pairlane</span></div></div>
<p class="sub soft" style="font-size:14px">Browser tab icon at its real 16 px. The wordmark is Figtree SemiBold turned into outlines; its Open Font License allows this. Leave space around the logo equal to one cursor’s width, and never set the lockup below 16 px tall.</p></div></section>

<section class="band night" id="mockups"><div class="in"><h2>Mockups</h2><p class="sub">Live pages, not pictures, using the app’s own wording. Names, messages and dates are samples; the people are drawings. The test results come from running this code in the live app.</p>
<div class="flip"><span>Show the mockups below in</span>${flip}</div>
${group("Theme", "New. System follows the phone or laptop’s own setting and is the default. The choice sits beside the sign-in button, in the room’s top bar, and in the room menu on a phone. It only changes your own screen, so the other person can use a different one.", [["mixed one", ["room-light-laptop", "room-light-phone"]], ["mixed one", ["home-dark-laptop", "home-dark-phone"]]], "fixed")}
${group("Language", "New. The language belongs to the room, so both people always see and run the same thing. SQL, frontend and written problems have only one, so the menu becomes a plain label. On a phone it sits above the code, and theme and code size move into the room menu.", [["mixed one", ["language-laptop", "room-menu-phone"]]], "fixed")}
${group("Choosing a problem", "New. One picker for the practice page, creating a room and the room menu: search, category and difficulty. In a room, nothing changes until you press the button. The five algorithm problems are the app’s own; the other titles are samples.", [["mixed one", ["practice-list-laptop", "practice-list-phone"]], ["mixed one", ["picker-room-laptop", "picker-room-phone"]]])}
${group("SQL problems", "New. Your rows beside the expected rows. A missing row is marked.", [["mixed", ["sql-laptop", "sql-code-phone", "sql-results-phone"]]])}
${group("Frontend problems", "New. The preview sits beside the code and updates as you type, so there is no Run button. The page being built keeps its own look in both themes.", [["mixed", ["web-laptop", "web-code-phone", "web-preview-phone"]]])}
${group("System design problems", "New. A shared writing area with prompts to tick off. No tests, so no Run button. On a phone the prompts sit under the problem.", [["mixed", ["design-laptop", "design-answer-phone", "design-problem-phone"]]])}
${group("Getting Python ready", "New. Only the first Python run shows this.", [["mixed", ["python-laptop", "python-phone"]]])}
${group("Home", "The two lit edges carry the eye from the words to the product.", [["mixed", ["home-laptop", "home-phone"]]])}
${group("Interview room", `Chat moves under the problem, so at 1366 × 768 code grows from about 30% of the window to <span id="share">about half</span>. The video starts over the empty end of the results and can be dragged anywhere.`, [["", ["room-laptop", "room-notes-laptop"]], ["phones", ["room-code-phone", "room-chat-phone", "room-results-phone", "room-notes-phone"]]])}
${group("No direct connection", "The video tile says what still works and offers the next step. Nothing else in the room stops.", [["mixed", ["no-direct-laptop", "no-direct-phone"]]])}
${group("Join by invite", "One field, one button.", [["mixed", ["join-laptop", "join-phone"]]])}
${group("Your interviews", "Open rooms carry a green dot and the word; ended rooms are plain.", [["mixed", ["rooms-laptop", "rooms-phone"]]])}
${group("Solo practice", "The same panels as the room, without the second person. On a phone it gains the room’s tabs, so code no longer sits halfway down a long page.", [["mixed", ["practice-laptop", "practice-code-phone", "practice-problem-phone"]]])}
</div></section>

<section class="band" id="colour"><div class="in"><h2>Colour</h2><p class="sub">Every screen works in both themes. Names already in <code>globals.css</code> keep their meaning, so most class names in the app stay as they are.</p>
<div class="pal">${[["ivory", "Ivory", "Light background, text on dark"], ["sand", "Sand", "Dividers, main button on dark"], ["taupe", "Taupe", "Mood only; too weak for text on ivory"], ["umber", "Umber", "Text and main button on light"]].map(([k, n, d]) => `<div style="background:${reference[k]};color:${k === "umber" ? "#FAF6EC" : "#1C1917"}"><b>${n}</b>${reference[k]}<br>${d}</div>`).join("")}</div>
<div class="grid g2" style="margin-top:28px"><div><h3 style="margin:0 0 12px">Dark</h3>${swatches(0)}</div><div><h3 style="margin:0 0 12px">Light</h3>${swatches(1)}</div></div>
<h3>Contrast, calculated</h3><p class="sub soft">WCAG AA asks for 4.5 for text and 3 for large text and control edges. Figures are rounded down. For comparison, taupe on ivory is only ${f(weak)}.</p>
<div class="grid g2" style="margin-top:20px">${themeTable(by("Dark"), "Dark")}${themeTable(by("Light"), "Light")}</div>
<h3>Passed and failed never rely on colour</h3><p class="sub soft">Each has a word and its own outline: a circle with a tick, a square with a cross. The colours also stay apart for colour-blind viewers. The table shows the calculated distance between the two (OKLab × 100; below about 2 looks the same).</p>
<div class="scroll" style="margin-top:14px;max-width:560px"><table><thead><tr><th>Vision</th><th class="num">Dark</th><th class="num">Light</th></tr></thead><tbody>${vision.map((v) => `<tr><td>${v.vision}</td><td class="num">${v.dark.toFixed(1)}</td><td class="num">${v.light.toFixed(1)}</td></tr>`).join("")}</tbody></table></div></div></section>

<section class="band alt" id="type"><div class="in"><h2>Type and shape</h2><p class="sub">Figtree for the interface, Geist Mono for code. Both are free under the Open Font License and are served from your own site.</p>
<ul class="type">${TYPE.map(([t, s, d]) => `<li><span style="${s}">${t}</span><span>${d}</span></li>`).join("")}</ul>
<div class="grid g3" style="margin-top:20px"><div><h3>Spacing</h3><div class="bars">${[4, 8, 12, 16, 24, 32, 48, 72].map((n) => `<div><i style="width:${n * 2}px"></i>${n}</div>`).join("")}</div></div>
<div><h3>Corners and height</h3><div class="shapes"><div><i style="border-radius:10px"></i>Controls 10</div><div><i style="border-radius:14px"></i>Video 14</div><div><i style="border-radius:16px"></i>Cards, dialogs 16</div><div><i></i>Room panels: flat, divided by lines</div><div><i style="border-radius:16px;border:0;background:#FFFDF8;box-shadow:var(--shadow-float)"></i>Floating: video and dialogs only</div><div><i style="border-radius:14px;border-color:transparent;background:linear-gradient(#25211E,#25211E) padding-box,linear-gradient(135deg,#FAF6EC,#E3BBA8 30%,#6A5E54 62%) border-box"></i>Lit edge: the video tile only</div></div></div>
<div><h3>Motion</h3><p style="margin-top:14px">120 ms for hover and press. 200 ms for tabs and dialogs. Both ease out quickly.</p><p style="margin-top:10px">A cursor’s name fades after 2.5 seconds, as it does now, so it never covers code.</p><p style="margin-top:10px">Everything stops when the device asks for reduced motion.</p><h3>Touch</h3><p style="margin-top:14px">Buttons, fields and tabs are at least 44 px tall on a phone, and 36 px or more on a laptop.</p></div></div></div></section>

<section class="band" id="states"><div class="in"><h2>States</h2><p class="sub">The app’s states, in its own words.</p>
<div class="grid g2" style="margin-top:28px">${buttons("dark", "Buttons, dark")}${buttons("light", "Buttons, light")}${fields("dark", "Fields, dark")}${fields("light", "Fields, light")}</div>
<div class="set dark wide-set"><h4>Video tile</h4><div class="tiles">${[["starting", "Starting"], ["waiting", "Waiting"], ["connecting", "Connecting"], ["connected", "Connected"], ["muted", "Other person muted"], ["camera-off", "Other camera off"], ["sound", "Browser blocked sound"], ["reconnecting", "Reconnecting"], ["failed", "No direct connection"]].map(([s, l]) => cell(tile(s), l)).join("")}</div></div>
<div class="grid g2" style="margin-top:20px">${["dark", "light"].map((m) => `<div class="set ${m}"><h4>Language, theme and code size, ${m}</h4><div class="grid menus">${langMenu("Changes for both of you. Each language keeps its own code.")}<div class="menu view">${themePick(m === "dark" ? "Dark" : "Light")}${sizePick()}<p>Only changes your screen.</p></div></div></div>`).join("")}</div>
<div class="grid g2" style="margin-top:20px">
<div class="set dark"><h4>Tabs</h4><div class="stack"><div class="panelbox">${sideTabs("problem")}</div><span class="cap2" style="margin:0">Laptop, left column</span><div class="screen" style="width:100%;max-width:390px"><div class="panelbox dark" style="border-radius:0">${tabbar("code", undefined, 2)}</div></div><span class="cap2" style="margin:0">Phone, with two unread messages</span></div><h4 style="margin-top:26px!important">Notices</h4><div class="stack">${notice("warn", "busy", "Connecting…")}${notice("warn", "offline", "Connection lost. Keep typing; your work is kept here and sent when you are back.")}${notice("", "saved", "This interview has ended. Code and chat are read-only.")}${notice("ok", "saved", "Link copied.")}</div><h4 style="margin-top:22px!important">Difficulty</h4><div class="cells">${level("Easy")}${level("Medium")}${level("Hard")}</div><p class="cap2">Bars instead of green, amber and red, so those colours only ever mean a result or a problem.</p></div>
<div class="set dark"><h4>Chat</h4><div class="stack"><div class="panelbox"><div style="padding:14px 16px;display:grid;gap:12px">${message("you", "10:11", "What does the second test tell you?")}${message("sam", "10:12", "It pairs the 3 with itself.")}</div><p class="typing">Sam is typing…</p>${composer("Good. How would you fix it?", { focus: true })}</div><div class="panelbox"><p class="bad small" style="padding:14px 16px 0;display:flex;gap:8px">${icon("alert", 18)}<span>Not sent. Could not reach the server. Check your connection and try again.</span></p>${composer("Good. How would you fix it?")}</div><div class="panelbox"><p class="mute" style="padding:14px 16px">No messages yet.</p>${composer("", { off: true })}</div></div></div>
</div>
<div class="set dark wide-set"><h4>Results</h4><div class="grid g2"><div class="stack"><div class="panelbox"><p class="mute" style="padding:14px 16px">Run the tests to see results here.</p></div><div class="panelbox"><p class="mute" style="padding:14px 16px;display:flex;gap:8px;align-items:center">${icon("busy", 18)}Running tests…</p></div><div class="panelbox">${results(RUN_FAIL.map((t) => ({ ...t, state: "passed", extra: "" })), "you")}</div></div><div class="stack" style="align-content:start"><div class="panelbox"><div class="results"><p class="sum"><span class="bad">${icon("failed", 20)}1 of 4 tests passed</span></p><p class="bad" style="margin:8px 0;display:flex;gap:8px">${icon("time", 18)}<span>Stopped at the time limit during “pair in the middle”. Look for a loop that never ends.</span></p><ul>${row({ name: "first two numbers", ms: "0.1", state: "passed", extra: "" })}${["pair in the middle", "same value twice", "negative numbers"].map((name) => row({ name, state: "not-run", extra: "" })).join("")}</ul></div></div></div></div></div>
${["dark", "light"].map((m) => `<div class="set ${m} wide-set"><h4>New result views, ${m}</h4><div class="grid g2"><div class="stack" style="align-content:start"><div class="panelbox">${gettingPython}</div><div class="panelbox">${pythonFailed}</div><div class="panelbox">${sqlError}</div><div class="panelbox flat">${sqlCompare}</div></div><div class="stack" style="align-content:start"><div class="panelbox">${prompts}</div><div class="panelbox pad"><div class="pnone"><p><b>No problems match “graph”.</b></p>${btn("Clear search and filters")}</div></div></div></div></div>`).join("")}
<div class="set light wide-set"><h4>Messages, light</h4><div class="stack">${notice("bad", "alert", "This link does not work any more. Ask the interviewer for a new one.")}${notice("bad", "alert", "Too many attempts. Wait ten minutes and try again.")}<p class="mute">No interviews yet. Create a room to get an invite link.</p></div></div></div></section>

<section class="band night" id="editor"><div class="in"><h2>Code theme</h2><p class="sub">Warm for structure, one green for strings, one mauve for classes, in both themes. Each person keeps one colour for their cursor, name tag and chat badge.</p>
<div class="synt">${["dark", "light"].map((m) => `<div class="${m}">${code(SAMPLE, { active: 9, label: "Sample of the code theme" })}</div>`).join("")}</div>
<div class="scroll" style="margin-top:28px"><table><thead><tr><th>Token</th><th>Dark</th><th class="num">On ink</th><th>Light</th><th class="num">On ink</th></tr></thead><tbody>${Object.entries(syntax).map(([n, c]) => `<tr><td>${c[2]}</td>${["Dark code", "Light code"].map((m, k) => `<td><span class="sq" style="background:${c[k]}"></span><code>${c[k]}</code></td><td class="num">${f(contrast.find((r) => r.theme === m && r.fg === n).values[0].ratio)}</td>`).join("")}</tr>`).join("")}${["interviewer", "candidate"].map((n) => `<tr><td>${n[0].toUpperCase() + n.slice(1)}’s cursor and name tag</td>${["Dark code", "Light code"].map((m) => { const c = contrast.find((r) => r.theme === m && r.fg === n); return `<td><span class="sq ${m.startsWith("D") ? "dark" : "light"}" style="background:var(--person-${n})"></span></td><td class="num">${f(c.values[0].ratio)}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div></section>

<section class="band alt" id="icons"><div class="in"><h2>Icons</h2><p class="sub">${Object.keys(icons).length} icons on one 24-unit grid with a 1.75 line. The four dark ones are all the app draws today; the rest are for the mockups. Shown at 32 and 20 px.</p>
<ul class="icons">${Object.entries(icons).map(([n, [, use, when]]) => `<li class="${when}"><span class="pair">${icon(n, 32)}${icon(n, 20)}</span><b>${n}</b>${use}</li>`).join("")}</ul></div></section>

<section class="band night" id="adopt"><div class="in"><h2>Adopting it</h2><p class="sub">The design is applied to the app on the branch <b>claude/design-system-83d330</b>. It is not on the live site yet. This was the plan for each file.</p>
<div style="margin-top:24px"><table class="files"><thead><tr><th>File</th><th>What changes</th></tr></thead><tbody>${FILES.map(([a, b]) => `<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join("")}</tbody></table></div>
<h3>Languages and new kinds of problem</h3><p class="sub">These are features, not a restyle, and are being built separately. The mockups show how they should look. They touch these files.</p>
<div style="margin-top:14px"><table class="files"><tbody>${LANG_FILES.map(([a, b]) => `<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join("")}</tbody></table></div>
<h3>Your choices</h3><div class="ask"><div><h3>Logo</h3><p>Two cursors, Shared edge or Lane P. Recommended: Two cursors.</p></div><div><h3>First theme</h3><p>What a new visitor sees: their device’s own setting, always light, or always dark. Recommended: the device’s setting.</p></div><div><h3>Room layout</h3><p>Chat under the problem with wider code, or keep today’s three columns. Recommended: chat under the problem.</p></div></div></div></section>
</div>
<div id="one"><div class="host"></div><div class="onebar dark"><a class="btn" href="#mockups">Back to all mockups</a>${flip}</div></div>
${Object.entries(screens).map(([id, s]) => `<template id="t-${id}">${s[4]}</template>`).join("\n")}
<script>{
const only = document.querySelector("#one .host"), size = (el, d) => { el.style.width = d.w + "px"; el.style[d.h === "auto" ? "minHeight" : "height"] = (d.h === "auto" ? 844 : d.h) + "px"; };
const fill = (el) => el.append(document.getElementById("t-" + el.dataset.screen).content.cloneNode(true));
const all = [...document.querySelectorAll("[data-screen]")];
for (const el of all) { size(el, el.dataset); fill(el); el.inert = true; }
const fit = () => { for (const el of all) { const k = el.parentElement.clientWidth / el.dataset.w; if (!k) continue; el.style.transform = "scale(" + k + ")"; el.parentElement.style.height = el.offsetHeight * k + "px"; } };
const watch = new ResizeObserver(fit); watch.observe(document.querySelector(".doc")); document.fonts.ready.then(fit);
const room = document.querySelector('[data-screen="room-laptop"]'), pane = room.querySelector(".editor");
document.getElementById("share").textContent = Math.round(100 * pane.offsetWidth * pane.offsetHeight / (room.offsetWidth * room.offsetHeight)) + "%";
let from = 0;
let theme = "mixed";
const paint = () => { document.body.classList.add("still"); for (const s of document.querySelectorAll(".group:not(.fixed) .screen-in, #one .screen-in")) { s.dataset.own ??= s.classList.contains("light") ? "light" : "dark"; const m = theme === "mixed" ? s.dataset.own : theme; s.classList.toggle("light", m === "light"); s.classList.toggle("dark", m === "dark"); }
  for (const b of document.querySelectorAll("[data-set]")) b.setAttribute("aria-pressed", b.dataset.set === theme); document.body.offsetWidth; document.body.classList.remove("still"); };
document.addEventListener("click", (e) => { const b = e.target.closest("[data-set]"); if (b) { theme = b.dataset.set; paint(); } });
const route = () => { const id = location.hash.slice(1), src = document.querySelector('[data-screen="' + CSS.escape(id) + '"]'); only.replaceChildren();
  if (src && !document.body.classList.contains("only")) from = scrollY;
  document.body.classList.toggle("only", !!src);
  if (src) { const el = document.createElement("div"); el.className = "screen"; el.dataset.screen = id; size(el, src.dataset); fill(el); only.append(el); paint(); scrollTo(0, 0); } else if (id === "mockups" && from) { scrollTo({ top: from, behavior: "instant" }); from = 0; } };
addEventListener("hashchange", route); route();
document.addEventListener("click", (e) => { if (e.target.closest('.screen a, .set a')) e.preventDefault(); });
}</script></body></html>
`;
}
