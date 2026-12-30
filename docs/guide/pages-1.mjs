import { diagram, file, icon, logo } from "./draw.mjs";

const MAYA = "#2f6580", SAM = "#8a5700", RED = "#b3261e", GREEN = "#0b6a5a";
export const steps = (items, two = true) => `<ol class="steps${two ? " two" : ""}">${items.map((t, k) => `<li><i>${k + 1}</i>${t}</li>`).join("")}</ol>`;
export const note = (i, t) => `<div class="note">${icon(i)}<p>${t}</p></div>`;

export const cover = `
<section class="page cover">
  <div class="cv">${logo}
    <h1>How Pairlane works</h1>
    <p>The whole project in pictures, for readers who have never written a line of code.</p>
  </div>
  <p class="cv-foot"><span>pairlane-app.vercel.app</span><span>30 December 2026</span></p>
</section>
<style>
.cover { padding: 0; background: url("${file("design/art/lanes-tall.webp")}") 0 100% / 798px auto no-repeat, #faf6ec; }
.cv { position: absolute; left: 0; right: 0; top: 0; padding: 64px 58px 54px; background: #faf6ec; }
.cv svg { height: 30px; width: auto; display: block; }
.cv h1 { margin-top: 92px; font-size: 76px; line-height: 1; letter-spacing: -.035em; }
.cv p { margin-top: 22px; font-size: 22px; line-height: 1.4; max-width: 520px; text-wrap: balance; }
.cv-foot { position: absolute; left: 58px; right: 58px; bottom: 34px; display: flex; justify-content: space-between; color: #faf6ec; font-size: 14px; }
.cv-foot span:first-child { color: #3a3732; }
</style>`;

const map = () => diagram(552, (d) => {
  d.box("vercel", 224, 0, 230, 62, { t: "Vercel", s: "hands out the pages, then steps aside", }, "dark");
  d.zone("maya", 0, 116, 212, 196, "Maya’s browser", "maya");
  d.box("mp", 14, 150, 184, 66, { t: "Pairlane page", s: "code, chat, video", i: "device" });
  d.box("ms", 14, 230, 184, 66, { t: "Sealed box", s: "runs the code", i: "box" });
  d.zone("sam", 466, 116, 212, 196, "Sam’s browser", "sam");
  d.box("sp", 480, 150, 184, 66, { t: "Pairlane page", s: "code, chat, video", i: "device" });
  d.box("ss", 480, 230, 184, 66, { t: "Sealed box", s: "runs the code", i: "box" });
  d.box("stun", 262, 238, 154, 62, { t: "Address helpers", s: "“where am I?”" }, "soft");
  d.zone("base", 0, 428, 678, 124, "Supabase", "base");
  d.box("auth", 16, 464, 204, 72, { t: "Sign-in", s: "gives everyone a pass", i: "sign-in" }, "base");
  d.box("db", 237, 464, 204, 72, { t: "Database", s: "checks the pass, keeps the work", i: "sql" }, "base");
  d.box("rt", 458, 464, 204, 72, { t: "Messenger", s: "carries changes in a blink", i: "send" }, "base");
  d.arrow("vercel:l", "maya:t", {}); d.arrow("vercel:r", "sam:t", {});
  d.num(106, 72, 1); d.num(572, 72, 1);
  d.arrow("mp:r", "sp:l", { both: true, width: 3, color: GREEN, label: "video and sound", dy: -22 });
  d.num(339, 183, 4);
  d.arrow("maya:r:+55", "stun:l", { both: true, dash: true }); d.arrow("sam:l:+55", "stun:r", { both: true, dash: true });
  d.arrow([60, 312, "b"], [60, 428, "t"], { both: true, label: "typing and chat", dx: 20, dy: 11 }); d.num(60, 345, 2);
  d.arrow([160, 312, "b"], [160, 428, "t"], { both: true, label: "saved work", dx: 16, dy: 11 }); d.num(160, 345, 3);
  d.arrow([526, 312, "b"], [526, 428, "t"], { both: true, label: "typing and chat", dx: 0, dy: 11 }); d.num(526, 345, 2);
  d.arrow([626, 312, "b"], [626, 428, "t"], { both: true, label: "saved work", dx: 6, dy: 11 }); d.num(626, 345, 3);
}, "Map of Pairlane: two browsers, Vercel, Supabase and the address helpers");

