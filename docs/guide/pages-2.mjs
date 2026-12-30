import { diagram, file, icon } from "./draw.mjs";
import { note, steps } from "./pages-1.mjs";
const RED = "#b3261e", GREEN = "#0b6a5a";
const yes = (t = "Yes") => `<span class="yes">${icon("passed")}${t}</span>`, no = (t = "No") => `<span class="no">${icon("failed")}${t}</span>`;
const rows = (list) => list.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
const PATHS = [["src/app", "The pages: home, practice, join, rooms, room and network test"], ["src/components", "The visible pieces: editor, chat, notes, results, video, menus, icons"], ["src/lib/session.ts", "The conductor. Connects everything below for one open room"], ["src/lib/collab.ts", "Shared typing, and repairing lost messages"], ["src/lib/snapshots.ts", "Saving, and combining two versions"], ["src/lib/channel.ts", "The private channel, and reconnecting"], ["src/lib/call.ts", "The video call"], ["src/lib/runner.ts", "Sends code to the sealed box and reads the marks"], ["src/lib/loop-guard.ts", "Stops endless loops in web page answers"], ["src/lib/problems", "The 42 problems with their tests"], ["src/lib/room-api.ts", "Every request the app makes to the database"], ["public/runner", "The sealed box itself, for each language"], ["public/runtime", "The Python and SQL engines"], ["src/proxy.ts, next.config.ts", "The safety rules sent along with each page"], ["supabase/migrations", "The database: tables, rules and functions, in order"], ["tests", "All automatic tests"], [".github/workflows", "The robot that runs the tests on every change"], ["design", "Colours, logo, icons and mockups"], ["docs/guide", "The source of this guide"]];

