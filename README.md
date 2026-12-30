# Pairlane

[![CI](https://github.com/gursimran0880/pairlane/actions/workflows/ci.yml/badge.svg)](https://github.com/gursimran0880/pairlane/actions/workflows/ci.yml)

Live coding interviews in one browser tab: a two-person video call, chat, and a shared code editor with tests that run in the browser.

**Live:** https://pairlane-app.vercel.app (choose "Try it now"; no sign-up). See [What has been tested](#what-has-been-tested).

**New to the project?** [How Pairlane works](docs/Pairlane-architecture.pdf) is a 33-page illustrated guide to the whole architecture. It needs no knowledge of programming.

## The problem

A remote coding interview usually needs three tools: a call, a shared editor and somewhere to run the code. The candidate has to install or sign in to things at the worst possible moment. Pairlane puts all of it behind one link, with no account for the candidate, and costs nothing to run.

## How it works

```mermaid
flowchart LR
  subgraph A[Interviewer's browser]
    A1[Editor + Yjs]
    A2[Sandboxed iframe > worker<br/>runs untrusted code]
    A3[WebRTC]
  end
  subgraph B[Candidate's browser]
    B1[Editor + Yjs]
    B3[WebRTC]
  end
  V[Vercel<br/>serves the pages only]
  subgraph S[Supabase]
    R[Realtime<br/>private channel per room]
    P[(Postgres<br/>row-level security)]
    U[Auth<br/>GitHub or guest]
  end
  STUN[Public STUN servers]
  A1 <-->|edits, cursors, chat, call setup| R <--> B1
  A1 -->|snapshots, messages, notes| P
  A3 <-->|video and sound, direct, encrypted| B3
  A3 -.->|what is my public address?| STUN
  V --> A
  V --> B
```

- **No secret keys.** Browsers talk to Supabase directly with the public key. Postgres row-level security decides what each person can read or change. The web server never sees code, chat or invite tokens.
- **Editing** uses Yjs. Changes are grouped into at most five messages a second per person, cursor moves included. A counter and a check after each pause detect lost messages and repair them.
- **Saving:** the document is saved 1.5 seconds after typing stops, with a compare-and-swap so two saves can never overwrite each other. A copy stays in the browser until the server confirms.
- **Running code:** an iframe with an opaque origin and no network starts a new worker for every run, and ends it after 3 seconds. JavaScript runs as it is, TypeScript after its types are removed, Python in [Pyodide](https://pyodide.org) and SQL in [SQLite](https://sqlite.org), both as WebAssembly. The app serves these files itself.
- **Frontend answers** open as a page in their own sandboxed iframe, with a preview. Only the person who presses Run sees one.
- **Calls** go directly between the two browsers. Nothing is recorded.

## Problems and languages

| Category | Problems | Languages |
|---|---|---|
| Algorithms | 15 | JavaScript, TypeScript, Python |
| Debugging | 5 | JavaScript, TypeScript, Python |
| Practical JavaScript | 6 | JavaScript, TypeScript |
| SQL | 7 | SQLite |
| Frontend | 5 | HTML, CSS and JavaScript, with a live preview |
| System design | 4 | Written notes, nothing to run |

Problems live in [`src/lib/problems`](src/lib/problems). `npm run db:bundle` turns them into SQL for the database. Every one that has tests also has a reference answer in [`tests/solutions.ts`](tests/solutions.ts), in each language it offers. The browser tests check that the answer passes and that the starting code does not.

## Set up

You need Node 22 and a free [Supabase](https://supabase.com) project. No payment card.

1. `npm install`
2. In Supabase, open **SQL Editor**, paste all of [`supabase/setup.sql`](supabase/setup.sql), and run it once.
3. Under **Authentication > Sign In / Providers**, turn on **Anonymous sign-ins**. Turn on **GitHub** with the ID and secret of a GitHub OAuth app whose callback is the URL shown there.
4. Under **Authentication > URL Configuration**, set the Site URL to `http://localhost:3002` and add `http://localhost:3002/**` as a redirect URL.
5. Under **Realtime > Settings**, turn **off** "Allow public access".
6. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key. Never use a secret key here.
7. `npm run dev`, then open http://localhost:3002

To deploy, import the repository in Vercel, add the same two variables, and add the site's address to the Supabase URL settings.

## Tests

| Command | What it does |
|---|---|
| `npm test` | Unit tests, and security tests that run the real migrations on an in-process Postgres |
| `npm run test:e2e` | Browser tests in your installed Chrome and Edge, against a local stand-in for Supabase |
| `npm run measure -- <url>` | Measures calls and keystrokes on a running site |
| `npm run guide` | Builds the PDF guide again from `docs/guide`, and stops with an error if a text no longer fits |

GitHub Actions runs these, and repeats the security and room tests on the real Supabase services in Docker.

## Measured results

Measured on 28 December 2026 with `npm run measure`: the live site and a local build, with Chrome and Edge as the two people **on one Windows laptop**.

- **Live site:** edits and call setup travel over the internet to Supabase (in Ireland) and back. The video itself stays inside the laptop, so this does not show call quality between two networks.
- **Local stand-in:** no internet at all. This is the cost of the code alone.

| | Live: middle | Live: 95th percentile | Samples | Local: middle | Local: 95th percentile | Samples |
|---|---|---|---|---|---|---|
| One key to the other screen | 123 ms | 129 ms | 40 | 11 ms | 19 ms | 40 |
| Steady typing to the other screen, including grouping | 226 ms | 316 ms | 150 | 110 ms | 201 ms | 150 |
| Call connects, one joins after the other | 302 ms | 316 ms | 14 | 76 ms | 95 ms | 18 |
| Call connects, both join at once | 311 ms | 347 ms | 16 | 98 ms | 130 ms | 20 |
| First call after opening the browser | 1300 ms | | 1 | 1952 ms | | 1 |

The first-call row is a single sample each and varies a lot between runs.

A call between two different networks connected (see below), but its times were **not measured**.

## What has been tested

- 353 unit and database tests, including 300 random patterns of lost, repeated and late messages. (A separate run of 2,000 patterns also passed.)
- 62 browser tests against the local stand-in, in Chrome and Edge: every problem's reference answer in every language, the language menu and problem list, light and dark themes, phone sizes, editing, refresh, offline work, chat, roles, a call with real moving video and audible sound from simulated devices, a blocked call, and attempts to escape the code sandbox.
- GitHub Actions runs all of these on every push, and runs the room, call and database tests again on a fresh copy of Supabase in Docker.
- On the live site: 38 browser tests on 29 December 2026, covering the languages, the code sandbox, two people switching language and problem, and one call between two browsers on one laptop.
- By hand on the live site: a direct call connected between a laptop on home Wi-Fi and a phone on mobile data. One pair of networks, so others may still fail.
- By hand on the live site: GitHub sign-in, creating a room, a guest joining without an account, and private notes. The notes survived a reload, and the guest's own database access returned none of them.

Not tested yet: whether the daily cleanup deletes old rooms on the live database (its first scheduled run succeeded, but no room was old enough yet), automated tests on a real phone, Safari, and Firefox.

## Known limits

- **TypeScript types are removed, not checked.** A type mistake does not stop the code from running.
- **The first Python run downloads about 6 MB.** Later visits use the browser's copy.
- **No Java, C++ or Go.** Running them free would need a server for untrusted code, or downloads too large for a phone.
- **A frontend preview can open an empty connection.** Chrome and Edge connect to a server before they apply the rule that blocks the visit. No data is sent, but that server could see the address of the person who pressed Run.
- **A page that hangs on purpose** can block further previews until the browser ends it. The app itself keeps working.
- **Some calls cannot connect.** There is no relay, so two strict networks (often mobile data or an office) may have no direct route. The app says so, and chat and code keep working. `/nettest` checks a network in advance.
- **Test results can be faked by the person running them.** Tests share a worker with the code they check. The interviewer sees the code and can run it too.
- **A script that uses huge amounts of memory** can still crash its browser tab. The time limit does not cover memory.
- **Free-plan ceilings:** Supabase Realtime allows 100 messages a second and 2 million a month. Two people typing nonstop use about 20 a second, so about five such rooms at once and roughly 28 hours of nonstop typing a month. Guest sign-ins are limited to 30 an hour per address.
- **Supabase pauses free projects** after about a week of low activity. The owner has to restore it by hand.
- Vercel's free plan is for personal, non-commercial use.
- Two people per room. Real rooms are deleted after 30 days, demo rooms after 1 day.

## Next steps

A call relay (TURN), screen sharing, session replay, languages that need a server (Java, C++, Go), scorecards, and group calls.

## Credits

Built with [Next.js](https://nextjs.org), [Supabase](https://supabase.com), [Yjs](https://yjs.dev), [y-codemirror.next](https://github.com/yjs/y-codemirror.next), [CodeMirror](https://codemirror.net), [Pyodide](https://pyodide.org) (MPL-2.0), [sql.js](https://sql.js.org), [Sucrase](https://github.com/alangpierce/sucrase), [Acorn](https://github.com/acornjs/acorn), [Tailwind CSS](https://tailwindcss.com), [PGlite](https://pglite.dev), [Playwright](https://playwright.dev) and [Vitest](https://vitest.dev). STUN servers by Cloudflare and Google. Written with Claude Code.