export const pages1 = [
  { part: "The idea", title: "What Pairlane is", lead: "A programming interview usually needs three apps: one for the call, one for chat and one for the code. Pairlane puts all three in one browser tab.", body: () => `
<div style="position:relative"><img class="shot" src="${file("docs/guide/room.png")}" alt="A Pairlane room">
${[[22, 5, 1], [20.5, 15.5, 2], [6, 56.3, 3], [64, 20, 4], [73.5, 10.5, 5], [94.5, 10.5, 6], [47, 73, 7], [96.5, 74, 8]].map(([x, y, n]) => `<div class="num" style="left:calc(${x}% - 11px);top:calc(${y}% - 11px)">${n}</div>`).join("")}</div>
${steps([
    "<b>Who is here.</b> A green dot means the other person is connected.",
    "<b>The problem to solve,</b> and a private Notes tab that only the interviewer has.",
    "<b>Chat,</b> for links and quick questions.",
    "<b>The shared code.</b> Both people type here. The small “Sam” flag shows where Sam is working.",
    "<b>The programming language.</b> Changing it changes it for both.",
    "<b>Run tests</b> tries the code and marks it.",
    "<b>The marks.</b> Here all four tests passed.",
    "<b>The video call,</b> small and movable. Sam’s camera is off here.",
  ])}
${note("person", "<b>Meet our two people.</b> <b style='color:#2f6580'>Maya</b> asks the questions: the <b>interviewer</b>. <b style='color:#8a5700'>Sam</b> solves the problem: the <b>candidate</b>. They are invented, and they help explain every page. Maya is always blue and Sam is always brown.")}` },

  { part: "The idea", title: "Think of an office building", lead: "You already know how all of this works. You have been in a building with a front desk, a meeting room and a locked cabinet.", body: () => `
<table class="like"><colgroup><col style="width:31%"><col style="width:26%"><col></colgroup>
<tr><th>In a building</th><th>In Pairlane</th><th>What it does</th></tr>
${[
    ["device", "The front desk", "Vercel", "Hands your browser the app’s pages when you arrive. It does not see your code or your call."],
    ["sign-in", "The pass you are given", "Sign-in", "Says who you are. Everything else checks this pass."],
    ["join-call", "The meeting room", "A room", "Holds one interview. It has exactly two chairs: interviewer and candidate."],
    ["link", "The key to the room", "The invite link", "A long secret. Whoever has it can take the empty chair."],
    ["passed", "The guard with a list", "Database rules", "Looks at your pass before every single request, and only shows what is yours to see."],
    ["sql", "The filing cabinet", "The database", "Keeps the code, chat and notes until the room is deleted."],
    ["send", "The runner between desks", "The messenger", "Carries each small change to the other person. Keeps nothing for later."],
    ["code", "The shared whiteboard", "The shared editor", "Both people write on it at once without wiping out each other’s work."],
    ["camera", "A private phone line", "The video call", "Goes straight from one computer to the other. Nobody in the middle records it."],
    ["box", "A sealed test chamber", "The sealed box", "Where code is tried out. If it blows up, nothing outside is touched."],
  ].map(([i, a, b, c]) => `<tr><td>${icon(i)}${a}</td><td><b>${b}</b></td><td>${c}</td></tr>`).join("")}</table>
<style>.like td { padding-top: 13px; padding-bottom: 13px; font-size: 14px; } .like td .i { color: #8a5546; width: 21px; height: 21px; margin-right: 9px; vertical-align: -5px; }</style>`,
    tech: "<b>Vercel</b> is a company that hosts websites. <b>Supabase</b> is a company that provides the sign-in, the database (PostgreSQL) and the messenger (Realtime). Pairlane uses the free plan of both." },

  { part: "The idea", title: "The whole system on one page", lead: "Every other page in this guide zooms in on one part of this map.", body: () => `${map()}
${steps([
    "<b>Pages.</b> Vercel sends the app to each browser. After that, the browsers do the work.",
    "<b>Live changes.</b> Typing, cursors and chat go through the messenger to the other person.",
    "<b>Saved work.</b> Code, chat and notes are stored in the database, so a refresh loses nothing.",
    "<b>The call.</b> Video and sound go straight between the two computers.",
  ])}
${note("search", "<b>Something is missing from this map on purpose:</b> a Pairlane server that holds a master key. The browsers speak to Supabase themselves and the database checks every request. There is no master key in the app to steal.")}`,
    tech: "The app is written in <b>TypeScript</b> with <b>Next.js</b>, <b>React</b> and <b>Tailwind CSS</b>. Browsers use Supabase’s public key. Access is decided by <b>row-level security</b> in PostgreSQL. The address helpers are public <b>STUN</b> servers run by Cloudflare and Google." },

  { part: "The idea", title: "Four roads for four kinds of traffic", lead: "Different things need different roads. Typing must be fast. Saved work must be safe. Video must be private. Untrusted code must go nowhere.", body: () => diagram(760, (d) => {
    const row = (y, n, title, why) => { d.num(11, y + 11, n); d.text(34, y, 640, `<b style="font-size:16px">${title}</b>`); d.text(34, y + 25, 640, why); };
    const P = (id, x, y, who) => d.box(id, x, y, 118, 54, { t: who, i: "person" }, who.startsWith("Maya") ? "maya" : "sam");
    row(0, 1, "The fast road: typing, cursors, new chat messages", "Quick, but the messenger keeps nothing. If a message is lost, the browsers notice and repair it.");
    P("a1", 34, 62, "Maya"); d.box("m1", 254, 62, 204, 54, { t: "Messenger", s: "are you both in this room?", i: "send" }, "base"); P("b1", 560, 62, "Sam");
    d.arrow("a1:r", "m1:l", { both: true }); d.arrow("m1:r", "b1:l", { both: true });
    d.line(0, 160, 678, 160);
    row(182, 2, "The safe road: saved work", "Slower, but it lasts. Every request is checked before a drawer opens.");
    P("a2", 34, 254, "Maya"); d.box("g2", 206, 254, 152, 54, { t: "Guard", s: "checks the pass", i: "passed" }, "base"); d.box("m2", 402, 254, 114, 54, { t: "Database", i: "sql" }, "base"); P("b2", 560, 254, "Sam");
    d.arrow("a2:r", "g2:l", { both: true }); d.arrow("g2:r", "m2:l", { both: true }); 
    d.arrow("b2:t", "g2:t", { both: true, via: [[619, 238], [282, 238]] });
    d.line(0, 342, 678, 342);
    row(364, 3, "The private road: video and sound", "Scrambled, so only these two computers can read it. No company in the middle, and no recording.");
    P("a3", 34, 426, "Maya"); P("b3", 560, 426, "Sam");
    d.arrow("a3:r", "b3:l", { both: true, width: 3, color: GREEN, label: "straight from one computer to the other" });
    d.line(0, 524, 678, 524);
    row(546, 4, "The closed road: running code", "The code runs on the computer of whoever pressed Run, and only the marks come out.");
    d.zone("z", 34, 612, 392, 132, "Inside one computer", "sam");
    d.box("a4", 50, 664, 128, 58, { t: "Page", s: "presses Run", i: "run" }); d.box("m4", 272, 664, 138, 58, { t: "Sealed box", s: "tries the code", i: "box" });
    d.arrow("a4:r:-14", "m4:l:-14", { label: "code", dy: -14 }); d.arrow("m4:l:+14", "a4:r:+14", { label: "marks", dy: 15 });
    P("b4", 560, 664, "Maya"); d.arrow("z:r:+13", "b4:l", { label: "marks", dy: -14 });
  }, "Four routes: messenger, database, direct call and sealed box"),
    tech: "Road 1 is one private <b>Supabase Realtime</b> channel per room. Road 2 is <b>PostgreSQL</b> over HTTPS. Road 3 is <b>WebRTC</b>. Road 4 is a <b>sandboxed iframe</b> with a <b>Web Worker</b> inside; the marks then travel to the other person on road 1." },

  { part: "The idea", title: "The life of one interview", lead: "From the first click to the day everything is deleted. Read from top to bottom.", body: () => diagram(812, (d) => {
    d.zone("zm", 0, 0, 214, 812, "Maya, interviewer", "maya"); d.zone("zp", 232, 0, 214, 812, "Pairlane", "base"); d.zone("zs", 464, 0, 214, 812, "Sam, candidate", "sam");
    const b = (id, lane, y, t, s, k, h = 62) => d.box(id, [14, 246, 478][lane], y, 186, h, { t, s }, k ?? "paper");
    b("a", 0, 46, "Signs in with GitHub"); b("b", 0, 132, "Creates a room", "and picks a first problem");
    b("c", 1, 132, "Makes a room", "two chairs, one secret link"); b("e", 0, 218, "Copies the link", "and sends it to Sam");
    b("f", 2, 218, "Opens the link", "types a name, no account"); b("g", 1, 304, "Checks the link", "and gives Sam the chair");
    b("h", 0, 390, "Joins the call", "and explains the problem"); b("i", 2, 390, "Joins the call", "and reads the problem");
    b("j", 0, 476, "Watches and chats", "writes private notes"); b("k", 1, 476, "Copies every change", "and saves as they go"); b("l", 2, 476, "Writes the code", "and presses Run tests");
    b("m", 0, 572, "Ends the room"); b("n", 1, 572, "Locks the room", "live connection closed"); b("o", 2, 572, "Can still read", "code and chat, no changes");
    b("p", 1, 658, "Waits", "until 30 days after the room was made"); b("q", 1, 744, "Deletes everything", "code, chat, notes, link", "dark", 54);
    d.arrow("a:b", "b:t"); d.arrow("b:r", "c:l"); d.arrow("c:b", "e:r", {}); d.arrow("e:b", "f:b", { via: [[107, 292], [571, 292]] });
    d.arrow("f:r", "g:r", { via: [[671, 249], [671, 335]] }); d.arrow("g:b:-30", "h:t", { }); d.arrow("g:b:+30", "i:t", { });
    d.arrow("h:b", "j:t"); d.arrow("i:b", "l:t"); d.arrow("j:r", "k:l", { both: true }); d.arrow("k:r", "l:l", { both: true });
    d.arrow("j:b", "m:t"); d.arrow("m:r", "n:l"); d.arrow("n:r", "o:l"); d.arrow("n:b", "p:t"); d.arrow("p:b", "q:t");
  }, "Steps of an interview in three lanes: Maya, Pairlane and Sam"),
    tech: "A demo room lives for 24 hours instead of 30 days. Expired rooms stop working at once and are deleted by a job that runs every day at 03:00 UTC." },

  { part: "Getting in", title: "Four ways to start", lead: "Only the person who creates real rooms needs an account. Everyone else can start in a few seconds.", body: () => diagram(560, (d) => {
    d.pill("s", 239, 0, 200, 46, { t: "Someone visits Pairlane" }); d.ask("q", 214, 84, 250, 64, "What do they want to do?");
    d.arrow("s:b", "q:t");
    const col = (k, x, l, a, b, c, kind) => {
      d.text(x, 192, 156, l, "c h"); d.box(`a${k}`, x, 234, 156, 78, a, kind); d.box(`b${k}`, x, 346, 156, 78, b, kind); d.pill(`c${k}`, x, 458, 156, 78, c, "ok");
      d.arrow(`a${k}:b`, `b${k}:t`); d.arrow(`b${k}:b`, `c${k}:t`);
    };
    col(1, 0, "Interview someone", { t: "Signs in with GitHub" }, { t: "Creates a room", s: "up to 20 a day" }, { t: "A real room", s: "lasts 30 days" }, "maya");
    col(2, 174, "Join an interview", { t: "Opens the link", s: "and types a name" }, { t: "Gets a guest pass", s: "no account" }, { t: "The empty chair", s: "in that one room" }, "sam");
    col(3, 348, "Just look around", { t: "Presses “Try it now”" }, { t: "Gets a guest pass", s: "no account" }, { t: "A private demo room", s: "lasts 24 hours" });
    col(4, 522, "Practise alone", { t: "Opens the problem list" }, { t: "Picks a problem", s: "no pass needed" }, { t: "The editor", s: "your code stays here" });
    for (const x of [78, 252, 426, 600]) d.arrow("q:b", [x, 188, "t"], { mid: 168 });
  }, "Four ways into Pairlane") + `
<div class="cols"><div><h3>What “Sign in with GitHub” means</h3><p>GitHub is a site where programmers already have accounts. Pairlane sends Maya there, GitHub asks “is it you?”, and sends back a note saying yes. Pairlane never sees the GitHub password.</p></div>
<div><h3>What a guest pass is</h3><p>A random number that says “the same visitor as before”. It lives in the browser. Clear the browser’s data and the pass is gone. Guests who are in no room are deleted after two days.</p></div></div>`,
    tech: "GitHub sign-in uses <b>OAuth with PKCE</b>. Guests use Supabase <b>anonymous sign-in</b>. Both give the browser a signed token that every request carries." },

  { part: "Getting in", title: "Opening an invite link", lead: "The link is the key to the room, so the database asks five questions before it lets anybody sit down.", body: () => diagram(170, (d) => {
    d.box("u", 0, 0, 678, 58, {}, "paper");
    d.text(0, 15, 678, `<span class="mono" style="font-size:16px">pairlane-app.vercel.app/join<b style="color:#b3261e">#</b><b style="color:#2f6580">4be1…c07a</b></span>`, "c");
    d.arrow([240, 98, "t"], [240, 58, "b"], { }); d.text(90, 102, 300, "<b>The address.</b> Tells the browser which page to open.", "c");
    d.arrow([499, 98, "t"], [499, 58, "b"], { }); d.text(410, 102, 268, "<b>The secret.</b> 64 random letters and digits. Browsers never send the part after # to a website.", "c");
  }, "Parts of an invite link") + diagram(560, (d) => {
    d.pill("s", 40, 0, 270, 46, { t: "Sam types a name and presses Join" }, "sam");
    const q = [["Tried too many times?", "“Wait ten minutes and try again.”", "bad"], ["Is the link wrong or too old?", "“This link does not work any more.”", "bad"], ["Already sitting in this room?", "Welcome back, straight in", "ok"], ["Has the interview ended?", "“This interview has ended.”", "bad"], ["Is someone else in the chair?", "“Someone has already joined.”", "bad"]];
    q.forEach(([t, r, k], n) => {
      const y = 78 + n * 84;
      d.ask(`q${n}`, 40, y, 270, 54, t); d.box(`r${n}`, 408, y + 2, 270, 50, { t: r }, k);
      d.arrow(n ? `q${n - 1}:b` : "s:b", `q${n}:t`, n ? { label: "no", at: 0.42 } : {}); d.arrow(`q${n}:r`, `r${n}:l`, { label: "yes" });
    });
    d.pill("e", 40, 500, 270, 54, { t: "Sam gets the chair" }, "ok"); d.arrow("q4:b", "e:t", { label: "no", at: 0.42 });
  }, "Five questions before joining"),
    tech: "This is one database function, <b>join_room</b>. Limits: 20 tries per person and 60 per internet address in ten minutes. If two people race for the last chair, a <b>row lock</b> makes them take turns, so only one can win." },

  { part: "Getting in", title: "Opening the room, and losing the internet", lead: "A room is always in one of three states. The app moves between them by itself, so nobody has to press “reconnect”.", body: () => diagram(330, (d) => {
    d.box("c", 0, 100, 178, 92, { t: "Connecting", s: "Read the room, the chat and the saved code" }, "soft");
    d.box("o", 262, 100, 178, 92, { t: "Online", s: "Every change is sent straight away" }, "ok");
    d.box("f", 500, 100, 178, 92, { t: "Offline", s: "Keep typing. Changes wait in the browser" }, "bad");
    d.arrow("c:r", "o:l", { label: "pass is good", dy: -26, w: 74 });
    d.arrow("o:r:-20", "f:l:-20", { label: "lost", dy: -14 });
    d.arrow("f:b", "o:b", { via: [[589, 262], [351, 262]], label: "internet is back: swap whatever each side missed", dy: 0, w: 190 });
    d.arrow([620, 100, "t"], [560, 100, "t"], { via: [[620, 54], [560, 54]], label: "try again after about 1, 2, 4, 8, then 15 seconds", dy: -22, w: 170 });
    d.arrow("c:b", [89, 290, "t"], { label: "not your room", at: .45 }); d.text(0, 294, 178, "“You are not in this room”", "c");
  }, "Connecting, online and offline") + `<h3>What happens in the first moments</h3>${steps([
    "The browser shows its pass and asks for the room. The database only answers if this person has a chair in it.",
    "It fetches the chat and the last saved code. For Maya it also fetches the invite link.",
    "It opens the room’s private channel. The messenger asks the database again: is this person in this room?",
    "It compares its code with the other browser’s and swaps anything missing.",
  ])}
${note("offline", "<b>If the internet drops, Sam can keep typing.</b> The code is on Sam’s own computer, not on a faraway screen. When the connection returns, both versions are combined and nothing is thrown away.")}`,
    tech: "Waiting a little longer after each failure is called <b>exponential backoff</b>. Opening the same room in a second tab closes the first one’s connection, so one person never appears twice. See <span class='mono'>src/lib/channel.ts</span> and <span class='mono'>src/lib/session.ts</span>." },

  { part: "Working together", title: "What happens when Sam presses a key", lead: "On the live site, a letter Sam types appears on Maya’s screen after about an eighth of a second. This is its journey.", body: () => diagram(500, (d) => {
    d.zone("zs", 0, 0, 200, 500, "Sam’s browser", "sam"); d.zone("zb", 239, 0, 200, 500, "Messenger", "base"); d.zone("zm", 478, 0, 200, 500, "Maya’s browser", "maya");
    d.box("a", 14, 44, 172, 76, { t: "Sam presses “x”", s: "It shows on Sam’s screen at once" });
    d.box("b", 14, 156, 172, 92, { t: "Writes a tiny note", s: "“Sam put an x after letter 41”" });
    d.box("c", 14, 284, 172, 92, { t: "Sends it", s: "First key at once. After that, a bundle five times a second" });
    d.box("e", 253, 284, 172, 92, { t: "Passes it on", s: "only inside this room’s private channel" }, "base");
    d.box("f", 492, 284, 172, 92, { t: "Adds the x", s: "in the right place, even if Maya typed too" });
    d.box("g", 492, 412, 172, 72, { t: "Maya sees the x", s: "next to Sam’s flag" }, "ok");
    d.box("h", 14, 412, 172, 72, { t: "Waits 1.5 seconds", s: "then saves (page 14)" }, "soft");
    d.arrow("a:b", "b:t"); d.arrow("b:b", "c:t"); d.arrow("c:r", "e:l"); d.arrow("e:r", "f:l"); d.arrow("f:b", "g:t"); d.arrow("c:b", "h:t", { dash: true });
  }, "The journey of one key") + `
<div class="cols"><div><h3>Why not send the whole page of code?</h3><p>A note about one letter is tiny. Sending everything each time would be slow, and if both people typed, the later copy would wipe out the earlier one.</p></div>
<div><h3>Why bundle the letters?</h3><p>The free plan allows 100 messages a second for the whole site. Bundling keeps each typing person to about five, and that includes the moving cursor.</p></div></div>
${note("time", "<b>Measured:</b> 123 milliseconds for a single key (the middle of 40 tries). A thousand milliseconds make one second. During steady typing it is 226, because letters wait for their bundle.")}`,
    tech: "The shared text is a <b>Yjs</b> document shown in the <b>CodeMirror 6</b> editor. Notes travel as Supabase <b>Broadcast</b> messages. See <span class='mono'>src/lib/collab.ts</span>." },

  { part: "Working together", title: "Two people type in the same spot", lead: "The hard part of a shared editor. Both screens must end up the same, although each person saw their own letter first.", body: () => {
    const L = (d, x, y, ch, who, k) => { const c = { m: ["#e3edf2", MAYA], s: ["#f8ead0", SAM], b: ["#fffdf8", "#8c7d6e"] }[k]; d.raw(`<rect x="${x}" y="${y}" width="44" height="50" rx="8" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.5"/>`); d.text(x, y + 3, 44, `<span class="mono" style="font-size:21px;font-weight:600">${ch}</span>`, "c"); d.text(x, y + 30, 44, `<span style="font-size:10.5px">${who}</span>`, "c"); };
    return diagram(520, (d) => {
      d.zone("zs", 0, 0, 316, 520, "Sam’s screen", "sam"); d.zone("zm", 362, 0, 316, 520, "Maya’s screen", "maya");
      for (const x of [112, 474]) { L(d, x, 44, "c", "no. 1", "b"); L(d, x + 48, 44, "a", "no. 2", "b"); }
      d.text(14, 58, 90, "Both start with the same"); d.text(376, 58, 90, "Both start with the same");
      d.arrow([158, 100, "b"], [158, 158, "t"], { label: "Sam adds t" , color: SAM }); d.arrow([520, 100, "b"], [520, 158, "t"], { label: "Maya adds r", color: MAYA });
      L(d, 88, 162, "c", "no. 1", "b"); L(d, 136, 162, "a", "no. 2", "b"); L(d, 184, 162, "t", "Sam 1", "s");
      L(d, 450, 162, "c", "no. 1", "b"); L(d, 498, 162, "a", "no. 2", "b"); L(d, 546, 162, "r", "Maya 1", "m");
      d.text(14, 220, 288, "For a moment the screens differ.", "c"); d.text(376, 220, 288, "For a moment the screens differ.", "c");
      d.arrow([206, 250, "b"], [474, 310, "t"], { via: [], color: SAM }); d.arrow([568, 250, "b"], [204, 310, "t"], { via: [], color: MAYA });
      for (const [id, x] of [["r1", 14], ["r2", 376]]) d.box(id, x, 312, 288, 74, { t: "Both use the same rule", s: "Every browser has a random number. The letter from the lower number goes first." }, "soft");
      for (const x of [62, 424]) { L(d, x, 422, "c", "no. 1", "b"); L(d, x + 48, 422, "a", "no. 2", "b"); L(d, x + 96, 422, "r", "Maya 1", "m"); L(d, x + 144, 422, "t", "Sam 1", "s"); }
      d.arrow("r1:b", [158, 420, "t"]); d.arrow("r2:b", [520, 420, "t"]);
      d.text(14, 484, 288, `<b style="color:${GREEN}">Same result</b>`, "c"); d.text(376, 484, 288, `<b style="color:${GREEN}">Same result</b>`, "c");
    }, "Both screens end with the same letters") + `
<div class="cols"><div><h3>The trick: every letter has a name tag</h3><p>A letter does not say “I am at position 3”, because positions move. It says “I am Sam’s first letter, and I come after letter 2”. That stays true whatever else happens.</p></div>
<div><h3>What it cannot do</h3><p>It never loses a letter, but it does not know what the two people <i>meant</i>. If both write the same line at once, both lines stay, and one of them has to be deleted by hand.</p></div></div>
${note("reset", "<b>Undo is personal.</b> If Maya presses undo, only Maya’s own changes are taken back, never Sam’s.")}`; },
    tech: "This kind of data is called a <b>CRDT</b> (conflict-free replicated data type). The starting code of a problem is added under one fixed number instead of a random one, so two people opening a room do not get it twice." },

  { part: "Working together", title: "When a message gets lost", lead: "The messenger is fast, but it does not promise that every message arrives. So the two browsers keep checking each other.", body: () => diagram(560, (d) => {
    d.zone("z1", 0, 0, 326, 560, "Noticed straight away", "soft"); d.zone("z2", 352, 0, 326, 560, "Noticed at the next pause", "soft");
    d.text(16, 36, 294, "Every message has a number."); 
    ["41", "42", "43"].forEach((n, k) => { const x = 28 + k * 94, lost = k === 1; d.raw(`<rect x="${x}" y="68" width="82" height="42" rx="8" fill="${lost ? "#fbe4df" : "#fffdf8"}" stroke="${lost ? RED : "#8c7d6e"}" stroke-width="1.5" ${lost ? 'stroke-dasharray="5 4"' : ""}/>`); d.text(x, 79, 82, lost ? `<b style="color:${RED}">42 lost</b>` : `<b>${n}</b>`, "c"); });
    d.ask("a", 28, 146, 270, 58, "Is a number missing?"); d.box("b", 28, 248, 270, 66, { t: "“Here is everything I have”", s: "sent to the other browser" }, "maya");
    d.box("c", 28, 358, 270, 66, { t: "“Then you are missing these”", s: "and only those are sent" }, "sam"); d.pill("e", 28, 476, 270, 54, { t: "Both are the same again" }, "ok");
    d.arrow([163, 110, "b"], "a:t"); d.arrow("a:b", "b:t", { label: "yes, 42" }); d.arrow("b:b", "c:t"); d.arrow("c:b", "e:t");
    d.text(368, 36, 294, "What if the very last message is lost? No later number arrives to give it away.");
    d.box("f", 380, 98, 270, 62, { t: "Typing stops for 1.2 seconds", s: "a short check goes out" }); d.ask("g", 380, 196, 270, 62, "Do the two summaries match?");
    d.box("h", 380, 312, 146, 92, { t: "No", s: "Swap what is missing, as on the left" }, "bad"); d.pill("j", 380, 476, 270, 54, { t: "Both are the same again" }, "ok");
    d.arrow("f:b", "g:t"); d.arrow("g:b:-62", "h:t"); d.arrow("h:b", [453, 476, "t"]); d.arrow([600, 258, "b"], [600, 476, "t"], { label: "yes" });
  }, "Two ways a lost message is noticed and repaired") + `
<div class="cols"><div><h3>What is in the summary?</h3><p>How many letters each person has added, and a short fingerprint of everything that was deleted. The fingerprint matters: an early version forgot deletions, and a test with lost messages found it.</p></div>
<div><h3>How do we know it works?</h3><p>A test throws messages away, repeats them and delivers them late, in 300 random patterns. It runs every time the project changes. A separate run of 2,000 patterns passed too.</p></div></div>`,
    tech: "Summaries are Yjs <b>state vectors</b> plus an order-independent hash of deletions. Messages may hold up to 180,000 characters. If a change is larger, it is saved first and the other browser is told to load the saved copy." },

  { part: "Working together", title: "Saving without a Save button", lead: "The code is stored a moment after typing stops. The tricky case is two browsers saving at the same time.", body: () => diagram(520, (d) => {
    d.box("a", 0, 0, 190, 70, { t: "Sam types", i: "code" }, "sam"); d.box("b", 244, 0, 190, 70, { t: "Keeps a spare copy", s: "in the browser, at once", i: "copy" }); d.box("c", 488, 0, 190, 70, { t: "Waits for a pause", s: "1.5 seconds, 5 at most", i: "time" });
    d.arrow("a:r", "b:l"); d.arrow("b:r", "c:l");
    d.box("e", 408, 118, 270, 66, { t: "Asks the database to save", s: "“I am changing version 7”" }); d.arrow("c:b", "e:t:+40");
    d.ask("q", 408, 232, 270, 70, "Is 7 still the newest version?"); d.arrow("e:b", "q:t");
    d.box("y", 408, 354, 270, 66, { t: "Saved as version 8", s: "the spare copy can go" }, "ok"); d.arrow("q:b", "y:t", { label: "yes" });
    d.pill("s", 408, 466, 270, 50, { t: "The screen says “Saved”", i: "saved" }, "ok"); d.arrow("y:b", "s:t");
    d.box("n", 0, 234, 250, 66, { t: "Someone saved first", s: "the database hands over version 8" }, "bad"); d.arrow("q:l", "n:r", { label: "no" });
    d.box("m", 0, 118, 250, 66, { t: "Combine both", s: "nothing is lost, then try again" }, "soft"); d.arrow("n:t", "m:b"); d.arrow("m:r", "e:l");
    d.zone("z", 0, 354, 350, 162, "The other person is a safety net", "maya");
    d.text(16, 388, 318, "Maya’s browser saves Sam’s changes too, but later: after 8 quiet seconds. If Sam’s tab closes, it does so <b>immediately</b>. So the last line is kept even if Sam closes the laptop too early.");
  }, "How saving works") + `
<div class="cols"><div><h3>Why the version number?</h3><p>Without it, the slower browser would replace newer work with its older copy. The number makes the database say “stop, look at this first”.</p></div>
<div><h3>What about chat and notes?</h3><p>A chat message is saved when it is sent. Notes are saved 0.8 seconds after Maya stops writing. If that fails, the page says so and tries again.</p></div></div>
${note("answer", "<b>Each language keeps its own code.</b> If Maya switches from JavaScript to Python and back, the JavaScript answer is still there.")}`,
    tech: "This is <b>compare-and-swap</b> (optimistic locking), tried up to six times. The code limit is 100,000 characters. See <span class='mono'>src/lib/snapshots.ts</span> and the database function <b>save_snapshot</b>." },

  { part: "Working together", title: "How a video call starts", lead: "Two computers that have never met must find each other. The messenger introduces them. Then it steps out of the way.", body: () => diagram(572, (d) => {
    const x = { m: 90, r: 339, s: 588 };
    d.box("m", 0, 0, 180, 48, { t: "Maya’s browser", i: "camera" }, "maya"); d.box("r", 249, 0, 180, 48, { t: "Messenger", i: "send" }, "base"); d.box("s", 498, 0, 180, 48, { t: "Sam’s browser", i: "camera" }, "sam");
    for (const k of Object.values(x)) d.line(k, 48, k, 512, { dash: true, color: "#b7a493" });
    const say = (y, n, from, t, c) => { const [a, b] = from === "m" ? [x.m, x.s] : [x.s, x.m]; d.arrow([a, y, "r"], [b, y, "l"], { color: c, label: t, dy: -15, solid: true }); d.num(a, y, n, from === "m" ? "maya" : "sam"); };
    d.box("p1", 0, 66, 180, 52, { t: "Join call", s: "browser asks: camera OK?" }); d.box("p2", 498, 66, 180, 52, { t: "Join call", s: "browser asks: camera OK?" });
    say(162, 1, "m", "“Hello, I am in the call.” “Me too.”", MAYA);
    say(212, 2, "m", "“These are the kinds of video I can send”", MAYA);
    say(262, 3, "s", "“Good, I can do that. These are mine”", SAM);
    d.box("h", 249, 294, 180, 58, { t: "Address helpers", s: "“this is how others see you”" }, "soft"); d.arrow([90, 323, "r"], "h:l", { both: true, dash: true }); d.arrow([588, 323, "l"], "h:r", { both: true, dash: true }); d.num(90, 323, 4, "maya"); d.num(588, 323, 4, "sam");
    say(394, 5, "m", "“You could reach me at these addresses”", MAYA); say(438, 5, "s", "“And me at these”", SAM);
    d.box("e1", 0, 492, 180, 66, { t: "Sees and hears Sam" }, "ok"); d.box("e2", 498, 492, 180, 66, { t: "Sees and hears Maya" }, "ok");
    d.arrow("e1:r", "e2:l", { both: true, width: 4, color: GREEN, label: "<b>6 &nbsp;A direct line opens</b>", dy: -17, solid: true }); d.text(200, 536, 278, "The messenger is no longer involved.", "c");
  }, "Six steps to start a call") + `
<div class="cols"><div><h3>Who speaks first?</h3><p>If both make the first offer at once, they talk over each other. So each browser gets a random number, and the higher one always makes the offer. In the picture that is Maya’s.</p></div>
<div><h3>And if a message is slow?</h3><p>After six seconds the same offer is repeated, not a new one. A new offer would make the answer that is already on its way useless.</p></div></div>
${note("camera", "<b>Turning the camera off really turns it off.</b> The app lets go of the camera, so its light goes out. If a camera is missing, the call still works with sound only.")}`,
    tech: "This is <b>WebRTC</b>. Steps 2 and 3 are the SDP offer and answer, step 5 is the exchange of ICE candidates, and the address helpers are STUN servers. The media is encrypted with DTLS-SRTP. See <span class='mono'>src/lib/call.ts</span>." },

  { part: "Working together", title: "When a direct line is impossible", lead: "Some networks do not let strangers’ computers call in. The app then says so plainly, and everything else keeps working.", body: () => diagram(420, (d) => {
    d.pill("s", 0, 0, 280, 48, { t: "Both sides have swapped addresses" }); d.box("t", 0, 84, 280, 62, { t: "Try every pair of addresses", s: "home network, outside address, and so on" });
    d.ask("q", 0, 184, 280, 66, "Does one of them work?"); d.pill("y", 0, 304, 280, 58, { t: "The call is on", i: "join-call" }, "ok");
    d.box("n", 398, 186, 280, 62, { t: "“No direct connection”", s: "after 25 seconds", i: "no-direct" }, "bad");
    d.box("k", 398, 84, 280, 62, { t: "Try again", s: "or use another network", i: "reset" }, "soft"); d.box("c", 398, 304, 280, 58, { t: "Chat and code keep working", i: "chat" }, "ok");
    d.arrow("s:b", "t:t"); d.arrow("t:b", "q:t"); d.arrow("q:b", "y:t", { label: "yes" }); d.arrow("q:r", "n:l", { label: "no" }); d.arrow("n:t", "k:b"); d.arrow("k:l", "t:r"); d.arrow("n:b", "c:t");
    d.arrow([60, 362, "b"], [0, 217, "l"], { via: [[60, 396], [-24, 396], [-24, 217]], dash: true, label: "drops later: up to 40 seconds to recover", seg: 1, dx: 186, dy: 2 });
  }, "What happens when a call cannot connect") + `
<h3>Why it happens: the front door that keeps moving</h3>` + diagram(200, (d) => {
    d.zone("a", 0, 0, 326, 200, "Most home networks", "ok"); d.zone("b", 352, 0, 326, 200, "Some offices and mobile networks", "bad");
    d.box("a1", 16, 46, 84, 56, { t: "Router" }); d.box("a2", 200, 40, 110, 30, { t: "helper" }, "soft"); d.box("a3", 200, 78, 110, 30, { t: "Sam" }, "sam");
    d.arrow("a1:r:-19", "a2:l", { label: "door 5" }); d.arrow("a1:r:+19", "a3:l", { label: "door 5" });
    d.text(16, 122, 294, "One door for everybody. What the helper saw is true for Sam too, so Sam can knock there.");
    d.box("b1", 368, 46, 84, 56, { t: "Router" }); d.box("b2", 552, 40, 110, 30, { t: "helper" }, "soft"); d.box("b3", 552, 78, 110, 30, { t: "Sam" }, "sam");
    d.arrow("b1:r:-19", "b2:l", { label: "door 5" }); d.arrow("b1:r:+19", "b3:l", { label: "door 9", color: RED });
    d.text(368, 122, 294, "A new door for each visitor. The helper’s answer is wrong for Sam. If both networks do this, no pair fits.");
  }, "A steady door and a moving door") + note("network", "<b>Check before the interview:</b> the page <b>pairlane-app.vercel.app/nettest</b> tells you which kind of network you are on."),
    tech: "The moving door is called <b>symmetric NAT</b>. The usual cure is a <b>TURN relay</b>, a server that passes the video along. It is left out because relays use a lot of data and can cost money, and this project must cost nothing." },
];