export const pages2 = [
  { part: "Running code", title: "Running a stranger’s code safely", lead: "Code can do harm. It could try to read private data or never stop. So it runs inside boxes within boxes, and each wall takes something away.", body: () => diagram(480, (d) => {
    d.zone("a", 0, 0, 678, 480, "The computer of whoever pressed Run", "soft");
    d.zone("b", 18, 40, 642, 424, "The browser tab", "soft");
    d.box("p", 36, 88, 190, 356, {}, "maya"); d.text(52, 102, 158, `<b style="font-size:15px">Pairlane page</b>`);
    d.box("p1", 50, 140, 162, 62, { t: "Your pass", i: "sign-in" }); d.box("p2", 50, 218, 162, 62, { t: "Code, chat, notes", i: "notes" }); d.box("p3", 50, 358, 162, 62, { t: "The marks", s: "shown as plain text", i: "results" }, "ok");
    d.zone("c", 316, 88, 326, 356, "Wall 1: sealed frame", "bad"); d.text(332, 122, 296, "Counts as a different website. It cannot see the page, the pass or saved data. Its internet is switched off.", "s");
    d.zone("w", 334, 196, 290, 230, "Wall 2: a separate worker", "bad"); d.text(350, 230, 262, "Works beside the page, so it can be switched off from outside. Every run gets a new one.", "s");
    d.box("x", 384, 304, 190, 50, { t: "The untrusted code", i: "code" }, "dark");
    d.box("t", 384, 370, 190, 42, { t: "Stopped after 3 seconds", i: "time" }, "soft");
    d.arrow([212, 249, "r"], "c:l:-17", { plain: true, color: RED, width: 2.5 }); d.raw(`<path d="M302 238l22 22M324 238l-22 22" stroke="${RED}" stroke-width="4" stroke-linecap="round"/>`);
    d.arrow("c:l:+123", "p3:r", { color: GREEN, width: 2.5, label: "only text comes out", dy: -28, w: 74 });
  }, "The sealed box: a frame with a worker inside") + `
<table><tr><th style="width:40%">The code tries to…</th><th>What happens</th></tr>${rows([
    ["Read Maya’s notes or Sam’s pass", "It cannot find them. For the sealed frame, they are on another website."],
    ["Send something over the internet", "Blocked. A test tries seven ways out and counts the connections. It counted none."],
    ["Run forever", "The worker is switched off after 3 seconds. The page never freezes."],
    ["Print a million lines", "Stopped after 500 messages. Each line is cut at 2,000 characters."],
    ["Return nasty web code as its “answer”", "It is shown as plain letters and never treated as part of the page."],
  ])}</table>`,
    tech: "Wall 1 is an <b>iframe</b> with <span class='mono'>sandbox=\"allow-scripts\"</span> and a strict Content Security Policy. Wall 2 is a <b>Web Worker</b>. Code never runs on a Pairlane server, so there is no server to break into. A page answer has slightly different walls, see page 19." },

  { part: "Running code", title: "What happens when you press Run tests", lead: "A test is a question with a known answer. If the code gives the same answer, it passes.", body: () => diagram(690, (d) => {
    d.pill("s", 214, 0, 250, 46, { t: "Sam presses Run tests", i: "run" }, "sam"); d.ask("q", 194, 80, 290, 62, "Which language?"); d.arrow("s:b", "q:t");
    const L = [["a", 0, "JavaScript", "Used as it is"], ["b", 174, "TypeScript", "The extra notes about types are removed"], ["c", 348, "Python or SQL", "First time: fetch the engine"], ["e", 522, "Web page", "Goes to its own frame, page 19"]];
    for (const [id, x, t, s] of L) { d.box(id, x, 190, 156, 82, { t, s }, id === "e" ? "soft" : "paper"); d.arrow("q:b", `${id}:t`, { mid: 166 }); }
    d.box("w", 97, 322, 310, 56, { t: "A brand new worker starts, and so does a 3-second clock", i: "box" }, "soft"); for (const id of ["a", "b", "c"]) d.arrow(`${id}:b`, "w:t", { mid: 298 });
    d.box("r", 97, 412, 310, 62, { t: "Ask the code one question", s: "“What is twoSum([2, 7, 11, 15], 9)?”", i: "problem" }); d.arrow("w:b", "r:t");
    d.box("m", 97, 508, 310, 56, { t: "Compare with the known answer", s: "[0, 1]. The same? Then it passes" }); d.arrow("r:b", "m:t");
    d.arrow("m:l", "r:l", { via: [[56, 536], [56, 443]], label: "next test", dx: 0 });
    d.box("t", 502, 412, 176, 62, { t: "“Stopped at the time limit”", i: "time" }, "bad"); d.arrow("r:r", "t:l", { label: "too slow" });
    d.box("o", 97, 604, 310, 72, { t: "The marks appear on both screens", s: "Sam’s browser sends them to Maya’s, which checks and trims them", i: "results" }, "ok"); d.arrow("m:b", "o:t", { label: "no tests left", at: .45 }); d.arrow("t:b", "o:r", {});
  }, "From pressing Run tests to the marks") + note("alert", "<b>The marks are a help, not proof.</b> They come from the computer of the person who ran the code, and a clever person could fake them. Maya can always press Run tests too, and then the marks come from Maya’s own computer."),
    tech: "TypeScript types are removed by <b>Sucrase</b> and are not checked. Each test gets a fresh copy of its input. See <span class='mono'>src/lib/runner.ts</span> and <span class='mono'>public/runner/frame.js</span>." },

  { part: "Running code", title: "The languages", lead: "Browsers speak one programming language by themselves: JavaScript. The others need some help.", body: () => `
<table class="lang"><colgroup><col style="width:22%"><col style="width:39%"><col></colgroup><tr><th>Language</th><th>How it runs</th><th>Good to know</th></tr>${rows([
    [`${icon("lang-js")}<b>JavaScript</b>`, "Directly. It is the browser’s own language.", "Starts at once."],
    [`${icon("lang-ts")}<b>TypeScript</b>`, "JavaScript with extra notes about types. The notes are removed first.", "A wrong note does not stop the code."],
    [`${icon("lang-python")}<b>Python</b>`, "A complete Python, translated so that a browser can run it.", "About 6 MB the first time. Later visits reuse it."],
    [`${icon("lang-sql")}<b>SQL</b>`, "A small database inside the browser. Each test gets a fresh one.", "The result is shown as a table next to the expected one."],
    [`${icon("lang-web")}<b>HTML, CSS, JS</b>`, "As a real little web page, in its own sealed frame.", "You see the page and can click on it."],
    [`${icon("lang-text")}<b>Writing</b>`, "Nothing runs. It is a plain writing area.", "Used for system design questions."],
  ])}</table>
<h3>A web page answer needs a different trick</h3>` + diagram(262, (d) => {
    d.box("a", 0, 0, 200, 84, { t: "Sam’s page", s: "A page cannot live in a worker, so nothing can switch it off from outside" }, "sam");
    d.box("b", 239, 0, 200, 84, { t: "Every loop gets a check", s: "“Running for a second already? Then stop.”" }, "soft"); d.arrow("a:r", "b:l");
    d.box("c", 478, 0, 200, 84, { t: "The page opens in a sealed frame", s: "no internet, no pass" }, "bad"); d.arrow("b:r", "c:l");
    d.box("e", 239, 150, 200, 84, { t: "Preview", s: "only for the person who pressed Run", i: "preview" }, "ok"); d.box("f", 478, 150, 200, 84, { t: "Tests", s: "click and type in hidden copies, one for each test", i: "results" }, "ok");
    d.arrow("c:b:-60", "e:t", {}); d.arrow("c:b", "f:t");
    d.text(0, 156, 210, "Maya sees the marks. To see the page itself, Maya presses Run too.");
  }, "How a web page answer is prepared") + note("code", "<b>Why no Java or C++?</b> They would need a server that runs strangers’ code, or a very large download. Neither fits a free project that must also work on a phone.") + `<style>.lang td { padding: 11px 14px 11px 0; font-size: 14px; } .lang .i { color: #8a5546; width: 20px; height: 20px; margin-right: 8px; }</style>`,
    tech: "Python is <b>Pyodide</b> 314.0.8 and SQL is <b>sql.js</b> 1.17.0 (SQLite), both compiled to <b>WebAssembly</b>. The sealed frame has no internet, so the page downloads the engine and hands it in. Loop checks are inserted with the <b>acorn</b> parser." },

  { part: "Running code", title: "The 42 problems", lead: "Real jobs are more than puzzles, so there are six kinds of problems. Maya can switch at any time during the interview.", body: () => {
    const kinds = [["algorithms", "Algorithms", 15, "Classic puzzles about finding and sorting.", "Two sum, Merge intervals, Count islands", "JavaScript, TypeScript, Python"], ["sql", "SQL", 7, "Ask a database the right question.", "Loyal customers, Running total, Org chart", "SQL"], ["practical", "Practical JavaScript", 6, "Small tools that real apps need.", "Debounce, Deep copy, Try again later", "JavaScript, TypeScript"], ["debugging", "Debugging", 5, "The code is there, but it is wrong. Find out why.", "Fix the shopping cart, Fix the last page", "JavaScript, TypeScript, Python"], ["frontend", "Frontend", 5, "Build a small piece of a web page.", "To-do list, Tabs for everyone, Responsive cards", "HTML, CSS and JavaScript"], ["system-design", "System design", 4, "Plan a big system in words. No tests.", "Short links, Rate limiter, Notifications", "Writing"]];
    return `<div class="kinds">${kinds.map(([i, t, n, a, b, c]) => `<div>${icon(i)}<div><h3>${t}</h3><p>${a}</p><p class="ex">${b}</p></div><div><div class="blocks">${"<i></i>".repeat(n)}<b>${n}</b></div><p class="ex">${c}</p></div></div>`).join("")}</div>
<img class="shot" style="width:490px;align-self:center" src="${file("docs/guide/list.png")}" alt="The problem list">
<style>.kinds > div { display: grid; grid-template-columns: 26px 1fr 270px; gap: 14px; padding: 11px 0; border-bottom: 1px solid #e6d8c8; font-size: 14px; line-height: 1.42; } .kinds > div:first-child { padding-top: 0; } .kinds .i { color: #8a5546; } .kinds .ex { font-size: 12.5px; color: #6a5e54; } .blocks { display: flex; align-items: center; gap: 3px; height: 22px; } .blocks i { width: 12px; height: 14px; border-radius: 3px; background: #8a5546; } .blocks b { margin-left: 6px; }</style>`; },
    tech: "Except for system design, every problem has a model answer in every language it offers, and an automatic test runs it in Chrome and Edge. The problems live in <span class='mono'>src/lib/problems</span> and are copied into the database, so the interviewer can pick them inside a room." },

  { part: "Keeping it safe", title: "Who can see and do what", lead: "Hiding a button is not security. These rules live in the database, so they hold even for someone who skips the app and asks the database directly.", body: () => `
<table class="who"><colgroup><col><col style="width:19%"><col style="width:19%"><col style="width:23%"></colgroup><tr><th></th><th style="color:#24536b">Maya, interviewer</th><th style="color:#744900">Sam, candidate</th><th>Someone not in the room</th></tr>${rows([
    ["See the room and who is in it", yes(), yes(), no()], ["Read the code and the chat", yes(), yes(), no()], ["Write code and chat messages", yes(), yes(), no()], ["Change the language", yes(), yes(), no()],
    ["Change the problem", yes(), no(), no()], ["Read or write the private notes", yes(), no(), no()], ["See the invite link in the room", yes(), no(), no()], ["Remove the candidate", yes(), no(), no()], ["End the room", yes(), no(), no()], ["Write as the other person", no(), no(), no()], ["Change code or chat after the end", no(), no(), no()],
  ])}</table><style>.who td { padding: 8px 10px 8px 0; }</style>
<p style="font-size:14px;margin-top:-10px">After the end, both can still read the code and chat, and Maya can finish the notes.</p>
<h3>What happens if Sam asks for Maya’s notes</h3>` + diagram(190, (d) => {
    d.box("a", 0, 30, 150, 84, { t: "“Give me the notes of this room”" }, "sam"); d.box("b", 196, 30, 136, 84, { t: "Is the pass real?", s: "yes, it is Sam’s" }, "soft");
    d.box("c", 378, 30, 136, 84, { t: "Sam’s chair?", s: "candidate" }, "soft"); d.box("e", 560, 30, 118, 84, { t: "Drawer stays closed" }, "bad");
    d.arrow("a:r", "b:l"); d.arrow("b:r", "c:l"); d.arrow("c:r", "e:l");
    d.arrow("e:b", "a:b", { via: [[619, 160], [75, 160]], label: "An empty answer, as if there were no notes" }); d.text(196, 0, 318, "The guard looks this up. Sam cannot tell it a lie.", "c");
  }, "A request for notes is refused"),
    tech: "These are PostgreSQL <b>row-level security</b> policies. The person comes from the signed token, the role from the <b>room_members</b> table. Automatic tests act as Sam and try to read, count, change and join their way in." },

  { part: "Keeping it safe", title: "The filing cabinet", lead: "The database has eight drawers for Pairlane. A line between two drawers means that one points at the other.", body: () => diagram(560, (d) => {
    d.box("room", 224, 226, 230, 112, { t: "rooms", s: "title, chosen problem and language, open or ended, day it expires, channel number" }, "dark");
    d.box("prob", 224, 20, 230, 92, { t: "problems", s: "the text, the tests and the starting code of all 42", i: "problem" });
    d.box("inv", 0, 20, 184, 92, { t: "room_invites", s: "the secret of the link", i: "link" }, "maya"); d.box("note", 0, 236, 184, 92, { t: "interviewer_notes", s: "up to 20,000 characters", i: "notes" }, "maya");
    d.box("mem", 494, 20, 184, 92, { t: "room_members", s: "who sits in which chair", i: "person" }); d.box("msg", 494, 236, 184, 92, { t: "messages", s: "the chat, up to 2,000 characters each", i: "chat" });
    d.box("snap", 224, 452, 230, 92, { t: "room_snapshots", s: "the newest code and its version number", i: "code" });
    d.box("rate", 0, 452, 184, 92, { t: "rate_limits", s: "how often someone tried something", i: "time" }, "bad"); d.box("users", 494, 452, 184, 92, { t: "Accounts", s: "kept by Supabase’s own sign-in", i: "sign-in" }, "soft");
    d.arrow("room:t", "prob:b", { label: "uses one" }); d.arrow("inv:r", "room:l:-28"); d.arrow("note:r", "room:l"); d.arrow("msg:l", "room:r"); d.arrow("mem:l", "room:r:-28"); d.arrow("snap:t", "room:b", { label: "one per room" });
    d.arrow("msg:b", "users:t", { label: "written by" }); 
  }, "The database tables and how they connect") + `
<div class="cols"><div><h3>What the colours mean</h3><p><b style="color:#24536b">Blue</b> drawers open only for the interviewer. White ones open for both people in the room, and the problem list for everyone with a pass. The <b style="color:#96201a">red</b> one opens for nobody. Only the database uses it.</p></div>
<div><h3>What is never stored</h3><p>No video or sound. No GitHub password. No internet addresses in the red drawer: only a scrambled fingerprint of one, just enough to count tries.</p></div></div>
${note("sql", "<b>Deleting a room empties every drawer that points at it.</b> Code, chat, notes, link and chairs all go together.")}`,
    tech: "The database is described in five files, <b>supabase/migrations</b> 0001 to 0005. Emptying the other drawers happens through <b>on delete cascade</b>. Changes such as creating, joining and ending a room are only possible through functions that check the caller first." },

  { part: "Keeping it safe", title: "Removing someone at once", lead: "Maya can remove a candidate and get a new link. The surprise: crossing a name off the list is not enough.", body: () => diagram(560, (d) => {
    d.zone("b", 0, 0, 316, 250, "Before", "soft"); d.zone("a", 362, 0, 316, 250, "After", "soft");
    d.box("m1", 16, 50, 100, 48, { t: "Maya" }, "maya"); d.box("s1", 200, 50, 100, 48, { t: "Sam" }, "sam"); d.box("c1", 58, 156, 200, 66, { t: "Channel number 1", s: "both can hear and speak" }, "base"); d.arrow("m1:b", [108, 156, "t"], { both: true }); d.arrow("s1:b", [208, 156, "t"], { both: true });
    d.box("m2", 378, 50, 100, 48, { t: "Maya" }, "maya"); d.box("s2", 562, 50, 100, 48, { t: "Sam" }, "sam"); d.box("c2", 378, 156, 136, 66, { t: "Channel 2", s: "a new, empty one" }, "ok"); d.box("c3", 526, 156, 136, 66, { t: "Channel 1", s: "nobody is here" }, "soft"); d.arrow("m2:b", [428, 156, "t"], { both: true }); d.arrow("s2:b", [612, 156, "t"], { both: true, dash: true });
    d.arrow("b:r", "a:l", { width: 3 });
    d.box("x", 0, 300, 200, 84, { t: "Maya presses “Remove Sam and replace link”" }, "maya"); d.zone("z", 239, 284, 439, 262, "What the database does, all in one go", "base");
    [["Takes Sam off the list"], ["Makes a new secret for the link"], ["Raises the channel number from 1 to 2"], ["From now on, lets only people on the list into channel 2"]].forEach(([t], n) => { d.box(`t${n}`, 266, 322 + n * 54, 388, 42, { t: `<span style="padding-left:6px;font-size:13.5px;color:inherit">${t}</span>`, left: 1 }); d.num(261, 343 + n * 54, n + 1, "base"); });
    d.arrow("x:r", [239, 342, "l"]); d.text(0, 404, 206, "Sam’s old link no longer works either.");
  }, "Changing the channel removes the candidate at once") + `
<div class="cols"><div><h3>Why is the list not enough?</h3><p>The messenger checks the list when somebody enters a channel and then remembers the answer. Someone already inside could keep listening for a while.</p></div>
<div><h3>So we move the meeting</h3><p>Instead of dragging a person out, everybody else walks to a new room next door, and the guard at that door has the new list. It works at once.</p></div></div>
${note("room", "Ending a room does the same: the channel number goes up, and nobody is let into the new one.")}`,
    tech: "The number is the column <b>epoch</b>, and the channel is named <span class='mono'>room:&lt;id&gt;:&lt;epoch&gt;</span>. The four steps are the function <b>reset_invite</b> together with the rules on Supabase’s Realtime messages." },

  { part: "Keeping it safe", title: "Stopping misuse and tidying up", lead: "A public website meets robots and jokers. Limits keep one person from using up the free plan for everybody.", body: () => `
<table><tr><th style="width:36%">Action</th><th>Limit</th></tr>${rows([
    ["Create real rooms", "20 a day for each GitHub account"], ["Open demo rooms", "5 an hour per person, 10 an hour per internet address, 300 a day for the whole site"], ["Try an invite link", "20 tries per person and 60 per address in ten minutes"], ["Send chat messages", "30 a minute, up to 2,000 characters each"], ["Save the code", "60 times a minute"], ["Get a guest pass", "30 an hour per address, a limit set by Supabase"],
  ])}</table>
<h3>Names, chat and code are never trusted</h3>` + diagram(120, (d) => {
    d.box("a", 0, 10, 190, 84, { t: "Someone’s name", s: "“Sam &lt;button&gt;Click me&lt;/button&gt;”" }, "bad"); d.box("b", 244, 10, 190, 84, { t: "Cleaned and cut", s: "no invisible letters, 40 characters at most" }, "soft"); d.box("c", 488, 10, 190, 84, { t: "Shown as plain letters", s: "it never becomes a real button" }, "ok"); d.arrow("a:r", "b:l"); d.arrow("b:r", "c:l");
  }, "Names are cleaned and shown as text") + `<h3>The night cleaner</h3>` + diagram(174, (d) => {
    d.box("t", 0, 44, 170, 74, { t: "Every day at 03:00", s: "world time (UTC)", i: "time" }, "dark"); d.pill("bin", 584, 56, 94, 50, { t: "Deleted" }, "bad");
    ["Rooms past their last day", "Old counters of tries", "Guests older than two days who are in no room"].forEach((t, n) => { d.box(`x${n}`, 226, n * 57, 300, 48, { t, left: 1 }); d.arrow("t:r", `x${n}:l`, { mid: 198 }); d.arrow(`x${n}:r`, "bin:l", { mid: 555 }); });
  }, "The daily cleanup"),
    tech: "Counters live in <b>private.rate_limits</b>, and addresses only as a one-way hash. The cleaner is a <b>pg_cron</b> job. Each page also carries a <b>Content Security Policy</b> that lets only Pairlane’s own scripts run." },

  { part: "Keeping it safe", title: "When something goes wrong", lead: "Things fail in real life. What matters is that the app says so honestly and that no work is lost.", body: () => `
<table class="fail"><colgroup><col style="width:29%"><col></colgroup><tr><th>What happens</th><th>What Pairlane does</th></tr>${rows([
    [`${icon("offline")}The internet drops`, "You can keep typing. The app reconnects by itself and combines both versions."],
    [`${icon("reset")}Someone refreshes the page`, "The code, chat and notes come back from the database. Press Join call to return to the call."],
    [`${icon("close")}Sam closes the tab in mid-sentence`, "Maya’s browser saves the last letters at once."],
    [`${icon("no-direct")}The call cannot connect`, "The app says “No direct connection”. Chat and code carry on."],
    [`${icon("camera-off")}No camera, or it is blocked`, "The call continues with sound only, and a sentence explains how to allow the camera."],
    [`${icon("time")}The code never stops`, "It is switched off after 3 seconds and you can run again."],
    [`${icon("copy")}The same room is open in two tabs`, "The newer tab takes over. The older one says so."],
    [`${icon("link")}The link was given to the wrong person`, "Maya removes them and gets a new link. The old one stops working."],
    [`${icon("alert")}Both save at the same moment`, "The second one gets the first one’s version, combines them and saves again."],
    [`${icon("system-design")}Supabase is down`, "New rooms cannot open. In an open room both can keep typing alone, and a call that is already on continues, because it does not pass through Supabase."],
  ])}</table><style>.fail td { padding: 13px 14px 13px 0; font-size: 14px; } .fail td:first-child { font-weight: 600; position: relative; padding-left: 31px; line-height: 1.4; } .fail .i { position: absolute; left: 0; top: 13px; width: 20px; height: 20px; color: #8a5546; margin: 0; }</style>`,
    tech: "Automatic tests cover every row except two: a missing or blocked camera, and Supabase being down. Those two describe what the code is written to do." },

  { part: "Building it", title: "On a laptop and on a phone", lead: "On a laptop everything is side by side, with the code as the largest part. On a phone there is one thing at a time, with tabs at the bottom.", body: () => `
<img class="shot" src="${file("docs/guide/frontend.png")}" alt="A frontend problem on a laptop">
<div class="phones">${[["phone-room.png", "The room"], ["phone-frontend.png", "A web page answer"], ["phone-list.png", "The problem list"]].map(([f, t]) => `<figure><img src="${file(`docs/guide/${f}`)}" alt="${t}"><figcaption>${t}</figcaption></figure>`).join("")}</div>
<style>.phones { display: flex; justify-content: space-between; } .phones figure { width: 172px; } .phones img { width: 100%; display: block; border-radius: 18px; border: 1px solid #c9b8a6; } .phones figcaption { margin-top: 7px; text-align: center; font-size: 13px; color: #554b43; }</style>`,
    tech: "Here the app wears its dark theme; page 3 shows the light one. It follows your device until you choose. Phone sizes were tested in desktop browsers, not automatically on a real phone." },

  { part: "Building it", title: "From an idea to the live site", lead: "Every change takes the same path. Robots do the boring parts, the same way each time.", body: () => diagram(620, (d) => {
    d.box("a", 214, 0, 250, 60, { t: "Change the code", s: "on one laptop", i: "code" }); d.box("b", 214, 98, 250, 60, { t: "Test it there first", s: "unit tests and browser tests", i: "results" }); d.box("c", 214, 196, 250, 60, { t: "Send it to GitHub", s: "every version is kept, with a note", i: "copy" }, "dark");
    d.arrow("a:b", "b:t"); d.arrow("b:b", "c:t"); d.arrow("b:l", "a:l", { via: [[150, 128], [150, 30]], label: "a test fails", dx: -4 });
    d.zone("t", 0, 316, 326, 304, "GitHub Actions tests it again", "soft"); d.zone("v", 352, 316, 326, 304, "Vercel publishes it", "soft"); d.arrow("c:b", "t:t", { mid: 286 }); d.arrow("c:b", "v:t", { mid: 286 });
    [["Code checks", "style, types, 353 small tests"], ["Browser tests", "two machines, half the tests each"], ["The real Supabase", "a fresh copy, started just for this test"]].forEach(([t, s], n) => d.box(`j${n}`, 16, 356 + n * 82, 294, 66, { t, s }));
    d.box("v1", 368, 356, 294, 66, { t: "Builds the pages" }); d.box("v2", 368, 438, 294, 66, { t: "Puts them online", s: "pairlane-app.vercel.app" }, "ok"); d.arrow("v1:b", "v2:t"); d.text(368, 520, 294, "Vercel does not wait for the tests on the left. If one fails there, the fix is a new change or a step back to the last good version.", "s");
  }, "From a change to the live site") + `
<div class="cols"><div><h3>What about the database?</h3><p>Database changes are numbered files, run in order: 0001, 0002 and so on. They are applied to the live database separately and on purpose. Sending code to GitHub never changes it.</p></div>
<div><h3>Where are the secrets?</h3><p>Not in the code. The app only knows a public address and a public key, which every visitor may see. The GitHub sign-in secret is stored in Supabase’s settings.</p></div></div>`,
    tech: "Tools: <b>Vitest</b> for small tests, <b>PGlite</b> (PostgreSQL inside the test) for the database rules, <b>Playwright</b> for browser tests in Chrome and Edge, <b>ESLint</b> and the TypeScript compiler for checks." },

  { part: "Building it", title: "How it was tested", lead: "A test is a small robot that uses the app and complains when something is wrong. There are several kinds, from tiny and fast to slow and real.", body: () => diagram(470, (d) => {
    const L = [[250, "By hand, on the live site", "a phone on mobile data calls a laptop on Wi-Fi", "base"], [340, "38 tests on the live site", "real internet, real Supabase, 29 December 2026", "base"], [470, "62 browser tests", "two real browsers, with a stand-in for Supabase", "soft"], [600, "353 small tests", "single rules, checked in seconds, on every change", "soft"]];
    L.forEach(([w, t, s, k], n) => d.box(`l${n}`, 339 - w / 2, n * 84, w, 70, { t: `<span style="font-size:16px;color:#3a3732">${t}</span>`, s }, k));
    d.text(0, 350, 326, `<b>What the browser tests do</b><br>Open a room as Maya and as Sam, type at once, cut the internet, chat, start a call with a pretend camera, run the model answer of every problem in every language, and try to break out of the sealed box.`);
    d.text(352, 350, 326, `<b>What the small tests do</b><br>Lose messages on purpose in 300 random patterns, and act as Sam to try to read Maya’s notes. Once the notes rule was removed on purpose, to be sure that the tests really notice.`);
  }, "Four layers of tests") + `
<div><h3>Mistakes that the tests caught</h3><ul class="bugs"><li>When a message about a <b>deletion</b> got lost, the two screens stayed different forever.</li><li>If Sam typed and closed the tab within 1.5 seconds, the last letters were gone.</li><li>On a slow computer, calls never connected, because each new try cancelled the one before.</li></ul><p style="font-size:14px;margin-top:6px">All three are fixed, and each has its own test now.</p></div>
${note("alert", "<b>Not tested yet:</b> Safari and Firefox, automatic tests on a real phone, and whether the night cleaner deletes old rooms on the live site. No room there has been old enough yet.")}<style>.bugs { padding-left: 18px; margin-top: 6px; font-size: 14px; line-height: 1.5; } .bugs li { margin-top: 4px; }</style>`,
    tech: "The 353 also include the database security tests, which run the real migrations. GitHub Actions repeats the room, call and database tests against the real Supabase software in Docker." },

  { part: "Building it", title: "How fast it is", lead: "These are real measurements on the live site from 28 December 2026. Shorter bars are better. One second is 1,000 milliseconds.", body: () => {
    const m = [["One key reaches the other screen", 123, 129, 40], ["A letter during steady typing", 226, 316, 150], ["Call connects, one joins after the other", 302, 316, 14], ["Call connects, both join at once", 311, 347, 16]];
    const W = 560 / 400;
    return `<div class="bars">${m.map(([t, a, b, n]) => `<div><p><b>${t}</b><span>${n} tries</span></p><div class="track"><i style="width:${a * W}px"></i><u style="left:${b * W}px"></u><em style="left:${b * W + 10}px"><b>${a} ms</b> &nbsp;${b} ms</em></div></div>`).join("")}
<div class="axis">${[0, 100, 200, 300, 400].map((v) => `<span style="left:${v * W}px">${v}</span>`).join("")}</div></div>
<p style="font-size:13px;color:#6a5e54;margin-top:-6px">The bar and the bold number show the middle try: half were faster. The thin mark and second number: 95 of 100 tries were faster than this.</p>
<div class="cols"><div><h3>Where does the time go?</h3><p>Mostly into the trip. Supabase’s computers for this project are in Ireland, so a letter travels there and back. Without the internet, the same key took only 11 ms.</p></div>
<div><h3>Why is steady typing slower?</h3><p>On purpose. Letters are bundled five times a second to stay inside the free plan. Your own letters still appear on your own screen at once.</p></div></div>
${note("alert", "<b>Read these numbers with care.</b> Chrome and Edge played Maya and Sam on <b>one</b> Windows laptop. Changes went over the internet, but the video did not leave the laptop. A call between home <span style='white-space:nowrap'>Wi-Fi</span> and mobile data did connect, but it was not timed. The very first call after opening the browser took 1,300 ms, measured once.")}
<h3>All measurements</h3><table><tr><th>Milliseconds</th><th>Live: middle</th><th>Live: 95 of 100</th><th>No internet: middle</th><th>No internet: 95 of 100</th></tr>${rows([["One key", 123, 129, 11, 19], ["Steady typing", 226, 316, 110, 201], ["Call, one after the other", 302, 316, 76, 95], ["Call, both at once", 311, 347, 98, 130]])}</table>
<style>.bars { display: grid; gap: 12px; position: relative; } .bars p { display: flex; justify-content: space-between; font-size: 14px; max-width: 678px; } .bars p span { color: #6a5e54; font-size: 12.5px; } .track { position: relative; height: 22px; margin-top: 4px; border-left: 1.5px solid #8c7d6e; } .track i { position: absolute; left: 0; top: 4px; height: 14px; background: #8a5546; border-radius: 0 4px 4px 0; } .track u { position: absolute; top: 0; width: 2px; height: 22px; background: #3a3732; } .track em { position: absolute; top: 0; line-height: 22px; font-style: normal; font-size: 13px; white-space: nowrap; } .axis { position: relative; height: 16px; border-top: 1px solid #c9b8a6; width: 561px; font-size: 11.5px; color: #6a5e54; } .axis span { position: absolute; top: 3px; transform: translateX(-50%); } .axis span:first-child { transform: none; }</style>`; },
    tech: "Measured with <span class='mono'>npm run measure</span>, a script in the project. Anyone can run it again." },

  { part: "Building it", title: "What it costs: nothing", lead: "Every part uses a free plan, and no payment card is stored anywhere. The price is a set of ceilings.", body: () => `
<table><colgroup><col style="width:23%"><col style="width:36%"><col></colgroup><tr><th>Service</th><th>Its job</th><th>The ceiling of the free plan</th></tr>${rows([
    ["<b>Vercel</b>", "Hands out the pages", "Personal, non-commercial use only"], ["<b>Supabase</b>", "Sign-in, database, messenger", "100 live messages a second and 2 million a month. Sleeps after about a week with little use"], ["<b>GitHub</b>", "Keeps the code, runs the tests, signs interviewers in", "Free for a public project"], ["<b>Cloudflare, Google</b>", "Address helpers for calls", "Public and free"], ["<b>Your own computer</b>", "Runs the code and carries the video", "None. This is why so little has to be paid for"],
  ])}</table>
<h3>How far does the free plan go?</h3>` + diagram(176, (d) => {
    d.raw(`<rect x="0" y="30" width="678" height="34" rx="6" fill="#f2e9dc" stroke="#c9b8a6"/>`); for (let k = 0; k < 5; k++) d.raw(`<rect x="${2 + k * 135}" y="32" width="133" height="30" rx="4" fill="#8a5546"/>`);
    d.text(0, 2, 678, "<b>100 messages a second.</b> A room where both people type nonstop uses about 20."); for (let k = 0; k < 5; k++) d.text(2 + k * 135, 37, 133, `<span style="color:#faf6ec">room ${k + 1}</span>`, "c");
    d.text(0, 74, 678, "So about five such busy rooms fit at the same moment. A normal interview has long pauses and uses less.");
    d.text(0, 122, 678, "<b>2 million messages a month</b> are enough for roughly 28 hours of nonstop typing by two people.");
    d.text(0, 152, 678, "Video uses none of this, because it does not pass through Supabase.");
  }, "Five busy rooms fit in the free plan") + note("moon", "<b>If the site seems dead after a quiet week,</b> Supabase has probably put the project to sleep. The owner wakes it with one button in the Supabase dashboard.") + `
<div class="cols"><div><h3>What money would buy first</h3><p>A relay server, so that calls also connect between two strict networks. It is the biggest gap in the free version.</p></div><div><h3>What would change for a big site</h3><p>A server made for shared typing. It would remove the message ceiling and could save the code by itself.</p></div></div>`,
    tech: "A message to one other person counts as two on Supabase: one sent, one received. Two people × 5 a second × 2 = 20." },

  { part: "Building it", title: "What it cannot do", lead: "Every project has limits. Knowing them is part of understanding it.", body: () => `<div class="lims">${[
    ["person", "Two people in a room", "One interviewer and one candidate. No panel interviews."], ["no-direct", "Some calls cannot connect", "If both networks are strict, there is no direct route. There is no relay to help out."], ["results", "The marks can be faked", "The code and its tests share one worker. Run the code yourself if it matters."], ["lang-ts", "Type mistakes are not reported", "TypeScript notes are removed, not checked."], ["code", "No Java, C++ or Go", "They do not fit into a free project that runs in the browser."], ["network", "A preview can knock on a door", "A web page answer can open an empty connection before the browser blocks it. No data is sent, but that server could see the internet address of the person who pressed Run."], ["busy", "A page can hang on purpose", "Then new previews are blocked until the browser ends it. The app itself keeps working."], ["system-design", "Code can eat all the memory", "The clock stops slow code, not greedy code. It can crash the browser tab."], ["time", "Nothing is kept forever", "Real rooms are deleted 30 days after they were made, demo rooms after one day."], ["moon", "It can fall asleep", "Supabase pauses a free project after about a week with little use."]].map(([i, t, p]) => `<div>${icon(i)}<div><h3>${t}</h3><p>${p}</p></div></div>`).join("")}</div>
<h3>What could come next</h3>${steps(["<b>A relay</b> for calls that find no direct route.", "<b>Screen sharing</b> during the call.", "<b>A replay</b> of how the code was written.", "<b>More languages,</b> such as Java and C++. They need a server.", "<b>Scorecards</b> for the interviewer.", "<b>Group calls</b> with more than two people."])}
<p style="font-size:13px;color:#6a5e54">These are ideas. None of them has been started.</p>
<style>.lims { display: grid; grid-template-columns: 1fr 1fr; gap: 30px 36px; margin-bottom: 14px; } .lims > div { display: flex; gap: 12px; } .lims .i { color: #8a5546; } .lims p { margin-top: 3px; font-size: 14px; line-height: 1.5; }</style>`,
    tech: "The same list is kept up to date in the project’s README on GitHub." },

  { part: "Looking things up", title: "Where things are in the code", lead: "For anyone who wants to look inside. The project is public at github.com/gursimran0880/pairlane.", body: () => `<table class="tree"><colgroup><col style="width:36%"><col></colgroup><tr><th>Folder or file</th><th>What is inside</th></tr>${rows(PATHS.map(([p, t]) => [`<span class="mono">${p}</span>`, t]))}</table>
${diagram(204, (d) => {
    d.box("s", 249, 72, 180, 60, { t: "session.ts", s: "one open room" }, "dark"); 
    [["v", 0, 0, "Pages and pieces", "what you see"], ["a", 0, 154, "room-api.ts", "asks the database"], ["c", 249, 0, "channel.ts", "talks to the messenger"], ["r", 498, 0, "collab.ts", "shared typing"], ["n", 249, 154, "snapshots.ts", "saving"], ["k", 498, 77, "call.ts", "video"], ["u", 498, 154, "runner.ts", "sealed box"]].forEach(([id, x, y, t, s]) => d.box(id, x, id === "c" ? 0 : y, 180, 50, { t, s }));
    d.arrow("v:r", "s:l:-10", { both: true }); d.arrow("s:l:+10", "a:r", { both: true }); d.arrow("s:t", "c:b", { both: true }); d.arrow("s:b", "n:t", { both: true }); d.arrow("s:r:-12", "r:l", { both: true }); d.arrow("s:r", "k:l", { both: true }); d.arrow("s:r:+12", "u:l", { both: true });
  }, "How the main code files connect")}<style>.tree td { padding: 4.5px 12px 4.5px 0; font-size: 13px; }</style>`,
    tech: "<b>README.md</b> explains how to run the project yourself. <b>INTERVIEW.md</b> explains the design choices and the hardest problems." },

  { part: "Looking things up", title: "Words explained", lead: "Words that programmers use, in plain language.", body: () => `<dl class="gl">${[
    ["Anonymous sign-in", "A guest pass. The site knows it is you again, but not who you are."], ["Browser", "The program you open websites with, such as Chrome, Edge or Safari."], ["CRDT", "A way to store text so that two people can edit it and always end up the same."], ["Database", "An organised filing cabinet that a computer can search."], ["Deploy", "To put a new version on the public website."], ["Encrypted", "Scrambled, so that only the right computer can read it."], ["Framework", "Ready-made building parts for an app. Here: Next.js and React."], ["GitHub", "A website that stores code and every older version of it."], ["Iframe", "A small window inside a web page that shows another page."], ["Key (public)", "A label that says which project you want. It opens nothing by itself."], ["Latency", "The delay between doing something and seeing the result."], ["Millisecond", "A thousandth of a second. Written as ms."], ["Migration", "A numbered file with changes to the database."], ["NAT", "What your home router does so that many devices share one internet address."], ["Presence", "Knowing who is connected right now: the green dot."], ["Rate limit", "How often something may be done in a certain time."], ["Realtime", "Sent on at once, without refreshing the page."], ["Row-level security", "Database rules that decide, for each line, who may see it."], ["Sandbox", "A sealed box where code can do no harm."], ["Server", "A computer that answers other computers."], ["SQL", "The language for asking a database questions."], ["STUN", "A helper that tells your browser its own outside address."], ["Token", "Your signed pass. It cannot be changed without being noticed."], ["TURN", "A relay that passes video along when no direct line works. Not used here."], ["TypeScript", "JavaScript with extra notes that help find mistakes."], ["WebAssembly", "A format that lets browsers run other languages, such as Python."], ["WebRTC", "The browser feature for direct video calls."], ["Worker", "A helper that runs beside the page and can be switched off."], ["Yjs", "The CRDT library that Pairlane uses for shared typing."],
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl><style>.gl { columns: 2; column-gap: 36px; margin: 0; } .gl div { break-inside: avoid; padding-bottom: 12px; font-size: 13.5px; line-height: 1.42; } .gl dt { font-weight: 650; } .gl dd { margin: 0; }</style>` },
];
