import { test, type Problem } from "./types.ts";

/** Checks run inside the preview page, with the helpers from public/runner/web.js. */
const check = (name: string, code: string) => test(name, [code], true);

export const FRONTEND: Problem[] = [
  {
    slug: "ui-counter",
    title: "Counter with limits",
    category: "Frontend",
    difficulty: "Easy",
    statement:
      "Make the counter work. `Add` and `Remove` change the number by one, and it stays between `0` and `5`.\n\nDisable a button when it cannot be used. Keep the ids that are already there, because the tests use them.",
    functionName: "page",
    starters: {
      html: `<style>
  body { font-family: system-ui; padding: 24px; }
  button { padding: 8px 16px; }
</style>

<p>Count: <strong id="count">0</strong></p>
<button id="remove">Remove</button>
<button id="add">Add</button>

<script>
  // Write your solution here
</script>
`,
    },
    tests: [
      check("starts at 0 with Remove disabled", `expect(text("#count") === "0", "The count should be 0."); expect($("#remove").disabled, "Remove should be disabled at 0."); expect(!$("#add").disabled, "Add should be enabled.");`),
      check("adds and removes", `click("#add"); click("#add"); click("#remove"); expect(text("#count") === "1", "Two adds and one remove should give 1, not " + text("#count") + "."); expect(!$("#remove").disabled, "Remove should be enabled at 1.");`),
      check("stops at 5", `for (let i = 0; i < 8; i++) click("#add"); expect(text("#count") === "5", "The count should stop at 5, not " + text("#count") + "."); expect($("#add").disabled, "Add should be disabled at 5.");`),
    ],
  },
  {
    slug: "ui-todo",
    title: "To-do list",
    category: "Frontend",
    difficulty: "Medium",
    statement:
      "Finish this to-do list.\n\nSubmitting the form adds an `li` to `#list` and clears the box. Ignore empty text. Each item has a `Delete` button that removes it. `#left` shows how many items there are.\n\nTreat the text as untrusted: `<b>hi</b>` must appear exactly as typed.",
    functionName: "page",
    starters: {
      html: `<style>
  body { font-family: system-ui; padding: 24px; max-width: 24rem; }
  li { display: flex; justify-content: space-between; padding: 6px 0; }
</style>

<form id="form">
  <label>New task <input id="task"></label>
  <button>Add</button>
</form>
<ul id="list"></ul>
<p><span id="left">0</span> left</p>

<script>
  // Write your solution here
</script>
`,
    },
    tests: [
      check("adds a task", `type("#task", "Milk"); submit("#form"); expect($$("#list li").length === 1, "There should be one item."); expect(text("#list li").includes("Milk"), "The item should show its text."); expect($("#task").value === "", "The box should be empty again."); expect(text("#left") === "1", "The number left should be 1.");`),
      check("ignores empty text", `type("#task", "   "); submit("#form"); expect($$("#list li").length === 0, "Blank text should not add an item.");`),
      check("deletes the right one", `for (const t of ["One", "Two", "Three"]) { type("#task", t); submit("#form"); } click($$("#list li")[1].querySelector("button")); const left = $$("#list li").map((l) => l.textContent); expect(left.length === 2 && left[0].includes("One") && left[1].includes("Three"), "Only the second item should be gone."); expect(text("#left") === "2", "The number left should be 2.");`),
      check("shows HTML as text", `type("#task", "<b>hi</b>"); submit("#form"); expect($$("#list li").length === 1, "There should be one item."); expect($$("#list b").length === 0, "The text became a real element."); expect(text("#list").includes("<b>hi</b>"), "The text should appear as typed.");`),
    ],
  },
  {
    slug: "ui-tabs",
    title: "Tabs for everyone",
    category: "Frontend",
    difficulty: "Medium",
    statement:
      "Make these tabs work with a mouse, a keyboard and a screen reader.\n\nOnly the panel of the chosen tab is visible. The chosen tab has `aria-selected=\"true\"` and the others `\"false\"`. The right and left arrow keys move to the next and previous tab, choose it and focus it, and wrap around at the ends.",
    functionName: "page",
    starters: {
      html: `<style>
  body { font-family: system-ui; padding: 24px; }
  [role="tab"][aria-selected="true"] { font-weight: 700; }
</style>

<div role="tablist" aria-label="Account">
  <button role="tab" id="t1" aria-controls="p1">Profile</button>
  <button role="tab" id="t2" aria-controls="p2">Billing</button>
  <button role="tab" id="t3" aria-controls="p3">Security</button>
</div>
<section role="tabpanel" id="p1" aria-labelledby="t1">Your name and photo</section>
<section role="tabpanel" id="p2" aria-labelledby="t2">Your invoices</section>
<section role="tabpanel" id="p3" aria-labelledby="t3">Your password</section>

<script>
  // Write your solution here
</script>
`,
    },
    tests: [
      check("starts with the first tab", `expect(visible("#p1") && !visible("#p2") && !visible("#p3"), "Only the first panel should be visible."); expect($("#t1").getAttribute("aria-selected") === "true" && $("#t2").getAttribute("aria-selected") === "false", "aria-selected should match.");`),
      check("a click changes the panel", `click("#t2"); expect(!visible("#p1") && visible("#p2"), "Only the second panel should be visible."); expect($("#t2").getAttribute("aria-selected") === "true" && $("#t1").getAttribute("aria-selected") === "false", "aria-selected should follow.");`),
      check("the right arrow moves on", `$("#t1").focus(); key("#t1", "ArrowRight"); expect(visible("#p2"), "The second panel should be visible."); expect(document.activeElement === $("#t2"), "The second tab should have the focus.");`),
      check("arrows wrap around", `$("#t1").focus(); key("#t1", "ArrowLeft"); expect(visible("#p3"), "Left from the first tab should go to the last."); key("#t3", "ArrowRight"); expect(visible("#p1"), "Right from the last tab should go to the first.");`),
    ],
  },
  {
    slug: "ui-sign-up",
    title: "Friendly form errors",
    category: "Frontend",
    difficulty: "Medium",
    statement:
      "Check this form before it is sent.\n\nThe email needs an `@` with text on both sides, and the password needs at least `8` characters. On submit, show a message in `#email-error` or `#password-error`, set `aria-invalid=\"true\"` on the box, and focus the first box with a problem.\n\nA message goes away as soon as its box is fixed. When everything is right, show `Welcome!` in `#done`.",
    functionName: "page",
    starters: {
      html: `<style>
  body { font-family: system-ui; padding: 24px; }
  label, input { display: block; margin-top: 8px; }
  .error { color: #b00020; min-height: 1.2em; }
</style>

<form id="form" novalidate>
  <label for="email">Email</label>
  <input id="email" aria-describedby="email-error">
  <div class="error" id="email-error"></div>
  <label for="password">Password</label>
  <input id="password" type="password" aria-describedby="password-error">
  <div class="error" id="password-error"></div>
  <button>Create account</button>
</form>
<p id="done" role="status"></p>

<script>
  // Write your solution here
</script>
`,
    },
    tests: [
      check("shows both problems", `submit("#form"); expect(text("#email-error") && text("#password-error"), "Both messages should show."); expect($("#email").getAttribute("aria-invalid") === "true", "The email box should be marked invalid."); expect(document.activeElement === $("#email"), "The email box should have the focus."); expect(!text("#done"), "It should not say Welcome.");`),
      check("only the password is wrong", `type("#email", "a@b.co"); type("#password", "short"); submit("#form"); expect(!text("#email-error") && text("#password-error"), "Only the password message should show."); expect(document.activeElement === $("#password"), "The password box should have the focus.");`),
      check("needs text on both sides of the @", `type("#password", "long enough"); for (const bad of ["@b.co", "a@", "ab.co"]) { type("#email", bad); submit("#form"); expect(text("#email-error"), bad + " should not be accepted."); }`),
      check("a fixed box loses its message", `submit("#form"); type("#email", "a@b.co"); expect(!text("#email-error"), "The email message should be gone."); expect($("#email").getAttribute("aria-invalid") !== "true", "The email box should no longer be invalid."); expect(text("#password-error"), "The password message should stay.");`),
      check("accepts a good form", `type("#email", "a@b.co"); type("#password", "long enough"); submit("#form"); expect(text("#done") === "Welcome!", "It should say Welcome!");`),
    ],
  },
  {
    slug: "ui-card-grid",
    title: "Responsive cards",
    category: "Frontend",
    difficulty: "Easy",
    statement:
      "Use CSS only. Lay out the cards in a grid with a `16px` gap.\n\nShow one column when the page is narrower than `500px`, and three equal columns from `500px` up. Cards in the same row have the same height, and a long word must not stretch its column.",
    functionName: "page",
    starters: {
      html: `<style>
  body { font-family: system-ui; margin: 0; padding: 16px; }
  .card { border: 1px solid #ccc; border-radius: 8px; padding: 12px; }
  /* Write your solution here */
</style>

<div class="cards">
  <article class="card"><h2>Fast</h2><p>Opens at once.</p></article>
  <article class="card"><h2>Calm</h2><p>No pop-ups, no noise, and nothing that moves unless you ask for it.</p></article>
  <article class="card"><h2>Clear</h2><p>Donaudampfschifffahrtsgesellschaftskapitaen</p></article>
  <article class="card"><h2>Open</h2><p>Read the code.</p></article>
</div>
`,
    },
    tests: [
      check("three equal columns when wide", `await width(700); const b = $$(".card").map((c) => c.getBoundingClientRect()); expect(Math.abs(b[0].top - b[2].top) < 1 && b[3].top > b[0].top, "There should be three cards in the first row."); expect(Math.abs(b[0].width - b[1].width) < 1 && Math.abs(b[1].width - b[2].width) < 1, "The columns should have the same width: " + b.slice(0, 3).map((x) => Math.round(x.width)).join(", ") + ".");`),
      check("a 16px gap", `await width(700); const b = $$(".card").map((c) => c.getBoundingClientRect()); expect(Math.abs(b[1].left - b[0].right - 16) < 1, "The space between columns should be 16px."); expect(Math.abs(b[3].top - b[0].bottom - 16) < 1, "The space between rows should be 16px.");`),
      check("same height in a row", `await width(700); const b = $$(".card").map((c) => c.getBoundingClientRect()); expect(Math.abs(b[0].height - b[1].height) < 1, "Cards in a row should have the same height."); expect(b[3].top > b[0].top, "The fourth card should be in the second row.");`),
      check("one column when narrow", `await width(400); const b = $$(".card").map((c) => c.getBoundingClientRect()); expect(b.every((x, i) => !i || Math.abs(x.top - b[i - 1].bottom - 16) < 1), "Every card should be 16px below the last one."); expect(b[0].width > 300, "Cards should fill the width.");`),
    ],
  },
];
