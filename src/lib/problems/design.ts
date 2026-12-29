import type { Problem } from "./types.ts";

const notes = `# Questions to ask first


# What it must do


# Numbers (people, requests, storage)


# Main parts and how they talk


# Data and how it is stored


# What breaks first, and what then


# What I would leave out of version one

`;
const talk = (slug: string, title: string, difficulty: Problem["difficulty"], statement: string): Problem => ({
  slug, title, category: "System design", difficulty, statement, functionName: "notes", starters: { text: notes }, tests: [],
});

/** For talking through together. Nothing runs, so there are no tests. */
export const DESIGN: Problem[] = [
  talk("design-short-links", "Short links", "Medium",
    "Design a service that turns a long web address into a short one and sends visitors to the original.\n\nPeople create `1 million` links a day, and each link is opened `100` times on average.\n\nTalk about how you create short codes that never clash, where you keep them, and how a popular link stays fast. Then: how would you count clicks, and stop people from hiding harmful links?"),
  talk("design-rate-limiter", "Rate limiter", "Medium",
    "Design a limiter that allows each customer `100` requests a minute to a public API. It runs on `20` servers.\n\nTalk about how you count, where the counts live, and what happens at the edge of a minute. Then: what should happen when the store that holds the counts is down?"),
  talk("design-shared-editor", "Shared code editor", "Hard",
    "Design an editor in which several people change the same document at the same time, like the one you are using now.\n\nTyping must feel instant even on a slow connection, and everybody must end up with the same text.\n\nTalk about how edits are merged, what is sent and how often, and how the document is saved. Then: what happens to somebody who works offline for an hour?"),
  talk("design-notifications", "Notifications", "Hard",
    "Design a service that sends email, push and in-app notifications for a shop with `10 million` customers.\n\nAn order update must arrive within seconds. A sale announcement goes to everybody and may take an hour.\n\nTalk about how one kind does not slow down the other, how you avoid sending twice, and how people turn things off. Then: what do you do when the email provider is down?"),
];
