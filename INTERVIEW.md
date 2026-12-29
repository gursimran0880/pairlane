# Talking about this project

Numbers here come from the README's measured results. If you re-measure, update both.

## Main design choices

| Choice | Alternatives | Why |
|---|---|---|
| Browsers talk to Supabase directly; Postgres row-level security is the only gatekeeper | An API server holding an admin key | One place to get access right, and no secret that could leak. The cost is that the SQL must be tested hard |
| Yjs, a CRDT | Operational transform; locking; last write wins | Merges offline and simultaneous edits without a central server deciding the order |
| Yjs over Supabase Broadcast, with our own small sync layer | A dedicated Yjs server; an existing provider package | Nothing else to host, private channels, and control over message count and loss handling |
| One Realtime channel per room for everything | One channel each for code, chat and calls | One membership check, one connection state, one thing to reconnect |
| Worker inside a sandboxed iframe | Worker alone; running code on a server | A plain worker shares our origin and could read IndexedDB or call our API as the user. A server would cost money and take on the risk |
| Direct WebRTC with STUN only | A paid relay or a media server | Free and private. Some network pairs cannot connect, so the app must say so clearly |
| A private demo copy for each visitor | One shared public demo room | Strangers never meet on a page linked from a resume |

## Hardest problems

**1. Lost deletions.** Broadcast can drop messages. My first repair compared Yjs state vectors, which say how much each side has. A test with random message loss still ended with two different documents. State vectors count insertions only, so a lost deletion left them equal. I added an order-independent fingerprint of all deletions to each check. Then 1 of 300 random patterns still failed: one side was ahead on insertions and behind on deletions, so it stayed quiet. After fixing that, 2,000 patterns passed. See `src/lib/collab.ts`.

**2. The last edit before closing the tab.** At first each person saved only their own edits. If a candidate typed and closed the tab within 1.5 seconds, and the interviewer then refreshed, the edit was gone. A two-browser test found it. Now the other side also saves, straight away when someone leaves. See `src/lib/snapshots.ts`.

**3. Two people pressing "Join call" at once.** Both sides could make offers, and one could answer an offer from a connection already replaced. Only the browser with the higher random id now makes offers, and each offer names its connection. A test joins at the same instant four times in a row. See `src/lib/call.ts`.

**4. Calls that never connected on a slow computer.** All four call tests began to fail on my laptop, and so did the live site. A trace showed Chrome taking about 3 seconds for each setup step while it looked for video hardware. My retry sent a new offer every 6 seconds, and each new offer made the answer still on its way useless, so the call could never finish. A retry now repeats the same offer, and a repeated offer gets the same answer. A test makes both browsers slow on purpose. See `src/lib/call.ts`.

**5. A frontend answer that never stops.** The worker trick does not work for a page, because a page needs the document. Removing the frame kept the app responsive, but the browser put the next preview into the same stuck process. Waiting did not help: Chrome kept that process for more than 9 seconds. Now every loop gets a small check before the page runs, and stops itself after a second. See `src/lib/loop-guard.ts`.

## Ten likely questions

**1. How do you stop a candidate reading the interviewer's notes?**
Notes are in their own table with a policy that requires the interviewer role, looked up from the membership table by the user id in the verified token. Hiding them in the interface is only cosmetic. The tests act as the candidate and try reading, counting, joining, updating and promoting themselves. I also broke the policy on purpose and checked that the tests fail.

**2. Why is it safe to run someone else's code?**
It runs in the reader's own browser, in a worker inside an iframe with `sandbox="allow-scripts"` and no `allow-same-origin`. That gives it an opaque origin, so there is no storage or session to read. A content security policy blocks the network. A test tries `fetch`, XHR, WebSocket, EventSource, `importScripts`, dynamic import, IndexedDB and caches while a local server counts connections. It counted none.

Python and SQL run in the same kind of worker. It has no network, so the page downloads their files and hands them over. The policy allows WebAssembly but not `eval`. A frontend answer needs a document, so it gets its own frame with the same rules. There the test found that Chrome and Edge open a connection before they block a visit. No data is sent, and the README lists it as a limit.

**3. How do you stop an endless loop?**
JavaScript cannot interrupt itself, so the code must be on another thread. The iframe starts a worker, sets a timer, and calls `terminate()` after 3 seconds. The page also has a backstop that removes the whole iframe. For Python the clock starts after Python has loaded. A frontend answer has no worker, so each of its loops gets a check that stops it.

**4. What happens if two people type in the same place?**
Each character has a unique id and a reference to its neighbours, so both browsers order concurrent insertions the same way. Nobody's text is lost, though the result may need tidying. Undo affects only your own edits.

**5. How do you stay within the message limits?**
A broadcast to one other person counts as two messages. The first edit after a pause goes out at once, and later ones are grouped every 200 ms with the cursor. That caps one person at about five sends a second, so a busy room uses about 20 of the 100 allowed. A test simulates 20 keys a second and checks the count.

**6. Both people insert the starting code. Why does it not appear twice?**
Each side builds the insertion with a fixed Yjs client id, computed from the problem, the language and the starting code. The two updates are identical, and applying the same update twice changes nothing.

**7. How does a removed candidate lose access immediately?**
Supabase checks channel permission when you join and then remembers it, so deleting the membership row is not enough. The channel name includes a number stored on the room. Removing someone raises it, everyone moves to the new channel, and the database refuses the removed person there.

**8. When does the call fail, and what would you change?**
When both networks give each destination a different port, the address learned from STUN is useless to the other person. After 25 seconds the app says there is no direct connection, and chat and code continue. The fix is a TURN relay, which I left out because it can cost money.

**9. Why does `join_room` return an error value instead of raising an error?**
It counts attempts to stop people guessing links. In Postgres, raising an error rolls back the whole transaction, including the counter, so failed guesses would never be counted. Returning a status keeps the count.

**10. What would you do differently at a larger scale?**
Add TURN. Move document sync to a dedicated WebSocket server, which would avoid the message quota and could save on the server side. Run a trusted copy of the tests elsewhere if results had to be proof. Add error reporting and connection success rates, because today I would only learn about failed calls from users.
