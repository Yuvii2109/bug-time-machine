# CONTRACTS: the shared interfaces of Bug Time Machine

*Version 2 · written Dec 7, revised Dec 8, 2026, before the event · copied into the repo on Thu Dec 17 as part of the first commit, `4481850` ("docs: plans written before the event"), and corrected in place on Dec 17 for Darwaza as built (the read-only submodule `darwaza/`). This file is design, not code. It contains type declarations, function signatures without bodies, example JSON, constants and shell commands only. Behaviour is described in words with exact names and values; nothing here is meant to be pasted into a source file except the declarations and constants of section 3.*

Source of truth above this file: `plan.md` (the team plan). This file turns plan.md into exact names, types, routes, items and IDs. Where plan.md leaves a choice open, this file makes it and marks it **DECIDED HERE**.

---

## 0. How to use this file

**Who reads it.** Yuvraj (Y, Mac), Sachin (A, Mac) and Samarth (B, Windows), and the AI assistants they use (Claude Code, GitHub Copilot agent mode, Google Antigravity). Weak models included: every name, path, type, status code and string below is exact. Do not paraphrase them.

**How to use it while coding.**
1. Find your task ID in section 10 (for example `A-T03a`). Your own plan file (`docs/PLAN-A-engine.md`, `docs/PLAN-B-frontend.md`, `docs/PLAN-Y-capture.md`) tells you which sections of this file the task uses.
2. Use the exported names, file paths, types and JSON shapes from this file exactly. Never invent a new name for something this file already names.
3. Import shared types from `@btm/shared`. Never re-declare a type from section 3 in another package.
4. If something you need is not in this file, stop and ask Yuvraj in the team chat. Do not guess.
5. If BTM code and this file disagree, this file wins until a contract change (below) is merged. Exception: Darwaza (the read-only submodule `darwaza/`, packages `@darwaza/api` and `@darwaza/web`) was built before the event. For anything Darwaza defines (export names, route keys, the header `x-darwaza-user`, the sessionStorage key `darwaza.userId`, error codes and `ERROR_MESSAGES`, DynamoDB item shapes, `data-testid` and `aria-label` markers, its ports 5180 and 8780), Darwaza's code as pinned at `darwaza/` (commit `619c1d8`, tag `pre-event-2026-12-16`) wins over this file and over every plan. Darwaza's own contract is `darwaza/docs/SEAMS.md`. Change BTM code to fit Darwaza; never change Darwaza.

**The change rule.** A contract changes only through one pull request that:
1. edits `docs/CONTRACTS.md` **and** the matching code in `packages/shared` in the same PR;
2. has the title prefix `contract:` (for example `contract: add 'reported' to CapsuleStatus`);
3. is approved by **both** other teammates (not just one);
4. is announced in the team chat with the PR link before Yuvraj merges it (only Yuvraj can merge into `main`).

Any other PR that changes an exported name, a type in section 3, a route, a header, a status code, an error code, a DynamoDB key or a constant in section 3.12 is wrong, even if it compiles. Reviewers reject it.

A `contract:` PR changes BTM contracts only. No PR of any kind edits, adds or deletes a file under `darwaza/`, edits `.gitmodules`, or moves the `darwaza` submodule pin (commit `619c1d8`, tag `pre-event-2026-12-16`); reviewers reject such a PR. The only change to Darwaza during the event is Yuvraj's `demo/fixed` branch in the Darwaza repo itself (1.4); it is never merged, and no BTM PR pins it.

**Words.** For the glossary (capsule, episode, stand-in, flip, shadow probe, and so on) see section 11.

**Test data (every file, every task).**
- Emails: `@example.com` or `@example.org` addresses, or the plan's fictional persona `Tanvi.Rathod@Outlook.com`, only where a table or example in this file already uses it, or in the fingerprint, describe, scene-facts and fake-engine test tables of a card. Case and spacing variants of the persona email used as test inputs (for example `tanvi.rathod@outlook.com`, or PLAN-B's FE1 to FE5) are allowed in those same tables; copy them exactly. The playground's disposable address `someone@mailinator.com` (5.3.11, 9.2) and its case and spacing variants may appear in the test tables, fixtures and mock routes of a card that names them, and in the bug 6 `tryIt` text that `scripts/pin-playground.ts` copies from 5.3.11.
- Names: the made-up names in this file only (Ashok Bhadra, Kiran Rao, Asha Menon, सुनीता देवी, राहुल शर्मा, José Mañas, and so on).
- Phone: the one test number `+91 98765 43210` (used by F22, SC5, 5.3.6, the seed and the mock), only where a card or table lists it. Any other phone number in code, tests, fixtures or examples is a review blocker. The test number is never dialled, never sent an SMS and never shown on screen in the video.

---

## 1. Repo layout

### 1.1 Owners

- **Y** = Yuvraj (Mac), GitHub `@Yuvii2109`. **A** = Sachin (A, Mac), GitHub `@Sachin78278`. **B** = Samarth (B, Windows), GitHub `@Samarth-254`. These are the real logins (commit 2, `6e1a9b7`, filled them in everywhere). The repo is `https://github.com/Yuvii2109/bug-time-machine` (private; Sachin and Samarth are collaborators with Write access and push their branches to it). Task IDs keep the letters (`A-Txx` is Sachin's, `B-Txx` is Samarth's) and branch prefixes stay `a/`, `b/`, `y/`.
- "Owner" means: the person who writes the file and reviews any change to it. CODEOWNERS mirrors this table for visibility only (no required code-owner reviews; see `docs/REPO-SETUP.md`).
- A file listed with two owners has one owner per part, as described in its row.
- **Cross-owner edits** (one person editing another's file at a planned time) are listed in 1.4. Any other cross-owner edit needs the owner's OK in the PR.
- `darwaza/` (git submodule of `https://github.com/Yuvii2109/darwaza`, pinned at commit `619c1d8`, tag `pre-event-2026-12-16`; added at BOOT in commit `41ab1d3`) and `.gitmodules`: owner Y. `darwaza/` is READ-ONLY for every AI and every teammate: never create, edit, delete or reformat a file under it, and never run `npm install` or `npm ci` inside it (run npm from the repo root only). Only Yuvraj (a human, never an AI) changes the submodule: its pin, its URL, `.gitmodules`. A teammate only fetches it: clone with `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git`, then `cd bug-time-machine` and `git config submodule.recurse true` (on Windows, run `git config --global core.longpaths true` before cloning); if the clone has an empty `darwaza/`, run `git submodule update --init`. An AI may run only `git submodule status`. Its output must be one line that starts with a space, then `619c1d8`, then ` darwaza` (whatever follows, such as `(pre-event-2026-12-16)` or `(heads/main)`, does not matter). If not, stop and tell Yuvraj.

### 1.2 Folder tree, down to file level

Task IDs in brackets are the tasks that create the file (section 10). "→" means "later changed by". "First commit" and "commit 1" are the same commit: the handoff folder, pushed to `main` on Dec 17 (`4481850`). "Commit 3" is the CODEOWNERS and workflows commit (`c1d23fe`). "BOOT" is Yuvraj's setup before the first card. BOOT is done: commits 1 to 4 (`4481850`, `6e1a9b7` real logins, `c1d23fe`, `41ab1d3` the `darwaza/` submodule) are on `main`, and CI is green. Yuvraj's first card has two parts (10.1 rule 1): **Y-T01a** is the skeleton, merged by 09:30; **Y-T01b** adds the shared helpers, the fixtures and the script guard, merged by 10:00.

```text
/                                           (repo root)
├── .gitattributes                          Y [Y-T01a]   one line: * text=auto eol=lf
├── .gitignore                              Y [Y-T01a]
├── .npmrc                                  Y [Y-T01a]   root only; one setting: ignore-scripts set to true (below the tree)
├── .gitmodules                             Y [BOOT, commit 41ab1d3]   one entry: path darwaza, url https://github.com/Yuvii2109/darwaza.git (https, never git@github.com:, so CI fetches it with no key)
├── darwaza/                                READ-ONLY git submodule (Darwaza repo, commit 619c1d8, tag pre-event-2026-12-16), added by Y at BOOT (commit 41ab1d3); nobody edits anything under it
│   ├── apps/darwaza-api/                   @darwaza/api: Darwaza's Lambda code (src/), local dev API (local/, port 8780), its own tests
│   └── apps/darwaza-web/                   @darwaza/web: Darwaza's React UI (screens, routes, session, api, styles), its own tests
├── .agents/                                Antigravity workspace rules (AI kit)
│   └── rules/
│       ├── core.md                         Y [commit 1, AI kit]   always on; R1–R10 copied from AGENTS.md (same as .github/copilot-instructions.md)
│       ├── engine.md                       Y [commit 1, AI kit]   same rules as .github/instructions/engine.instructions.md (E1–E14)
│       └── browser-web.md                  Y [commit 1, AI kit]   same rules as .github/instructions/browser-web.instructions.md (W1–W10)
├── .github/
│   ├── CODEOWNERS                          Y [commit 3, docs/REPO-SETUP.md section 4]
│   ├── copilot-instructions.md             Y [commit 1, AI kit]   10 rules copied from AGENTS.md
│   ├── instructions/
│   │   ├── engine.instructions.md          Y [commit 1, AI kit]   Copilot rules E1–E14 for replay, causes, analyze
│   │   └── browser-web.instructions.md     Y [commit 1, AI kit]   Copilot rules W1–W10 for shared, browser, web
│   ├── pull_request_template.md            Y [commit 1, AI kit]
│   └── workflows/
│       ├── ci.yml                          Y [commit 3, bootstrap version] → Y [Y-T01a] final settings of 2.9
│       └── guard.yml                       Y [commit 3, docs/REPO-SETUP.md section 3.7]   its protected paths also include darwaza, darwaza/*, .gitmodules, apps/darwaza-api, apps/darwaza-web (and anything under the last two)
├── AGENTS.md                               Y [commit 1, AI kit]   rules R1–R46
├── README.md                               all: B [B-T15] skeleton → B [B-T23] draft → A [A-T25a, A-T25b, A-T27] → Y [JOB-README] writeup links
├── package.json                            Y [Y-T01a]   root: workspaces, scripts, root devDependencies, overrides (Y-T01b adds the root tsc step, 2.7)
├── package-lock.json                       generated by npm; committed; never edited by hand
├── tsconfig.base.json                      Y [Y-T01a]
├── tsconfig.json                           Y [Y-T01b]   root, checks scripts/ only (2.3)
├── eslint.config.js                        Y [Y-T01a]
├── template.yaml                           Y [Y-T02] → B [B-T11a] CDN block only → Y [Y-T10a] CloudWatch block
├── samconfig.toml                          Y [Y-T02]
├── replay.env.json                         Y [Y-T02]
├── .env.local.example                      Y [Y-T02]   key names only, no values
├── docs/
│   ├── CONTRACTS.md                        Y [first commit]  (this file)
│   ├── PLAN-A-engine.md                    Y [first commit]
│   ├── PLAN-B-frontend.md                  Y [first commit]
│   ├── PLAN-Y-capture.md                   Y [first commit]
│   ├── START-HERE.md                       Y [first commit]
│   ├── REVIEW-CHECKLIST.md                 Y [first commit]
│   ├── REPO-SETUP.md                       Y [first commit]
│   ├── DEPLOY.md                           Y [Y-T03]   Mac and PowerShell steps → Y [Y-T10b] kill switch and canary sections
│   ├── HANDOFF-FRI.md                      Y [Y-T09]
│   ├── RECOVERY.md                         Y [Y-T09]
│   ├── bug-provenance.md                   B [B-T15]
│   ├── architecture.drawio                 B [B-T23]
│   ├── architecture.png                    B [B-T23]
│   └── img/                                B [B-C14]   consent.png, ticket.png, causes.png, playground.png (README screenshots)
├── packages/
│   ├── shared/                             @btm/shared   (browser-safe AND Node-safe)
│   │   ├── package.json                    Y [Y-T01a]   typecheck and test scripts from the start (2.8)
│   │   ├── tsconfig.json                   Y [Y-T01a]
│   │   ├── README.md                       Y [Y-T01a]   "Owner: Y (types, errors, signature), B (fingerprint, describe), A (site, permalink)"
│   │   ├── src/index.ts                    Y [Y-T01a] two lines → Y [Y-T01b] five more; each owner then adds their own export line (1.4)
│   │   ├── src/types.ts                    Y [Y-T01a]   section 3, verbatim
│   │   ├── src/constants.ts                Y [Y-T01a]   section 3.12, verbatim
│   │   ├── src/errors.ts                   Y [Y-T01b]   AppError
│   │   ├── src/http.ts                     Y [Y-T01b]   jsonResult, appErrorResult, crashResult, readJsonBody
│   │   ├── src/ids.ts                      Y [Y-T01b]   randomHex, isTraceId, isSpanId, parseTraceparent, formatTraceparent
│   │   ├── src/signature.ts                Y [Y-T01b]   formatSignature, codeOfError, signatureOfError
│   │   ├── src/ticket.ts                   B [B-T06a]   ticketFromItems (visibility rules, 6.3)
│   │   ├── src/site.ts                     Y [Y-T01b] stub returning null → A [A-T10] real body
│   │   ├── src/permalink.ts                A [A-T12]
│   │   ├── src/fingerprint.ts              B [B-T01a]   fingerprint, fingerprintsMatch
│   │   ├── src/describe.ts                 B [B-T01b]   describe, describeShort, stepText
│   │   └── test/
│   │       ├── constants.test.ts           Y [Y-T01a]   CN1, CN2 (3.12)
│   │       ├── ids.test.ts                 Y [Y-T01b]
│   │       ├── http.test.ts                Y [Y-T01b]
│   │       ├── signature.test.ts           Y [Y-T01b]
│   │       ├── fixtures.test.ts            Y [Y-T01b]   FX1–FX6: the samples parse and hold no persona text
│   │       ├── ticket.test.ts              B [B-T06a]
│   │       ├── fixtures/items.ts           B [B-T06a]   test helper: capItem, episodeItem, analysisItem, reportItem
│   │       ├── site.test.ts                A [A-T10]
│   │       ├── permalink.test.ts           A [A-T12]
│   │       ├── fingerprint.test.ts         B [B-T01a]
│   │       └── describe.test.ts            B [B-T01b]
│   ├── node/                               @btm/node   (Node only; Y)
│   │   ├── package.json, tsconfig.json, README.md      Y [Y-T01a]
│   │   ├── src/index.ts                    Y [Y-T04a]
│   │   ├── src/context.ts                  Y [Y-T04a]   AsyncLocalStorage invocation context
│   │   ├── src/headers.ts                  Y [Y-T04a]   header allow-list, event reduction
│   │   ├── src/with-time-machine.ts        Y [Y-T04a] → Y [Y-T04b, Y-T06b, Y-T11b, Y-T12, Y-T13]
│   │   ├── src/safe-handler.ts             Y [Y-T04a]
│   │   ├── src/log.ts                      Y [Y-T04a]   writeLogLine (the only stdout writer)
│   │   ├── src/recorder.ts                 Y [Y-T04a] attachRecorder → Y [Y-T04b] instrumentDynamo
│   │   ├── src/scrubber.ts                 Y [Y-T04a] the Scrubber interface only → Y [Y-T11a] createScrubber (Sat, stretch 0)
│   │   ├── src/probes.ts                   Y [Y-T06b]
│   │   ├── src/counters.ts                 Y [Y-T06a]   takeDailySlot
│   │   ├── src/capsule-writer.ts           Y [Y-T06a]
│   │   ├── src/scene-facts.ts              Y [Y-T12]   (Sat)
│   │   ├── src/pending.ts                  Y [Y-T13]   (Sat, stretch 2)
│   │   ├── src/powertools.ts               Y [Y-T11b]   BtmFormatter (Sat, stretch 0)
│   │   └── test/
│   │       ├── workspace.test.ts           Y [Y-T01a]   WS1, WS2 (2.8): the workspace sees @btm/shared
│   │       ├── fixtures/fake-dynamo.ts     Y [Y-T04a]   test helper: attachFakeDynamo
│   │       ├── fixtures/events.ts          Y [Y-T04a]   test helper: HERO_TRACEPARENT, appEvent
│   │       └── *.test.ts                   Y
│   ├── replay/                             @btm/replay   (Node only; A)
│   │   ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; A owns from A-T01a
│   │   ├── src/index.ts                    A [A-T01a] → A [A-T01b, A-T03a, A-T03b, A-T03c] export lines
│   │   ├── src/errors.ts                   A [A-T01a]   ReplayUnknownKeyError, ReplayUnsupportedError
│   │   ├── src/fake-table.ts               A [A-T01a]   FakeTable
│   │   ├── src/replay-middleware.ts        A [A-T01b]   attachReplay
│   │   ├── src/run-replay.ts               A [A-T01b] → A [A-T10] (clock, TZ, silence)   runReplay, formatReplayLine
│   │   ├── src/event.ts                    A [A-T01b]   eventFromCapsule, replayBlockOf
│   │   ├── src/clock.ts                    A [A-T10]   freezeClock
│   │   ├── src/silence.ts                  A [A-T10]   silenceLogs
│   │   ├── src/fake/canonical.ts           A [A-T01a]   canonical, splitPrefix (familyOf needs them; A-T03a keeps the file)
│   │   ├── src/fake/paths.ts               A [A-T03a]   getAtPath, setAtPath (3.5.1 paths)
│   │   ├── src/fake/names.ts               A [A-T03a]   hand-curated name list (40 parts, lengths 3–8)
│   │   ├── src/fake/domains.ts             A [A-T03a]   reserved same-length domains
│   │   ├── src/fake/shape.ts               A [A-T03a]   copyShapeOf, applyShape
│   │   ├── src/fake/classify.ts            A [A-T03a]   value-kind classification
│   │   ├── src/fake/fake-capsule.ts        A [A-T03b]   fakeCapsule
│   │   ├── src/fake/refake.ts              A [A-T03c]   refake, rebuildCopies
│   │   ├── src/fake/text.ts                A [A-T17]   text kind (Sat)
│   │   └── test/                           Y [Y-T01a] workspace.test.ts; the rest A   (own fixtures under test/fixtures/)
│   ├── causes/                             @btm/causes   (Node only; A)
│   │   ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; A owns from A-T04a
│   │   ├── src/index.ts                    A [A-T04a] → A [A-T04b] and later export lines
│   │   ├── src/analyze.ts                  A [A-T04b] → A [A-T05]
│   │   ├── src/variants.ts                 A [A-T04a]   buildVariants
│   │   ├── src/runner.ts                   A [A-T04a]   runVariant, classify
│   │   ├── src/flips/email-shape.ts        A [A-T04a]
│   │   ├── src/flips/email-identity.ts     A [A-T08]
│   │   ├── src/flips/number.ts             A [A-T16b]   (Sat)
│   │   ├── src/flips/clock.ts              A [A-T19]   (Sat)
│   │   ├── src/flips/state.ts              A [A-T20]   (Sat)
│   │   ├── src/flips/script.ts             A [A-T21]   (Sat)
│   │   ├── src/properties.ts               A [A-T04a]   propertiesOf, rowOutcome (row aggregation needs them)
│   │   ├── src/rules.ts                    A [A-T05]   computeRules
│   │   ├── src/sentences.ts                A [A-T05]   headline, linkDiff, probeLine → A [A-T15] honest card
│   │   ├── src/bedrock.ts                  A [A-T11a] bedrockInputOf → A [A-T11b] wordWithBedrock
│   │   ├── src/checker.ts                  A [A-T11a]   checkWording
│   │   └── test/
│   │       ├── workspace.test.ts           Y [Y-T01a]   WS1, WS2 (2.8)
│   │       ├── fixtures/hero-handler.ts    A [A-T04a]   test-only copy of the hero bug (section 9.1)
│   │       ├── fixtures/*-handler.ts       A [A-T15, A-T16b, A-T19, A-T20, A-T21]   test-only copies of bugs #6, #2, #3, #4, #5
│   │       └── *.test.ts                   A
│   └── browser/                            @btm/browser   (browser only; B)
│       ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; B owns from B-T03a
│       ├── src/index.ts                    B [B-T03a]   init → B [B-T03b, B-T04, B-T18]
│       ├── src/ring.ts                     B [B-T03a]   50-step ring buffer
│       ├── src/ids.ts                      B [B-T03a]   random traceId, spanId, tabId
│       ├── src/inputs.ts                   B [B-T03a]
│       ├── src/clicks.ts                   B [B-T03a]
│       ├── src/targets.ts                  B [B-T03a]   Target from an element
│       ├── src/fetch-wrapper.ts            B [B-T03b] → B [B-T04] (ref trigger)
│       ├── src/nav.ts                      B [B-T04]   route-list nav steps
│       ├── src/episode.ts                  B [B-T04]   build + trim to 8 KB → B [B-T18] report trigger
│       ├── src/transport.ts                B [B-T04]   send, discard → B [B-T18] postReport
│       ├── src/errors.ts                   B [B-T04]   client-only error texts
│       └── test/                           Y [Y-T01a] workspace.test.ts; the rest B   (pure functions only: route matching, trimming, traceparent)
├── apps/
│   ├── darwaza-btm/                        @btm/darwaza-btm   (BTM wiring for Darwaza; Lambda: AppFn from Y-T05a)
│   │   ├── package.json, tsconfig.json     Y [Y-T01a]
│   │   ├── README.md                       Y [Y-T01a]   "Owner: Y (handler, btm-options), A (expectations)"
│   │   ├── src/handler.ts                  Y [Y-T05a]   AppFn entry: passes ddb from @darwaza/api/db to instrumentDynamo; withTimeMachine around app from @darwaza/api; exports handler, app, btmOptions
│   │   ├── src/btm-options.ts              Y [Y-T05a] → Y [Y-T12, Y-T13]; A [A-T16a] the expectations field only (1.4)
│   │   ├── src/expectations.ts             A [A-T16a] → A [A-T18]   (Sat)
│   │   └── test/                           Y [Y-T01a] workspace.test.ts; Y (options.test.ts, wiring tests); A (expectations.test.ts, pay.test.ts, preapprove.test.ts, and the BO1 value, 1.4)
│   └── web/                                @btm/web   (Vite + React; B)
│       ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; B owns from B-T02
│       ├── index.html                      B [B-T02]
│       ├── vite.config.ts                  B [B-T02]
│       ├── mock/server.ts                  B [B-T02M]   local mock API on 127.0.0.1:8787 (node:http, 9.2): answers /api/btm/* itself and forwards every /api/app/* request to Darwaza's real local API at http://127.0.0.1:8780, adding the x-btm-* headers to the answer
│       ├── mock/routes.ts                  B [B-T02M]   the mock's pure functions: answers for /api/btm/* and the x-btm-* decorations of forwarded /api/app/* answers → later B cards as PLAN-B says
│       ├── src/main.tsx                    B [B-T02]
│       ├── src/App.tsx                     B [B-T02]   the Shell: #/ticket/:id → TicketPage, #/playground → Playground; every other hash renders <App /> from @darwaza/web/app. BTM additions to Darwaza's screens go in only through its landingExtra and signedInExtra props
│       ├── src/routes.ts                   B [B-T02]   WEB_ROUTES (section 5.1)
│       ├── src/copy.ts                     B [B-T02]   COPY: every fixed UI string of the BTM pages and of the BTM additions passed to <App /> (later cards add keys)
│       ├── src/styles.css                  B [B-T02]   plain CSS for the BTM pages only, no framework
│       ├── src/btm.ts                      B [B-T03a]   the one SDK client (init with WEB_ROUTE_PATHS)
│       ├── src/api.ts                      B [B-T05, BTM helpers only] → B [B-T07 and later]   typed fetch helpers for the BTM routes of section 5 only (getTicket, deleteTicket, analyzeTicket, getPlayground) and their shared result helpers
│       ├── src/issue-url.ts                B [B-T12]   issueUrl()
│       │   (no session.ts, dues.ts or screens/*.tsx here: deleted, because Darwaza already has them, read-only, in darwaza/apps/darwaza-web/src/)
│       ├── src/consent/ConsentPreview.tsx  B [B-T07] → B [B-T10] → B [B-T18] report mode
│       ├── src/ticket/TicketPage.tsx       B [B-T08] v0, then real data → B [B-T09a, B-T09b, B-T10, B-T12, B-T16, B-T17]
│       ├── src/ticket/view.ts              B [B-T07] → B [B-T08]   pure text helpers of the ticket page
│       ├── src/ticket/causes.ts            B [B-T09a] → B [B-T09b, B-T16, B-T17]   pure helpers of the causes section
│       ├── src/ticket/delete.ts            B [B-T10]   pure helpers of the delete flows
│       ├── src/ticket/CausesTable.tsx      B [B-T09a]
│       ├── src/ticket/HonestCard.tsx       B [B-T17]   (Sat)
│       ├── src/ticket/BedrockChip.tsx      B [B-T16]
│       ├── src/playground/Playground.tsx   B [B-T21b]   (Sat)
│       └── test/                           Y [Y-T01a] workspace.test.ts; the rest B   (pure .ts modules only, e.g. issue-url, mock routes)
├── services/
│   ├── btm-api/                            @btm/btm-api   (Lambda: BtmApiFn; B)
│   │   ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; B owns from B-T06b
│   │   ├── src/handler.ts                  Y [Y-T02] placeholder → B [B-T06b]
│   │   ├── src/store.ts                    B [B-T06b]   BtmTable reads and writes → B [B-T21a] listPins
│   │   ├── src/routes/episodes.ts          B [B-T06b]
│   │   ├── src/routes/tickets.ts           B [B-T06b]   GET and DELETE
│   │   ├── src/routes/playground.ts        B [B-T21a]   (Sat)
│   │   ├── src/routes/reports.ts           Y [Y-T13]   (Sat, stretch 2; cross-owner, see 1.4)
│   │   └── test/                           Y [Y-T01a] workspace.test.ts; the rest B (helpers in test/fixtures/)
│   ├── analyze/                            @btm/analyze   (Lambda: AnalyzeFn; A)
│   │   ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; A owns from A-T06
│   │   ├── src/handler.ts                  Y [Y-T02] placeholder → A [A-T06] → A [A-T09b, A-T11b, A-T19]
│   │   ├── src/format.ts                   A [A-T06]   formatCausesTable, parseCausesArgs (pure)
│   │   ├── src/local.ts                    A [A-T06]   `npm run causes` (laptop)
│   │   ├── src/route.ts                    A [A-T09a]   createAnalyzeHandler with its dependencies passed in
│   │   ├── src/store.ts                    A [A-T09a]   ticket read, ANALYSIS write
│   │   └── test/                           Y [Y-T01a] workspace.test.ts; the rest A
│   └── control/                            @btm/control   (Lambda: ControlFn, btm-live only; Y)
│       ├── package.json, tsconfig.json, README.md      Y [Y-T01a]   the workspace skeleton (no src/ file yet)
│       ├── src/control.ts                  Y [Y-T10a]   ControlFn entry (Sat; btm-live only; 4.9)
│       └── test/                           Y [Y-T01a] workspace.test.ts (WS1, WS2); Y [Y-T10a] control.test.ts
├── tools/
│   └── cli/                                @btm/cli   (laptop CLI; B)
│       ├── package.json, tsconfig.json, README.md      Y [Y-T01a] creates; B owns from B-T13
│       ├── src/main.ts                     B [B-T13] → B [B-T14, B-T22b]   argument parsing, exit codes
│       ├── src/api-url.ts                  B [B-T13]
│       ├── src/pull.ts                     B [B-T13] → B [B-T22a] also saves the ticket for the browser replay
│       ├── src/replay.ts                   B [B-T14]
│       ├── src/browser/generate.ts         B [B-T22a]   (Sat, stretch 5)
│       ├── src/browser/replay-server.ts    B [B-T22b]
│       ├── src/browser/run.ts              B [B-T22b]
│       └── test/                           Y [Y-T01a] workspace.test.ts; the rest B
├── scripts/                                (not a workspace; Node built-ins only; run with `node scripts/<file>.ts`)
│   ├── guard.ts                            Y [Y-T01b]   account guard and helpers every AWS script imports (7.4)
│   ├── deploy.ts                           Y [Y-T02]
│   ├── deploy-web.ts                       B [B-T11b]
│   ├── kill-switch.ts                      Y [Y-T10b]
│   ├── canary.ts                           Y [Y-T10b]   (A runs it on Sunday, A-T23)
│   ├── seed.ts                             Y [Y-T14]   writes the items of SEED_ITEMS, imported from @darwaza/api/seed, to the stack's AppTable (2 PROFILE items: u_00000000000000a4 सुनीता देवी, imported, no vehicles; u_00000000000000a1 Asha Menon, car B-12); never re-types or changes the items
│   └── pin-playground.ts                   B [B-T21c]
├── fixtures/                               (hand-written samples never change; see section 8)
│   ├── capsules/hero.sample.json           Y [Y-T01b]   copied verbatim from 8.1
│   ├── capsules/hero.json                  Y [Y-T01b] copy of the sample → Y [Y-T08] real export
│   ├── episodes/hero.sample.json           Y [Y-T01b]   from 8.2
│   ├── episodes/hero.json                  Y [Y-T01b] copy → Y [Y-T08] real export
│   ├── reports/hero.sample.json            Y [Y-T01b]   from 8.3
│   ├── reports/hero.json                   Y [Y-T01b] copy → A [A-T07] regenerated from the real capsule, after A-T08 (16 rows)
│   ├── tickets/hero.sample.json            Y [Y-T01b]   assembled per 8.4
│   └── tickets/hero.json                   Y [Y-T01b] copy → Y [Y-T08] real export
├── events/                                 written by `npm run btm -- pull`; git-ignored except .gitkeep
│   └── .gitkeep                            Y [Y-T01b]
└── .btm/                                   git-ignored; Playwright files from `replay --browser`
```

**Files that are git-ignored** (exact `.gitignore` entries, one per line, Y-T01a): `node_modules/`, `.aws-sam/`, `dist/`, `apps/web/dist/`, `.btm/`, `events/*.json`, `.env.local`, `*.log`, `coverage/`, `test-results/`, `playwright-report/`, `.DS_Store`, `.vscode/`, `.claude/`, `.idea/`. (`.vscode/`, `.claude/` and `.idea/` keep editor and assistant settings out of `git status`; REVIEW-CHECKLIST C1 blocks committed `.vscode/` files. Yuvraj's Claude Code deny list lives in his user-level settings, not in the repo.)

**Root `.npmrc`** (Y-T01a): one setting, `ignore-scripts` set to `true`, so `npm ci` and `npm install` run no package install scripts. The only other `.npmrc` is `darwaza/.npmrc` inside the read-only submodule (the same single setting, `ignore-scripts=true`); never edit or delete it, and add no other `.npmrc`. To prove esbuild runs without its install script, Y-T01a checks that `node node_modules/esbuild/bin/esbuild --version` prints `0.28.2` (2.1). If it fails with `SyntaxError: Invalid or unexpected token`, esbuild's install script ran (`bin/esbuild` is now the native binary), so the root `.npmrc` was missing or not read. Run `npm config get ignore-scripts` (expect `true`), check that `.npmrc` is at the repo root, then `rm -rf node_modules` and run the installs again. Playwright browsers are still installed by the human (B-T22b).

**Root `package.json` workspaces and overrides** (Y-T01a): `"workspaces": ["packages/shared", "packages/node", "packages/replay", "packages/causes", "packages/browser", "apps/darwaza-btm", "apps/web", "services/btm-api", "services/analyze", "services/control", "tools/cli", "darwaza/apps/darwaza-api", "darwaza/apps/darwaza-web"]` (the same list and order as the Y-T01a row of 10.2). Every workspace is written out by name, never as a glob such as `apps/*`, `darwaza/*` or `darwaza/apps/*`. There is no root `apps/darwaza-api` entry. Also `"overrides": { "@aws-sdk/util-dynamodb": "3.996.9" }`, copied from Darwaza's root `package.json`, so the lockfile keeps a single `@aws-sdk/client-dynamodb` 3.1185.0. `darwaza/` must be checked out before anyone runs `npm install` or `npm ci`, because the workspaces list names its two folders. If `darwaza/` is empty, run `git submodule update --init` from the repo root first.

**Darwaza files that BTM does not create.** Darwaza's API files (`router.ts`, `http.ts`, `db.ts`, `ids.ts`, `auth/signup.ts`, `auth/signin.ts`, `me.ts`, `guests/pass.ts`, `dues/pay.ts`, `guests/preapprove.ts`) already exist, read-only, under `darwaza/apps/darwaza-api/src/` (for example `darwaza/apps/darwaza-api/src/auth/signin.ts`). Code sites, signatures and permalinks use the path inside the Darwaza repo, `apps/darwaza-api/src/...`, never `darwaza/apps/...`. There is no Y-T02 placeholder handler: until Y-T05a, AppFn runs Darwaza's own `handler` (2.6). ControlFn is in `services/control/`. Darwaza's web files `session.ts`, `dues.ts` and `screens/*.tsx` (Landing, SignUp, SignIn, Home, PayDues, PreapproveGuest, GuestPass) already exist, read-only, under `darwaza/apps/darwaza-web/src/`: import `getUserId`, `setUserId`, `clearUserId`, `subscribeSession` from `@darwaza/web/session`; `dues.ts` is internal (not exported); the screens are rendered by `<App />`. Darwaza's own screen texts stay in `darwaza/apps/darwaza-web/src/copy.ts` and are never copied into `apps/web/src/copy.ts`. `<App />` imports Darwaza's own stylesheet itself (all rules scoped under `.darwaza`). `apps/web/src/api.ts` has no `signUp`, `signIn`, `getMe`, `getGuestPass`, `payDues` or `preapproveGuest` helper: Darwaza's screens call those routes themselves through `@darwaza/web/api`. No BTM file re-creates any of these files. A BTM folder `apps/darwaza-api/` or `apps/darwaza-web/` at the repo root must never be created.

**The local mock and Darwaza's API.** Before starting the mock (`npm run mock`), the human starts Darwaza's local API in its own terminal: `npm run local -w @darwaza/api` (port 8780). B-T19 and B-T20 write no `/api/app/*` mock answers: Darwaza's local API gives them.

### 1.3 npm workspace package names

| Folder | Package name | Runs in | Lambda function |
|---|---|---|---|
| `packages/shared` | `@btm/shared` | browser and Node | (library) |
| `packages/node` | `@btm/node` | Node | (library) |
| `packages/replay` | `@btm/replay` | Node | (library) |
| `packages/causes` | `@btm/causes` | Node | (library) |
| `packages/browser` | `@btm/browser` | browser | (library) |
| `apps/darwaza-btm` | `@btm/darwaza-btm` | Node | AppFn (`src/handler.ts`, from Y-T05a) |
| `apps/web` | `@btm/web` | browser | (static site) |
| `services/btm-api` | `@btm/btm-api` | Node | BtmApiFn (`src/handler.ts`) |
| `services/analyze` | `@btm/analyze` | Node | AnalyzeFn (`src/handler.ts`) |
| `services/control` | `@btm/control` | Node | ControlFn (`src/control.ts`, Y-T10a; skeleton from Y-T01a) |
| `tools/cli` | `@btm/cli` | Node (laptop) | (none) |
| `darwaza/apps/darwaza-api` | `@darwaza/api` | Node | AppFn's entry until Y-T05a (`src/lambda.ts`, Darwaza's own handler); read-only |
| `darwaza/apps/darwaza-web` | `@darwaza/web` | browser | (library rendered by `@btm/web`; read-only) |

Every BTM workspace `package.json` has: `"name"` from the table, `"version": "0.0.0"`, `"private": true`, `"type": "module"`, `"exports": { ".": "./src/index.ts" }` (for apps and services: `"./src/handler.ts"`; for `@btm/control`: `"./src/control.ts"`; for `@btm/cli`: no `exports`). Workspace dependencies are written with the exact version `"0.0.0"` (npm does not support `workspace:*`).

The two Darwaza workspaces keep their own `package.json` and `tsconfig.json` (version `1.0.0`, their own scripts and `exports`; their tsconfigs extend `darwaza/tsconfig.base.json`); never edit or copy them. A BTM workspace that depends on a Darwaza package writes the exact version `"1.0.0"`: `"@darwaza/api": "1.0.0"`, `"@darwaza/web": "1.0.0"`. Never `"0.0.0"` or `workspace:*`: a version that does not match the workspace makes npm look the name up on the public registry. Darwaza's exports: `@darwaza/api` → `.`, `./lambda`, `./db`, `./constants`, `./ids`, `./disposable`, `./seed`, `./local/memory-table`, `./local/http-adapter`; `@darwaza/web` → `./app`, `./routes`, `./session`, `./api`, `./styles.css` (no `.` export, so `import ... from '@darwaza/web'` fails).

### 1.4 Planned cross-owner edits

| File | Normally owned by | Edited by | When | What exactly |
|---|---|---|---|---|
| `template.yaml` | Y | B | Fri (B-T11a) | Only between the comment lines `# --- CDN (owner B) start ---` and `# --- CDN (owner B) end ---` (Y-T02 creates both marker pairs: one in `Resources`, one in `Outputs`) |
| `packages/shared/src/site.ts` | Y (stub) | A | Fri (A-T10) | Replaces the stub body of `siteFromStack`; A owns the file from then on |
| `packages/shared/src/index.ts` | Y | A, B | B-T01a, B-T01b, B-T06a, A-T12 | One `export * from './<file>.ts';` line per new module (the `site.ts` line is already there from Y-T01b) |
| (row deleted) | | | | Deleted: the `apps/darwaza-api/src/router.ts` row. Darwaza's router (`darwaza/apps/darwaza-api/src/router.ts`, read-only) already routes all six `/api/app/*` keys, so A-T16a and A-T18 add no router lines, and the old merge-order rule (A-T18 before Y-T14) no longer applies |
| `apps/darwaza-btm/src/btm-options.ts` | Y | A | Sat (A-T16a) | Only the `expectations` field and its import line; the value comes from A's `src/expectations.ts` (`apps/darwaza-btm/src/expectations.ts`; import line from `./expectations.ts`). A never touches `keepRecent` (Y-T13 owns it). Merge order: Y-T12 merges before A-T16a. If Y-T12 is not merged by 13:45, A-T16a merges first and Y-T12 merges `main` in and keeps the `expectations` field |
| `apps/darwaza-btm/test/options.test.ts` | Y | A | Sat (A-T16a, A-T18) | A edits only the `expectations` value inside BO1's expected object, plus the import of its rules from `../src/expectations.ts` (a card-directed test change, AGENTS R4 and R45). Every other BO1 field stays as it is on `main`. Merge order: as for `btm-options.ts` (Y-T12 before A-T16a) |
| `apps/darwaza-api/src/auth/signin.ts` in the Darwaza repo (`github.com/Yuvii2109/darwaza`), not in this repo | Darwaza (frozen) | Y, by hand, no AI | Thu ~21:15 | Yuvraj creates the Darwaza branch `demo/fixed` from commit `619c1d8` (tag `pre-event-2026-12-16`), changes only line 10 to `const key = { pk: 'ACCT#' + email.trim().toLowerCase(), sk: 'ACCOUNT' };` (+1/-1), tags it `demo-fixed-2026-12-17` and pushes branch and tag. Never merged. A-T14b clones that branch for btm-fixed. On it Darwaza's own tests DZ8 and DZ10b fail by design. A never edits this file |
| `services/btm-api/src/handler.ts` | B | Y | Sat (Y-T13) | One route entry for `POST /api/btm/reports` |
| `services/btm-api/src/routes/reports.ts` | B (service) | Y | Sat (Y-T13) | Y writes this file; B reviews |
| `fixtures/reports/hero.json` | Y | A | Thu (A-T07) | Regenerated from the real capsule |
| `README.md` | all | all | Fri–Sun | Each person edits only their own sections |

### 1.5 Allowed imports (dependency graph)

Arrows mean "may import". Nothing else is allowed. There are no cycles.

```text
@btm/shared       → (nothing: no node:*, no npm packages)
@btm/browser      → @btm/shared
@btm/web          → @btm/shared, @btm/browser, @darwaza/web (its exports ./app, ./routes, ./session, ./api, ./styles.css), react, react-dom
@btm/replay       → @btm/shared, @aws-sdk/client-dynamodb, node:*
@btm/node         → @btm/shared, @btm/replay, @aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb, node:*,
                    @aws-lambda-powertools/logger (Sat, stretch 0 only)
@btm/causes       → @btm/shared, @btm/replay, @aws-sdk/client-bedrock-runtime, node:*
@btm/darwaza-btm  → @btm/shared, @btm/node, @darwaza/api (and its exported subpaths except ./local/*), @aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb, node:*;
                    its test files only (apps/darwaza-btm/test/**) → also @btm/replay
                    (no disposable-email-domains: the bug #6 check is Darwaza's)
@btm/control      → @btm/shared, node:*
@btm/btm-api      → @btm/shared, @btm/node, @aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb, node:*
@btm/analyze      → @btm/shared, @btm/node, @btm/replay, @btm/causes, @btm/darwaza-btm,
                    @aws-sdk/client-dynamodb, @aws-sdk/lib-dynamodb, @aws-sdk/client-bedrock-runtime, node:*
@btm/cli          → @btm/shared, @btm/replay, @btm/darwaza-btm, node:*, @playwright/test (Sat, stretch 5 only)
scripts/*.ts      → node:* only (they call aws, sam and git as child processes); scripts/seed.ts also imports SEED_ITEMS from @darwaza/api/seed
@darwaza/api, @darwaza/web → their own imports (read-only submodule; not BTM's to change)
```

Rules:
1. `@btm/shared`, `@btm/browser` and `@btm/web` never import `node:*`, `@aws-sdk/*`, `@btm/node`, `@btm/replay`, `@btm/causes`, `@btm/darwaza-btm` or `@darwaza/api` (any subpath). ESLint enforces this (section 2.4). Only `@btm/web` imports `@darwaza/web`. BTM browser code takes constant values from `@btm/shared` (3.12), never from `@darwaza/api/constants`.
2. `@btm/causes` never imports `@btm/darwaza-btm`, `@darwaza/api` or `@darwaza/web`. The app is passed in as a parameter (`ReplayTarget`). Only `@btm/analyze` and `@btm/cli` import the app, from `@btm/darwaza-btm`. No package under `packages/` imports `@darwaza/*`; only `apps/darwaza-btm`, `apps/web` and `scripts/seed.ts` do.
3. Inside a package, relative imports always end in `.ts` (or `.tsx` in `apps/web`), for example `import { ring } from './ring.ts';`.
4. Across packages, import only the package root, for example `import { describe } from '@btm/shared';`. Never import `@btm/shared/src/describe.ts`.
4a. Darwaza packages are the one exception: import them only by the subpaths their package.json exports, exactly as written: `@darwaza/api`, `@darwaza/api/lambda`, `@darwaza/api/db`, `@darwaza/api/constants`, `@darwaza/api/ids`, `@darwaza/api/disposable`, `@darwaza/api/seed`, `@darwaza/web/app`, `@darwaza/web/routes`, `@darwaza/web/session`, `@darwaza/web/api`, `@darwaza/web/styles.css`. Never a file path (`@darwaza/api/src/db.ts`, `../../darwaza/apps/...`): those are not exported and fail. No BTM `src/` file imports `@darwaza/api/local/memory-table` or `@darwaza/api/local/http-adapter` (Darwaza's dev server only). Examples: `import { ddb } from '@darwaza/api/db';`, `import { app } from '@darwaza/api';`, `import { App } from '@darwaza/web/app';`, `import { setUserId } from '@darwaza/web/session';`.
5. Type-only imports use `import type`.
6. `apps/darwaza-btm/test/**` may import `@btm/replay` (`runReplay` in the A-T16a and A-T18 tests); `apps/darwaza-btm/src` never does. npm links every workspace at the repo root, so this needs no new dependency line in 2.8.

---

## 2. Toolchain

All of this is configured by Y in Y-T01a (skeleton) and Y-T01b (root `tsconfig.json` for `scripts/`). Nobody changes it without Y's approval in a `contract:` PR.

### 2.1 Versions

| Tool | Version | Where it is pinned |
|---|---|---|
| Node.js | 24.12.0 or later 24.x (Lambda runtime `nodejs24.x`) | root `package.json` `"engines": { "node": ">=24.12.0 <25" }` |
| npm | the one bundled with that Node | not pinned |
| TypeScript | `6.0.3` exactly | root devDependency |
| typescript-eslint | `8.74.0` exactly (its TypeScript peer range is `>=4.8.4 <6.1.0`, so it supports 6.0.3) | root devDependency |
| ESLint | `10.16.0` exactly (Darwaza's pin) | root devDependency |
| @eslint/js | `10.0.1` exactly (Darwaza's pin) | root devDependency |
| esbuild | `0.28.2` exactly (SAM's esbuild build uses it) | root devDependency |
| fast-check | 4.11 (latest 4.11.x patch at install time; record the exact version) | root devDependency |
| @types/node | `24.19.4` exactly (Darwaza's pin) | root devDependency |
| AWS SDK v3: `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-bedrock-runtime` | `3.1185.0` exactly, all three the same | per package (2.6) |
| @aws-sdk/util-dynamodb | `3.996.9` exactly | a dependency of `@darwaza/api`; the root `package.json` `"overrides": { "@aws-sdk/util-dynamodb": "3.996.9" }` (copied from Darwaza) keeps one `@aws-sdk/client-dynamodb` 3.1185.0 |
| Vite | `8.4.1` exactly | `@btm/web` devDependency |
| React, React DOM | `19.3.1` exactly | `@btm/web` dependency |
| @vitejs/plugin-react | `6.3.1` exactly (Darwaza's pin) | `@btm/web` devDependency |
| @types/react, @types/react-dom | `19.3.3` and `19.3.0` exactly (Darwaza's pins; a different `@types/react` makes npm nest a second copy under `darwaza/apps/darwaza-web/node_modules` and the React types clash) | `@btm/web` devDependency |
| @aws-lambda-powertools/logger | `2.37.0` exactly (Sat, stretch 0) | `@btm/node` dependency |
| disposable-email-domains | `1.0.62` (Darwaza's) | a dependency of `@darwaza/api` only; no BTM package lists or imports it |
| @playwright/test | `1.65.2` exactly (Sat, stretch 5) | `@btm/cli` devDependency |
| SAM CLI | 1.174.x | each laptop (not in package.json) |
| AWS CLI v2 | 2.32 or later | each laptop |
| Finch | 1.19 (Macs only) | each Mac |
| GitHub Actions | `actions/checkout@v6`, `actions/setup-node@v6` | `.github/workflows/ci.yml` |

**Add no other dependency.** Any other package (including test helpers, date libraries, QR libraries, `tsx`, `zod`, `uuid`, `lodash`, `faker`, `middy`, `vitest`, `jest`, `axios`) needs Yuvraj's written approval in the PR first.

### 2.2 Modules: ESM everywhere

1. Every `package.json` (root and workspaces) has `"type": "module"`.
2. Source files are `.ts` (and `.tsx` only in `apps/web/src`). No `.js`, `.cjs` or `.mjs` source files, except `eslint.config.js` at the root.
3. Relative imports always include the extension: `./ring.ts`, `../src/describe.ts`. This is what lets Node 24 run `.ts` files directly (type stripping) for tests, scripts and the CLI.
4. No `require()`, no `module.exports`, no `__dirname` (use `import.meta.dirname` in Node code).
5. Erasable TypeScript only: **no `enum`, no `namespace` with code, no constructor parameter properties** (`constructor(private x: number)`), no `import x = require()`. Use union string types and `as const` objects instead of enums. The compiler option `erasableSyntaxOnly` enforces it.
6. JSON imports in Node code use an import attribute (`with { type: 'json' }`). No BTM package imports `disposable-email-domains`; only Darwaza does (`darwaza/apps/darwaza-api/src/disposable.ts`). BTM code that needs the same check imports `isDisposableDomain` from `@darwaza/api/disposable`. Y-T12 no longer checks the JSON path.

### 2.3 TypeScript compiler options

`tsconfig.base.json` (root), every option set explicitly so TypeScript 6 default changes do not matter:

- `target`: `"ES2022"`
- `lib`: `["ES2023"]`
- `module`: `"NodeNext"`
- `moduleResolution`: `"NodeNext"`
- `moduleDetection`: `"force"`
- `allowImportingTsExtensions`: `true`
- `noEmit`: `true` (tsc only type-checks; esbuild and Vite emit)
- `verbatimModuleSyntax`: `true`
- `erasableSyntaxOnly`: `true`
- `isolatedModules`: `true`
- `resolveJsonModule`: `true`
- `esModuleInterop`: `true`
- `strict`: `true`
- `noUncheckedIndexedAccess`: `true`
- `noImplicitOverride`: `true`
- `noImplicitReturns`: `true`
- `noFallthroughCasesInSwitch`: `true`
- `noUnusedLocals`: `true`
- `noUnusedParameters`: `false`
- `exactOptionalPropertyTypes`: `false`
- `useUnknownInCatchVariables`: `true`
- `forceConsistentCasingInFileNames`: `true`
- `skipLibCheck`: `true`
- `allowJs`: `false`
- `types`: `[]`
- No `baseUrl`, no `paths`, no `outDir`, no `rootDir`, no project references.

Per-package `tsconfig.json`: `"extends": "../../tsconfig.base.json"`, `"include": ["src", "test"]`, plus:

| Package | Extra options |
|---|---|
| `@btm/shared` | `"types": ["node"]` (for tests only; `src` must still be browser-safe, enforced by ESLint 2.4) |
| `@btm/browser` | `"lib": ["ES2023", "DOM", "DOM.Iterable"]`, `"types": ["node"]` |
| `@btm/web` | `"lib": ["ES2023", "DOM", "DOM.Iterable"]`, `"types": ["vite/client"]`, `"jsx": "react-jsx"`, `"module": "ESNext"`, `"moduleResolution": "Bundler"`, `"include": ["src", "test", "mock", "vite.config.ts"]` |
| every other workspace | `"types": ["node"]` |

`scripts/` is checked by a root `tsconfig.json` (Y-T01b, together with `scripts/guard.ts`) with `"extends": "./tsconfig.base.json"`, `"types": ["node"]`, `"include": ["scripts"]`. It comes in Y-T01b, not Y-T01a, because tsc fails with TS18003 ("No inputs were found") while `scripts/` is empty.

### 2.4 Lint (ESLint flat config, `eslint.config.js`)

- Applies to `**/*.ts` and `**/*.tsx` only. Every config object that sets rules or language options, including `@eslint/js` recommended and `recommendedTypeChecked`, has `files` set to `**/*.ts` and `**/*.tsx` (each override below uses its own `files`), so `eslint.config.js` gets no typed rule. Ignores `node_modules/`, `.aws-sam/`, `dist/`, `apps/web/dist/`, `.btm/`, `events/`, `coverage/`, `darwaza/**`. Darwaza has its own lint; BTM never lints or fixes files under `darwaza/`. Type-aware rules still read Darwaza's types when a BTM file imports `@darwaza/*`.
- Base: `@eslint/js` recommended, then typescript-eslint `recommendedTypeChecked`, with `parserOptions.projectService: true`.
- Rules for all files:
  - `no-console`: `error`
  - `@typescript-eslint/no-floating-promises`: `error`, with the option `allowForKnownSafeCalls` set to one entry: from `package`, package `node:test`, names `test`, `it`, `describe` and `suite`. node:test's `test()` returns a promise that the runner awaits itself.
  - `@typescript-eslint/no-misused-promises`: `error`, with the option `checksVoidReturn` set to `attributes: false`, so an async handler in a JSX attribute (`onSubmit`, `onClick`) passes
  - `@typescript-eslint/no-unused-vars`: `error`, with the options `args` set to `none`, `caughtErrors` set to `none` and `ignoreRestSiblings` set to `true`. An unused function parameter, `catch` binding, or key named only to leave it out of an object-rest copy is never reported; any other unused variable or import still is. Stubs keep the parameter names this file gives
  - `@typescript-eslint/require-await`: `off` (an `async` function without `await` passes)
  - `@typescript-eslint/no-explicit-any`: `error`
  - `@typescript-eslint/consistent-type-imports`: `error`
  - `eqeqeq`: `error`
  - `no-restricted-syntax`: `error` for `TSEnumDeclaration`, `TSModuleDeclaration`, `TSParameterProperty`
- A test that reads a fixture file reads it inside the tests that need it (or in a helper that only those tests call), never at module top level: a missing file then fails only those tests, not the whole file. It gives the `JSON.parse` result a type assertion to the type it reads (for example `Capsule`, `CauseReport`, `Ticket` or `Episode`, with a type-only import from `@btm/shared`), so the `no-unsafe-*` rules pass. This rule is for test files (`*.test.ts`). A fixture helper module under `test/fixtures/` that builds a replayable handler (9.1's `hero-handler.ts`, A-T20's `me-handler.ts`, A-T21's `pass-handler.ts` and the like) may read the sample and build its capsule once, when the module loads, as 9.1 says; it still gives the parsed value a type assertion.
- tsc keeps `noUnusedLocals: true` (2.3): an unused local, constant, import or destructured name fails `npm run typecheck` (except a key named only to leave it out of an object-rest copy, which tsc does not report either). So code never declares a name before the code that reads it, and a stub that throws declares nothing else.
- Overrides:
  - `scripts/**`, `tools/cli/src/**`, `services/analyze/src/local.ts`, `apps/web/mock/**`: `no-console` off (these print to the terminal).
  - `services/control/src/control.ts`: `no-console` off. ControlFn is the deliberate "without BTM" example and logs like a stock app.
  - `packages/replay/src/silence.ts`, `packages/replay/test/silence.test.ts`, `packages/replay/test/run-replay.test.ts`: `no-console` off (they save, replace and compare console methods; they never print).
  - `packages/shared/src/**`, `packages/browser/src/**`, `apps/web/src/**`: `no-restricted-imports` with patterns exactly `node:*`, `@aws-sdk/*`, `@btm/node`, `@btm/replay`, `@btm/causes`, `@btm/darwaza-btm`, `@darwaza/api`, `@playwright/*`; `no-restricted-globals` for `process`, `Buffer`, `require`, `__dirname`, `global`. The pattern `@darwaza/api` also blocks every subpath (`@darwaza/api/db`, `@darwaza/api/constants`, ...); browser code takes constant values from `@btm/shared` (3.12). Do not restrict `@darwaza/web` here: `apps/web/src` imports `@darwaza/web/app` and `@darwaza/web/session` (1.5).
  - `packages/replay/src/**` and `packages/causes/src/**` except `packages/replay/src/clock.ts`: `no-restricted-properties` for `Date.now` and `Math.random` (message: "use the frozen clock or performance.now(); replays must be deterministic").
- Lambda code never writes to the console. The only stdout writer in Lambda code is `writeLogLine` in `@btm/node` (section 4.2), which uses `process.stdout.write`.

### 2.5 Tests

- Runner: `node:test` with `node:assert/strict`. Property tests: `fast-check`. No other test library.
- File naming: `<package>/test/<topic>.test.ts`. Test-only helpers and fixtures go in `<package>/test/fixtures/`. Tests never live in `src/`.
- Every BTM workspace has the script `"test": "node --test --test-reporter=spec \"test/**/*.test.ts\""` from Y-T01a (Node expands the glob itself, so it works in cmd.exe on Windows). Y-T01a also gives every BTM workspace one test file (`test/constants.test.ts` in `@btm/shared`, `test/workspace.test.ts` in the other ten, 2.8), so `npm test` runs real tests from 09:30 and `tsc` always has an input. Darwaza's two workspaces already have their own `test` script and tests; never add files there.
- Tests never call AWS, never use the network, never read `.env.local`, and never depend on the clock or time zone of the machine. A test that needs a time passes it in.
- Tests that need fixed stand-in values use `fixtures/*/hero.sample.json` (never changes) or their own files under `test/fixtures/`, never `fixtures/*/hero.json` (replaced on Thursday evening). They read a fixture inside the tests that need it, never at module top level (a fixture helper module that 2.4 allows reads at module load), and give the parsed value a type assertion (2.4).
- `apps/web` tests cover only `.ts` modules (for example `src/issue-url.ts`); React components are checked by hand.
- **Unverified:** Node strips types in workspace packages reached through the `node_modules/@btm/*` symlinks (the real path is outside `node_modules`). Y checks it in Y-T01a: every `test/workspace.test.ts` imports from `@btm/shared` through that symlink (WS1). Fallback if it fails: add `tsx` (latest at install time) as a root devDependency and change every `test` script to `node --import tsx --test ...`, by a `contract:` PR.

### 2.6 Build

- Lambda code: SAM `BuildMethod: esbuild` per function, with `Format: esm`, `OutExtension: [".js=.mjs"]`, `Minify: false`, `Sourcemap: true`, `Target: es2022`, `MainFields: module,main` (one string, not a YAML list), no `External` (the AWS SDK is bundled; SAM marks no package external by default). `MainFields` makes esbuild take each package's ES module build. With esbuild's default `main,module` it bundles the AWS SDK's CommonJS build, whose `require` calls fail inside an ESM bundle with `Dynamic require of "node:https" is not supported`, at load or at the first SDK call (checked Dec 8: esbuild 0.28.2, SDK 3.1185.0, Node 24). If a bundle still fails that way, the fallback is a `Banner` setting (PLAN-Y Y-T05b deployed check). Always `sam build --build-in-source`.
- Function entry points (esbuild `EntryPoints`, relative to the function's `CodeUri`; SAM names the bundle after the entry file, so `Handler` is `<entry file name without .ts>.handler`): AppFn from Y-T02 until Y-T05a: `CodeUri: apps`, `EntryPoints: [../darwaza/apps/darwaza-api/src/lambda.ts]` (Darwaza's own `handler`, module `@darwaza/api/lambda`), `Handler: lambda.handler`, bundle `.aws-sam/build/AppFn/lambda.mjs`; from Y-T05a: `CodeUri: apps/darwaza-btm/src`, `EntryPoints: [handler.ts]`, `Handler: handler.handler`, bundle `handler.mjs`. ControlFn `CodeUri: services/control/src`, `EntryPoints: [control.ts]`, `Handler: control.handler`. BtmApiFn `CodeUri: services/btm-api/src` and AnalyzeFn `CodeUri: services/analyze/src`, each `EntryPoints: [handler.ts]`.
- **Why each `CodeUri` is a folder with no `package.json`** (checked Dec 17 in the aws-lambda-builders 1.72.0 and SAM CLI 1.175.0 source, and by bundling all three functions with that library): when `CodeUri` holds a `package.json`, `sam build --build-in-source` first runs `npm update --no-audit --no-save --omit=dev --no-package-lock --install-links` in that folder, once per function. At the repo root that would ignore the lockfile and delete esbuild, TypeScript, ESLint and Vite from `node_modules`, so the build fails with `Cannot find esbuild`. With no `package.json`, SAM only bundles. esbuild resolves every import by walking up to the root `node_modules` (workspace symlinks included), and SAM finds esbuild through `npm root`, which is the BTM root from any BTM folder. AppFn's `CodeUri` is `apps`, not Darwaza's `src` folder: from inside `darwaza/`, `npm root` is Darwaza's own `node_modules`, which does not exist. Never point a `CodeUri` at the repo root or at a folder with a `package.json`. Each exports `handler`. Any check that greps `.aws-sam/build/AppFn/handler.mjs` uses `lambda.mjs` until Y-T05a merges.
- Web: `vite build` in `apps/web`, output `apps/web/dist/`. Hash routes only. Source maps on (`build.sourcemap: true`). `apps/web/vite.config.ts` also sets `resolve.dedupe: ['react', 'react-dom']`, so `@btm/web` and the imported `@darwaza/web` share one React. BTM never uses Darwaza's own Vite config (port 5180, proxy to 8780): the BTM dev server stays on 5173 and proxies `/api` as the next bullet says; the mock on 8787 forwards `/api/app/*` to Darwaza's local API on 8780 (9.2).
- Vite dev server: port `5173`, `server.proxy` sends `/api` to the first non-empty of: `process.env.BTM_API_URL` (a variable set in the shell), then `BTM_API_URL` from the repo-root `.env.local` (read with `loadEnv(mode, <repo root>, 'BTM_')`; Vite lets a `BTM_*` variable already in `process.env` win over `.env.local`), then the mock API at `http://127.0.0.1:8787` (section 9.2). So `BTM_API_URL=http://127.0.0.1:8787 npm run dev` (macOS) or `set BTM_API_URL=http://127.0.0.1:8787` then `npm run dev` (Windows cmd) points at the mock even when `.env.local` names a stack.

### 2.7 Root npm scripts (exact names)

| Script | Runs | Success looks like |
|---|---|---|
| `npm run typecheck` | `npm run typecheck --workspaces --if-present && tsc -p tsconfig.json` (each workspace: `tsc -p tsconfig.json`) | exit code 0 and no line containing `error TS` |
| `npm run lint` | `eslint .` | exit code 0 and no output |
| `npm test` | `npm run test --workspaces --if-present` | every workspace prints `ℹ fail 0`; exit code 0 |
| `npm run check` | `npm run typecheck && npm run lint && npm test` (CI runs this) | exit code 0 |
| `npm run dev` | `npm run dev -w @btm/web` (Vite on port 5173) | Vite prints `Local:   http://localhost:5173/` |
| `npm run mock` | `npm run mock -w @btm/web` (`node mock/server.ts`) | prints `mock API on http://127.0.0.1:8787` |
| `npm run deploy` | `node scripts/deploy.ts` | ends with `Deployed <stack> at <sha>` |
| `npm run deploy-web` | `node scripts/deploy-web.ts` | ends with `Web deployed: https://<id>.cloudfront.net` |
| `npm run btm -- <command>` | `node tools/cli/src/main.ts <command>` | per section 4.8 |
| `npm run causes -- <capsule.json>` | `node services/analyze/src/local.ts <capsule.json>` | prints the causes table (A-T06) |
| `npm run kill-switch` | `node scripts/kill-switch.ts` | ends with `Paused <stack>` |
| `npm run canary` | `node scripts/canary.ts` | ends with `Canary: 0 hits` |
| `npm run seed` | `node scripts/seed.ts` | ends with `Seeded <n> fictional residents` |
| `npm run pin` | `node scripts/pin-playground.ts` | ends with `Pinned bug <n>` |

`--workspaces` includes `@darwaza/api` and `@darwaza/web`, so `npm run typecheck`, `npm test` and `npm run check` (also in CI) run Darwaza's own typecheck and tests too. They pass at commit `619c1d8`. On a checkout whose `darwaza/` is on the Darwaza branch `demo/fixed` (A-T14b), Darwaza's tests DZ8 and DZ10b fail by design. If one fails anywhere else, do not touch `darwaza/`: run `git submodule status` and tell Yuvraj. Darwaza's local API is not a root script: before `npm run mock`, the human runs `npm run local -w @darwaza/api` in its own terminal; it prints `Darwaza local API on http://127.0.0.1:8780 (in-memory table, 2 seeded residents)`. An AI never runs it (AGENTS R28: it keeps running).

Never run `npx btm`: an unrelated npm package has that name. Always `npm run btm -- ...`.

Y-T01a writes all 14 scripts of this table into the root `package.json`, so nobody else edits that protected file for a script. A script whose file comes later (for example `deploy`, Y-T02) fails with Node's "Cannot find module" until that task merges; that is expected. One difference: in Y-T01a the root `typecheck` script is only `npm run typecheck --workspaces --if-present`. Y-T01b adds ` && tsc -p tsconfig.json` in the same PR that adds the root `tsconfig.json` and `scripts/guard.ts` (2.3).

### 2.8 Allowed dependencies per package

| Package | `dependencies` | `devDependencies` |
|---|---|---|
| root | none | typescript 6.0.3, typescript-eslint 8.74.0, eslint 10.16.0, @eslint/js 10.0.1, esbuild 0.28.2, fast-check 4.11.x, @types/node 24.19.4; plus the root `overrides` of 2.1 |
| `@btm/shared` | none | none |
| `@btm/browser` | `@btm/shared` 0.0.0 | none |
| `@btm/replay` | `@btm/shared` 0.0.0, `@aws-sdk/client-dynamodb` 3.1185.0 | none |
| `@btm/node` | `@btm/shared` 0.0.0, `@btm/replay` 0.0.0, `@aws-sdk/client-dynamodb` 3.1185.0, `@aws-sdk/lib-dynamodb` 3.1185.0, `@aws-lambda-powertools/logger` 2.37.0 (added in Y-T11a) | none |
| `@btm/causes` | `@btm/shared` 0.0.0, `@btm/replay` 0.0.0, `@aws-sdk/client-bedrock-runtime` 3.1185.0 | none |
| `@btm/darwaza-btm` | `@btm/shared` 0.0.0, `@btm/node` 0.0.0, `@darwaza/api` 1.0.0, `@aws-sdk/client-dynamodb` 3.1185.0, `@aws-sdk/lib-dynamodb` 3.1185.0 | none |
| `@btm/control` | `@btm/shared` 0.0.0 | none |
| `@btm/btm-api` | `@btm/shared` 0.0.0, `@btm/node` 0.0.0, `@aws-sdk/client-dynamodb` 3.1185.0, `@aws-sdk/lib-dynamodb` 3.1185.0 | none |
| `@btm/analyze` | `@btm/shared`, `@btm/node`, `@btm/replay`, `@btm/causes`, `@btm/darwaza-btm` (all 0.0.0), `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-bedrock-runtime` (all 3.1185.0) | none |
| `@btm/web` | `@btm/shared` 0.0.0, `@btm/browser` 0.0.0, `@darwaza/web` 1.0.0, `react` 19.3.1, `react-dom` 19.3.1 | `vite` 8.4.1, `@vitejs/plugin-react` (2.1), `@types/react`, `@types/react-dom` (2.1) |
| `@btm/cli` | `@btm/shared` 0.0.0, `@btm/replay` 0.0.0, `@btm/darwaza-btm` 0.0.0 | `@playwright/test` 1.65.2 (added in B-T22b) |

`@darwaza/api` and `@darwaza/web` declare their own dependencies in their own read-only `package.json`; `npm ci` installs them from BTM's lockfile.

Workspace scripts: from Y-T01a every BTM workspace has `"typecheck": "tsc -p tsconfig.json"` and the `test` script from 2.5. No later card adds them again. Y-T01a never adds scripts or files to `darwaza/apps/*`; they already have `typecheck` and `test` (plus `local` in `@darwaza/api`, and `dev`, `build`, `preview` in `@darwaza/web`). Y-T01a also gives `@btm/web` `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"` and `"mock": "node mock/server.ts"` (they work once B-T02 and B-T02M add their files).

**`test/workspace.test.ts`** (Y-T01a; one in each BTM workspace except `@btm/shared`, which has `test/constants.test.ts` (3.12) instead: ten files, all with the same rows, in `packages/node`, `packages/replay`, `packages/causes`, `packages/browser`, `apps/darwaza-btm`, `apps/web`, `services/btm-api`, `services/analyze`, `services/control`, `tools/cli`). No `workspace.test.ts` in `darwaza/apps/*`. It exists so that every workspace has a tsc input and a test from 09:30 (10.1 rule 5), and so the cross-package import of 2.5 is checked on day one. Owners keep it; they may add rows but never delete it.

| # | Test | Expected |
|---|---|---|
| WS1 | import `TRACE_ID_RE` from `'@btm/shared'`; test it on the hero ref `4bf92f3577b34da6a3ce929d0e0e4736` | `true` |
| WS2 | import `ERROR_MESSAGES` from `'@btm/shared'`; read `ERROR_MESSAGES.NO_SUCH_ID` | `'No account with this email'` |

The `apps/web` copy has `/// <reference types="node" />` as its first line, because `@btm/web` compiles with `"types": ["vite/client"]` and the test imports `node:test`.

### 2.9 CI (`.github/workflows/ci.yml`, Y-T01a), as settings

These are the settings of REPO-SETUP 3.6, exactly. The bootstrap form is already on `main` (commit 3, `c1d23fe`, BOOT, done Dec 17; its checkout step already has `submodules: true`). Y-T01a makes the two changes of the last-but-one bullet, by hand.

- File `.github/workflows/ci.yml`. Workflow `name`: `ci`.
- Triggers:
  - `pull_request`, with `types: [opened, synchronize, reopened, edited]` and no other filter (any base branch);
  - `push`, with `branches: [main]`;
  - no `paths`, `paths-ignore` or `branches-ignore`; no `pull_request_target`, `workflow_dispatch` or `schedule`.
- Top-level `permissions`: `contents: read` only. No secrets, no AWS credentials, no environment variables.
- `concurrency`: group `ci-` followed by the PR number on PR events or the ref on pushes; `cancel-in-progress: true`.
- Exactly one job: job id `check`; no `name:` key; no `strategy` or matrix; no job-level `if:`; `runs-on: ubuntu-latest`; `timeout-minutes: 10`; no artifacts.
- Steps, in this order:
  1. `actions/checkout@v6` with `persist-credentials: false` and `submodules: true` (so `darwaza/` exists for `npm ci`; Darwaza is public, so no token, secret or env is added);
  2. `actions/setup-node@v6` with `node-version: 24`;
  3. run `npm ci`;
  4. run `npm run check`.
- Commit 3 is the bootstrap form: step 2 has no `cache` key, and steps 3 and 4 each have `if: hashFiles('package-lock.json') != ''`. Y-T01a removes both `if:` lines and adds `cache: npm` to step 2. If Y-T01a is still late at 09:15, Yuvraj moves both changes to Y-T01b; the bootstrap `if:` lines already run `npm ci` and `npm run check` once the lockfile is on `main`.
- CI has exactly two jobs for the whole event: `check` (this file) and `guard` (`.github/workflows/guard.yml`, REPO-SETUP 3.7). There is no Playwright CI job: B-T22b runs Playwright locally. If a job is ever added, only Yuvraj adds it, by hand, in his own PR (the teammates' `gh` logins lack the `workflow` scope). It is never named `check` or `guard`, and its artifacts use `retention-days: 1`.

---

## 3. Shared types

**File:** `packages/shared/src/types.ts` (types) and `packages/shared/src/constants.ts` (3.12). **Owner:** Y. **Task:** Y-T01a copies every TypeScript block of this section into those two files verbatim, in this order. Comments are part of the contract. This section is already corrected for Darwaza as built (Dec 17): copy it as it stands and change nothing else, with one exception: in the 3.12 `GITHUB_REPO` line, type `'Yuvii2109/darwaza'` in place of `'ORG/REPO'` and keep the rest of the line.

All JSON in BTM is UTF-8. All times inside capsules are epoch **milliseconds** (`timeEpoch`) or ISO 8601 UTC strings (`createdAt`); TTL attributes are epoch **seconds** (`expiresAt`, `hiddenAfter`).

### 3.1 Primitives and HTTP

```ts
// ---------- 3.1 Primitives ----------

/** Any JSON value. Never `undefined`, never a function, never NaN (NaN is stored as the string "NaN"). */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** A DynamoDB DocumentClient item as plain JS. An attribute that is absent is simply not a key (never null, never undefined). */
export type Item = { [attribute: string]: JsonValue };

/** W3C trace-id: exactly 32 lowercase hex characters, not all zeros. Also the ticket id and the ref. */
export type TraceId = string;

/** W3C parent-id of one request: exactly 16 lowercase hex characters, not all zeros. */
export type SpanId = string;

/** The value of the x-btm-ref header. DECIDED HERE: always equal to the capsule's traceId. */
export type Ref = string;

/** HTTP API route key: "<METHOD> <path template>", e.g. "POST /api/app/signin", "GET /api/btm/tickets/{id}". */
export type RouteKey = string;

/**
 * Where a failure happened, e.g. "NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14".
 * Exact grammar in 3.8. NEVER contains an error message.
 */
export type ErrorSignature = string;

/** A source-mapped location in the app's source. `path` is relative to the Darwaza repo root (the BTM repo mounts Darwaza as the submodule darwaza/), uses forward slashes and has NO "darwaza/" prefix, e.g. "apps/darwaza-api/src/auth/signin.ts". permalink() appends it to https://github.com/Yuvii2109/darwaza/blob/<sha>/. `line` is 1-based. */
export interface SourceSite {
  fn: string;      // function name from the stack frame, e.g. "signIn"; "<anonymous>" when the frame has none
  path: string;    // e.g. "apps/darwaza-api/src/auth/signin.ts"
  line: number;    // e.g. 14
}

// ---------- 3.1b HTTP (API Gateway HTTP API, payload format 2.0) ----------

/** The subset of the HTTP API v2 event that BTM and Darwaza use. API Gateway sends more; withTimeMachine deletes it (4.2). */
export interface HttpApiEvent {
  version: '2.0';
  routeKey: RouteKey;                              // "POST /api/app/signin"
  rawPath: string;                                 // "/api/app/signin"
  rawQueryString: string;                          // always "" in our routes (no query strings anywhere)
  headers: Record<string, string>;                 // lowercase names
  cookies?: string[];                              // deleted by withTimeMachine
  pathParameters?: Record<string, string>;         // e.g. { id: "p_1a2b3c4d5e6f7a8b" }
  body?: string;                                   // raw body text; JSON for /api/app/*, JSON-as-text/plain for episodes
  isBase64Encoded: boolean;                        // always false for our routes
  requestContext: {
    routeKey: RouteKey;
    requestId: string;
    timeEpoch: number;                             // request instant, epoch ms (THE recorded instant)
    http: { method: string; path: string; sourceIp?: string; userAgent?: string };
  };
  /** Replay block. Only honoured when BTM_REPLAY_ALLOWED === "true" (4.2). */
  __btm?: ReplayBlock;
}

/** What every handler returns. `body` is a JSON string. */
export interface HttpResult {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

/** The only Lambda context fields we read. */
export interface LambdaContextLike {
  awsRequestId: string;
  functionName: string;
}

/** A raw app handler (no BTM wrapping). Darwaza's `app` (import { app } from '@darwaza/api') fits this type as is. It may throw Darwaza's AppError; detect it with the structural check of 3.8 rule 1. */
export type AppHandler = (event: HttpApiEvent) => Promise<HttpResult>;

/** What Lambda calls. Every exported `handler` has this type. It NEVER throws or rejects. */
export type LambdaHandler = (event: HttpApiEvent, context: LambdaContextLike) => Promise<HttpResult>;
```

Darwaza exports its own types named `HttpApiEvent`, `HttpResult`, `AppHandler`, `LambdaHandler`, `Item` and `JsonValue` from `@darwaza/api` with the same fields (BTM's `HttpApiEvent` only adds the optional `__btm`), so Darwaza's `app` and `handler` are assignable to BTM's types without casts. BTM code imports these type names from `@btm/shared` only, never from `@darwaza/api`.

### 3.2 Fingerprint

```ts
// ---------- 3.2 Fingerprint (computed by fingerprint() in 4.1; identical in the browser and in Node) ----------

/** The kind passed to fingerprint(). Secrets (passwords, OTPs, card numbers, tokens) are NEVER fingerprinted. */
export type FieldKind = 'email' | 'number-like' | 'text';

/**
 * 'none'  = no cased letters (e.g. Devanagari, digits only)
 * 'lower' = cased letters, no capitals
 * 'UPPER' = no lowercase letters and at least 2 capitals
 * 'Title' = at least 1 capital and every capital is at a word start
 * 'mixed' = anything else
 */
export type CasePattern = 'none' | 'lower' | 'UPPER' | 'Title' | 'mixed';

/** number-like only. Exact regexes in 3.12 (GROUPING_RES). */
export type Grouping = 'indian' | 'western' | 'spaces' | 'irregular' | 'none';

export interface Fingerprint {
  v: 1;
  kind: FieldKind;
  graphemes: number;        // user-visible characters: Intl.Segmenter('en', { granularity: 'grapheme' }) count. Shown as "N chars"
  codePoints: number;       // [...value].length
  utf16: number;            // value.length
  utf8Bytes: number;        // new TextEncoder().encode(value).length
  letters: number;          // code points matching \p{L}
  capitals: number;         // code points matching \p{Lu} or \p{Lt}
  digits: number;           // code points matching \p{Nd}
  casePattern: CasePattern;
  shape: string;            // collapsed shape, grammar in 3.2.1, e.g. "Xx+.Xx+@Xx+.x+"
  leadingSpaces: number;    // "space" = matches /\s/u and is not U+FEFF
  trailingSpaces: number;   // 0 when the value is all spaces (they count as leading)
  innerSpaces: number;      // all spaces minus leading minus trailing
  nbsp: number;             // count of U+00A0, U+2007, U+202F (these are also counted as spaces)
  zeroWidth: number;        // count of U+200B, U+200C, U+200D, U+2060, U+FEFF
  scripts: string[];        // scripts of \p{L} code points in order of first appearance; names from SCRIPT_NAMES (3.12), else "Other"
  mixedScript: boolean;     // scripts.length > 1
  normalization: 'ascii' | 'NFC' | 'NFD' | 'neither'; // ascii: max code point <= 0x7F; NFC: value === NFC(value); NFD: value === NFD(value) and not NFC; neither: otherwise
  maxCodePoint: number;     // highest code point (0 for ""). NOT compared by fingerprintsMatch
  codePointClass: 'ascii' | 'latin1' | 'above-latin1'; // maxCodePoint <= 0x7F | <= 0xFF | above
  commas: number;           // count of ","
  dots: number;             // count of "."
  grouping?: Grouping;      // number-like only (absent for other kinds)
  numberResult?: string;    // number-like only: String(Number(value)), e.g. "NaN", "100000"
  parseFloatResult?: string;// number-like only: String(parseFloat(value)), e.g. "1"
}
```

#### 3.2.1 Shape grammar (DECIDED HERE, extends plan §4.1)

Walk the value code point by code point. Each code point maps to a class symbol, or is copied literally:

| Class symbol | Code points |
|---|---|
| `X` | `\p{Lu}` or `\p{Lt}` |
| `x` | `\p{Ll}` |
| `a` | any other `\p{L}` (caseless letter, e.g. Devanagari consonants) |
| `m` | `\p{M}` (combining mark, e.g. U+0301, Devanagari vowel signs, virama) |
| `9` | `\p{Nd}` |
| `_` | a space (matches `/\s/u`, not U+FEFF; includes U+00A0) |
| `z` | `\p{Cf}` (format and zero-width characters, including U+FEFF) |
| literal | everything else (punctuation, symbols, emoji), copied as is; the three characters `_`, `+` and `\` are written as `\_`, `\+` and `\\` |

Then collapse runs: a run of 2 or more identical class symbols becomes that symbol followed by `+`; a run of 1 stays the symbol alone. Literals are never collapsed. Examples (verified with Node 24.22): `Tanvi.Rathod@Outlook.com` → `Xx+.Xx+@Xx+.x+`; `tanvi_rathod+news@example.org` → `x+\_x+\+x+@x+.x+`; `1,00,000` → `9,9+,9+`; `राहुल शर्मा` → `amama_a+mam`; `José` written as NFD → `Xx+m`.

#### 3.2.2 `describe(fp)` grammar (DECIDED HERE; reproduces the three plan §4.1 examples exactly)

`describe` builds a list of segments in the order below and joins them with `" · "` (space, U+00B7, space). If the value was the empty string (`fp.codePoints === 0`), it returns `"<kind> · empty"` instead.

Counting words: `1 char` / `N chars`, `1 comma` / `N commas`, `1 dot` / `N dots`, and so on (singular only when the number is exactly 1).

| # | Segment | email | number-like | text | Exact text |
|---|---|---|---|---|---|
| 1 | kind | always | always | always | `email` / `number-like` / `text` |
| 2 | length | always | always | always | `N chars` (graphemes) |
| 3 | code points | if `codePoints ≠ graphemes` | same | same | `N code points` |
| 4 | commas | never | always | never | `no commas` / `1 comma` / `N commas` |
| 5 | grouping | never | always | never | indian → `Indian (lakh) grouping`; western → `Western grouping`; spaces → `spaces as separators`; irregular → `irregular commas`; none → `no grouping` |
| 6 | dots | never | if `dots > 0` | never | `1 dot` / `N dots` |
| 7 | capitals | always | never | if `casePattern ≠ 'none'` | lower or none → `no capitals`; UPPER → `N capitals (all letters)`; Title → `1 capital (at word start)` / `N capitals (at word starts)`; mixed → `1 capital (inside a word)` / `N capitals (some inside words)` |
| 8 | edge spaces | always | if any | if any | none → `no edge spaces`; else `edge spaces: L at start, T at end` |
| 9 | inner spaces | if `> 0` | never | never | `1 inner space` / `N inner spaces` |
| 10 | non-breaking | if `> 0` | if `> 0` | if `> 0` | `1 non-breaking space` / `N non-breaking spaces` |
| 11 | zero-width | if `> 0` | if `> 0` | if `> 0` | `1 zero-width character` / `N zero-width characters` |
| 12 | normalization | if NFD or neither | same | same | NFD → `decomposed accents (NFD)`; neither → `mixed normalization` |
| 13 | scripts | always | never | always | email: one script → `<Script> script`; text: one script → `<Script>`; both kinds: 2+ → `mixed scripts: A + B`; 0 → `no letters` |
| 14 | max code point | if `> 0x7F` | if `> 0x7F` | always | `max code point U+XXXX (ASCII)` / `(Latin-1)` / `(above Latin-1)`; hex uppercase, at least 4 digits |
| 15 | shape | always | never | never | `shape <fp.shape>` |
| 16 | Number() | never | always | never | `Number()=<numberResult>` |
| 17 | parseFloat() | never | always | never | `parseFloat()=<parseFloatResult>` |

Word start (for Title and mixed): a code point at index 0, or one whose previous code point is not `\p{L}` and not `\p{M}`.

`describeShort(fp)` (used inside log tokens `‹…›` and on compact chips): `"<kind>: N chars · <detail>"`, where detail is: email or text with `casePattern ≠ 'none'` → `no capitals` / `1 capital` / `N capitals`; text with `casePattern = 'none'` → the scripts text from segment 13 without the word "script"; number-like → the commas text from segment 4. Empty value → `"<kind>: empty"`.

The full expected-output table for tests is in 4.1 (`fingerprint.test.ts`, `describe.test.ts`).

### 3.3 Steps and Episode (browser SDK → BtmApiFn)

```ts
// ---------- 3.3 Steps and Episode ----------

/** What an element looks like to BTM. Never contains typed values. */
export interface Target {
  role: string;            // ARIA role: explicit role attribute, else input/textarea → "textbox", button or input[type=submit] → "button", a → "link", select → "combobox", input[type=checkbox] → "checkbox"
  label: string;           // aria-label, else "(unlabelled)". Never innerText (it can hold personal data). Darwaza has NO data-btm-* attributes; every Darwaza link, button, input and select has aria-label (= its visible text or label) and data-testid
  name: string | null;     // the element's name attribute. DECIDED HERE: Darwaza sets it to the JSON body field it fills, e.g. "email"
  testId: string | null;   // data-testid, else null
}

/** `t` in every step = Math.round(performance.now()) in the tab: ms since the page loaded. Never Date.now(). */
export interface NavStep { kind: 'nav'; t: number; route: string }          // hash route template, e.g. "/signin", "/ticket/:id"
export interface ClickStep { kind: 'click'; t: number; target: Target }
export interface InputStep {
  kind: 'input';
  t: number;
  target: Target;
  fp: Fingerprint | null;               // null exactly when `secret` is not null
  secret: 'filled' | 'empty' | null;    // password, one-time-code and card fields only; then fp is null
  pasted: number;                       // count of input events with inputType insertFromPaste or insertFromDrop
  edits: number;                        // count of all input events on this field since the last input step for it
}
export interface RequestStep {
  kind: 'request';
  t: number;                            // when the request started
  method: string;                       // "POST"
  route: string;                        // path template: every path segment not matching /^[a-z-]+$/ becomes ":param", e.g. "/api/app/guests/:param/pass"
  status: number;                       // HTTP status; 0 when fetch rejected (network error)
  ms: number;                           // duration, rounded
  spanId: SpanId;                       // the span sent in traceparent
  ref: Ref | null;                      // value of the x-btm-ref response header, else null
}
export interface FlagStep { kind: 'flag'; t: number; code: string }          // from btm.flag(code), or added by the SDK's own fetch wrapper for the code of a 4xx response (autoFlag, 4.7 B12a). Darwaza never calls btm.flag
export interface ReportStep { kind: 'report'; t: number }                    // from btm.report() (stretch 2)

export type Step = NavStep | ClickStep | InputStep | RequestStep | FlagStep | ReportStep;

export interface EpisodeEnv {
  lang: string;                         // navigator.language, e.g. "en-IN"
  tz: string;                           // Intl.DateTimeFormat().resolvedOptions().timeZone, e.g. "Asia/Kolkata"
  viewport: { w: number; h: number };   // window.innerWidth / innerHeight
  // DECIDED HERE: no user agent (it fingerprints people and the server drops it anyway)
}

/** POSTed as text/plain JSON to /api/btm/episodes after the user clicks "Send to developers". At most 8,192 UTF-8 bytes. */
export interface Episode {
  v: 1;
  app: string;                          // "darwaza"
  release: string;                      // web build git SHA (VITE_GIT_SHA), "dev" in the dev server
  tabId: string;                        // 16 lowercase hex, random per tab
  traceId: TraceId;                     // equals the ref of the capture it joins
  trigger: RequestStep | ReportStep;    // a copy of the step that triggered it (also present in `steps` unless trimmed)
  steps: Step[];                        // oldest first, at most 50; oldest dropped first to fit 8,192 bytes
  env: EpisodeEnv;
}
```

### 3.4 Stand-ins

```ts
// ---------- 3.4 Stand-ins (made by fakeCapsule in @btm/replay; plan §4.2) ----------

/** Value kinds used by the fake engine. Fingerprint kinds are separate (FieldKind). */
export type ValueKind =
  | 'email'    // faked, linked, shape kept (MVP)
  | 'text'     // names, phones, flat numbers: faked per character class (Sat, A-T17). Before A-T17 lands: replaced by "[DROPPED]"
  | 'secret'   // passwords, OTPs, tokens, cookies: replaced by "[DROPPED]", never fingerprinted
  | 'amount'   // kept real
  | 'id';      // UUID, ULID, u_…, p_…, pay_…, ALL-CAPS tokens, enum-like strings: kept real

/** How one segment of a copy was cased. A "segment" is a run between separators . _ + - and space. */
export type SegmentCase =
  | { c: 'lower' }                 // no capitals (also used when the segment has no cased letters)
  | { c: 'upper' }                 // every cased letter upper, at least 2 cased letters
  | { c: 'title' }                 // first cased letter upper, all other cased letters lower
  | { c: 'mask'; mask: string };   // anything else: one character per cased letter, "U" upper or "l" lower

/** Everything needed to re-apply one copy's surface to a (new) canonical stand-in. */
export interface CopyShape {
  prefix: string;                  // ALL-CAPS key prefix kept verbatim, e.g. "ACCT#"; "" if none (regex KEY_PREFIX_RE)
  lead: string;                    // exact leading spaces, e.g. "" or " "
  trail: string;                   // exact trailing spaces
  form: 'NFC' | 'NFD';             // 'NFD' only when the copy equals its NFD form and differs from its NFC form
  parts: SegmentCase[][];          // email: [localPartSegments, domainSegments]; text: [segments]. Missing entries re-apply as lower
}

/** Where a copy lives. 'input' = request (body or path parameter); 'lookup' = a key the app or a probe asked for; 'stored' = inside an item the database returned. */
export type CopyRole = 'input' | 'lookup' | 'stored';

export interface StandInCopy {
  path: string;                    // JSON path inside the capsule, grammar in 3.5.1, e.g. "request.body.email", "dbTape[0].input.Key.pk"
  role: CopyRole;
  value: string;                   // the stand-in text at that place, e.g. "Ashok.Bhadra@Example.com", "ACCT#ashok.bhadra@example.com"
  shape: CopyShape | null;         // null for kind 'secret'
}

/** One real value (one person's email, one name...) and every place it appeared in this capture. */
export interface StandIn {
  id: string;                      // "v1", "v2", ... in order of first appearance
  kind: 'email' | 'text' | 'secret';
  canonical: string;               // canonical stand-in, e.g. "ashok.bhadra@example.com"; "[DROPPED]" for secret
  kept: string[];                  // STAND_IN_KEPT[kind] (3.12)
  notKept: string[];               // STAND_IN_NOT_KEPT[kind] (3.12)
  copies: StandInCopy[];           // at least one
}
```

### 3.5 Capsule (one failed request; AppFn → BtmTable)

```ts
// ---------- 3.5 Capsule ----------

export type CaptureTrigger =
  | { kind: 'capture-code'; code: string }   // handler threw AppError whose code is in options.captureCodes (hero: NO_SUCH_ID)
  | { kind: 'exception' }                    // handler threw anything else
  | { kind: 'status-5xx'; status: number }   // handler returned statusCode >= 500 without throwing
  | { kind: 'pending' };                     // stretch 2: success on a keepRecent route

export type CapsuleStatus = 'saved' | 'pending' | 'reported';

export interface CapsuleRequest {
  method: string;                            // "POST"
  routeKey: RouteKey;                        // "POST /api/app/signin"
  rawPath: string;                           // "/api/app/signin"
  pathParameters: Record<string, string>;    // {} when none; IDs only (no personal data in paths)
  headers: Record<string, string>;           // allow-listed headers only (DEFAULT_ALLOWED_HEADERS + options.allowHeaders)
  body: JsonValue | null;                    // parsed JSON body WITH STAND-INS; null when there was no body
}

export interface CapsuleResponse {
  statusCode: number;                        // what the wrapper returned, e.g. 404
  code: string | null;                       // AppError code, e.g. "NO_SUCH_ID"; null for exceptions and 5xx
}

/** The one recorded instant (plan §2.2 cut: no per-call clock tape). */
export interface Instant {
  timeEpoch: number;                         // requestContext.timeEpoch, epoch ms
  tz: string;                                // process.env.TZ at capture time (":UTC" on Lambda)
}

export interface DbTapeEntry {
  i: number;                                 // 0-based order within the invocation
  op: string;                                // SDK command name without "Command": "GetItem", "PutItem", "Query", "UpdateItem", "DeleteItem", ...
  table: string;                             // LOGICAL table name from options.tables, e.g. "AppTable" (never the physical name)
  input: { [key: string]: JsonValue };       // DocumentClient input WITHOUT TableName, stand-ins applied. GetItem: { Key }; PutItem: { Item, ConditionExpression? }
  outcome: DbOutcome;
}

export type DbOutcome =
  | { kind: 'found'; item: Item }            // GetItem returned an item (stand-ins applied; absent attributes stay absent)
  | { kind: 'not-found' }                    // GetItem returned no item
  | { kind: 'written' }                      // PutItem / UpdateItem / DeleteItem succeeded
  | { kind: 'items'; items: Item[] }         // Query / Scan answer (recorded for the ticket; replay treats Query/Scan as unsupported)
  | { kind: 'error'; name: string };         // SDK exception name, e.g. "ConditionalCheckFailedException". Never the message

export type ProbeOperator = 'lower' | 'trim' | 'nfc' | 'canonical';  // canonical = NFC, then trim, then lowercase (DECIDED HERE: added so "space + capitals" users are found)

/** A read-only re-lookup at crash time with another spelling (plan §3.3 step 4.1). */
export interface ShadowProbe {
  ofCall: number;                            // dbTape index of the GetItem that missed
  operator: ProbeOperator;
  table: string;                             // logical table name
  key: Item;                                 // the probed key, stand-ins applied
  found: boolean;
  item: Item | null;                         // key + declared attributes only (ProbeRule.attributes), stand-ins applied; null when not found
}

/** Generic yes/no facts computed on the REAL value in memory at capture time (plan §4.4). Absent = not computed. */
export interface SceneFacts {
  domainIsPublicWebmail?: boolean;           // domain (lowercased) is in PUBLIC_WEBMAIL_DOMAINS
  domainIsReservedOrTest?: boolean;          // domain ends with .test, .example, .invalid or .localhost, or is example.com/.net/.org
  matchedAppValueList?: boolean;             // some options.valueLists rule returned true
  exactLookupHit?: boolean;                  // the app's own lookup found a row
  lowercaseLookupHit?: boolean;              // a 'lower' or 'canonical' probe found a row
}

/** Labels used in sentences (link diff). Copied from options.labels at capture time. */
export interface CapsuleLabels {
  route: string;                             // e.g. "sign-in"; "this request" when the route has no label
  storedBy: Record<string, string>;          // key prefix → label of the route that writes it, e.g. { "ACCT#": "sign-up" }
}

/** Stretch: result of the route's one-line expectation (silent bugs #2, #3). */
export interface ExpectationRecord {
  id: string;                                // e.g. "stored-amount-equals-screen"
  text: string;                              // e.g. "The stored amount equals the amount on screen"
  held: boolean;                             // false = the silent bug happened
}

/** Stretch 0: a log line the app wrote during the invocation, scrubbed by BtmFormatter (4.2). */
export interface CapsuleLogLine {
  t: number;                                 // ms since the invocation started
  level: string;                             // "INFO", "WARN", "ERROR", ...
  message: string;                           // scrubbed (4.2 scrubber.ts, Y-T11b): registered values as ‹kind: n chars · m capitals› tokens; other emails, phones, PANs, 12-digit numbers as ‹email›, ‹phone›, ‹PAN›, ‹12-digit number›
  attrs: JsonValue;                          // scrubbed the same way; keys matching SECRET_FIELD_RE "[DROPPED]"
}

export interface Capsule {
  v: 1;
  ref: Ref;                                  // === traceId
  traceId: TraceId;
  spanId: SpanId;
  app: string;                               // "darwaza"
  status: CapsuleStatus;                     // 'saved' for every MVP capture
  trigger: CaptureTrigger;
  createdAt: string;                         // ISO 8601 UTC of instant.timeEpoch, e.g. "2026-12-17T14:30:00.000Z"
  expiresAt: number;                         // TTL, epoch seconds: floor(timeEpoch/1000) + CAPSULE_TTL_SECONDS (pending: + PENDING_TTL_SECONDS)
  hiddenAfter: number | null;                // pending only: floor(timeEpoch/1000) + PENDING_VISIBLE_SECONDS; else null
  gitSha: string;                            // GIT_SHA of the function that captured it = the Darwaza submodule commit (git -C darwaza rev-parse HEAD), 40 hex, or "unknown". Never the BTM repo commit
  instant: Instant;
  request: CapsuleRequest;
  response: CapsuleResponse;
  signature: ErrorSignature;                 // 3.8
  site: SourceSite | null;                   // parsed form of the signature's site; null when "@ unknown"
  labels: CapsuleLabels;
  standIns: StandIn[];
  fingerprints: Record<string, Fingerprint>; // request-body path → fingerprint of the REAL value (email, text and amount fields only)
  dbTape: DbTapeEntry[];
  probes: ShadowProbe[];                     // at most PROBES_MAX
  sceneFacts: Record<string, SceneFacts>;    // request-body path → facts; {} when none
  expectation: ExpectationRecord | null;     // null in the MVP
  logs: CapsuleLogLine[];                    // [] until stretch 0 (BtmFormatter)
}

/**
 * What withTimeMachine builds in memory before faking. Same shape as Capsule with RAW values,
 * without standIns and fingerprints. Exists only inside one invocation; never stored, logged or returned.
 */
export interface RawCapture extends Omit<Capsule, 'standIns' | 'fingerprints'> {
  raw: true;
}
```

#### 3.5.1 Path grammar

A path names one string leaf inside a capsule: property names joined with `.`, array indexes in brackets. Examples: `request.body.email`, `request.pathParameters.id`, `dbTape[0].input.Key.pk`, `dbTape[2].outcome.item.name`, `probes[0].key.pk`, `probes[0].item.pk`. Property names that are not `/^[A-Za-z_$][A-Za-z0-9_$]*$/` are written in brackets as a JSON string, for example `dbTape[0].input.ExpressionAttributeValues[":pk"]` or `probes[0].item["first name"]`. `getAtPath` and `setAtPath` (4.4, A-T03a) read and write paths in this grammar.

### 3.6 Replay types (used by @btm/node, @btm/replay, @btm/causes, @btm/cli)

```ts
// ---------- 3.6 Replay ----------

/** The `__btm` block inside events/<ref>.json and inside every in-process variant run. */
export interface ReplayBlock {
  v: 1;
  ref: Ref;
  signature: ErrorSignature;                 // the recorded signature to compare against
  gitSha: string;
  instant: Instant;                          // Date is frozen at instant.timeEpoch and process.env.TZ = instant.tz during the run
  dbTape: DbTapeEntry[];
  probes: ShadowProbe[];
  expectation: ExpectationRecord | null;
}

export type ReplayOutcome =
  | { kind: 'failure'; signature: ErrorSignature; statusCode: number; response: HttpResult; assumptions: string[]; ms: number }
  | { kind: 'pass'; statusCode: number; response: HttpResult; assumptions: string[]; ms: number }
  | { kind: 'unknown-key'; table: string; key: string; ms: number }   // the app READ a key the capture never saw
  | { kind: 'unsupported'; op: string; ms: number };                  // the app used an operation FakeTable does not support

/** One answer the FakeTable can give for a key. */
export type KeyState = 'row' | 'absent' | 'unknown';
```

`assumptions` holds sentences such as `"AppTable: assumed no row for ACCT#… (put-if-absent on a key the capture never saw)"`. "failure" means: the handler threw (any `AppError` or other exception), or returned `statusCode >= 500`, or an expectation did not hold. Anything else is "pass". Signature rules in 3.8.

### 3.7 Causes engine types

```ts
// ---------- 3.7 Causes engine (plan §5) ----------

export type Verdict =
  | 'reproduced'                 // control: 3 of 3 runs gave the recorded signature
  | 'code-changed'               // not reproduced AND capsule.gitSha !== analyzer GIT_SHA
  | 'unsupported-db-op'          // not reproduced because a control run used an unsupported operation
  | 'inconclusive-unknown-key'   // not reproduced because a control run read a key the capture never saw
  | 'flaky'                      // the 3 control runs disagreed with each other
  | 'needs-real-value';          // the 3 control runs agree, but none gave the recorded signature (the honest card)

/** Per run. Plan §5 step 6. */
export type Outcome = 'same-failure' | 'pass' | 'different-failure' | 'not-applicable' | 'inconclusive';

export type FlipGroup = 'as-reported' | 'shape' | 'identity' | 'number' | 'script' | 'clock' | 'tz' | 'state';

/** Every flip the plan names. MVP = 'as-reported', email shape and email identity flips. Exact behaviour in 5.6 of PLAN-A and in the table in 3.7.1. */
export type FlipId =
  // as reported (8 stand-in names, no change)
  | 'as-reported'
  // email/text shape flips: change only the input copy
  | 'lower' | 'upper' | 'first-capital-only' | 'domain-capitals-only'
  | 'lower-trailing-space' | 'lower-leading-space' | 'trim' | 'to-nfd' | 'to-nfc'
  // email identity flips: change the canonical stand-in and rebuild every linked copy; each runs with casing 'recorded' and 'lower'
  | 'shorter-local' | 'other-domain' | 'plus-tag' | 'digits'
  // number-like flips (bug #2, Sat)
  | 'strip-commas' | 'western-grouping' | 'indian-grouping' | 'space-separators' | 'rupee-prefix' | 'add-decimals'
  // script flips (bug #5, Sat)
  | 'script-ascii' | 'script-latin1' | 'script-devanagari' | 'script-tamil' | 'script-latin-ext-a'
  | 'add-rupee-sign' | 'add-emoji' | 'half-length' | 'double-length'
  // clock and TZ flips (bug #3, Sat): one run per point
  | 'clock-hour' | 'clock-minute' | 'tz'
  // state flips (bug #4, Sat)
  | 'add-attribute' | 'remove-attribute';

/** Property ids. MVP: 'capital', 'edge-space', 'nfd', 'length', 'domain', 'plus-tag', 'digits'. Sat adds e.g. 'group-separator', 'above-latin1', 'missing:vehicles'. */
export type PropertyId = string;

export interface CauseRow {
  flip: FlipId;
  label: string;                 // exact UI label, e.g. "All lowercase" (3.7.1)
  group: FlipGroup;
  casing: 'recorded' | 'lower' | null;   // identity flips only
  param: string | null;          // clock "05:00 IST", tz ":UTC", state "vehicles = []"; null otherwise
  runs: number;                  // runs executed: NAMES_PER_FLIP (8), 1 for clock/tz points, 0 when n/a
  failed: number;                // outcome 'same-failure'
  passed: number;                // outcome 'pass'
  differentFailure: number;
  inconclusive: number;
  outcome: 'fails' | 'passes' | 'fails-differently' | 'inconclusive' | 'mixed' | 'n/a';
  note: string;                  // UI note column: "fixes it", "also breaks it", "no effect", an n/a reason, or ""
  properties: PropertyId[];      // properties present in this row's input value
}

export interface PropertyRule {
  property: PropertyId;
  label: string;                 // used in the "made no difference" sentence, e.g. "length"
  presentRuns: number;           // runs (same-failure + pass only) where the property is present
  presentFails: number;          // ... of which same-failure
  absentRuns: number;
  absentPasses: number;
  kind: 'primary' | 'also-fails' | 'no-effect' | 'mixed' | 'not-tested';
}

/** Bug #3 only (Sat). */
export interface ClockFinding {
  zone: string;                                          // SOCIETY_TZ, "Asia/Kolkata"
  hours: { at: string; outcome: Outcome }[];             // 24 entries, at = "00:00" .. "23:00" (zone time)
  boundaries: { failsAt: string; passesAt: string; note: string }[]; // e.g. { failsAt: "05:29", passesAt: "05:30", note: "05:30 IST = 00:00 UTC" }
}

/** Bug #6, the honest card (Sat). Lines are exact UI text. */
export interface HonestCard {
  title: string;                 // "Not reproduced with stand-ins (0/8). No flip changes anything."
  lines: string[];               // see 3.7.2
  facts: { label: string; value: 'yes' | 'no' }[];  // e.g. { label: "public webmail", value: "no" }
  kept: string[];                // e.g. ["length", "capitals", "dots", "script"]
  notKept: string[];             // e.g. ["the actual domain"]
  nextStep: string;              // "Next step: check value-based rules on this path (blocklists, allowlists)."
}

/** Exactly what is sent to Bedrock, and shown on the page under the chip. No values, only labels and counts. */
export interface BedrockInput {
  field: string;                 // last segment of CauseReport.field, e.g. "email"
  verdict: Verdict;
  rows: { change: string; failed: number; runs: number; note: string }[];  // CauseRow label/failed/runs/note, rows with runs > 0, same order
  headline: string[];
  linkDiff: string | null;
}

export interface BedrockWording {
  modelId: string;               // BEDROCK_MODEL_ID env value used
  input: BedrockInput;
  reply: string | null;          // raw model text; null on timeout or error
  accepted: boolean;             // checker result (4.6)
  rejectedBecause: string | null;// e.g. "number 12 is not in the table", "timeout after 4000 ms", "word 'proven' is not allowed"
  shown: string;                 // reply when accepted, else CauseReport.sentence
  ms: number;
}

export interface CauseReport {
  v: 1;
  traceId: TraceId;
  spanId: SpanId;
  field: string;                 // analysed path, e.g. "request.body.email"; "" when the request had no analysable input
  verdict: Verdict;
  verdictText: string;           // VERDICT_TEXT[verdict] (3.12)
  createdAt: string;             // ISO, real wall-clock time when the analysis finished (not the frozen clock)
  sha: { capsule: string; analyzer: string; same: boolean };
  control: { runs: number; sameFailure: number; signature: ErrorSignature };
  namesPerFlip: number;          // NAMES_PER_FLIP
  totalReplays: number;          // control runs + every executed variant run (hero: 3 + 120 = 123)
  rows: CauseRow[];              // executed rows + n/a rows of flips marked "show when n/a" (3.7.1), in catalogue order
  rules: PropertyRule[];
  headline: string[];            // template sentences in order (3.7.2)
  sentence: string;              // headline.join(' '): THE template sentence, the source of truth
  linkDiff: string | null;
  probeLine: string | null;
  notTested: string[];
  clock: ClockFinding | null;    // bug #3 only
  honest: HonestCard | null;     // verdict 'needs-real-value' only
  wording: BedrockWording | null;// null when Bedrock was not called (verdict not 'reproduced', or laptop CLI)
  ms: number;                    // engine wall time in ms
}
```

#### 3.7.1 MVP email flip catalogue (DECIDED HERE; reproduces the plan §5 hero table and its counts)

Rows appear in this order. "Value" is the input copy for stand-in name n (n = 1..8, from `refake`). A flip is **n/a** when it leaves the value unchanged; n/a rows are kept in `rows` only when "Show when n/a" is yes.

| FlipId | Group | Label (exact) | Transformation of the input copy | Properties of the result | Show when n/a | n/a note |
|---|---|---|---|---|---|---|
| `as-reported` | as-reported | `As reported (<detail>)` where detail = the `describeShort` detail of the REAL fingerprint, e.g. `As reported (3 capitals)` | none | computed | — | — |
| `lower` | shape | `All lowercase` | `toLowerCase()` | computed | no | — |
| `upper` | shape | `ALL UPPERCASE` | `toUpperCase()` | computed | no | — |
| `first-capital-only` | shape | `Capital on first letter only` | lowercase everything, then uppercase the first `\p{L}` | computed | no | — |
| `domain-capitals-only` | shape | `Capital in domain only` | lowercase everything, then uppercase the first letter after the last `@` | computed | no | — |
| `lower-trailing-space` | shape | `Lowercase + trailing space` | `toLowerCase() + " "` | computed | no | — |
| `lower-leading-space` | shape | `Lowercase + leading space` | `" " + toLowerCase()` | computed | no | — |
| `trim` | shape | `Without edge spaces` | `trim()` | computed | no | — |
| `to-nfd` | shape | `Decomposed accents (NFD)` | `normalize('NFD')` | computed | **yes** | `no accents in this value` |
| `to-nfc` | shape | `Composed accents (NFC)` | `normalize('NFC')` | computed | no | — |
| `shorter-local` | identity | `Shorter local part, recorded casing` / `Shorter local part, lowercase` | canonical local part: drop the last segment and its separator if there are 2+ segments, else drop the last 2 letters (keep at least 1) | + `length` | no | — |
| `other-domain` | identity | `Other domain, recorded casing` / `Other domain, lowercase` | canonical domain → `mail.test` (or `post.test` if it already is `mail.test`) | + `domain` | no | — |
| `plus-tag` | identity | `+tag, recorded casing` / `+tag, lowercase` | append `+news` to the canonical local part (n/a if it has a `+`) | + `plus-tag` | no | — |
| `digits` | identity | `Digits, recorded casing` / `Digits, lowercase` | append `42` to the canonical local part | + `digits` | no | — |

"Computed" properties of a value: `capital` if it contains `\p{Lu}`; `edge-space` if it has leading or trailing spaces; `nfd` if its normalization is `NFD` or `neither`. Identity rows add their own property. Identity flips rebuild every linked copy (`rebuildCopies`), then: casing `recorded` keeps every copy's recorded shape; casing `lower` additionally lowercases the input copy only.

Short labels for the grouped identity row on the ticket page (B renders one row when every identity row's note is `no effect`): `shorter local part`, `other domain`, `+tag`, `digits` → `Shorter local part / other domain / +tag / digits (both linked copies, each casing)`, failed column `same as the casing they had`, note `no effect`.

#### 3.7.2 Sentences (exact templates, DECIDED HERE)

Property phrases:

| Property | Present phrase | Negative adjective (before "replay") | Negative with-phrase (after "replay") | Label |
|---|---|---|---|---|
| `capital` | `a capital letter in the <field>` | `all-lowercase` | — | `capitals` |
| `edge-space` | `a space at either end` | — | `with no edge spaces` | `edge spaces` |
| `nfd` | `decomposed accents (NFD)` | — | `with composed accents` | `accent form` |
| `length` | — | — | — | `length` |
| `domain` | — | — | — | `domain` |
| `plus-tag` | — | — | — | `+tag` |
| `digits` | — | — | — | `digits` |

Rules (plan §5 step 7), over runs whose outcome is `same-failure` or `pass` only:
1. A property "always fails when present" (AFWP) if `presentRuns >= 2` and `presentFails === presentRuns`.
2. Shape properties: AFWP and present in the `as-reported` row → `primary`; AFWP and absent there → `also-fails`; `presentRuns === 0` → `not-tested`; else `mixed`.
3. Identity properties: `no-effect` when each identity row's outcome equals its baseline row's outcome (casing `recorded` → `as-reported` row; casing `lower` → `lower` row); else `mixed`.
4. `headline`, in order:
   - For the first AFWP property: `Every replay with <present phrase> failed (<k> kinds of change × <names> names = <f>/<f>).` where k = number of executed rows with the property.
   - For each further AFWP property: `Every replay with <present phrase> failed (<f>/<f>).`
   - If every run with none of the AFWP properties passed (p of them, p > 0): `Every <adjectives joined by " "> replay <with-phrases joined by " and "> passed (<p>/<p>).` (omit empty parts and their spaces).
   - If any `no-effect` properties: `<Labels> made no difference.` (labels joined `A`, `A and B`, `A, B and C`; first letter uppercased).
   - If there is no AFWP property: first sentence is `No single change we tried explains every failure.`
5. Row notes: `fixes it` for a shape row that passes 8/8 while `as-reported` fails; `also breaks it` for a row that fails and has an `also-fails` property but no `primary` property; `no effect` for identity rows of a `no-effect` property; the n/a note for n/a rows; otherwise `""`.
6. `linkDiff` = `<storedBy> stored the <field> <stored casing>; <route label> looked it up <lookup casing>.` with storedBy = `labels.storedBy[storedCopy.shape.prefix]` (else `the database`), route label = `labels.route`, casing words: lower → `in lowercase`, UPPER → `in uppercase`, otherwise `with N capitals` (`with 1 capital`). Built from the first `stored` copy and the `input` copy of the analysed stand-in; `null` when either is missing or their values after the prefix are equal.
7. `probeLine` = `At crash time we checked <1 + p> spellings: as typed (<found|not found>), <op label> (<found|not found>)[, ...].` Op labels: lower → `lowercase`, trim → `trimmed`, nfc → `NFC`, canonical → `lowercase and trimmed`. `null` when the capsule has no probes.
8. `notTested` = each shown n/a row as `<label>: <note>`, then always `Combinations of two changes, except lowercase plus a space at one end.`
9. Honest card (verdict `needs-real-value`): title `Not reproduced with stand-ins (0/<names>).` plus ` No flip changes anything.` when every executed row has `failed === 0`. Lines: `A value-based rule is likely. Checking it needs the real <field> domain, which we never stored.` (say `<field>` instead of `<field> domain` when `matchedAppValueList` is not true for a domain rule), then `Kept: length, capitals, dots, script. Not kept: the actual domain.` Facts: `public webmail`, `reserved/test domain`, `matched a value list the app registered`, from `sceneFacts`, each `yes` or `no` (omit unknown). Next step: `Next step: check value-based rules on this path (blocklists, allowlists).`

Wording rules (plan §5), for every sentence BTM writes: "confirmed by N replays", never "proven"; "every replay with X failed", never "fails whenever X"; "where it failed", not "the buggy line"; counts as "8 kinds of change × 8 stand-in names".

### 3.8 ErrorSignature (exact format, DECIDED HERE)

```text
<CODE> @ <fn>, <path>:<line>        when a site is known
<CODE> @ unknown                     when no in-app frame was found
```

- One space each side of `@`; a comma and one space after `<fn>`. Regex: `SIGNATURE_RE` in 3.12.
- `<CODE>` (no spaces):
  1. thrown value that passes the structural AppError check (typeof v === 'object' && v !== null && v.name === 'AppError' && typeof v.code === 'string' && typeof v.status === 'number') → its `code`, e.g. `NO_SUCH_ID`. Never use `instanceof AppError`: Darwaza's AppError (from @darwaza/api) and BTM's own AppError (packages/shared/src/errors.ts) are different classes, and a miss here falls through to rule 2 and gives `AppError/NO_SUCH_ID`;
  2. thrown `Error` (or subclass, or `DOMException`) with a string `code` matching `/^[A-Z][A-Z0-9_]*$/` that differs from its `name` → `<name>/<code>`, e.g. `Error/ECONNREFUSED`;
  3. other thrown `Error` → its `name`, e.g. `TypeError`, `InvalidCharacterError`, `ConditionalCheckFailedException`;
  4. thrown non-Error → `NonError`;
  5. returned `statusCode >= 500` without throwing → `HTTP_<status>`, e.g. `HTTP_502`;
  6. expectation did not hold → `EXPECTATION_FAILED/<expectation id>`.
- 'AppError' in 3.5 (the CaptureTrigger 'capture-code' comment and the CapsuleResponse.code comment) and in 3.6 means a value that passes the check of rule 1.
- `<fn>`, `<path>`, `<line>` come from `siteFromStack(err.stack)` (4.1). Cases 4–6 have no stack: always `@ unknown`. `<path>` is relative to the Darwaza repo root and never starts with `darwaza/`: the submodule file darwaza/apps/darwaza-api/src/auth/signin.ts gives apps/darwaza-api/src/auth/signin.ts (the 4.1 path regex already drops the darwaza/ prefix; SIGNATURE_RE is unchanged). The hero signature stays exactly `NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14` (the throw is on line 14 of Darwaza's signin.ts, and still on line 14 on the demo/fixed branch).
- **Never** the error message: messages can contain personal data.
- "Same failure" means the two signature strings are identical.

### 3.9 Ticket and BTM API bodies

```ts
// ---------- 3.9 Ticket (GET /api/btm/tickets/{id}) and other BTM bodies ----------

export interface Ticket {
  v: 1;
  id: TraceId;                     // === capsule.traceId === capsule.ref
  capsule: Capsule;                // the newest visible capsule of the trace (6.3 rule T1)
  otherCapsules: number;           // how many other visible capsules the trace holds (normally 0)
  episode: Episode | null;         // null until the user clicks "Send to developers"
  analysis: CauseReport | null;    // null until "Find causes" ran for this capsule
  reported: boolean;               // stretch 2: a REPORT item exists
}

export interface EpisodeAccepted { ok: true; ticket: TraceId }   // 201 body of POST /api/btm/episodes
export interface Deleted { deleted: number }                     // 200 body of DELETE /api/btm/tickets/{id}

export interface PlaygroundCard {
  bug: number;                     // 1..6
  title: string;                   // e.g. "#1 Capital letters in the email: 'No account'"
  ticketId: TraceId;               // a pinned ticket
  tryIt: string;                   // one line telling the judge what to type
}
export interface Playground { v: 1; cards: PlaygroundCard[] }    // 200 body of GET /api/btm/playground

export interface ReportRequest { traceId: TraceId }              // POST /api/btm/reports body (stretch 2)
export interface ReportAccepted { ref: Ref }

/** Every 4xx body from our own code (API Gateway's own 429 body is {"message":"Too Many Requests"}). */
export interface ApiError { code: string; message: string }
/** Every 500 body from our own code. `ref` is present only when a capsule was stored. */
export interface ApiCrash { message: 'Something went wrong'; ref?: Ref }
```

### 3.10 Options of withTimeMachine

```ts
// ---------- 3.10 withTimeMachine options (plan §14 install line) ----------

export interface ProbeRule {
  table: string;          // logical name, e.g. "AppTable"
  keyAttribute: string;   // the key attribute whose string value is re-spelled, e.g. "pk"
  attributes: string[];   // what a probe may read: key + declared attributes only, e.g. ["pk", "sk", "userId"]
}

/** Sat (#6): the app registers value lists; BTM stores only whether one matched (scene fact). */
export interface ValueListRule {
  name: string;           // e.g. "disposable-domains"
  field: string;          // request body field name, e.g. "email"
  part: 'whole' | 'local' | 'domain';
  has: (canonicalPart: string) => boolean;   // called with the NFC+trim+lowercase part, in memory only
}

export interface ExpectationContext {
  body: JsonValue | null;                        // request body as the handler received it
  response: HttpResult;
  writes: { table: string; item: Item }[];       // PutItem items of this invocation, logical table names
  timeEpoch: number;                             // the (possibly frozen) request instant
  env: Record<string, string | undefined>;       // e.g. { SOCIETY_TZ: "Asia/Kolkata" }
}

/** Stretch (#2, #3): a one-line rule for a bug that never errors. */
export interface ExpectationRule {
  id: string;
  text: string;
  holds: (ctx: ExpectationContext) => boolean;
}

export interface WithTimeMachineOptions {
  app: string;                                   // "darwaza"
  captureCodes: string[];                        // AppError codes that trigger a capture
  allowHeaders?: string[];                       // extra lowercase header names the app may see and the capsule keeps
  tables: Record<string, string | undefined>;    // logical → physical table name, e.g. { AppTable: process.env.APP_TABLE }
  probes?: ProbeRule[];
  valueKinds?: Record<string, ValueKind>;        // field (JSON key) name → kind, for the fake engine
  valueLists?: ValueListRule[];
  labels?: { routes?: Record<RouteKey, string>; storedBy?: Record<string, string> };
  keepRecent?: RouteKey[];                       // stretch 2
  expectations?: Record<RouteKey, ExpectationRule>;
}

/** What @btm/causes and @btm/cli need to re-run the app. */
export interface ReplayTarget {
  app: AppHandler;                               // Darwaza's raw `app` (exported by @darwaza/api, file darwaza/apps/darwaza-api/src/router.ts); never Darwaza's `handler`
  btmOptions: WithTimeMachineOptions;            // BTM's options for Darwaza (exported as `btmOptions` by apps/darwaza-btm/src/btm-options.ts, package @btm/darwaza-btm)
}
```

`@btm/analyze` and `@btm/cli` build a `ReplayTarget` with `import { app, btmOptions } from '@btm/darwaza-btm';` (4.9): `apps/darwaza-btm/src/handler.ts` re-exports `app` from `@darwaza/api` and `btmOptions` from `./btm-options.ts`. Loading it also attaches BTM's DynamoDB middleware to Darwaza's `ddb`. Never take `app` straight from `@darwaza/api` for a replay: the replay would reach real DynamoDB.

### 3.11 Log lines (stdout of Lambda functions)

```ts
// ---------- 3.11 The only lines BTM code writes to CloudWatch ----------

/** Written once per capture by withTimeMachine. `fingerprints` values are "‹" + describeShort(fp) + "›". */
export interface BtmCrashLine {
  tag: 'BTM_CRASH';
  ref: Ref | null;                 // null when the capsule was not stored
  signature: ErrorSignature;
  fingerprints: Record<string, string>;   // e.g. { "request.body.email": "‹email: 24 chars · 3 capitals›" }
  stored: boolean;
  reason: 'stored' | 'too-large' | 'daily-cap' | 'write-failed';  // 'write-failed' = probing, faking or the PutItem threw
}

/** Written by safeHandler (and by withTimeMachine for its own internal errors). Never a message, never a stack. */
export interface BtmErrorLine {
  tag: 'BTM_ERROR';
  fn: string;                      // "AppFn" | "BtmApiFn" | "AnalyzeFn" | "ControlFn"
  signature: ErrorSignature;
}

/** Written by withTimeMachine in replay mode only (sam local invoke with events/<ref>.json). `line` is formatReplayLine() (4.3). */
export interface BtmReplayLine {
  tag: 'BTM_REPLAY';
  result: 'reproduced' | 'not-reproduced' | 'inconclusive';
  line: string;                    // e.g. "Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)"
}

export type BtmLogLine = BtmCrashLine | BtmErrorLine | BtmReplayLine;
```

### 3.12 Constants (`packages/shared/src/constants.ts`)

```ts
// ---------- 3.12 Constants: sizes, caps, times ----------
export const CAPSULE_MAX_BYTES = 16_384;          // UTF-8 bytes of JSON.stringify(capsule)
export const EPISODE_MAX_BYTES = 8_192;           // UTF-8 bytes of the POST body
export const EPISODE_MAX_STEPS = 50;
export const PROBES_MAX = 6;                      // per invocation
export const DAILY_CAPS = { capsules: 2_000, episodes: 2_000, analyses: 300 } as const;  // per UTC day, pending capsules count
export const CAPSULE_TTL_SECONDS = 604_800;       // 7 days (TTL backstop, not deletion)
export const PENDING_VISIBLE_SECONDS = 900;       // 15 minutes
export const PENDING_TTL_SECONDS = 86_400;        // 1 day
export const ACCOUNT_TTL_SECONDS = 86_400;        // judge sign-ups in AppTable
export const COUNTER_TTL_SECONDS = 259_200;       // 3 days after the start of the UTC day
export const NAMES_PER_FLIP = 8;
export const CONTROL_RUNS = 3;
export const ENGINE_BUDGET_MS = 3_000;            // stop starting new variants after this; unrun rows go to notTested
export const BEDROCK_TIMEOUT_MS = 4_000;
export const BEDROCK_MAX_TOKENS = 200;
export const BEDROCK_TEMPERATURE = 0;
export const WORDING_MAX_CHARS = 600;
export const TRIGGER_DEDUPE_MS = 10_000;          // browser: at most one onCapture per 10 s
export const EPISODE_MIN_INTERVAL_MS = 60_000;    // browser: at most one episode per tab per minute
export const LOG_RING_MAX_RECORDS = 50;           // stretch 0
export const LOG_RING_MAX_BYTES = 16_384;         // stretch 0

// ---------- headers and markers ----------
export const HEADER_REF = 'x-btm-ref';            // response: capsule stored; value = ref (traceId)
export const HEADER_STATUS = 'x-btm-status';      // response: capture wanted but not stored: "quota" | "not-stored"
export const HEADER_CACHE = 'x-btm-cache';        // analyze response: "hit" | "miss"
export const HEADER_USER = 'x-darwaza-user';      // request: Darwaza session (opaque userId). DECIDED HERE
export const HEADER_TRACEPARENT = 'traceparent';
export const DEFAULT_ALLOWED_HEADERS = ['content-type', 'traceparent'] as const;
export const DROPPED = '[DROPPED]';
export const SESSION_STORAGE_KEY = 'darwaza.userId';   // Darwaza's own key (same value as @darwaza/api/constants). BTM web code does not read or write sessionStorage for it: use getUserId / setUserId / clearUserId from '@darwaza/web/session'

// ---------- regexes ----------
export const TRACE_ID_RE = /^[0-9a-f]{32}$/;
export const SPAN_ID_RE = /^[0-9a-f]{16}$/;
export const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/;   // and neither id all zeros
export const SIGNATURE_RE = /^(\S+) @ (?:unknown|(.+?), (\S+):(\d+))$/;  // groups: code, fn, path, line
export const FLAG_CODE_RE = /^[A-Z][A-Z0-9_]{0,39}$/;          // btm.flag(code) and autoFlag codes
export const STACK_FRAME_RE = /^\s*at (?:(.*?) \()?(?:file:\/\/)?(.+?):(\d+):(\d+)\)?$/;  // groups: fn, file, line, column
/** Repo-relative path prefixes that siteFromStack skips by default (BTM's own code, not the app's). */
export const APP_SKIP_PREFIXES = ['packages/shared/src/', 'packages/node/src/', 'packages/replay/src/',
  'packages/causes/src/', 'services/', 'tools/cli/src/', 'apps/darwaza-btm/src/', 'apps/darwaza-api/src/errors.ts'] as const;
export const KEY_ATTRIBUTES = ['pk', 'sk'] as const;           // the key of every DynamoDB table in this project
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;          // tested on NFC + trim of the value
export const KEY_PREFIX_RE = /^[A-Z][A-Z0-9_]*#/;               // composite key prefix, e.g. "ACCT#"
export const SECRET_FIELD_RE = /pass(word)?|otp|token|secret|authorization|cookie/i;
export const ID_VALUE_RES = [
  /^[a-z]{1,4}_[0-9a-z]{8,32}$/,                                 // u_…, p_…, pay_…
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, // UUID
  /^[0-9A-HJKMNP-TV-Z]{26}$/,                                   // ULID
  /^[A-Z][A-Z0-9_]*$/,                                          // ALL-CAPS token, e.g. "ACCT"
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z)?$/,      // ISO date or UTC timestamp, e.g. "2026-12-17", "2026-12-17T14:30:00.000Z"
] as const;
export const USER_ID_RE = /^u_[0-9a-f]{16}$/;
export const PASS_ID_RE = /^p_[0-9a-f]{16}$/;
export const PAY_ID_RE = /^pay_[0-9a-f]{16}$/;
export const GROUPING_RES = {                                    // tested on value.trim() with one leading "₹" and following spaces removed
  indian: /^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/,
  western: /^\d{1,3}(,\d{3})+(\.\d+)?$/,
  spaces: /^\d+( \d+)+(\.\d+)?$/,
} as const;                                                      // else: contains "," → 'irregular'; else 'none'

// ---------- fingerprint helpers ----------
export const SCRIPT_NAMES = ['Latin', 'Devanagari', 'Tamil', 'Bengali', 'Telugu', 'Gujarati', 'Gurmukhi',
  'Kannada', 'Malayalam', 'Cyrillic', 'Greek', 'Arabic', 'Han'] as const;   // tested with \p{Script=<name>} in this order
export const NBSP_CHARS = ['\u00A0', '\u2007', '\u202F'] as const;            // no-break, figure and narrow no-break space
export const ZERO_WIDTH_CHARS = ['\u200B', '\u200C', '\u200D', '\u2060', '\uFEFF'] as const;  // ZWSP, ZWNJ, ZWJ, word joiner, BOM
export const PUBLIC_WEBMAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com',
  'yahoo.com', 'yahoo.co.in', 'icloud.com', 'proton.me', 'protonmail.com', 'rediffmail.com', 'aol.com',
  'zoho.com', 'gmx.com', 'mail.com', 'yandex.com'] as const;

// ---------- stand-in contracts (plan §4.4) ----------
export const STAND_IN_KEPT = {
  email: ['total length', "each part's length", 'capitals pattern', 'dots', 'plus-tag', 'digit count', 'script', 'name↔email link'],
  text: ['length', 'script of each character', 'capitals pattern', 'spaces and punctuation', 'combining marks', 'NFC/NFD form', 'zeros and the first digit of +91 mobiles'],
  secret: [],
} as const;
export const STAND_IN_NOT_KEPT = {
  email: ['actual letters', 'real provider'],
  text: ['actual letters and digits'],
  secret: ['everything (dropped)'],
} as const;

// ---------- UI text that several packages render ----------
export const VERDICT_TEXT = {
  'reproduced': 'Reproduced with stand-ins.',
  'code-changed': 'Not analysed: the code changed since this was captured.',
  'unsupported-db-op': 'Not analysed: the app used a database operation the replay does not support.',
  'inconclusive-unknown-key': 'Not analysed: the replay asked about a database row the capture never saw.',
  'flaky': 'Flaky: the 3 control replays did not agree, so we did not analyse it.',
  'needs-real-value': 'Not reproduced with stand-ins. This bug likely needs the real value, which we never stored.',
} as const;

// ---------- error codes and their exact messages (section 5.4). Every 4xx body is { code, message: ERROR_MESSAGES[code] } ----------
export const ERROR_MESSAGES = {
  // Darwaza (AppFn): the same 15 codes and texts as ERROR_MESSAGES in darwaza/apps/darwaza-api/src/constants.ts
  BAD_JSON: 'The request body is not valid JSON',
  BAD_EMAIL: 'Enter a valid email address',
  BAD_NAME: 'Enter your name (1 to 60 characters)',
  DISPOSABLE_EMAIL: 'Disposable email addresses are not allowed',
  ALREADY_REGISTERED: 'This email is already registered',
  NO_SUCH_ID: 'No account with this email',
  NO_SESSION: 'Please sign in again',
  BAD_HEAD: 'Choose what you are paying for',
  BAD_AMOUNT: 'Enter a valid amount',
  BAD_PHONE: 'Enter a +91 mobile number',
  BAD_WHEN: 'Choose today or tomorrow',
  BAD_ID: 'That id is not valid',
  NO_SUCH_PASS: 'No such guest pass',
  NOT_FOUND: 'No such route',
  TOO_LARGE: 'The request body is too large',            // Darwaza: body over 2,048 bytes (413); BTM's readJsonBody uses it too
  // BTM (withTimeMachine and runReplay; BtmApiFn; AnalyzeFn)
  REPLAY_NOT_ALLOWED: 'Replay is not allowed on this function',
  BAD_EPISODE: 'The episode does not match the contract',
  NO_SUCH_TICKET: 'No such ticket. It may have been deleted.',
  DEMO_QUOTA: 'Demo quota reached, try tomorrow',
  NOT_REPORTABLE: 'Nothing to report for this page yet',
} as const;
export type ErrorCode = keyof typeof ERROR_MESSAGES;

// ---------- the app's source repo: Darwaza, mounted in the BTM repo as the submodule darwaza/ (Y-T01a types 'Yuvii2109/darwaza' here) ----------
export const GITHUB_REPO = 'ORG/REPO';            // "<owner>/<name>" of the APP's repo (not the BTM repo), used by permalink() and issueUrl()

// ---------- Darwaza demo constants ----------
export const SOCIETY_TZ_DEFAULT = 'Asia/Kolkata';
export const DEMO_IMPORTED_USER_ID = 'u_00000000000000a4';   // seeded fictional imported resident (bug #4, Sat)
```

`packages/shared` keeps its own copies of the Darwaza-owned values above (`HEADER_USER`, `SESSION_STORAGE_KEY`, `EMAIL_RE`, `USER_ID_RE`, `PASS_ID_RE`, `PAY_ID_RE`, `ACCOUNT_TTL_SECONDS`, `SOCIETY_TZ_DEFAULT`, `DEMO_IMPORTED_USER_ID` and the 15 Darwaza texts of `ERROR_MESSAGES`). Each was checked equal to `darwaza/apps/darwaza-api/src/constants.ts`, and Darwaza is frozen at commit `619c1d8`, so they cannot drift. `packages/*` never import `@darwaza/*`.

`GITHUB_REPO` is the app's repo, `Yuvii2109/darwaza`, not the BTM repo `Yuvii2109/bug-time-machine`. Permalinks and the default `issueUrl()` repo both point at the Darwaza repo, where the bug's code lives. Where another doc uses `<GITHUB_REPO>` to mean the BTM repo (for example a `git clone` of the BTM repo), use `Yuvii2109/bug-time-machine` there instead. Tests P1 and U1–U3 pass `'Yuvii2109/bug-time-machine'` explicitly as the `repo` argument, to check that the argument wins over `GITHUB_REPO`.

The two character lists are written with `\u` escapes on purpose: the raw characters are invisible and get lost in copy and paste. Never write them as raw characters in any file.

**`packages/shared/test/constants.test.ts`** (Y-T01a):

| # | Test | Expected |
|---|---|---|
| CN1 | the code point of each entry of `NBSP_CHARS`, in order | `[160, 8199, 8239]` |
| CN2 | the code point of each entry of `ZERO_WIDTH_CHARS`, in order | `[8203, 8204, 8205, 8288, 65279]` |

---

## 4. Function signatures at package boundaries

Every exported function, class and constant that another package (or another person's file) uses is listed here. The code fences hold declarations only, with no bodies. Types are from section 3; a type declared in this section belongs to the package it is listed under and is exported only from there.

Each entry gives:
- **Owner [task]** and **file**;
- **Pre**: what the caller must guarantee;
- **Post**: what the function guarantees;
- **Errors**: what it throws, or what it returns instead of throwing;
- **Determinism**: anything that could make two runs differ.

General rules for every entry:
- **G1** Named exports only, no default exports. Each package's `src/index.ts` re-exports exactly the names listed for that package.
- **G2** Nothing in this section writes to stdout or stderr, except `writeLogLine` (4.2), the terminal programs (`tools/cli`, `scripts/`, `services/analyze/src/local.ts`, `apps/web/mock/server.ts`), and `services/control/src/control.ts` (4.9 ControlFn, the positive control's one `console.error`). Code under `darwaza/` is Darwaza's: it writes nothing to stdout or stderr, and nobody edits it.
- **G3** "Never throws" means every error is caught and turned into the documented return value.
- **G4** A function that needs the current time takes it as a parameter (`nowEpochMs` or `nowEpochSeconds`), unless the entry says otherwise. Tests pass fixed times.
- **G5** `canonical(s)` always means: NFC-normalise `s`, then trim it, then lowercase it (plan §4.2 step 1).
- **G6** Strings are compared with `===`: exact and case-sensitive, unless the entry says "canonical".
- **G7** Paths inside data (`SourceSite.path`, copy paths, file names in output) use `/`, on Windows too.

### 4.1 `@btm/shared` (browser-safe and Node-safe)

#### `errors.ts`: Y [Y-T01b]

```ts
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  constructor(code: ErrorCode, status: number);
}
export function isAppError(err: unknown): err is AppError;
```
- **Post:** `name === 'AppError'`, `message === ERROR_MESSAGES[code]`, and `code` and `status` are as given. The status for each code is in 5.4.
- **Do NOT** add a `cause`, a details object, or any value from the request. The message is fixed product text.
- Export `isAppError` from `packages/shared/src/index.ts` too (G1).
- `isAppError` is structural. It returns true only when `err` is a non-null object with `name === 'AppError'`, `typeof code === 'string'`, `typeof status === 'number'` and `typeof message === 'string'`. Never use `instanceof AppError` in BTM code. Darwaza's `AppError` (from `@darwaza/api`) is a different class, and it must count too.
- Set the name in the constructor as a string literal: `this.name = 'AppError';`. Never derive it from `new.target.name` or `this.constructor.name`. The AppFn bundle holds two classes called AppError (BTM's and Darwaza's), so esbuild renames one of them, for example to `AppError2`.

| Test (`errors.test.ts`) | Input | Expected |
|---|---|---|
| AE1 | `isAppError(new AppError('NO_SUCH_ID', 404))` | `true` |
| AE2 | `isAppError(Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 }))` | `true` |
| AE3 | `isAppError(new TypeError('x'))` | `false` |
| AE4 | `isAppError(null)` | `false` |
| AE5 | `isAppError('AppError')` | `false` |

#### `http.ts`: Y [Y-T01b]

```ts
export function jsonResult(statusCode: number, body: JsonValue, headers?: Record<string, string>): HttpResult;
export function appErrorResult(err: AppError, headers?: Record<string, string>): HttpResult;
export function crashResult(ref: Ref | null, headers?: Record<string, string>): HttpResult;
export function readJsonBody(event: HttpApiEvent, maxBytes: number): JsonValue | null;
```
- `jsonResult`: headers are `{ 'content-type': 'application/json; charset=utf-8', ...headers }`; body is `JSON.stringify(body)`.
- `appErrorResult(err)` = `jsonResult(err.status, { code: err.code, message: err.message }, headers)`.
- `crashResult(ref)` = `jsonResult(500, { message: 'Something went wrong', ref })`, or without the `ref` key when `ref` is null.
- `readJsonBody` works in this order:
  1. If `event.body` is undefined or `""`, return `null`.
  2. If `isBase64Encoded` is true, decode the base64 to UTF-8 first (`atob` plus `TextDecoder`).
  3. If the UTF-8 byte length is over `maxBytes`, throw `new AppError('TOO_LARGE', 413)`.
  4. If `JSON.parse` fails, throw `new AppError('BAD_JSON', 400)`.

| Test (`http.test.ts`) | Input | Expected |
|---|---|---|
| H1 | `crashResult(null)` | `{ statusCode: 500, headers: { 'content-type': 'application/json; charset=utf-8' }, body: '{"message":"Something went wrong"}' }` |
| H2 | `crashResult('4bf92f3577b34da6a3ce929d0e0e4736')` | body `{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}` |
| H3 | `appErrorResult(new AppError('NO_SUCH_ID', 404))` | statusCode 404, body `{"code":"NO_SUCH_ID","message":"No account with this email"}` |
| H4 | `readJsonBody` with body `'{"email":"a@example.com"}'`, maxBytes 2048 | `{ email: 'a@example.com' }` |
| H5 | body `'{bad'` | throws AppError, `code === 'BAD_JSON'`, `status === 400` |
| H6 | body of 2,049 ASCII characters, maxBytes 2048 | throws AppError `TOO_LARGE`, 413 |
| H7 | body undefined | `null` |

#### `ids.ts`: Y [Y-T01b]

```ts
export function randomHex(bytes: number): string;
export function isTraceId(value: unknown): value is TraceId;
export function isSpanId(value: unknown): value is SpanId;
export function parseTraceparent(header: string | undefined): { traceId: TraceId; spanId: SpanId } | null;
export function formatTraceparent(traceId: TraceId, spanId: SpanId): string;
```
- `randomHex(n)` returns `2n` lowercase hex characters from `globalThis.crypto.getRandomValues`. If the result is all zeros, it draws again.
- `isTraceId`: a string matching `TRACE_ID_RE` that is not all `0`. `isSpanId`: the same with `SPAN_ID_RE`.
- `parseTraceparent`: the header must match `TRACEPARENT_RE` exactly (no trimming, no case change), and neither id may be all zeros. Otherwise it returns `null`.
- `formatTraceparent(t, s)` returns `` `00-${t}-${s}-01` ``.

| Test (`ids.test.ts`) | Input | Expected |
|---|---|---|
| I1 | `parseTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01')` | `{ traceId: '4bf92f3577b34da6a3ce929d0e0e4736', spanId: '00f067aa0ba902b7' }` |
| I2 | same header with the trace id in uppercase | `null` |
| I3 | `'00-00000000000000000000000000000000-00f067aa0ba902b7-01'` | `null` |
| I4 | `'00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01'` | `null` |
| I5 | `'ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'` | `null` |
| I6 | `formatTraceparent('4bf92f3577b34da6a3ce929d0e0e4736', '00f067aa0ba902b7')` | `'00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'` |
| I7 | `randomHex(16)` | matches `TRACE_ID_RE` |
| I8 | `isTraceId(42)` | `false` |

#### `signature.ts`: Y [Y-T01b]

```ts
export function codeOfError(err: unknown): string;
export function formatSignature(code: string, site: SourceSite | null): ErrorSignature;
export function signatureOfError(err: unknown, skipPrefixes?: readonly string[]): { signature: ErrorSignature; site: SourceSite | null };
```
- `codeOfError` applies the rules of 3.8 in order: 1 `AppError`, meaning `isAppError(err)` from `errors.ts` is true (structural; this also matches Darwaza's AppError; never `instanceof`) → `err.code`; 2 `<name>/<code>`; 3 `<name>`; 4 `NonError`. In Node 24, a `DOMException` is `instanceof Error` and has a numeric `code`, so it falls under rule 3.
- `formatSignature(code, site)` returns `` `${code} @ ${site.fn}, ${site.path}:${site.line}` ``, or `` `${code} @ unknown` `` when `site` is null. The result always matches `SIGNATURE_RE`.
- `signatureOfError(err)`:
  - `code` = `codeOfError(err)`;
  - `site` = `siteFromStack(err.stack, skipPrefixes ?? APP_SKIP_PREFIXES)` when `err` is an `Error`, otherwise `null`.
- Cases 5 and 6 of 3.8 have no error object. Callers write them as `formatSignature('HTTP_' + status, null)` and `formatSignature('EXPECTATION_FAILED/' + id, null)`.

| Test (`signature.test.ts`) | Thrown value | `codeOfError` |
|---|---|---|
| SG1 | `new AppError('NO_SUCH_ID', 404)` | `'NO_SUCH_ID'` |
| SG2 | the `TypeError` from reading `.map` of `undefined` | `'TypeError'` |
| SG3 | `Object.assign(new Error('x'), { code: 'ECONNREFUSED' })` | `'Error/ECONNREFUSED'` |
| SG4 | the error from `btoa(JSON.stringify({ g: 'राहुल शर्मा' }))` | `'InvalidCharacterError'` |
| SG5 | an `Error` whose `name` is set to `'ConditionalCheckFailedException'` | `'ConditionalCheckFailedException'` |
| SG6 | `'boom'` (a string) | `'NonError'` |
| SG7 | `formatSignature('HTTP_502', null)` | `'HTTP_502 @ unknown'` |
| SG8 | `formatSignature('NO_SUCH_ID', { fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 })` | `'NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14'` |
| SG9 | `Object.assign(new Error('x'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 })` (an AppError-shaped error not made by `@btm/shared`, like Darwaza's) | `'NO_SUCH_ID'` (not `'AppError/NO_SUCH_ID'`) |

#### `site.ts`: Y [Y-T01b] stub → A [A-T10] real body

```ts
export function siteFromStack(stack: string | undefined, skipPrefixes?: readonly string[]): SourceSite | null;
```
- **Stub (Y-T01b):** keeps both parameter names, uses neither, and always returns `null` (unused parameters pass lint, 2.4). Until A-T10 merges, every signature ends in `@ unknown`. That is expected on Thursday.
- **Real body (A-T10)**, rules in order:
  1. `undefined` → `null`.
  2. Split on `\n`. Take the lines in order and skip any line that does not match `STACK_FRAME_RE`.
  3. `file` = group 2. If it contains `%` followed by two hex digits, apply `decodeURIComponent` (keep the text as it was if that throws). Then replace every `\` with `/`.
  4. The repo-relative path is group 1 of the first match of `/(?:^|\/)((?:apps|packages|services|tools)\/[^/]+\/(?:src|test|mock)\/.+)$/` against `file`. This regex is DECIDED HERE: a module-level constant in `site.ts`, not exported, not in 3.12. No match (Node internals, a bundle with no source map) → skip the frame.
  5. If the path starts with any of `skipPrefixes` (default `APP_SKIP_PREFIXES`) → skip the frame.
  6. `fn` = group 1 with a leading `async ` removed; if absent or empty, `<anonymous>`. `line` = `Number(group 3)`.
  7. Return the first frame that survives, or `null`.
- **Pre for useful results:** every Lambda function runs with `NODE_OPTIONS=--enable-source-maps` (section 7). Without it, frames point at the bundle file and every signature becomes `@ unknown`.
- Darwaza's files are reached through the `darwaza/` submodule (the `node_modules/@darwaza/api` symlink resolves to `darwaza/apps/darwaza-api`). Never set esbuild `preserveSymlinks` or Node `--preserve-symlinks`: frame paths would then read `node_modules/@darwaza/api/src/...`, match no rule, and give `@ unknown`.
- **Determinism:** esbuild renames a top-level function when two bundled modules use the same name (for example `signIn2`), which changes the signature. **Rule:** Darwaza as built already gives its six route functions these unique names: `signUp`, `signIn`, `getMe`, `getGuestPass`, `payDues`, `preapproveGuest` (darwaza/docs/SEAMS.md). BTM keeps them unique. No BTM file that goes into a Lambda bundle (`packages/*/src`, `services/*/src`, `apps/darwaza-btm/src`) may declare a top-level function, class or const with any of these six names.

Test table (`site.test.ts`, A-T10). Each stack is the lines shown, joined with `\n`, with four spaces before each `at`. These results were checked with Node 24.22.

| # | Stack lines after the first line `AppError: x` | Expected |
|---|---|---|
| SF1 | `at new AppError (file:///var/task/packages/shared/src/errors.ts:9:5)` · `at signIn (file:///var/task/apps/darwaza-api/src/auth/signin.ts:14:11)` | `{ fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }` |
| SF2 | `at signIn (file:///Users/dev/code/btm/apps/darwaza-api/src/auth/signin.ts:14:11)` | same as SF1 |
| SF3 | `at signIn (file:///C:/code/btm/apps/darwaza-api/src/auth/signin.ts:14:11)` | same as SF1 |
| SF4 | `at getMe (C:\code\btm\apps\darwaza-api\src\me.ts:31:29)` | `{ fn: 'getMe', path: 'apps/darwaza-api/src/me.ts', line: 31 }` |
| SF5 | `at getMe (file:///Users/dev/my%20code/btm/apps/darwaza-api/src/me.ts:31:29)` | same as SF4 |
| SF6 | `at file:///var/task/apps/darwaza-api/src/router.ts:20:9` | `{ fn: '<anonymous>', path: 'apps/darwaza-api/src/router.ts', line: 20 }` |
| SF7 | `at signIn (file:///Users/dev/packages/btm/apps/darwaza-api/src/auth/signin.ts:14:11)` | same as SF1 |
| SF8 | `at node:internal/process/task_queues:95:5` · `at async Promise.all (index 0)` | `null` |
| SF9 | `at signIn (file:///var/task/handler.mjs:812:11)` | `null` |
| SF10 | `at signIn (file:///Users/dev/code/btm/packages/causes/test/fixtures/hero-handler.ts:14:11)` · `at runReplay (file:///Users/dev/code/btm/packages/replay/src/run-replay.ts:40:7)` | `{ fn: 'signIn', path: 'packages/causes/test/fixtures/hero-handler.ts', line: 14 }` |
| SF11 | `at runReplay (file:///var/task/packages/replay/src/run-replay.ts:40:7)` · `at handler (file:///var/task/services/analyze/src/handler.ts:12:3)` | `null` |
| SF12 | `undefined` instead of a stack | `null` |
| SF13 | `at new AppError (file:///Users/dev/code/btm/darwaza/apps/darwaza-api/src/errors.ts:9:5)` · `at signIn (file:///Users/dev/code/btm/darwaza/apps/darwaza-api/src/auth/signin.ts:14:11)` | `{ fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }` |
| SF14 | `at handler (file:///var/task/apps/darwaza-btm/src/handler.ts:20:5)` | `null` |

#### `permalink.ts`: A [A-T12]

```ts
export function permalink(site: SourceSite | null, sha: string, repo?: string): string | null;
```
- Returns `https://github.com/<repoSlug>/blob/<sha>/<site.path>#L<site.line>`, where `<repoSlug>` is the `repo` argument, or `GITHUB_REPO` when it is not given.
- Returns `null` when `site` is null or `sha` does not match `/^[0-9a-f]{40}$/` (for example `"unknown"`).

| Test (`permalink.test.ts`) | Input | Expected |
|---|---|---|
| P1 | site from SF1, sha `3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b`, repo `'Yuvii2109/bug-time-machine'` | `'https://github.com/Yuvii2109/bug-time-machine/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/apps/darwaza-api/src/auth/signin.ts#L14'` |
| P2 | same site, sha `'unknown'` | `null` |
| P3 | site `null` | `null` |

#### `fingerprint.ts`: B [B-T01a]

```ts
export function fingerprint(value: string, kind: FieldKind): Fingerprint;
export function fingerprintsMatch(a: Fingerprint, b: Fingerprint): boolean;
```
- **Post:** every field follows the comments in 3.2 and the shape grammar in 3.2.1. The result is identical in Chrome, Safari, Edge and Node 24, except possibly `graphemes` (see Determinism).
- Uses only `Intl.Segmenter('en', { granularity: 'grapheme' })`, `String.prototype.normalize`, `TextEncoder`, and regexes with the `u` flag (`\p{Lu}`, `\p{Script=Devanagari}`, and so on).
- **Key order:** build the object with keys in the order of 3.2, so `JSON.stringify` output matches the fixtures byte for byte. `grouping`, `numberResult` and `parseFloatResult` exist only for `number-like`.
- **`grouping`:** take `value.trim()`, remove one leading `₹` and any spaces after it (`/^₹\s*/`), then test `GROUPING_RES` in the order indian, western, spaces. Otherwise: contains `,` → `'irregular'`, else `'none'`.
- **`scripts`:** for each `\p{L}` code point, use the first `SCRIPT_NAMES` entry whose `\p{Script=<name>}` matches, else `'Other'`. Keep the order of first appearance.
- **`fingerprintsMatch` (DECIDED HERE):** `true` when every field is equal except `maxCodePoint` and `graphemes`. Arrays compare element by element. An optional field matches only if it is absent in both or equal in both. Why skip these two: plan §4.1 says to match on code points, not graphemes, and stand-ins change letters, which changes `maxCodePoint`.
- **Pre:** never call it on a secret field (password, one-time code, card number, token). The caller enforces this.
- **Determinism:** `graphemes` depends on the engine's Unicode version. Nothing else does.

Test table (`fingerprint.test.ts`). Every value was computed with Node 24.22 from the rules in 3.2. Write each value exactly as the JS literal shown. Only the `value` column and the call columns are JS literals. The `shape` column and the `describe`/`describeShort` strings are plain text: each `\` in them is one backslash character, so double it in the test source. F2's shape is the JS literal `'x+\\_x+\\+x+@x+.x+'`, F22's is `'\\+9+_9+_9+'`, F9's is the empty string `''`, and D2's describe string ends `shape x+\\_x+\\+x+@x+.x+'`. Each row asserts every column with `assert.equal` or `assert.deepEqual`.

| # | value (JS literal) | kind | codePoints | graphemes | utf16 | utf8Bytes | letters | capitals | digits | casePattern | shape | lead / trail / inner | nbsp | zeroWidth | scripts | normalization | maxCodePoint | codePointClass | commas | dots | grouping / numberResult / parseFloatResult |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F1 | `'Tanvi.Rathod@Outlook.com'` | email | 24 | 24 | 24 | 24 | 21 | 3 | 0 | Title | `Xx+.Xx+@Xx+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| F2 | `'tanvi_rathod+news@example.org'` | email | 29 | 29 | 29 | 29 | 25 | 0 | 0 | lower | `x+\_x+\+x+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 1 | (absent) |
| F3 | `'TEST.USER@EXAMPLE.COM'` | email | 21 | 21 | 21 | 21 | 18 | 18 | 0 | UPPER | `X+.X+@X+.X+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 88 | ascii | 0 | 2 | (absent) |
| F4 | `'teSt.user@example.com'` | email | 21 | 21 | 21 | 21 | 18 | 1 | 0 | mixed | `x+Xx.x+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 2 | (absent) |
| F5 | `' test.user@example.com '` | email | 23 | 23 | 23 | 23 | 18 | 0 | 0 | lower | `_x+.x+@x+.x+_` | 1 / 1 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 2 | (absent) |
| F6 | `'test\u00A0user@example.com'` | email | 21 | 21 | 21 | 22 | 18 | 0 | 0 | lower | `x+_x+@x+.x+` | 0 / 0 / 1 | 1 | 0 | ["Latin"] | NFC | 160 | latin1 | 0 | 1 | (absent) |
| F7 | `'test\u200Buser@example.com'` | email | 21 | 21 | 21 | 23 | 18 | 0 | 0 | lower | `x+zx+@x+.x+` | 0 / 0 / 0 | 0 | 1 | ["Latin"] | NFC | 8203 | above-latin1 | 0 | 1 | (absent) |
| F8 | `'p\u0430ypal@example.com'` | email | 18 | 18 | 18 | 19 | 16 | 0 | 0 | lower | `x+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin","Cyrillic"] | NFC | 1072 | above-latin1 | 0 | 1 | (absent) |
| F9 | `''` | email | 0 | 0 | 0 | 0 | 0 | 0 | 0 | none | `''` (empty) | 0 / 0 / 0 | 0 | 0 | [] | ascii | 0 | ascii | 0 | 0 | (absent) |
| F10 | `'1,00,000'` | number-like | 8 | 8 | 8 | 8 | 0 | 0 | 6 | none | `9,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 2 | 0 | indian / "NaN" / "1" |
| F11 | `'721,794'` | number-like | 7 | 7 | 7 | 7 | 0 | 0 | 6 | none | `9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 57 | ascii | 1 | 0 | western / "NaN" / "721" |
| F12 | `'100000'` | number-like | 6 | 6 | 6 | 6 | 0 | 0 | 6 | none | `9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 0 | 0 | none / "100000" / "100000" |
| F13 | `'1 00 000'` | number-like | 8 | 8 | 8 | 8 | 0 | 0 | 6 | none | `9_9+_9+` | 0 / 0 / 2 | 0 | 0 | [] | ascii | 49 | ascii | 0 | 0 | spaces / "NaN" / "1" |
| F14 | `'\u20B91,00,000'` | number-like | 9 | 9 | 9 | 11 | 0 | 0 | 6 | none | `₹9,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | NFC | 8377 | above-latin1 | 2 | 0 | indian / "NaN" / "NaN" |
| F15 | `'12,34'` | number-like | 5 | 5 | 5 | 5 | 0 | 0 | 4 | none | `9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 52 | ascii | 1 | 0 | irregular / "NaN" / "12" |
| F16 | `'राहुल शर्मा'` | text | 11 | 6 | 11 | 31 | 6 | 0 | 0 | none | `amama_a+mam` | 0 / 0 / 1 | 0 | 0 | ["Devanagari"] | NFC | 2381 | above-latin1 | 0 | 0 | (absent) |
| F17 | `'Jose\u0301'` | text | 5 | 4 | 5 | 6 | 4 | 1 | 0 | Title | `Xx+m` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFD | 769 | above-latin1 | 0 | 0 | (absent) |
| F18 | `'Jos\u00E9'` | text | 4 | 4 | 4 | 5 | 4 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 233 | latin1 | 0 | 0 | (absent) |
| F19 | `'\u0141ukasz'` | text | 6 | 6 | 6 | 7 | 6 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 321 | above-latin1 | 0 | 0 | (absent) |
| F20 | `'Hi \u{1F44B}\u{1F3FD}'` | text | 5 | 4 | 7 | 11 | 2 | 1 | 0 | Title | `Xx_👋🏽` | 0 / 0 / 1 | 0 | 0 | ["Latin"] | NFC | 128075 | above-latin1 | 0 | 0 | (absent) |
| F21 | `'  '` (two spaces) | text | 2 | 2 | 2 | 2 | 0 | 0 | 0 | none | `_+` | 2 / 0 / 0 | 0 | 0 | [] | ascii | 32 | ascii | 0 | 0 | (absent) |
| F22 | `'+91 98765 43210'` | text | 15 | 15 | 15 | 15 | 0 | 0 | 12 | none | `\+9+_9+_9+` | 0 / 0 / 2 | 0 | 0 | [] | ascii | 57 | ascii | 0 | 0 | (absent) |

More `fingerprint.test.ts` cases:

| # | Assertion | Expected |
|---|---|---|
| F23 | `fingerprint('Tanvi.Rathod@Outlook.com', 'email')` deep-equals the object at `fingerprints["request.body.email"]` in 8.1 | passes |
| F24 | `JSON.stringify` of F23's result equals `JSON.stringify` of that 8.1 object (key order) | passes |
| M1 | `fingerprintsMatch(fp('Tanvi.Rathod@Outlook.com','email'), fp('Ashok.Bhadra@Example.com','email'))` (maxCodePoint 118 vs 120) | `true` |
| M2 | `fingerprintsMatch(fp('Tanvi.Rathod@Outlook.com','email'), fp('tanvi.rathod@outlook.com','email'))` | `false` |
| M3 | `fingerprintsMatch(fp('Jos\u00E9','text'), fp('Jose\u0301','text'))` | `false` |
| M4 | `fingerprintsMatch(fp('Tanvi.Rathod@Outlook.com','email'), fp('Tanvi.Rathod@Outlook.com','text'))` | `false` |
| M5 | fast-check property: for any string `s`, `fingerprintsMatch(fp(s,'text'), fp(s,'text'))` | `true` |

(`fp` above is shorthand for `fingerprint`.)

F23 and F24 read `fixtures/capsules/hero.sample.json` (8.1). Read the file inside the F23 test and again inside the F24 test, or in one helper function that only those two tests call, and give the parsed value a type assertion (to `Capsule`, or to an object type whose `fingerprints` maps strings to `Fingerprint`, as PLAN-B B-T01a says; 2.4). Never read it at module top level: until Y-T01b lands the file is missing, and a top-level read fails every row in the file, not just F23 and F24.

#### `describe.ts`: B [B-T01b]

```ts
export function describe(fp: Fingerprint): string;
export function describeShort(fp: Fingerprint): string;
export function stepText(step: Step): string;
```
- `describe` and `describeShort` follow 3.2.2 exactly.
- `stepText` gives the one-line text of a step for the consent preview, the ticket page and the GitHub issue. It never shows a typed value: the label is the element's UI label, and the input part is `describeShort`. The arrow is U+2192 `→`.

Test table (`describe.test.ts`). Rows D1 to D22 use the values of F1 to F22. Every string was produced with Node 24.22 from the grammar in 3.2.2. Match it character for character; the separator is space, U+00B7, space.

| # | `describe(fingerprint(value, kind))` | `describeShort(...)` |
|---|---|---|
| D1 | `email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+` | `email: 24 chars · 3 capitals` |
| D2 | `email · 29 chars · no capitals · no edge spaces · Latin script · shape x+\_x+\+x+@x+.x+` | `email: 29 chars · no capitals` |
| D3 | `email · 21 chars · 18 capitals (all letters) · no edge spaces · Latin script · shape X+.X+@X+.X+` | `email: 21 chars · 18 capitals` |
| D4 | `email · 21 chars · 1 capital (inside a word) · no edge spaces · Latin script · shape x+Xx.x+@x+.x+` | `email: 21 chars · 1 capital` |
| D5 | `email · 23 chars · no capitals · edge spaces: 1 at start, 1 at end · Latin script · shape _x+.x+@x+.x+_` | `email: 23 chars · no capitals` |
| D6 | `email · 21 chars · no capitals · no edge spaces · 1 inner space · 1 non-breaking space · Latin script · max code point U+00A0 (Latin-1) · shape x+_x+@x+.x+` | `email: 21 chars · no capitals` |
| D7 | `email · 21 chars · no capitals · no edge spaces · 1 zero-width character · Latin script · max code point U+200B (above Latin-1) · shape x+zx+@x+.x+` | `email: 21 chars · no capitals` |
| D8 | `email · 18 chars · no capitals · no edge spaces · mixed scripts: Latin + Cyrillic · max code point U+0430 (above Latin-1) · shape x+@x+.x+` | `email: 18 chars · no capitals` |
| D9 | `email · empty` | `email: empty` |
| D10 | `number-like · 8 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=1` | `number-like: 8 chars · 2 commas` |
| D11 | `number-like · 7 chars · 1 comma · Western grouping · Number()=NaN · parseFloat()=721` | `number-like: 7 chars · 1 comma` |
| D12 | `number-like · 6 chars · no commas · no grouping · Number()=100000 · parseFloat()=100000` | `number-like: 6 chars · no commas` |
| D13 | `number-like · 8 chars · no commas · spaces as separators · Number()=NaN · parseFloat()=1` | `number-like: 8 chars · no commas` |
| D14 | `number-like · 9 chars · 2 commas · Indian (lakh) grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN` | `number-like: 9 chars · 2 commas` |
| D15 | `number-like · 5 chars · 1 comma · irregular commas · Number()=NaN · parseFloat()=12` | `number-like: 5 chars · 1 comma` |
| D16 | `text · 6 chars · 11 code points · Devanagari · max code point U+094D (above Latin-1)` | `text: 6 chars · Devanagari` |
| D17 | `text · 4 chars · 5 code points · 1 capital (at word start) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)` | `text: 4 chars · 1 capital` |
| D18 | `text · 4 chars · 1 capital (at word start) · Latin · max code point U+00E9 (Latin-1)` | `text: 4 chars · 1 capital` |
| D19 | `text · 6 chars · 1 capital (at word start) · Latin · max code point U+0141 (above Latin-1)` | `text: 6 chars · 1 capital` |
| D20 | `text · 4 chars · 5 code points · 1 capital (at word start) · Latin · max code point U+1F44B (above Latin-1)` | `text: 4 chars · 1 capital` |
| D21 | `text · 2 chars · edge spaces: 2 at start, 0 at end · no letters · max code point U+0020 (ASCII)` | `text: 2 chars · no letters` |
| D22 | `text · 15 chars · no letters · max code point U+0039 (ASCII)` | `text: 15 chars · no letters` |
| D23 | `fingerprint('', 'number-like')` | `number-like · empty` and `number-like: empty` |
| D24 | `fingerprint('', 'text')` | `text · empty` and `text: empty` |

D1, D10 and D16 are the three examples of plan §4.1, character for character.

`stepText` test table (`describe.test.ts`). `HERO_FP` is the 8.1 fingerprint.

| # | Step | Expected |
|---|---|---|
| ST1 | `{ kind: 'nav', t: 0, route: '/signin' }` | `Opened /signin` |
| ST2 | click, target `{ role: 'button', label: 'Sign in', name: null, testId: null }` | `Clicked "Sign in" (button)` |
| ST3 | input, target label `Email`, `fp: HERO_FP`, `secret: null`, `pasted: 0` | `Entered "Email" (email: 24 chars · 3 capitals)` |
| ST4 | the same with `pasted: 1` | `Entered "Email" (email: 24 chars · 3 capitals) · pasted` |
| ST5 | input, label `Password`, `fp: null`, `secret: 'filled'` | `Entered "Password" (secret: filled)` |
| ST6 | the same with `secret: 'empty'` | `Entered "Password" (secret: empty)` |
| ST7 | request `POST`, route `/api/app/signin`, status 404, ms 187 | `POST /api/app/signin → 404 in 187 ms` |
| ST8 | the same with status 0 | `POST /api/app/signin → network error in 187 ms` |
| ST9 | `{ kind: 'flag', t: 0, code: 'NO_SUCH_ID' }` | `App flagged NO_SUCH_ID` |
| ST10 | `{ kind: 'report', t: 0 }` | `Reported a problem` |

#### `ticket.ts`: B [B-T06a]

```ts
export function ticketFromItems(items: readonly Item[], nowEpochSeconds: number): Ticket | null;
```
- Pure. It applies the visibility rules T1 to T7 of 6.3 to the items of one trace (`pk = TRACE#<id>`).
- It never throws. An item whose `json` attribute does not parse is ignored.
- Test table in 6.3.

**Done when (4.1):** F1 to F24, M1 to M5, D1 to D24, ST1 to ST10, SF1 to SF14, H1 to H7, I1 to I8, SG1 to SG9, AE1 to AE5 and P1 to P3 pass. `packages/shared/src` imports nothing outside the package.
**Do NOT:** import `node:*` in `packages/shared/src`; use `Buffer` (use `TextEncoder`); count length with `.length` where the field says code points or graphemes.
**If stuck** on a Unicode value: the AI stops (AGENTS R44). The human runs `node -e "console.log([...'<value>'].length)"` and compares the result with the table before any code changes. If the table looks wrong, ask Yuvraj; never edit the table.

### 4.2 `@btm/node` (Node only; Y)

#### `context.ts`: Y [Y-T04a]

```ts
export interface RawDbCall {                 // RAW values, in memory for one invocation only
  op: string;                                // "GetItem", "PutItem", ...
  table: string;                             // logical name
  input: { [key: string]: JsonValue };       // DocumentClient input without TableName
  outcome: DbOutcome;
}
export interface InvocationContext {
  traceId: TraceId;
  spanId: SpanId;
  timeEpoch: number;
  tz: string;
  options: WithTimeMachineOptions;
  dbCalls: RawDbCall[];
  logs: CapsuleLogLine[];                    // scrubbed, never raw; filled by BtmFormatter (stretch 0)
  scrubber: Scrubber | null;                 // stretch 0
}
export function runInContext<T>(ctx: InvocationContext, fn: () => Promise<T>): Promise<T>;
export function currentContext(): InvocationContext | undefined;
```
- Built on `AsyncLocalStorage` from `node:async_hooks`. There is one context per invocation and no module-level mutable state.

#### `headers.ts`: Y [Y-T04a]

```ts
export function reduceEvent(event: HttpApiEvent, allowHeaders: readonly string[]): HttpApiEvent;
```
- **Post:** returns a new event; the input is not changed.
  - `headers` keeps only names in `DEFAULT_ALLOWED_HEADERS` or in `allowHeaders`.
  - There is no `cookies` key and no `__btm` key.
  - `requestContext.http` has only `method` and `path`.
  - Everything else is copied.

| Test (`headers.test.ts`) | Input | Expected |
|---|---|---|
| HD1 | headers `content-type`, `traceparent`, `x-forwarded-for`, `user-agent`, `referer`, `authorization`, `cookie`, `x-darwaza-user`; `cookies: ['a=b']`; `http.sourceIp: '203.0.113.7'`; allow `['x-darwaza-user']` | headers are exactly `content-type`, `traceparent` and `x-darwaza-user`; no `cookies`; `http` is `{ method, path }` |
| HD2 | the same input object after the call | unchanged (deep-equal to a copy taken before) |

#### `log.ts`: Y [Y-T04a]

```ts
export function writeLogLine(line: BtmLogLine): void;
```
- Writes `JSON.stringify(line) + '\n'` with `process.stdout.write`. It never throws.
- This is the only stdout writer in Lambda code (2.4).

#### `with-time-machine.ts`: Y [Y-T04a] classification and stub deps → Y [Y-T04b] capture line and replay branch → Y [Y-T06b] capture write → Y [Y-T11b] per-invocation scrubber → Y [Y-T12] scene facts → Y [Y-T13] pending

```ts
export function withTimeMachine(app: AppHandler, options: WithTimeMachineOptions): LambdaHandler;
/** The same wrapper with its side effects passed in, so tests can use fakes. withTimeMachine = createWithTimeMachine(<real deps>). */
export interface TimeMachineDeps {
  runProbes: (calls: readonly RawDbCall[], options: WithTimeMachineOptions) => Promise<ShadowProbe[]>;
  fakeCapsule: (raw: RawCapture, options: { key: Uint8Array; valueKinds?: Record<string, ValueKind> }) => Capsule;
  writeCapsule: (capsule: Capsule, nowEpochMs: number) => Promise<BtmCrashLine['reason']>;
  randomKey: () => Uint8Array;            // real: randomBytes(32) from node:crypto, a new key per capture
  nowEpochMs: () => number;               // real: Date.now
}
export function createWithTimeMachine(deps: TimeMachineDeps): (app: AppHandler, options: WithTimeMachineOptions) => LambdaHandler;
```
- **Real deps by task.** Y-T04a and Y-T04b merge before `probes.ts`, `capsule-writer.ts` and `fakeCapsule` exist, so its real deps are stubs inside `with-time-machine.ts`:
  - `runProbes` → `[]`;
  - `fakeCapsule` → throws `new Error('not wired')`;
  - `writeCapsule` → `'write-failed'`.

  So on Thursday morning every capture writes a `BTM_CRASH` line with `stored: false`, `reason: 'write-failed'`, and the response gets `x-btm-status: not-stored`. Y-T06b replaces the three stubs with the real functions.
- **Pre:**
  - `options.app` is not empty;
  - `options.tables` names every table the app uses;
  - Darwaza's base client `ddb` (from `@darwaza/api/db`) was passed to `instrumentDynamo(ddb, btmOptions.tables)` once, at the top level of `apps/darwaza-btm/src/handler.ts` (4.9). Darwaza itself never instruments anything.
- **Post:** the returned handler never throws or rejects. For each invocation, in order:
  1. **Replay block.** If the event has a `__btm` key:
     - when the environment variable `BTM_REPLAY_ALLOWED` is exactly `'true'`, go to step 8;
     - otherwise return the `appErrorResult` of an `AppError` with code `REPLAY_NOT_ALLOWED` and status 403, with no capture and no log line.
  2. Reduce the event with `reduceEvent`, passing `options.allowHeaders` (an empty list when it is not set).
  3. **Ids.** `parseTraceparent` of the request's `traceparent` header gives `traceId` and `spanId`. DECIDED HERE: `capsule.spanId` is the browser's parent-id from that header. With no valid header, `traceId` is `randomHex(16)` and `spanId` is `randomHex(8)`.
  4. **Context.** `timeEpoch` is `event.requestContext.timeEpoch`; `tz` is the `TZ` environment variable, or `':UTC'` when it is not set. The app runs on the reduced event inside `runInContext`.
  5. **Classify the result:**

     | App result | Capture | Response |
     |---|---|---|
     | throws an error for which `isAppError(err)` from `@btm/shared` is true (structural; Darwaza's AppError counts; never `instanceof`), code in `captureCodes` | yes, trigger `capture-code` | `appErrorResult(err, captureHeaders)` |
     | throws an error for which `isAppError(err)` from `@btm/shared` is true (structural; Darwaza's AppError counts; never `instanceof`), code not in `captureCodes` | no | `appErrorResult(err)` |
     | throws anything else | yes, trigger `exception` | `crashResult(storedRef, captureHeaders)` |
     | returns `statusCode >= 500` | yes, trigger `status-5xx` | the app's result plus `captureHeaders` |
     | returns `< 500` on a `keepRecent` route (Y-T13) | pending capsule (4.2 `pending.ts`) | the app's result, unchanged |
     | returns `< 500` otherwise | no | the app's result, unchanged |

     Pass that error to `appErrorResult` from `@btm/shared`. It reads only `status`, `code` and `message`, and Darwaza's messages are the same texts as 5.4.

  6. **Capture.** Sub-steps in order. If any of sub-steps 1 to 5 throws, skip to sub-step 6 with reason `'write-failed'` (the log line and headers are still written).
     1. Signature: `signatureOfError` of the thrown value; for a 5xx result, `formatSignature` of the code `HTTP_<status>` (for example `HTTP_502`) with a `null` site.
     2. Probes: await `deps.runProbes` with the DB calls of the current context and the options.
     3. Build the `RawCapture` (3.5). `labels.route` is the entry of `options.labels.routes` for this route key, or `'this request'` when there is none; `labels.storedBy` is `options.labels.storedBy`, or `{}`. `sceneFacts` is `{}` until Y-T12, then the result of `sceneFactsOf`.
     4. Capsule: `deps.fakeCapsule` of the raw capture, with a fresh key from `deps.randomKey()` and `options.valueKinds`. The key lives only for this call; it is never kept in a variable that outlives it.
     5. Reason: await `deps.writeCapsule` with the capsule and `deps.nowEpochMs()`.
     6. Write one `BtmCrashLine` with `writeLogLine`:
        - `ref` is `traceId` when stored, else `null`;
        - `fingerprints`: one entry for each top-level string field of the request body whose kind is `email`, `text` or `amount`. The key is the path; the value is `describeShort` of that raw value's `fingerprint`, wrapped in `‹` and `›`. These come from the raw body directly, so the line exists even when faking failed;
        - `stored` and `reason`.
     7. `captureHeaders` by reason: `stored` → `x-btm-ref` set to the trace id; `daily-cap` → `x-btm-status: quota`; `too-large` or `write-failed` → `x-btm-status: not-stored`.
  7. Return the response from the table in step 5.
  8. **Replay branch.**
     1. Await `runReplay` with the target (the app and these options as `btmOptions`), the event without its `__btm` key, the `__btm` object, and `silence` false.
     2. Write one `BtmReplayLine`:
        - `result` is `'reproduced'` for a failure whose signature equals `__btm.signature`;
        - `'not-reproduced'` for any other failure or a pass;
        - `'inconclusive'` for unknown-key or unsupported;
        - `line` is `formatReplayLine` of the outcome and `__btm.signature`.
     3. Return the outcome's `response` for a failure or a pass, else `crashResult(null)`.
  9. **BTM's own errors.** If BTM's own code throws in steps 2 to 8, write a `BTM_ERROR` line with `fn: 'AppFn'` and the signature, then return the app's result if there is one, else `crashResult(null)`.
- **Git sha.** The capsule's `gitSha` is the `GIT_SHA` environment variable, or `'unknown'` when it is not set (7.2).
- **Errors:** none; it never throws.
- **Determinism:** record mode patches no globals, and `Date` is never replaced in record mode.
- **Do NOT:**
  - rethrow;
  - log `err.message` or `err.stack`;
  - keep the HMAC key;
  - put raw values in any log line, header or stored item;
  - use `console`.
- Note: plan §14's one-line install example (only `captureCodes`) is shortened for the README. Real calls pass the full `WithTimeMachineOptions` (`app` and `tables` are required).

| Test (`with-time-machine.test.ts`; `createWithTimeMachine` with fakes: probes `[]`, the real `fakeCapsule` from Y-T06b on (before that a fake returning the 8.1 sample), a writer returning the reason named in the row) | App does | Expected response | Expected log line |
|---|---|---|---|
| TM1 | throws `new AppError('NO_SUCH_ID', 404)`, code in `captureCodes`, writer returns `stored` | 404, body H3, header `x-btm-ref` = trace id from the request's traceparent | one `BTM_CRASH`, `stored: true`, `reason: 'stored'`, `fingerprints['request.body.email'] === '‹email: 24 chars · 3 capitals›'` for body `{"email":"Tanvi.Rathod@Outlook.com"}` |
| TM2 | throws `new AppError('BAD_EMAIL', 400)` (not a capture code) | 400 `{"code":"BAD_EMAIL","message":"Enter a valid email address"}`, no `x-btm-*` header | none |
| TM3 | throws `new TypeError('x')`, writer returns `daily-cap` | 500 `{"message":"Something went wrong"}`, header `x-btm-status: quota` | `BTM_CRASH`, `ref: null`, `stored: false`, `reason: 'daily-cap'` |
| TM4 | returns `{ statusCode: 502, body: '{}' }`, writer returns `stored` | the app's 502 plus `x-btm-ref` | `BTM_CRASH` with `signature: 'HTTP_502 @ unknown'` |
| TM5 | returns 200 | the app's 200, no `x-btm-*` header | none |
| TM6 | event has `__btm`, `BTM_REPLAY_ALLOWED` unset | 403 `{"code":"REPLAY_NOT_ALLOWED","message":"Replay is not allowed on this function"}` | none |
| TM7 | no `traceparent` header, throws a capture code, writer returns `stored` | `x-btm-ref` matches `TRACE_ID_RE` | `BTM_CRASH` |
| TM8 | any case | the raw email never appears in `JSON.stringify` of the response, the log line or the stored item | — |
| TM9 | throws `Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 })` (AppError-shaped, not made by `@btm/shared`), code in `captureCodes`, writer returns `stored` | 404, body H3, header `x-btm-ref` | one `BTM_CRASH`, `stored: true`, `signature` starts with `NO_SUCH_ID @ ` |

TM9 is part of Y-T04a's test list.

#### `safe-handler.ts`: Y [Y-T04a]

```ts
export function safeHandler(fn: 'BtmApiFn' | 'AnalyzeFn' | 'ControlFn', inner: AppHandler): LambdaHandler;
```
- A thrown error for which `isAppError(err)` (from `@btm/shared`, structural, never `instanceof`) is true → `appErrorResult(err)`. Anything else → `writeLogLine({ tag: 'BTM_ERROR', fn, signature })`, then `crashResult(null)`. It never throws.

#### `recorder.ts`: Y [Y-T04a] `attachRecorder` → Y [Y-T04b] `instrumentDynamo`

```ts
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
export function attachRecorder(client: DynamoDBClient, tables: Record<string, string | undefined>): void;
export function instrumentDynamo(client: DynamoDBClient, tables: Record<string, string | undefined>): void;
```
- **`attachRecorder`** adds one middleware to the client's middleware stack, at step `initialize`, named `btmRecorder`, priority `normal`.
  - If `currentContext()` is undefined, it only calls `next(args)`.
  - Otherwise:
    - `op` = `context.commandName` without the `Command` suffix (research 02: the base client sees `GetItemCommand`, not the lib-dynamodb name);
    - `table` = the logical name whose value equals `args.input.TableName`, or `'(unknown table)'`;
    - `input` = a deep copy of `args.input` without `TableName`.
  - It calls `next(args)` and records the outcome:
    - `GetItem` → `found` (with `Item`) or `not-found`;
    - `PutItem`, `UpdateItem`, `DeleteItem` → `written`;
    - `Query`, `Scan` → `items`;
    - a thrown error → `{ kind: 'error', name: err.name }`, then the same error is rethrown to the app.
  - `$metadata` is never recorded. The call is pushed to `ctx.dbCalls`.
- **`instrumentDynamo`** calls `attachReplay(client, tables)` (4.3, priority `'high'`), then `attachRecorder(client, tables)`.
  - Call it exactly once per process, in `apps/darwaza-btm/src/handler.ts`, as `instrumentDynamo(ddb, btmOptions.tables)`, with `import { ddb } from '@darwaza/api/db'`. No other module or test calls it on Darwaza's `ddb`, because a second call fails on the duplicate middleware name.
  - `ddb` is Darwaza's base `DynamoDBClient`. Darwaza's `doc` is `DynamoDBDocument.from(ddb)` (type `DynamoDBDocument`, not `DynamoDBDocumentClient`), and it shares `ddb`'s middleware stack, so the middleware sees plain JS input (research 02). There is no export named `baseClient`.
  - Order at step `initialize`: `btmReplay` (high), then `btmRecorder` (normal), then Darwaza's local `localMemoryTable` (low) when a test or dev server attaches it with `attachMemoryTable` from `@darwaza/api/local/memory-table`.
  - BTM's own client (`btmDocumentClient()`, 4.2 capsule-writer) stays a `DynamoDBDocumentClient` used with `.send(new GetCommand(...))` / `.send(new PutCommand(...))` / `.send(new UpdateCommand(...))`. Do not copy Darwaza's `doc.get` style onto that type, and never pass Darwaza's `doc` to `runProbes`.
- **Determinism:** in replay, `btmReplay` (priority high) answers first and never calls `next`, so the recorder never runs.
- **Pre:** DocumentClient calls only. Raw-client calls use AttributeValue shapes (a Known limit).

| Test (`recorder.test.ts`, no network: a fake handler at the end of the stack) | Calls | Expected `ctx.dbCalls` |
|---|---|---|
| RC1 | DocumentClient `get` on table `'btm-a-app'` (mapped to `AppTable`), `Key: { pk: 'ACCT#X', sk: 'ACCOUNT' }`, the end of the stack returns no Item | `[{ op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } }]` |
| RC2 | the same call outside `runInContext` | nothing recorded, call succeeds |
| RC3 | `put` that rejects with an error named `ConditionalCheckFailedException` | outcome `{ kind: 'error', name: 'ConditionalCheckFailedException' }`, and the app still receives the error |

#### `probes.ts`: Y [Y-T06b]

```ts
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
export function runProbes(calls: readonly RawDbCall[], options: WithTimeMachineOptions, doc?: DynamoDBDocumentClient): Promise<ShadowProbe[]>;
```
- Returns probes with RAW values; `fakeCapsule` fakes them. `doc` defaults to `btmDocumentClient()`, which is not instrumented, so probes never enter the tape.
- **Rules:**
  1. Consider each call `i` in order with `op === 'GetItem'`, outcome `not-found`, and a `ProbeRule` for its table. `original` = `input.Key[rule.keyAttribute]`; skip the call unless it is a string.
  2. Split `original` into prefix (`KEY_PREFIX_RE`) and rest. Candidates in this order: `lower` (`rest.toLowerCase()`), `trim` (`rest.trim()`), `nfc` (`rest.normalize('NFC')`), `canonical`. Each candidate key value = prefix + result.
  3. Skip a candidate equal to `original` or to an earlier candidate for the same call.
  4. Send `GetItem` with the physical table name, the original `Key` with only the key attribute replaced, a `ProjectionExpression` of `rule.attributes` (through `ExpressionAttributeNames` `#a0`, `#a1`, …), and `ConsistentRead: false`.
  5. Push `{ ofCall: i, operator, table: <logical>, key, found, item }`. `item` holds only `rule.attributes`, or is `null`.
  6. Stop after `PROBES_MAX` probes in total. A probe that throws is skipped and not recorded.
- **Hero:** the typed key `ACCT#Tanvi.Rathod@Outlook.com` gives exactly one probe, `lower`. `trim` and `nfc` leave it unchanged, and `canonical` equals `lower`. That is "checked 2 spellings" in plan §5.

#### `counters.ts`: Y [Y-T06a]

```ts
export type CounterKind = 'capsules' | 'episodes' | 'analyses';
export function dayKey(nowEpochMs: number): string;
export function takeDailySlot(kind: CounterKind, nowEpochMs: number, doc?: DynamoDBDocumentClient, tableName?: string): Promise<boolean>;
```
- `dayKey(1797517800000) === '2026-12-17'` (UTC date).
- `takeDailySlot` sends the `UpdateItem` of 6.4. It returns `true` when the count went up and `false` on `ConditionalCheckFailedException` (the cap is reached). It rethrows any other error. The defaults are `btmDocumentClient()` and `process.env.BTM_TABLE`.

#### `capsule-writer.ts`: Y [Y-T06a]

```ts
export function btmDocumentClient(): DynamoDBDocumentClient;
export function capItemOf(capsule: Capsule): Item;
export function writeCapsule(capsule: Capsule, nowEpochMs: number): Promise<BtmCrashLine['reason']>;
```
- `btmDocumentClient()` gives one client per process, **not instrumented**, with `marshallOptions: { removeUndefinedValues: true }`.
- `capItemOf` builds the `CAP` item of 6.2.
- `writeCapsule`, in order:
  1. If the UTF-8 bytes of `JSON.stringify(capsule)` are over `CAPSULE_MAX_BYTES` → `'too-large'` (no slot is used).
  2. If `takeDailySlot('capsules', now)` is false → `'daily-cap'`.
  3. `PutItem` of `capItemOf(capsule)` → `'stored'`.
  4. Any throw → `'write-failed'`. It never throws.

#### `scene-facts.ts`: Y [Y-T12] (Sat)

```ts
export function sceneFactsOf(body: JsonValue | null, options: WithTimeMachineOptions,
  calls: readonly RawDbCall[], probes: readonly ShadowProbe[]): Record<string, SceneFacts>;
```
- Works on RAW values in memory before `fakeCapsule`. For each top-level body field whose kind is `email`, the key is `request.body.<name>` and the facts are:
  - `domainIsPublicWebmail`: the lowercased domain is in `PUBLIC_WEBMAIL_DOMAINS`;
  - `domainIsReservedOrTest`: the domain ends in `.test`, `.example`, `.invalid` or `.localhost`, or is `example.com`, `example.net` or `example.org`;
  - `matchedAppValueList`: some `options.valueLists` rule with `field === name` returned true for the canonical part it names;
  - `exactLookupHit`: some `GetItem` in `calls` was `found`;
  - `lowercaseLookupHit`: some probe with operator `lower` or `canonical` was found.
- Only these booleans are stored, never the domain.

#### `pending.ts`: Y [Y-T13] (Sat, stretch 2)

```ts
export function isKeepRecent(routeKey: RouteKey, options: WithTimeMachineOptions): boolean;
export function pendingTimes(timeEpochMs: number): { expiresAt: number; hiddenAfter: number };
```
- `pendingTimes(1797517800000)` returns `{ expiresAt: 1797604200, hiddenAfter: 1797518700 }`: `floor(t/1000) + PENDING_TTL_SECONDS` and `floor(t/1000) + PENDING_VISIBLE_SECONDS`.
- A pending capsule has:
  - `trigger: { kind: 'pending' }`, `status: 'pending'`, `response: { statusCode, code: null }`;
  - `expectation` = the route's rule evaluated in memory: `ExpectationContext` from the raw body, the response, the `PutItem` items in `ctx.dbCalls`, `timeEpoch`, and `env: { SOCIETY_TZ }`;
  - `signature`: `EXPECTATION_FAILED/<id> @ unknown` when `held` is false, otherwise `HTTP_<status> @ unknown` with the 2xx status (DECIDED HERE; this extends case 5 of 3.8 to pending capsules, see section 10.4).
- It uses a daily slot. The response gets **no** `x-btm-*` header, so no consent preview opens on success.

#### `scrubber.ts`: Y [Y-T04a] the `Scrubber` interface only → Y [Y-T11a] `createScrubber` (Sat, stretch 0)

```ts
export interface Scrubber { register(raw: string, kind: FieldKind): void; scrub(text: string): string }
export function createScrubber(): Scrubber;
```
- `register` records the value and its derived parts. Strings shorter than 3 code points are ignored.
  - email: the whole value (kind `email`), the local part, the domain, and each local-part token split on `.` `_` `+` `-` (kind `text`);
  - text: the whole value and each space-separated token.
  - Each registered string maps to `'‹' + describeShort(fingerprint(part, kind)) + '›'`.
- `scrub` works in this order:
  1. Replace registered strings, longest first, exact match.
  2. Replace emails: `/[^\s@‹›]+@[^\s@‹›]+\.[^\s@‹›]+/gu` → `‹email›`.
  3. Replace +91 mobiles: `/(?:\+91[\s-]?)?[6-9]\d{4}\s?\d{5}/g` → `‹phone›`.
  4. Replace PANs: `/\b[A-Z]{5}\d{4}[A-Z]\b/g` → `‹PAN›`.
  5. Replace 12-digit numbers: `/\b\d{4}\s?\d{4}\s?\d{4}\b/g` → `‹12-digit number›`.

| Test (`scrubber.test.ts`), after `register('Tanvi.Rathod@Outlook.com', 'email')` | Input | Expected (checked with Node 24.22) |
|---|---|---|
| SC1 | `No account for Tanvi.Rathod@Outlook.com` | `No account for ‹email: 24 chars · 3 capitals›` |
| SC2 | `blocked Outlook.com` | `blocked ‹text: 11 chars · 1 capital›` |
| SC3 | `hello Rathod` | `hello ‹text: 6 chars · 1 capital›` |
| SC4 | `mail ravi.k@example.org now` | `mail ‹email› now` |
| SC5 | `call +91 98765 43210` | `call ‹phone›` |
| SC6 | `PAN ABCDE1234F` | `PAN ‹PAN›` |
| SC7 | `id 1234 5678 9012` | `id ‹12-digit number›` |

#### `powertools.ts`: Y [Y-T11b] (Sat, stretch 0)

```ts
import { LogFormatter, LogItem } from '@aws-lambda-powertools/logger';
import type { LogAttributes, UnformattedAttributes } from '@aws-lambda-powertools/logger/types';
export class BtmFormatter extends LogFormatter {
  formatAttributes(attributes: UnformattedAttributes, additionalLogAttributes: LogAttributes): LogItem;
  override formatError(error: Error): LogAttributes;
}
```
- The base-class method names and types above are from Powertools v2, checked on Dec 8 against the `2.37.0` typings: `formatAttributes` is abstract in `LogFormatter`, so it takes no `override`; `formatError` is a concrete base method, so it needs `override` (`noImplicitOverride`, 2.3). `LogItem` is a value export of the package root; `LogAttributes` and `UnformattedAttributes` are type exports of `@aws-lambda-powertools/logger/types`. Check them again against the installed typings. If they differ, follow the typings and tell Yuvraj. While `formatAttributes` is still Y-T11b's throwing stub (its CHECKPOINT 1), `LogItem` appears only as a return type, so that checkpoint imports it with `import type` from the package root (2.4 `consistent-type-imports`). The real body creates a `LogItem` and imports it as a value, as in the block above.
- `formatAttributes` outputs `level`, `message` (scrubbed with the context's scrubber), `timestamp`, `btmRef` (the current `traceId`, or `null` outside an invocation), and every extra attribute:
  - strings scrubbed recursively;
  - keys matching `SECRET_FIELD_RE` → `[DROPPED]`.
- It also pushes the scrubbed record (`t`, `level`, the scrubbed `message` and `attrs`) onto `ctx.logs`, dropping the oldest when there are more than `LOG_RING_MAX_RECORDS` records or more than `LOG_RING_MAX_BYTES` bytes.
- `formatError` returns `{ name: error.name, signature: signatureOfError(error).signature }`, never the message or the stack.
- On a capture, `fakeCapsule` copies `raw.logs` (built from `ctx.logs`) into `capsule.logs` unchanged (4.4 step 8). Y-T11b owns scrubbing those log lines (scrubber tokens such as `‹email: 21 chars · 3 capitals›`, not stand-ins), so the capsule given to the writer holds no raw value (TM13, PLAN-Y Y-T11b). DECIDED HERE.

### 4.3 `@btm/replay`: FakeTable, replay middleware, runner (A)

#### `errors.ts`: A [A-T01a]

```ts
export class ReplayUnknownKeyError extends Error { readonly table: string; readonly key: string; constructor(table: string, key: string); }
export class ReplayUnsupportedError extends Error { readonly op: string; constructor(op: string); }
```
- `name` = the class name. `message` is fixed (`'unknown key'`, `'unsupported operation'`). `key` is `keyLabel(...)` (below), never a full stand-in.

#### `fake-table.ts`: A [A-T01a]

```ts
export interface FakeTableSeed { dbTape: readonly DbTapeEntry[]; probes: readonly ShadowProbe[] }
export type PutCondition = 'none' | 'attribute_not_exists(pk)';
export class FakeTable {
  constructor(seed: FakeTableSeed);
  state(table: string, key: Item): KeyState;
  get(table: string, key: Item): Item | null;
  put(table: string, item: Item, condition: PutCondition): 'written' | 'condition-failed';
  delete(table: string, key: Item): void;
  readonly assumptions: string[];
  readonly writes: { table: string; item: Item }[];
  fatal: ReplayUnknownKeyError | ReplayUnsupportedError | null;
}
export function keyOf(key: Item): string;
export function familyOf(key: Item): string;
export function keyLabel(key: Item): string;
```
- **Key functions:**
  - `keyOf(key)`: the JSON text of a two-item array, `pk` then `sk`, with `null` for a missing one (FT11 pins it).
  - `familyOf(key)`: the same JSON text, after each string value is replaced by its `KEY_PREFIX_RE` prefix followed by the `canonical` form of the rest of the string (FT12 pins it).
  - `keyLabel(key)` = the prefix of `pk` followed by `…` (for example `ACCT#…`), or `…` when there is no prefix. It is safe to print.
- **Seeding (the state BEFORE the recorded request).** Process the tape, then the probes. For each key, the first fact wins:
  - **SD1** `GetItem` found → `row` with `outcome.item`.
  - **SD2** `GetItem` not-found → `absent`.
  - **SD3** `PutItem` written with `ConditionExpression === 'attribute_not_exists(pk)'` → `absent`.
  - **SD4** `PutItem` error `ConditionalCheckFailedException` with that condition → `row` holding only the key attributes.
  - **SD5** Any other entry teaches nothing.
  - **SD6** A probe found → `row` with `probe.item`; not found → `absent`.
- **Reads (`get`):**
  - **R1** `row` → a deep copy of the item.
  - **R2** `absent` → `null`.
  - **R3** Unknown key whose `familyOf` equals the family of any known key (row or absent) in the same table → `null`. Add the assumption `<table>: assumed no row for <keyLabel> (another spelling of a key the capture saw)` once per key. **DECIDED HERE.** Without R3, every ALL UPPERCASE or edge-space variant of the hero would be "inconclusive", and the plan §5 table (8/8 failed) could not happen. The assumption is "one row per person", and it is always listed in `ReplayOutcome.assumptions`.
  - **R4** Any other unknown key → create a `ReplayUnknownKeyError` with the table and the `keyLabel` of the key, store it in `fatal`, and throw it.
- **Writes:**
  - **WR1** `put` with condition `'attribute_not_exists(pk)'`:
    - `row` → `'condition-failed'`;
    - `absent` → write the row;
    - unknown → write the row and add `<table>: assumed no row for <keyLabel> (put-if-absent on a key the capture never saw)`.
  - **WR2** `put` with condition `'none'` → write the row.
  - **WR3** `delete` → `absent`.
  - Every `put` that returns `'written'` appends `{ table, item }` (a deep copy of the item) to `writes`. A `'condition-failed'` put and a `delete` (WR3) append nothing.
- `state()` reports exact knowledge only (`row`, `absent` or `unknown`). R3 lives in `get`.

Test table (`fake-table.test.ts`). Seed = the `dbTape` and `probes` of 8.1. `K(pk)` means `{ pk, sk: 'ACCOUNT' }`. Every result was checked against the hero simulation used for 8.3.

| # | Call | Expected |
|---|---|---|
| FT1 | `get('AppTable', K('ACCT#ashok.bhadra@example.com'))` | `{ pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' }`, assumptions `[]` |
| FT2 | `get('AppTable', K('ACCT#Ashok.Bhadra@Example.com'))` | `null`, assumptions `[]` |
| FT3 | `get('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM'))` | `null`, assumptions `['AppTable: assumed no row for ACCT#… (another spelling of a key the capture saw)']` |
| FT4 | `get('AppTable', K('ACCT# ashok.bhadra@example.com'))` | `null`, the same assumption |
| FT5 | `get('AppTable', K('ACCT#kiran.rao@example.com'))` | throws `ReplayUnknownKeyError` with `table: 'AppTable'`, `key: 'ACCT#…'`; `fatal` is set |
| FT6 | `get('AppTable', { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' })` | throws `ReplayUnknownKeyError`, `key: 'USER#…'` |
| FT7 | `put('AppTable', { pk: 'ACCT#kiran.rao@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000001' }, 'attribute_not_exists(pk)')`, then `get` of that key | `'written'`; assumption `'AppTable: assumed no row for ACCT#… (put-if-absent on a key the capture never saw)'`; `get` returns the item |
| FT8 | `put('AppTable', { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' }, 'attribute_not_exists(pk)')` | `'condition-failed'` |
| FT9 | `state('AppTable', K('ACCT#Ashok.Bhadra@Example.com'))` | `'absent'` |
| FT10 | `state('AppTable', K('ACCT#ASHOK.BHADRA@EXAMPLE.COM'))` | `'unknown'` |
| FT11 | `keyOf({ pk: 'A#x', sk: 'B' })` | `'["A#x","B"]'` |
| FT12 | `familyOf({ pk: 'ACCT# Ashok@Example.com ', sk: 'ACCOUNT' })` | `'["ACCT#ashok@example.com","account"]'` |

#### `replay-middleware.ts`: A [A-T01b]

```ts
import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
export function attachReplay(client: DynamoDBClient, tables: Record<string, string | undefined>): void;
export function withFakeTable<T>(table: FakeTable, fn: () => Promise<T>): Promise<T>;
export function activeFakeTable(): FakeTable | null;
/** The middleware itself, exported so tests can call it without a client. attachReplay adds exactly this function. */
export type MiddlewareArgs = { input: Record<string, unknown> };
export type MiddlewareNext = (args: MiddlewareArgs) => Promise<{ output: Record<string, unknown> }>;
export function replayMiddleware(tables: Record<string, string | undefined>):
  (next: MiddlewareNext, context: { commandName?: string }) => MiddlewareNext;
```
- `withFakeTable` runs `fn` with `table` in an `AsyncLocalStorage`; `activeFakeTable()` reads it.
- The structural types above avoid importing `@smithy/types` (not a declared dependency). `attachReplay` casts `replayMiddleware(tables)` to the type `middlewareStack.add` expects.
- `attachReplay` adds the middleware at step `initialize`, named `btmReplay`, priority `high`.
  - With no active table it passes the same `args` to `next` and returns its result.
  - With an active table it **never calls `next`**. The logical table is the name whose value equals the input's `TableName`; if there is none, it stores a `ReplayUnsupportedError` with op `'unknown table'` in `fatal` and throws it.
  - Commands:
    - `GetItemCommand` → `{ output: { $metadata: {}, Item } }`, with no `Item` key when `get` returns null.
    - `PutItemCommand` with no `ConditionExpression` → condition `'none'`; with exactly `'attribute_not_exists(pk)'` → that condition; any other expression → unsupported `'PutItem condition'`. On `'condition-failed'` it throws the SDK's own `ConditionalCheckFailedException` (from `@aws-sdk/client-dynamodb`) with message `'The conditional request failed'` and empty `$metadata`, so `instanceof` checks in app code work. Otherwise it returns `{ output: { $metadata: {} } }`.
    - `DeleteItemCommand` with no `ConditionExpression` → `{ output: { $metadata: {} } }`.
    - Any other command (`Query`, `Scan`, `UpdateItem`, batch, transact) → a `ReplayUnsupportedError` whose op is the command name without `Command` (for example `'Query'`), stored in `fatal`, then thrown.
- **Determinism:** in replay the SDK never reaches its own clock, uuid or network code, because all of that runs inside `next()` (research 02).

Test table (`replay-middleware.test.ts`). `mw` = `replayMiddleware({ AppTable: 'btm-a-app' })`. `table` = a `FakeTable` seeded from the 8.1 `dbTape` and `probes`. `next` is a function that records its calls.

| # | Call | Expected |
|---|---|---|
| MW1 | inside `withFakeTable(table, ...)`: `mw(next, { commandName: 'GetItemCommand' })({ input: { TableName: 'btm-a-app', Key: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' } } })` | resolves `{ output: { $metadata: {}, Item: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' } } }`; `next` not called |
| MW2 | the same with `pk: 'ACCT#Ashok.Bhadra@Example.com'` | resolves `{ output: { $metadata: {} } }` (no `Item` key) |
| MW3 | inside `withFakeTable(table, ...)`: `mw(next, { commandName: 'QueryCommand' })({ input: { TableName: 'btm-a-app' } })` | rejects with `ReplayUnsupportedError`, `op: 'Query'`; `table.fatal` is that error |
| MW4 | `commandName: 'PutItemCommand'`, input `{ TableName: 'btm-a-app', Item: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' }, ConditionExpression: 'attribute_not_exists(pk)' }` | rejects with an error that is `instanceof ConditionalCheckFailedException` |
| MW5 | inside `withFakeTable`: `commandName: 'GetItemCommand'`, input `{ TableName: 'other-table', Key: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' } }` | rejects with `ReplayUnsupportedError`, `op: 'unknown table'` |
| MW6 | outside `withFakeTable`: MW1's command and input | calls `next` once with the same `args` object and returns its result |

#### `run-replay.ts`: A [A-T01b] → A [A-T10] clock, TZ and silence

```ts
export interface RunReplayOptions { silence?: boolean }        // default true
export function runReplay(target: ReplayTarget, event: HttpApiEvent, block: ReplayBlock, options?: RunReplayOptions): Promise<ReplayOutcome>;
export function formatReplayLine(outcome: ReplayOutcome, recordedSignature: ErrorSignature): string;
```
- **`runReplay`, in order:**
  1. If the environment variable `BTM_REPLAY_ALLOWED` is not exactly `'true'`, throw an `AppError` with code `REPLAY_NOT_ALLOWED` and status 403. The CLI, `local.ts` and tests set it first; AnalyzeFn has it from the template.
  2. Make a new `FakeTable` seeded with the block's `dbTape` and `probes`.
  3. (A-T10) Freeze the clock at `block.instant.timeEpoch` with `freezeClock`; save the `TZ` environment variable and set it to `block.instant.tz`; unless `silence` is `false`, silence the logs with `silenceLogs`.
  4. Note the start time with `performance.now()`. Run the target's app on the event inside `withFakeTable`, with the event's `requestContext.timeEpoch` set to `block.instant.timeEpoch`. Catch everything.
  5. Always, even after a throw: restore the logs, then `TZ` (remove the variable if it was not set before), then the clock.
  6. Build the outcome, first match wins:
     - the table's `fatal` is a `ReplayUnknownKeyError` → `unknown-key` with its `table` and `key`. Checked first, so an app that swallows the error cannot hide it.
     - the table's `fatal` is a `ReplayUnsupportedError` → `unsupported` with its `op`.
     - the app threw an error for which `isAppError(err)` from `@btm/shared` is true (structural, never `instanceof`; the real Darwaza app throws Darwaza's own AppError) → `failure` with the `signatureOfError` signature, the error's `status` as `statusCode`, and `appErrorResult(err)` as `response`.
     - the app threw anything else → `failure` with `statusCode` 500 and `crashResult(null)` as `response`.
     - the app returned a `statusCode` of 500 or more → `failure` with signature `HTTP_<status> @ unknown`.
     - `target.btmOptions.expectations` has a rule for the event's `routeKey` and its `holds` returns false → `failure` with signature `EXPECTATION_FAILED/<id> @ unknown`.
     - otherwise → `pass`.
     - Every outcome also carries `assumptions` (a copy of the table's list) and `ms` (milliseconds since the start, rounded with `Math.round`).
- **Determinism:** the app runs in the same process each time. Module-level state in the app survives between runs; Darwaza keeps none except its SDK client.

`formatReplayLine` (exact text; used by `BTM_REPLAY`, the CLI and the ticket page):

| # | Outcome | Line |
|---|---|---|
| L1 | failure, signature equals the recorded one | `Reproduced: same signature (<signature>)` |
| L2 | failure, another signature | `Not reproduced: different failure (<got>; recorded <recorded>)` |
| L3 | pass | `Not reproduced: the request passed with status <statusCode> (recorded <recorded>)` |
| L4 | unknown-key | `Inconclusive: the app read a key the capture never saw (<table> <key>)` |
| L5 | unsupported | `Inconclusive: the app used <op>, which the replay does not support` |

Example (L1, hero): `Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)`. Example (L3): `Not reproduced: the request passed with status 200 (recorded NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)`.

Test table (`run-replay.test.ts`, `BTM_REPLAY_ALLOWED='true'`):
- The target is `{ app: heroApp, btmOptions: HERO_OPTIONS }` from `packages/replay/test/fixtures/hero-app.ts` (A-T01b). That file behaves exactly like 9.1's `heroApp`, with its `throw` also on line 14.
- `S` = `fixtures/capsules/hero.sample.json` (8.1). "Body email X" means `S` with `request.body.email` set to X.
- `SIG` = `NO_SUCH_ID @ unknown` before A-T10 merges, and `NO_SUCH_ID @ signIn, packages/replay/test/fixtures/hero-app.ts:14` after it. A-T10 updates the constant in the test.
- Every outcome also carries `ms`, which differs from run to run: assert that `ms` is a number, then compare the keys the row lists (RR4 deep-equals the outcome without its `ms` key).

| # | Event and block | Expected |
|---|---|---|
| RR1 | `eventFromCapsule(S)`, `replayBlockOf(S)` | `kind: 'failure'`, `signature: SIG`, `statusCode: 404`, `assumptions: []` |
| RR2 | the same with body email `ashok.bhadra@example.com` | `kind: 'pass'`, `statusCode: 200` |
| RR3 | body email `ASHOK.BHADRA@EXAMPLE.COM` | `failure`, `SIG`, assumptions has the FT3 sentence |
| RR4 | body email `kiran.rao@example.com` | `{ kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…' }` |
| RR5 | `BTM_REPLAY_ALLOWED` unset | throws `AppError` `REPLAY_NOT_ALLOWED` |
| RR6 | after any run (A-T10) | `Date` is the original constructor again and `process.env.TZ` is what it was before |
| RR7 | target `{ app: async () => { throw Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 }); }, btmOptions: HERO_OPTIONS }`, `eventFromCapsule(S)`, `replayBlockOf(S)` | `kind: 'failure'`, `statusCode: 404`, `response.body` `'{"code":"NO_SUCH_ID","message":"No account with this email"}'` |

#### `event.ts`: A [A-T01b]

```ts
export function eventFromCapsule(capsule: Capsule): HttpApiEvent;
export function replayBlockOf(capsule: Capsule): ReplayBlock;
```
- `eventFromCapsule` gives:
  - `version: '2.0'`, `routeKey`, `rawPath`, `rawQueryString: ''`, `headers` = `capsule.request.headers`, `pathParameters`;
  - `body` = `JSON.stringify(capsule.request.body)`, or no `body` key when it is null;
  - `isBase64Encoded: false`;
  - `requestContext` = `{ routeKey, requestId: 'replay-' + spanId, timeEpoch: instant.timeEpoch, http: { method, path: rawPath } }`;
  - no `__btm`.
- `replayBlockOf` copies `ref`, `signature`, `gitSha`, `instant`, `dbTape`, `probes`, `expectation` with `v: 1`.
- `events/<ref>.json` = `{ ...eventFromCapsule(c), __btm: replayBlockOf(c) }`, exactly as in 8.5.

#### `clock.ts`: A [A-T10]

```ts
export function freezeClock(timeEpochMs: number): () => void;
```
- Replaces `globalThis.Date` with a subclass. `new Date()` with no arguments and `Date.now()` give `timeEpochMs`; any other call behaves like the real `Date`. `x instanceof Date` stays true. The returned function puts the original back.
- This is the only file in `packages/replay/src` and `packages/causes/src` that may use `Date.now` (lint exception, 2.4).
- **Known limit:** code that saved `Date` before the freeze keeps the real clock.

#### `silence.ts`: A [A-T10]

```ts
export function silenceLogs(): () => void;
```
- Replaces `console.log`, `info`, `warn`, `error`, `debug` and `trace`, plus `process.stdout.write` and `process.stderr.write`, with no-ops. The returned function restores them.
- Both are replaced because the Lambda runtime may route `console` output around `process.stdout` (UNVERIFIED).

**Done when (4.3):** FT1 to FT12, MW1 to MW6, RR1 to RR7 and L1 to L5 pass.
**Do NOT:** call `next()` in replay; use `Date.now` or `Math.random` outside `clock.ts`; print a full stand-in in an assumption or error.
**If stuck** on middleware order: add a test that records the middleware names in call order, and check that `btmReplay` runs before `btmRecorder`.

### 4.4 Fake engine (`packages/replay/src/fake/`; A [A-T01a] `canonical.ts`, A [A-T03a] the pieces, A [A-T03b] `fakeCapsule`, A [A-T03c] `refake`, text kind A [A-T17])

`refake` and `rebuildCopies` (`refake.ts`) belong to A-T03c, not A-T03b (10.1 rule 7); the rest of this section says so.

```ts
// canonical.ts
export function canonical(value: string): string;                                   // G5
export function splitPrefix(value: string): { prefix: string; rest: string };      // KEY_PREFIX_RE
// classify.ts
export type LeafRole = CopyRole | 'structural';
export function leafRoleOf(path: string): LeafRole;
export function classifyLeaf(fieldName: string, value: string, valueKinds?: Record<string, ValueKind>): ValueKind;
// shape.ts
export function copyShapeOf(value: string, kind: 'email' | 'text'): CopyShape;
export function applyShape(canonicalValue: string, shape: CopyShape, kind: 'email' | 'text'): string;
// names.ts, domains.ts
export const NAME_PARTS: readonly string[];
export function standInDomain(length: number, seed: Uint8Array): string;
// fake-capsule.ts
export interface FakeOptions { key: Uint8Array; valueKinds?: Record<string, ValueKind> }
export function fakeCapsule(raw: RawCapture, options: FakeOptions): Capsule;
// refake.ts (A-T03c)
export function refake(capsule: Capsule, n: number): Capsule;
export function rebuildCopies(capsule: Capsule, standInId: string, newCanonical: string): Capsule;
// paths.ts (A-T03a; exported from the package index because A-T04a and A-T16b need it)
export function getAtPath(root: unknown, path: string): unknown;               // undefined when the path does not exist
export function setAtPath<T>(root: T, path: string, value: string): T;         // returns a structuredClone with the leaf replaced; never changes root
```

**`leafRoleOf(path)`** (DECIDED HERE; regexes pinned by A-T03a). Only these paths are faked; everything else is structural and kept as is. The first matching regex wins. `*` in the summary column means one segment, `**` any depth. A last segment may be `.name` or `["name"]` (3.5.1).

| Summary | Regexes | Role |
|---|---|---|
| `request.body.**`, `request.pathParameters.*` | `/^request\.body($\|\.\|\[)/`, `/^request\.pathParameters(?:\.[^.[]+\|\["[^"]+"\])$/` | `input` |
| `dbTape[i].input.Key.*`, `dbTape[i].input.ExpressionAttributeValues.*`, `probes[i].key.*` | `/^dbTape\[\d+\]\.input\.(?:Key\|ExpressionAttributeValues)(?:\.[^.[]+\|\["[^"]+"\])$/`, `/^probes\[\d+\]\.key(?:\.[^.[]+\|\["[^"]+"\])$/` | `lookup` |
| `dbTape[i].input.Item.**`, `dbTape[i].outcome.item.**`, `dbTape[i].outcome.items[j].**`, `probes[i].item.*` | `/^dbTape\[\d+\]\.input\.Item($\|\.\|\[)/`, `/^dbTape\[\d+\]\.outcome\.item($\|\.\|\[)/`, `/^dbTape\[\d+\]\.outcome\.items\[\d+\]($\|\.\|\[)/`, `/^probes\[\d+\]\.item(?:\.[^.[]+\|\["[^"]+"\])$/` | `stored` |
| everything else (`request.headers`, `ConditionExpression`, `op`, `signature`, ...) | none | `structural` |

(In the table, `\|` stands for the regex `|`; it is escaped only because of the Markdown table.) A whole body that is one string (`request.body`) is `input`.

Test rows: CK12 to CK20 (10.4, A-T03a).

**`classifyLeaf(fieldName, value)`**. `fieldName` is the last property name on the path. Rules in order, first match wins:
1. `SECRET_FIELD_RE.test(fieldName)` → `'secret'`.
2. `valueKinds[fieldName]` exists → that kind.
3. `splitPrefix(value).rest` matches any of `ID_VALUE_RES`, or is `''` → `'id'`.
4. `EMAIL_RE.test(rest.normalize('NFC').trim())` → `'email'`.
5. Otherwise → `'text'`. Until A-T17 merges, `text` is handled like `secret` (`[DROPPED]`).

Numbers, booleans and `null` are never faked.

**`copyShapeOf(value, kind)`**:
1. `prefix` and `rest` from `splitPrefix`.
2. `lead` = the leading spaces of `rest`, `trail` = the trailing spaces ("space" as in 3.2), `core` = what is between.
3. `form` = `'NFD'` if `core === core.normalize('NFD')` and `core !== core.normalize('NFC')`, else `'NFC'`.
4. `parts`:
   - email: split `core` at the **last** `@`; the local part and the domain are each split into segments on `.` `_` `+` `-` and space;
   - text: one list of segments.
5. Each segment's `SegmentCase` (cased letter = `\p{Lu}`, `\p{Lt}` or `\p{Ll}`):
   - no cased letters, or all lower → `lower`;
   - all upper and at least 2 cased letters → `upper`;
   - the first cased letter upper and the rest lower → `title`;
   - else `mask`, one `U` or `l` per cased letter.

**`applyShape(canonicalValue, shape, kind)`**:
1. Split `canonicalValue` the same way.
2. Segment `i` of part `p` gets `shape.parts[p][i]`, or `lower` if missing. Extra shape entries are ignored.
   - `lower` = `toLowerCase()`; `upper` = `toUpperCase()`;
   - `title` = lowercase, then uppercase the first `\p{Ll}`;
   - `mask` = the k-th cased letter is upper when `mask[k] === 'U'`; letters beyond the mask are lower.
3. Separators are kept.
4. Apply `form`, then return `prefix + lead + core + trail`.

Test table (`shape.test.ts`, checked with Node 24.22):

| # | Call | Expected |
|---|---|---|
| SH1 | `copyShapeOf('Ashok.Bhadra@Example.com', 'email')` | `{ prefix: '', lead: '', trail: '', form: 'NFC', parts: [[{c:'title'},{c:'title'}],[{c:'title'},{c:'lower'}]] }` |
| SH2 | `copyShapeOf('ACCT#ashok.bhadra@example.com', 'email')` | prefix `'ACCT#'`, parts `[[{c:'lower'},{c:'lower'}],[{c:'lower'},{c:'lower'}]]` |
| SH3 | `copyShapeOf(' ASHOK.bhadra@example.COM ', 'email')` | lead `' '`, trail `' '`, parts `[[{c:'upper'},{c:'lower'}],[{c:'lower'},{c:'upper'}]]` |
| SH4 | `copyShapeOf('AsHok@example.com', 'email')` | parts `[[{c:'mask',mask:'UlUll'}],[{c:'lower'},{c:'lower'}]]` |
| SH5 | `copyShapeOf('tanvi_rathod+news@example.org', 'email')` | parts `[[{c:'lower'},{c:'lower'},{c:'lower'}],[{c:'lower'},{c:'lower'}]]` |
| SH6 | `applyShape('vikram.rao@example.com', SH1, 'email')` | `'Vikram.Rao@Example.com'` |
| SH7 | `applyShape('ashok.bhadra+news@example.com', SH1, 'email')` | `'Ashok.Bhadra+news@Example.com'` |
| SH8 | `applyShape('ashok@example.com', SH1, 'email')` | `'Ashok@Example.com'` |
| SH9 | `applyShape('ashok.bhadra@mail.test', SH1, 'email')` | `'Ashok.Bhadra@Mail.test'` |
| SH10 | `applyShape('ashok.bhadra42@example.com', SH1, 'email')` | `'Ashok.Bhadra42@Example.com'` |
| SH11 | `applyShape('ashok@example.com', copyShapeOf('ACCT#Ashok.Bhadra@Example.com','email'), 'email')` | `'ACCT#Ashok@Example.com'` |
| SH12 | `applyShape('vikram@example.com', SH4, 'email')` | `'ViKram@example.com'` |
| SH13 | `applyShape('kiran.rao@example.com', SH3, 'email')` | `' KIRAN.rao@example.COM '` |

**`NAME_PARTS`** (data, `names.ts`): lowercase ASCII common Indian name parts.
- At least 6 for each length from 3 to 8 (at least 36 in all; plan §4.2 says "about 40"). No duplicates. Every entry matches `/^[a-z]{3,8}$/`.
- `ashok` and `bhadra` are in the list.

**`standInDomain(length, seed)`** (`domains.ts`; `seed` is 32 bytes; choices pinned by A-T03a):
- Length 11 → `['example.com', 'example.org', 'example.net'][seed[30] % 3]`.
- Length 9 → `['mail.test', 'post.test'][seed[30] % 2]`.
- Length under 6 → `'a.test'`: the length is not kept, a Known limit.
- Any other length → `length - 5` letters, then `.test`. Letter k (0-based) is `'abcdefghijklmnopqrstuvwxyz'[seed[(24 + k) % 32] % 26]`.
- `standInDomain` does not know the original domain. `fakeCapsule` redraws (claims, step 5) until the domain differs from the original, so a stand-in domain is never the original one.
- **Rule (plan §6.3 #6):** a stand-in domain always ends in `.test` or is an `example.*` domain, so it can never be on a disposable-email list.

**`fakeCapsule(raw, options)`**. Steps in order:
1. **Walk.** Visit `raw` in this order: `request.pathParameters`, `request.body`, `dbTape` (index order; `input` before `outcome`), `probes` (index order; `key` before `item`). Object keys in insertion order. Collect string leaves whose `leafRoleOf` is not `structural`.
2. **Classify** each leaf (`classifyLeaf`, with `options.valueKinds`). `id` and `amount` leaves are kept as they are.
3. **Group.** Email leaves group by `canonical(splitPrefix(value).rest)`; text leaves by `canonical(value)` (A-T17). Secret leaves with the same value share a group. Stand-in ids `v1`, `v2`, … follow first appearance.
4. **Email stand-in.**
   - The seed is `HMAC-SHA256(options.key, 'email|' + canonical)` (`node:crypto` `createHmac`). Split the canonical at the last `@`.
   - In the local part, each maximal run of letters (`\p{L}`) number `j` (0-based) of length 3 to 8 becomes the `NAME_PARTS` entry of the same length at index `(seed[2j] * 256 + seed[2j+1]) % <entries of that length>`. A run of any other length becomes letters: its k-th letter is `'abcdefghijklmnopqrstuvwxyz'[seed[(2j + k) % 32] % 26]` (A-T03b).
   - **Anti-match** (A-T03b rule 8.4, pinned by FK11). Call the index above `i`, and the group's canonical `c`. When the picked entry equals the run itself (`c` is already lower case, so compare as they are), take index `(i + 1) % <number of entries of that length>` instead. Example: run `kiran`, picked index 1 in the length-5 list (`ashok`, `kiran`, `meera`, `priya`, `rohit`, `sunil`, `vikas`) → index 2, `meera`. So a real name part that happens to be in `NAME_PARTS` never survives (FK11).
   - Digit number `k` (0-based, `[0-9]`) becomes the digit `seed[(20 + k) % 32] % 10`. Other characters are kept.
   - Domain → `standInDomain(<code points of the original domain>, seed)`.
5. **Claims.** If the result equals the original canonical, or its domain equals the original domain, or it equals another group's stand-in, draw again with `HMAC(key, 'email|' + canonical + '|' + attempt)`, for attempt = 1, 2, … up to 20. After 20 failed attempts the group becomes a secret (`[DROPPED]`).
6. **Copies.** For each leaf, in walk order: its shape is `copyShapeOf` of the raw value; its value is `applyShape` of the group's stand-in with that shape. Write the value at the leaf's path in the output (`setAtPath`).
   - Secrets: `canonical '[DROPPED]'`, `shape: null`, value `'[DROPPED]'`.
   - `kept` and `notKept` come from `STAND_IN_KEPT[kind]` and `STAND_IN_NOT_KEPT[kind]`.
7. **Fingerprints.** For each `request.body` string leaf of kind `email` → `fingerprint(raw, 'email')`; `text` → `'text'`; `amount` → `'number-like'`. Keys are the leaf paths.
8. **Output.** Copy every other `RawCapture` field unchanged, keys in the order of the `Capsule` interface (3.5), `standIns` after `labels`, then `fingerprints`, with no `raw` key. `logs` is `raw.logs`, passed through unchanged; it is `[]` until Y-T11b merges. `fakeCapsule` (A-T03b) never touches log lines: Y-T11b scrubs them before they reach `raw.logs`, and TM13 pins it (4.2 `powertools.ts`). DECIDED HERE.

**`refake(capsule, n)`** (A [A-T03c]):
- `n === 0` → `structuredClone(capsule)`.
- `n >= 1`: for each `email` (and later `text`) stand-in in id order:
  - the seed is `SHA-256('refake|' + n + '|' + id + '|' + canonical)` (`node:crypto` `createHash`);
  - pick a new canonical with the rules of steps 4 and 5;
  - apply `rebuildCopies`.
- No key and no raw value are needed. It is deterministic: the same input and `n` always give the same output.

**`rebuildCopies(capsule, id, newCanonical)`** (A [A-T03c]) returns a new capsule (the input is not changed). The stand-in's `canonical` becomes `newCanonical`, and every copy's `value` becomes `applyShape(newCanonical, copy.shape, kind)`, written at `copy.path`.

Property tests (`fake.test.ts`, fast-check, plan §4.3; Thursday rows marked **Thu**):

| # | Property | Assertion |
|---|---|---|
| FK1 **Thu** | canary | for a raw capture built from an arbitrary email `e`, `JSON.stringify(fakeCapsule(raw))` contains neither `e` nor `canonical(e)` (case-insensitive) |
| FK2 **Thu** | lower commutes | `canonical(fake(x))` equals the stand-in of `canonical(x)` (typed and stored copies get the same canonical stand-in) |
| FK3 **Thu** | equality kept | `canonical(a) === canonical(b)` ⇔ their stand-ins are equal |
| FK4 | copy values | for every copy, the value at `copy.path` in the capsule equals `copy.value` |
| FK5 | fingerprint kept | for every input copy, `fingerprintsMatch(fingerprint(copy.value, kind), fingerprint(rawValue, kind))` |
| FK6 | hero shape | the hero raw capture (test fixture `hero-raw.ts` with `Tanvi.Rathod@Outlook.com`) gives 4 copies with the paths and roles of 8.1, typed copy matches the FK6 pattern under this table |
| FK7 | refake (A-T03c) | `refake(c, 3)` is deep-equal on two calls; its canonical differs from `c`'s; FK4 and FK5 hold for it |
| FK8 | absent stays absent | an attribute missing in `dbTape[i].outcome.item` is still missing after faking (no `null`, no `""`) |

FK6 pattern (kept out of the table because it contains a pipe): `/^[A-Z][a-z]{4}\.[A-Z][a-z]{5}@[A-Z][a-z]{6}\.(?:com|org|net)$/`

**Done when (4.4):** SH1 to SH13 (A-T03a), FK1 to FK6 and FK8 pass, plus FK9 to FK11 of PLAN-A A-T03b (FK11 pins the anti-match), and `fakeCapsule` merges by Thu 13:30. FK7 passes in A-T03c, with `refake` and `rebuildCopies`, merged by Thu 15:00.
**Do NOT:** store or log the key; use faker or any name library; fake `request.headers`; add, fill or null out an attribute.
**If stuck** on a value that fits no rule: classify it as `text`, which is `[DROPPED]` until A-T17, and tell Yuvraj in the PR.

### 4.5 `@btm/causes` (A)

#### `analyze.ts`: A [A-T04b] → A [A-T05]

```ts
export interface AnalyzeOptions {
  analyzerSha: string;            // process.env.GIT_SHA ?? 'unknown'
  nowIso: () => string;           // wall clock; called once, after every replay has restored Date
  budgetMs?: number;              // default ENGINE_BUDGET_MS
  zone?: string;                  // society time zone for the clock finding (A-T19); default SOCIETY_TZ_DEFAULT; AnalyzeFn passes SOCIETY_TZ
}
export function analyze(capsule: Capsule, target: ReplayTarget, options: AnalyzeOptions): Promise<CauseReport>;
export function pickField(capsule: Capsule): string;
```
- **`pickField`:** the path of the `input` copy of the first `email` stand-in. Else (Sat, A-T16b) the first `capsule.fingerprints` key of kind `number-like`. Else `''`.
- **`analyze`, in order:**
  1. The field is `pickField(capsule)`.
  2. **Control:** run the capsule itself (`runVariant`) `CONTROL_RUNS` times. `sameFailure` = the runs whose `classify` result is `same-failure`.
  3. **Verdict**, first match wins:
     - **V1** 3 of 3 `same-failure` → `reproduced`;
     - **V2** `capsule.gitSha !== analyzerSha` → `code-changed`;
     - **V3** any control run `unsupported` → `unsupported-db-op`;
     - **V4** any control run `unknown-key` → `inconclusive-unknown-key`;
     - **V5** the three outcomes differ in `kind`, `signature` or `statusCode` → `flaky`;
     - **V6** otherwise → `needs-real-value`.
  4. For V2 to V5: `rows: []`, `rules: []`, `headline: []`, `sentence: ''`, `linkDiff` and `probeLine` computed anyway, `notTested: []`, `totalReplays: 3`. Return.
  5. For V1 and V6: build the variants with `buildVariants` for the capsule and the field. Run them in order. Stop starting new runs once `budgetMs` has passed; rows not run go to `notTested` as `<label>: not run (time budget)`.
  6. Aggregate one `CauseRow` per (`flip`, `casing`, `param`), in order of first appearance (A-T19: the two add rows differ only in `param`): count outcomes; the row's `outcome` is `rowOutcome` of the row; `properties` come from the variant.
  7. `rules` from `computeRules` of the rows; notes from `rowNote`; `headline`; `sentence` is the headline lines joined with one space; `linkDiff`; `probeLine`; `notTested`.
  8. V6 only: `honest` from `honestCard` (A-T15; before A-T15, `null`).
  9. `totalReplays` is 3 plus the runs executed; `ms` from `performance.now()`; `createdAt` from `options.nowIso()`; `wording: null` (AnalyzeFn adds it); `sha` holds the capsule's `gitSha`, the `analyzerSha` and whether they are the same.
- **Errors:** a run that throws inside the engine counts as `inconclusive`. `analyze` itself only rejects on a programming error.
- **Determinism:** the same capsule and target give the same rows. `ms`, `createdAt` and `wording` vary.

#### `variants.ts`: A [A-T04a] → A [A-T08] identity flips

```ts
export interface Variant {
  flip: FlipId;
  group: FlipGroup;
  label: string;                        // exact label of 3.7.1
  casing: 'recorded' | 'lower' | null;
  param: string | null;
  name: number;                         // 1..NAMES_PER_FLIP; 0 for an n/a row
  applicable: boolean;
  capsule: Capsule;                     // what to replay
  properties: PropertyId[];
}
export function buildVariants(capsule: Capsule, field: string): Variant[];
```
- Catalogue order of 3.7.1. Saturday groups are appended in the order number, script, clock, tz, state.
- **Applicability** is decided on the capsule's own value (name 0): a flip that leaves it unchanged is n/a. An n/a flip gives one `Variant` with `applicable: false`, kept only if "Show when n/a" is yes.
- **An applicable flip** gives `NAMES_PER_FLIP` variants. For name `n`, start from `refake(capsule, n)`, then:
  - shape flip: transform the input copy at `field` (only that copy) and write it back;
  - identity flip: `rebuildCopies(c, id, apply(canonical))`; for casing `lower`, also lowercase the input copy at `field`.
- The `as-reported` label uses the `describeShort` detail of `capsule.fingerprints[field]`, for example `As reported (3 capitals)`.

#### `flips/email-shape.ts` (A [A-T04a]) and `flips/email-identity.ts` (A [A-T08])

```ts
export interface ShapeFlip { id: FlipId; label: string; showWhenNa: boolean; naNote: string; apply: (value: string) => string }
export interface IdentityFlip { id: FlipId; label: string; property: PropertyId; apply: (canonicalEmail: string) => string | null }  // null = n/a
export const EMAIL_SHAPE_FLIPS: readonly ShapeFlip[];
export const EMAIL_IDENTITY_FLIPS: readonly IdentityFlip[];
```

| Test (`flips.test.ts`; checked with Node 24.22) | Flip | Input | Output |
|---|---|---|---|
| X1 | `lower` | `Ashok.Bhadra@Example.com` | `ashok.bhadra@example.com` |
| X2 | `upper` | same | `ASHOK.BHADRA@EXAMPLE.COM` |
| X3 | `first-capital-only` | same | `Ashok.bhadra@example.com` |
| X4 | `domain-capitals-only` | same | `ashok.bhadra@Example.com` |
| X5 | `lower-trailing-space` | same | `ashok.bhadra@example.com ` (one trailing space) |
| X6 | `lower-leading-space` | same | ` ashok.bhadra@example.com` (one leading space) |
| X7 | `trim`, `to-nfd`, `to-nfc` | same | unchanged, so n/a |
| X8 | `shorter-local` | `ashok.bhadra@example.com` | `ashok@example.com` |
| X9 | `other-domain` | same | `ashok.bhadra@mail.test` |
| X10 | `plus-tag` | same | `ashok.bhadra+news@example.com` |
| X11 | `plus-tag` | `ashok+x@example.com` | `null` (n/a) |
| X12 | `digits` | `ashok.bhadra@example.com` | `ashok.bhadra42@example.com` |

#### `runner.ts`: A [A-T04a]

```ts
export function runVariant(target: ReplayTarget, capsule: Capsule): Promise<ReplayOutcome>;
export function classify(outcome: ReplayOutcome, recordedSignature: ErrorSignature): Outcome;
```
- `runVariant` = `runReplay(target, eventFromCapsule(capsule), replayBlockOf(capsule), { silence: true })`.
- `classify`:

| Outcome | Result |
|---|---|
| `failure` and `signature === recordedSignature` | `'same-failure'` |
| `failure`, other signature | `'different-failure'` |
| `pass` | `'pass'` |
| `unknown-key` or `unsupported` | `'inconclusive'` |

(`'not-applicable'` comes only from `buildVariants`.)

#### `properties.ts` (A [A-T04a]), `rules.ts`, `sentences.ts`: A [A-T05] (honest card A [A-T15])

```ts
export function propertiesOf(value: string): PropertyId[];                  // 'capital', 'edge-space', 'nfd' in that order
export function rowOutcome(row: Pick<CauseRow, 'runs' | 'failed' | 'passed' | 'differentFailure' | 'inconclusive'>): CauseRow['outcome'];
export function computeRules(rows: readonly CauseRow[]): PropertyRule[];
export function rowNote(row: CauseRow, rules: readonly PropertyRule[], rows: readonly CauseRow[]): string;
export function headline(rules: readonly PropertyRule[], rows: readonly CauseRow[], fieldWord: string, namesPerFlip: number): string[];
export function linkDiff(capsule: Capsule, field: string): string | null;
export function probeLine(capsule: Capsule): string | null;
export function notTested(rows: readonly CauseRow[], notRun: readonly string[]): string[];
export function honestCard(capsule: Capsule, field: string, rows: readonly CauseRow[], namesPerFlip: number): HonestCard;
```
- **`propertiesOf`:** `capital` if the value contains `\p{Lu}`; `edge-space` if it has leading or trailing spaces; `nfd` if its fingerprint normalization is `NFD` or `neither`.
- **`rowOutcome`**, first match wins: `runs === 0` → `'n/a'`; `failed === runs` → `'fails'`; `passed === runs` → `'passes'`; `differentFailure === runs` → `'fails-differently'`; `inconclusive === runs` → `'inconclusive'`; otherwise `'mixed'`.
- **`computeRules`:**
  - Property order: `capital`, `edge-space`, `nfd`, `length`, `domain`, `plus-tag`, `digits`; Saturday properties after them.
  - Per row, only `failed + passed` count as runs. `presentRuns` and `presentFails` sum over rows that have the property; `absentRuns` and `absentPasses` over rows that do not.
  - `kind` follows the rules of 3.7.2. An identity property with no executed identity rows is `not-tested`.
  - Labels are from the 3.7.2 table.
- **`headline`, `linkDiff`, `probeLine`, `notTested`, `honestCard`, `rowNote`:** exact templates of 3.7.2. `fieldWord` is the last path segment of `field` (`email`).

Test table (`causes.test.ts`, hero, using `heroTarget` and `heroTestCapsule()` of 9.1). Expected values are the 8.3 report. They were checked with a simulation of these exact rules.

| # | Assertion | Expected |
|---|---|---|
| CE1 | `report.verdict`, `report.control` | `'reproduced'`, `{ runs: 3, sameFailure: 3, signature: heroTestCapsule().signature }` |
| CE0 (A-T10) | `heroTestCapsule().signature` once `site.ts` is real | `HERO_TEST_SIGNATURE` |
| CE2 | for each row of `report.rows`, its `flip`, `casing`, `failed`, `runs` and `note` | the 16 rows of 8.3, same order and values |
| CE3 | `report.rules` | deep-equals 8.3 `rules` |
| CE4 | `report.headline` | the 4 strings of 8.3 `headline` |
| CE5 | `report.linkDiff` | `'sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.'` |
| CE6 | `report.probeLine` | `'At crash time we checked 2 spellings: as typed (not found), lowercase (found).'` |
| CE7 | `report.notTested` | 8.3 `notTested` |
| CE8 | `report.totalReplays` | `123` |
| CE9 | the same capsule with `gitSha` changed and `analyzerSha` the old value, against a target whose app always returns 200 | `verdict: 'code-changed'`, `rows: []`, `totalReplays: 3` |
| CE10 | a capsule whose control runs all pass with the same sha | `verdict: 'needs-real-value'` |

#### Saturday flip catalogue (DECIDED HERE; same rules as 3.7.1)

| FlipId | Group | Label (exact) | Change | Property added | Task |
|---|---|---|---|---|---|
| `strip-commas` | number | `Without commas` | remove every `,` | — | A-T16b |
| `western-grouping` | number | `Western grouping` | digits regrouped in 3s, e.g. `100,000` | `group-separator` | A-T16b |
| `indian-grouping` | number | `Indian grouping` | lakh style, e.g. `1,00,000` | `group-separator` | A-T16b |
| `space-separators` | number | `Spaces as separators` | Western groups joined by a space | `group-separator` | A-T16b |
| `rupee-prefix` | number | `₹ prefix` | `'₹' + value` | `rupee-prefix` | A-T16b |
| `add-decimals` | number | `With .00` | `digits + '.00'`, where `digits` is the value with every `,` and space removed (n/a if the value has a `.`). `1,00,000` → `100000.00` | `decimals` | A-T16b |
| `clock-hour` | clock | `Clock <HH:MM> IST` | freeze the clock at that time of the recorded day in `SOCIETY_TZ`; `param` = `"<HH:MM> IST"`; 1 run | — | A-T19 |
| `clock-minute` | clock | `Clock <HH:MM> IST` | bisection points | — | A-T19 |
| `tz` | tz | `Server TZ <tz>` | run with `process.env.TZ` = `:UTC` or `Asia/Kolkata`; `param` = the TZ; 1 run | — | A-T19 |
| `add-attribute` | state | `Add <attr> = <json>` | add the attribute to the recorded row, e.g. `vehicles = []` | `missing:<attr>` absent | A-T20 |
| `remove-attribute` | state | `Remove <attr>` | delete the attribute from the recorded row | `missing:<attr>` | A-T20 |
| `script-ascii` | script | `Same length, ASCII` | each letter → an ASCII letter | — | A-T21 |
| `script-latin1` | script | `Latin-1 accents (é)` | letters → `é`-style Latin-1 | — | A-T21 |
| `script-devanagari` | script | `Devanagari` | text stand-in in Devanagari | `above-latin1` | A-T21 |
| `script-tamil` | script | `Tamil` | text stand-in in Tamil | `above-latin1` | A-T21 |
| `script-latin-ext-a` | script | `Latin Extended-A (Ł)` | one letter → `Ł` | `above-latin1` | A-T21 |
| `add-rupee-sign` | script | `With ₹` | append ` ₹` | `above-latin1` | A-T21 |
| `add-emoji` | script | `With an emoji` | append ` 🙂` | `above-latin1` | A-T21 |
| `half-length` | script | `Half length` | keep the first half of the code points | `length` | A-T21 |
| `double-length` | script | `Double length` | repeat the value once | `length` | A-T21 |

The clock sweep returns a `ClockFinding` (3.7) instead of rows: `flips/clock.ts` exports `clockFinding(target: ReplayTarget, capsule: Capsule, zone: string): Promise<ClockFinding>` (A-T19).

**Done when (4.5):** X1 to X12 and CE1 to CE10 pass (CE0 from A-T10), and `npm run causes -- fixtures/capsules/hero.json` prints the table of 4.9 `local.ts`.
- Thursday: `hero.json` is Yuvraj's real export (Y-T08), captured with the `site.ts` stub, so its signature ends in `@ unknown` and the stub replay matches it.
- `hero.sample.json` reproduces only after A-T10, because its signature names `signin.ts:14`.
**Do NOT:** call Bedrock from `analyze`; compare error messages; use `Date.now`; import `@darwaza/api`, `@darwaza/web` or `@btm/darwaza-btm` in `packages/causes` (the app comes in only through the `ReplayTarget` argument).
**If stuck** on a count: print each row's `failed/runs` and compare it with 8.3 row by row. The first row that differs is the bug.

### 4.6 Bedrock wording and the checker (`packages/causes/src/bedrock.ts`, `checker.ts`; A [A-T11a] checker, prompt and `bedrockInputOf`; A [A-T11b] `wordWithBedrock`)

```ts
import type { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
export const BEDROCK_SYSTEM_PROMPT: string;
export function bedrockInputOf(report: CauseReport): BedrockInput;
export interface WordingDeps { client: BedrockRuntimeClient; modelId: string; timeoutMs?: number }
export function wordWithBedrock(report: CauseReport, deps: WordingDeps): Promise<BedrockWording>;
export function checkWording(reply: string | null, input: BedrockInput): { accepted: boolean; rejectedBecause: string | null };
```
- **`BEDROCK_SYSTEM_PROMPT`** (exact text, DECIDED HERE): `You rewrite test results for a product team. Write at most 2 short plain sentences. Use only facts in the JSON you are given. Do not add numbers. Never use the words proven, proof, whenever, guarantee or anonymous. Say "in every replay" instead of "always". No markdown.`
- **`bedrockInputOf`:**
  - `field` = the last segment of `report.field`;
  - `verdict`;
  - `rows` = rows with `runs > 0`, in order, as `{ change: label, failed, runs, note }`;
  - `headline`;
  - `linkDiff`.
- **`wordWithBedrock`:**
  - Sends a `ConverseCommand` with:
    - `modelId: deps.modelId`;
    - `system: [{ text: BEDROCK_SYSTEM_PROMPT }]`;
    - `messages: [{ role: 'user', content: [{ text: JSON.stringify(input) }] }]`;
    - `inferenceConfig: { maxTokens: BEDROCK_MAX_TOKENS, temperature: BEDROCK_TEMPERATURE }`.
  - It aborts with an `AbortController` after `timeoutMs ?? BEDROCK_TIMEOUT_MS`. `reply` = the first `text` block of `output.message.content`.
  - It never throws:
    - timeout → `reply: null`, `accepted: false`, `rejectedBecause: 'timeout after 4000 ms'`;
    - other error → `reply: null`, `rejectedBecause: 'error <err.name>'`.
  - `shown` = `reply` when accepted, else `report.sentence`. `ms` from `performance.now()`.
- **`checkWording`.** Checks run in this order; the first failure wins:
  1. `reply` is null or blank after `trim()` → `'empty reply'`.
  2. More than `WORDING_MAX_CHARS` code points → `'longer than 600 characters'`.
  3. Banned words, whole word, case-insensitive, in this order: `proven`, `prove`, `proves`, `proof`, `whenever`, `guarantee`, `guaranteed`, `guarantees`, `anonymous`, `definitely`, `certainly`, `root cause`, `buggy line` → `word '<w>' is not allowed`.
  4. Every `/\d+/g` match in the reply must appear among the `/\d+/g` matches of `JSON.stringify(input)` → else `number <n> is not in the table`.
  5. Property words, checked in the order they appear in the reply: `capital`, `capitals`, `uppercase`, `lowercase`, `space`, `spaces`, `accent`, `accents`, `length`, `longer`, `shorter`, `domain`, `domains`, `tag`, `digit`, `digits`, `comma`, `commas`, `script`, `hindi`, `devanagari`, `timezone`, `midnight`.
     - Each one found in the reply (whole word, lowercased) must appear as a whole word (itself, or with a trailing `s` added or removed) in the lowercased text of `headline`, `linkDiff`, and every row's `change` and `note`.
     - Else `property word '<w>' is not in the table`.
  6. Otherwise `{ accepted: true, rejectedBecause: null }`.

Test table (`checker.test.ts`). `input` = 8.3 `wording.input`. Checked with Node 24.22.

| # | Reply | Expected |
|---|---|---|
| K1 | 8.3 `wording.reply` | `{ accepted: true, rejectedBecause: null }` |
| K2 | `Sign-in failed in all 64 of 64 replays with a capital letter.` | accepted |
| K3 | `Sign-in failed in 12 replays with a capital letter.` | `number 12 is not in the table` |
| K4 | `This proves that capitals break sign-in.` | `word 'proves' is not allowed` |
| K5 | `Sign-in fails whenever the email has a capital letter.` | `word 'whenever' is not allowed` |
| K6 | `Accents in the email cause the failure.` | `property word 'accents' is not in the table` |
| K7 | `Sign-in failed for 1 in 3 users.` | `number 1 is not in the table` |
| K8 | `''` and `'   '` | `empty reply` |
| K9 | `'x'.repeat(601)` | `longer than 600 characters` |
| K10 | `The Proof is in the replays.` | `word 'proof' is not allowed` |
| K11 | `Uppercase emails fail; lowercase ones work.` | accepted |
| K12 | `Changing the domain or adding digits made no difference.` | accepted |

**Done when (4.6):** K1 to K12 pass, and on Sachin's stack one real call returns an accepted reply, or a rejected one with the template sentence shown.
**Do NOT:** send values, stand-ins or fingerprints to Bedrock (only `BedrockInput`); call any model other than Nova; retry more than once.
**If stuck** with an `AccessDeniedException`: check `BEDROCK_MODEL_ID` against plan §9 item 17. The page still works with the template sentence.

### 4.7 Browser SDK (`@btm/browser`; B) and web helpers (`@btm/web`; B)

```ts
// packages/browser/src/index.ts (B-T03a, B-T03b, B-T04; report() B-T18)
export interface InitOptions {
  endpoint: string;                      // "/api/btm"
  app: string;                           // "darwaza"
  release?: string;                      // default "dev"
  routes?: readonly string[];            // hash route templates for nav steps (WEB_ROUTES paths)
  onCapture?: (capture: Capture) => void;
}
export interface Capture { ref: Ref; status: number; step: RequestStep }
export type SendResult = EpisodeAccepted | { ok: false; code: string; message: string };
export interface BtmClient {
  flag(code: string): void;
  send(ref: Ref): Promise<SendResult>;
  discard(ref: Ref): Promise<Deleted | null>;
  report(): Promise<ReportAccepted | null>;
  steps(): readonly Step[];
  onCapture(listener: (capture: Capture) => void): () => void;
}
export function init(options: InitOptions): BtmClient;
// pure helpers, exported for tests
export function routeTemplateOf(path: string): string;
export function matchNavRoute(hashPath: string, routes: readonly string[]): string;
export function trimEpisode(episode: Episode, maxBytes: number): Episode;
export function flagCodeOf(status: number, bodyText: string): string | null;
```
Rules (B1 to B14, plus B12a):
- **B1** `init` is a page-level singleton: a second call returns the first client (DECIDED HERE).
- **B2 fetch wrapper.** `window.fetch` is wrapped once. For a same-origin URL whose path starts with `/api/` and does **not** start with `options.endpoint + '/'`:
  - add a `traceparent` header made by `formatTraceparent` from a fresh trace id and a fresh span id (new ids per request);
  - record a `RequestStep`.
  
  Every other request passes through untouched.
- **B3** The `RequestStep` is pushed when the response arrives, with `status` 0 if fetch rejected. `t` is the start time; `ms` is the duration; `route` is `routeTemplateOf` of the path; `ref` is the `x-btm-ref` response header when `isTraceId` accepts it, else `null`.
- **B4 Ref trigger.** When `ref` is not null, call the `onCapture` listeners with `{ ref, status, step }`, at most once per `TRIGGER_DEDUPE_MS`.
- **B5 Inputs.**
  - Listen in the capture phase on `document`. `input` events add to `edits`; inputs with `inputType` `insertFromPaste` or `insertFromDrop` also add to `pasted`. A `change` event pushes the `InputStep` and resets both counters for that field.
  - **Secret** if `type="password"`, `autocomplete` is `one-time-code` or starts with `cc-`, or `name` matches `SECRET_FIELD_RE`. Then `fp` is null and `secret` is `'filled'` or `'empty'`.
  - **Kind:** `type="email"` or `autocomplete="email"` → `'email'`; `inputmode="numeric"`/`"decimal"` → `'number-like'` (Darwaza's amount box `dues-amount` has `inputMode="decimal"`); else `'text'`. Darwaza has no `data-btm-*` attributes: never read or expect `data-btm-kind`.
- **B6 Clicks.** On `click` (capture phase), take the closest `button`, `a`, `[role=button]`, `input[type=submit]` or `input[type=checkbox]`, and push a `ClickStep`.
- **B7** `Target` follows 3.3. It never reads `innerText`, `value` (except to fingerprint it in memory), cookies or storage. `label` is the element's `aria-label`, else `(unlabelled)`. Do not read `data-btm-label`: Darwaza has none, and every Darwaza control has an `aria-label` equal to its visible label (for example `Email`, `Sign in`). `testId` is `data-testid`.
- **B8 Nav.** At `init` and on `hashchange`, push a `NavStep`:
  - `route` is `matchNavRoute` of the hash without its leading `#` (or `/` when the hash is empty), against `options.routes`;
  - a segment starting with `:` in a template matches any non-empty segment;
  - no match → `'(unmatched)'`.
- **B9** The ring keeps the newest `EPISODE_MAX_STEPS` steps.
- **B10 `send(ref)`.**
  - **Rate limit:** at most one send per tab per `EPISODE_MIN_INTERVAL_MS`. Otherwise return `{ ok: false, code: 'TOO_SOON', message: 'You can send one report per minute. Try again shortly.' }`.
  - **Build the episode:**
    - `trigger` = the newest `RequestStep` with `ref === ref`, or the newest `ReportStep` in the report flow;
    - `steps` = the ring;
    - then trimmed with `trimEpisode` to `EPISODE_MAX_BYTES`.
  - **POST** to `options.endpoint + '/episodes'` with body `JSON.stringify(episode)`, header `content-type: text/plain;charset=UTF-8`, and `keepalive: true`.
  - **Result:**
    - 201 → the JSON body;
    - another status → `{ ok: false, code, message }` from the error body;
    - network error → `{ ok: false, code: 'NETWORK', message: 'Could not reach the server. Try again.' }`.
- **B11 `discard(ref)`:** `DELETE {endpoint}/tickets/{ref}` → the `Deleted` body, or `null` on any error.
- **B12 `flag(code)`:** ignored unless `FLAG_CODE_RE.test(code)`. It pushes a `FlagStep` only. No network, no `onCapture`. (An episode's trigger can only be a request or a report step, 3.3.)
- **B12a autoFlag (B-T04, in `packages/browser/src/fetch-wrapper.ts`).** Always on; there is no option for it. Darwaza never calls `btm.flag`, so the fetch wrapper flags instead. For a request recorded under B2 whose response status is 400 to 499: return the response to the page at once, and read `response.clone().text()` in the background. Then: push the `RequestStep` (B3). Next, `const code = flagCodeOf(status, text)`; when `code` is not null, push `{ kind: 'flag', t: performance.now(), code }`. Only after that, run B4 (`onCapture`), so the consent preview already holds the flag step (8.2 order: request, then flag). If the clone read fails, push no flag step and still run B3 and B4. Never read a body for other statuses or for `/api/btm/*`. The SDK does not use `setApiObserver` from `@darwaza/web/api`.
  - `flagCodeOf(status, bodyText)` returns `body.code` when `400 <= status <= 499`, the text parses as a JSON object, `code` is a string and `FLAG_CODE_RE.test(code)`; otherwise `null`. Export it from `packages/browser/src/index.ts`.
  - In 8.2 (EF4), the flag step comes from B12a, not from Darwaza calling `btm.flag`.
- **B13 `report()` (B-T18):**
  - The SDK keeps, in memory, the traceId it generated for each request (`RequestStep` has no traceId field).
  - It POSTs `{ traceId }` of the newest request to `{endpoint}/reports` as `application/json`.
  - On 201 it pushes a `ReportStep` and returns the `ReportAccepted` body. On any error it returns `null`.
- **B14** Nothing is sent until `send`, `discard` or `report` is called. There is no `sendBeacon` and no sending on page hide (DECIDED HERE: sending is the user's click only).
- **`trimEpisode`:** drop the oldest steps until the UTF-8 bytes of `JSON.stringify` are `<= maxBytes`. If it is still too large with no steps, return it with `steps: []`.

| Test (`packages/browser/test/*.test.ts`, pure functions only) | Input | Expected |
|---|---|---|
| BR1 | `routeTemplateOf('/api/app/signin')` | `'/api/app/signin'` |
| BR2 | `routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736')` | `'/api/btm/tickets/:param'` |
| BR3 | `routeTemplateOf('/api/app/guests/p_0123456789abcdef/pass')` | `'/api/app/guests/:param/pass'` |
| BR4 | `routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze')` | `'/api/btm/tickets/:param/analyze'` |
| BR5 | `matchNavRoute('/ticket/4bf92f3577b34da6a3ce929d0e0e4736', WEB_ROUTES paths)` | `'/ticket/:id'` |
| BR6 | `matchNavRoute('/nope', WEB_ROUTES paths)` | `'(unmatched)'` |
| BR7 | `trimEpisode` of the 8.2 episode with `maxBytes` 8192 | unchanged (1,380 bytes) |
| BR8 | `trimEpisode` of an episode with 50 steps, max 1500 bytes | the oldest steps are dropped, the newest kept, and the size is `<= 1500` |
| BR9 | `flagCodeOf(404, '{"code":"NO_SUCH_ID","message":"No account with this email"}')` (file `packages/browser/test/flag-code.test.ts`, BR9 to BR13) | `'NO_SUCH_ID'` |
| BR10 | `flagCodeOf(500, '{"message":"Something went wrong"}')` | `null` |
| BR11 | `flagCodeOf(400, 'not json')` | `null` |
| BR12 | `flagCodeOf(404, '{"code":"bad code"}')` | `null` |
| BR13 | `flagCodeOf(200, '{"code":"NO_SUCH_ID"}')` | `null` |

```ts
// apps/web/src/issue-url.ts (B-T12)
export function issueUrl(ticket: Ticket, pageUrl: string, repo?: string): string;
```
- Returns `https://github.com/<repoSlug>/issues/new?title=<title>&body=<body>`, where `<repoSlug>` is the `repo` argument (or `GITHUB_REPO` when it is not given), and title and body are each encoded with `encodeURIComponent`.
- The ticket page passes no `repo`, so the issue form opens on `GITHUB_REPO`, the Darwaza repo `Yuvii2109/darwaza`, where the permalinked code lives (decided Dec 17).
- `title` = `'BTM: ' + ticket.capsule.signature`.
- `body` = the lines below, joined with `\n`:

```text
Captured by Bug Time Machine. Fingerprints and counts only, no personal data.

**Signature:** `<capsule.signature>`
**Where it failed:** <permalink(capsule.site, capsule.gitSha, repo) or "unknown">
**Ticket:** <pageUrl>#/ticket/<id>

**Input fingerprints**
- `<path>`: <describe(fp)>              (one line per capsule.fingerprints entry)

**Steps (oldest first)**
1. <stepText(step)>                     (one line per episode step; "No steps were sent." when episode is null)

**Possible causes:** <analysis.verdictText, or "Not analysed yet.">
- <headline sentence>                   (one line each; omitted when analysis is null)

**Replay on a laptop**
npm run btm -- pull <id>
npm run btm -- replay <id>
```
- If the whole URL is longer than 7,500 characters, drop steps from the oldest, and put `(<n> older steps omitted)` where they were.
- **Never** include a stand-in, a canonical, `dbTape` or `probes` (issues are public and permanent; plan §3.4).

| Test (`apps/web/test/issue-url.test.ts`) | Input | Expected |
|---|---|---|
| U1 | the 8.4 hero ticket, pageUrl `https://d111111abcdef8.cloudfront.net/`, repo `'Yuvii2109/bug-time-machine'` | starts with `https://github.com/Yuvii2109/bug-time-machine/issues/new?title=BTM%3A%20NO_SUCH_ID%20%40%20signIn` |
| U2 | same, repo `'Yuvii2109/bug-time-machine'` | the decoded body contains no `copy.value` and no `canonical` of any stand-in (`Ashok`, `ashok`, `Bhadra`, `bhadra`) |
| U3 | same, repo `'Yuvii2109/bug-time-machine'` | the decoded body contains `email · 24 chars · 3 capitals (at word starts)` and `npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736` |

`apps/web/src/api.ts` exports one typed helper per **BTM** route of section 5, each returning:

```ts
export type ApiResult<T> =
  | { ok: true; status: number; data: T; ref: Ref | null }
  | { ok: false; status: number; error: ApiError | ApiCrash; ref: Ref | null; quota: boolean };
```
- `ref` = the `x-btm-ref` header. `quota` = whether `x-btm-status` is `quota`. `quota` stays in the type for the BTM helpers only. Darwaza's screens never read `x-btm-status`, so no "Demo quota reached" banner shows on them (a Known limit).
- Helper names: `getTicket`, `deleteTicket`, `analyzeTicket`, `getPlayground` (and the private request helper they share). The six Darwaza helpers (`signUp`, `signIn`, `getMe`, `getGuestPass`, `payDues`, `preapproveGuest`) already exist in `@darwaza/web/api` and are used only by Darwaza's own screens. Never re-create them in `apps/web`, and never import them into BTM code. `@darwaza/web/api`'s result type is `{ ok, status, data }` / `{ ok, status, error }`, with no `ref` or `quota`. PLAN-B says which card creates `apps/web/src/api.ts` now that B-T05 is cut.

**Done when (4.7):** BR1 to BR13 and U1 to U3 pass, and in Chrome the hero sign-in shows the consent preview with the 8.2 step list.
**Do NOT:** send anything before the user clicks; read `innerText`; add `traceparent` to other origins or to `/api/btm/*`; use `sendBeacon`.
**If stuck** on Windows paths or line endings in tests: the tests are pure functions with no files; check `.gitattributes`.

### 4.8 CLI (`tools/cli`; B [B-T13], replay B [B-T14], browser B [B-T22a, B-T22b])

Commands (always `npm run btm -- ...`, never `npx btm`):

```text
npm run btm -- pull <ref> [--api <url>]
npm run btm -- replay <ref>
npm run btm -- replay --browser <ref>            (stretch 5)
npm run btm -- help
```

```ts
// tools/cli/src/main.ts
export function main(argv: readonly string[]): Promise<number>;           // returns the exit code; the module's last line calls process.exit
// tools/cli/src/api-url.ts
export function apiUrl(flag: string | undefined, env: Record<string, string | undefined>, envLocalText: string | null): string | null;
// tools/cli/src/pull.ts
export function pull(ref: Ref, api: string, repoRoot: string): Promise<number>;
// tools/cli/src/replay.ts
export function replay(ref: Ref, repoRoot: string): Promise<number>;
// tools/cli/src/browser/run.ts (B-T22b)
export function replayInBrowser(ref: Ref, repoRoot: string): Promise<number>;
```
- **`apiUrl`.** Precedence: `--api`, then `env.BTM_API_URL`, then the `BTM_API_URL=` line of `.env.local`. A trailing `/` is removed. Only `https://…`, `http://127.0.0.1…` or `http://localhost…` is accepted. Otherwise `null`.
- **Before importing the app**, `replay` (and `replayInBrowser`, B-T22b) sets `BTM_REPLAY_ALLOWED=true`, `AWS_ENDPOINT_URL_DYNAMODB=http://127.0.0.1:9`, `AWS_REGION=ap-southeast-2`, `AWS_ACCESS_KEY_ID=replay` and `AWS_SECRET_ACCESS_KEY=replay`. Only then does it load the app with `const { app, btmOptions } = await import('@btm/darwaza-btm');`. That import loads `@darwaza/api/db`, which creates Darwaza's `ddb` with those values, and it attaches BTM's replay middleware to `ddb` (4.9). The target is `{ app, btmOptions }`. No static import in `tools/cli/src` may reach `@btm/darwaza-btm` or `@darwaza/api`. `tools/cli/package.json` lists `"@btm/darwaza-btm": "0.0.0"`, not `@btm/darwaza-api`. `replayInBrowser` (B-T22b) loads it the same way.
- **AGENTS R36 carve-out.** `tools/cli/src/replay.ts`, `tools/cli/src/browser/run.ts` and `services/analyze/src/local.ts` may set the dummy replay values that section 7.4 lists, inside their own process only; they are never real credentials, and a card that sets them there is not a conflict with R36.

Exit codes:

| Code | Meaning |
|---|---|
| 0 | `pull` wrote the file; `replay` reproduced the recorded signature; `--browser` saw the recorded status |
| 1 | not reproduced |
| 2 | usage error: unknown command, ref not matching `TRACE_ID_RE`, no API URL, missing `events/<ref>.json` |
| 3 | HTTP or network error in `pull` |
| 4 | inconclusive (unknown key or unsupported operation) |
| 5 | `--browser` only: Playwright is not installed or failed to start |

Exact output (stdout; errors go to stderr). Hero examples:

```text
$ npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736
Pulled 4bf92f3577b34da6a3ce929d0e0e4736 (POST /api/app/signin, 404 NO_SUCH_ID)
Wrote events/4bf92f3577b34da6a3ce929d0e0e4736.json: 1 DB call, 1 probe, instant 2026-12-17T14:30:00.000Z, TZ :UTC
Replay in plain Node:   npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736
Replay in Lambda (Mac): sam build --build-in-source && sam local invoke AppFn -e events/4bf92f3577b34da6a3ce929d0e0e4736.json --env-vars replay.env.json

$ npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736
Replaying 4bf92f3577b34da6a3ce929d0e0e4736: POST /api/app/signin at 2026-12-17T14:30:00.000Z (TZ :UTC)
Response: 404 {"code":"NO_SUCH_ID","message":"No account with this email"}
Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)
```
- Each assumption prints as `Assumed: <sentence>` just before the last line.
- Error lines (stderr), exact:
  - `pull: <ref> is not a ticket id (32 lowercase hex characters)` (exit 2)
  - `pull: no API URL. Set BTM_API_URL in .env.local or pass --api <url>` (exit 2)
  - `pull: GET <url> returned <status> <code>` (exit 3)
  - `pull: could not reach <url> (<error name>)` (exit 3)
  - `replay: events/<ref>.json not found. Run: npm run btm -- pull <ref>` (exit 2)
- `replay --browser` (B-T22a, B-T22b) writes `.btm/<ref>.spec.ts`. It runs Playwright headed in slow motion against `http://localhost:5173`, with Vite proxying `/api` to a local replay server on `127.0.0.1:8788`. The replay server answers the capsule's route through `runReplay` and every other route with 404 `{"code":"NOT_FOUND","message":"No such route"}` (5.4), because `@btm/cli` cannot import the web mock. The last line is `Browser replay: saw <status> on <METHOD> <route> (recorded <status>).`

| Test (`tools/cli/test/*.test.ts`) | Input | Expected |
|---|---|---|
| CL1 | `apiUrl('https://x.example.com/', {}, null)` | `'https://x.example.com'` |
| CL2 | `apiUrl(undefined, {}, 'TEAM_ACCOUNT_ID=1\nBTM_API_URL=https://abc.execute-api.ap-southeast-2.amazonaws.com\n')` | `'https://abc.execute-api.ap-southeast-2.amazonaws.com'` |
| CL3 | `apiUrl('ftp://x', {}, null)` | `null` |
| CL4 | `main(['pull', 'XYZ'])` | resolves `2` |
| CL5 | `replay('4bf92f3577b34da6a3ce929d0e0e4736', tmpRoot)` where `tmpRoot/events/` holds the 8.5 file, against the real app loaded from `@btm/darwaza-btm` (Darwaza from the `darwaza/` submodule, which must be checked out) | resolves `0` once A-T10 (`site.ts`) is merged; `1` before that, because the stub gives `@ unknown` |
| CL6 | `replay('4bf92f3577b34da6a3ce929d0e0e4736', emptyTmpRoot)` | resolves `2` |

### 4.9 Lambda entry points

#### AppFn: `apps/darwaza-btm/src/handler.ts` (Y [Y-T05a]; package `@btm/darwaza-btm`, `"exports": { ".": "./src/handler.ts" }`)

```ts
export const app: AppHandler;                       // Darwaza's raw router, `app` from '@darwaza/api', re-exported unchanged (never wrapped)
export const btmOptions: WithTimeMachineOptions;    // from ./btm-options.ts (apps/darwaza-btm/src/btm-options.ts)
export const handler: LambdaHandler;                // withTimeMachine(app, btmOptions)
```
- Module body, in order: `import { app } from '@darwaza/api';`, `import { ddb } from '@darwaza/api/db';`, `import { instrumentDynamo, withTimeMachine } from '@btm/node';`, `import type { LambdaHandler } from '@btm/shared';`, `import { btmOptions } from './btm-options.ts';`. Then `instrumentDynamo(ddb, btmOptions.tables);`, then `export const handler: LambdaHandler = withTimeMachine(app, btmOptions);` and `export { app, btmOptions };`.
- Darwaza's `HttpApiEvent`/`HttpResult` types match 3.1 structurally: pass `app` with no cast.
- Everything that replays the app (AnalyzeFn, `services/analyze/src/local.ts`, `tools/cli`) imports `{ app, btmOptions }` from `@btm/darwaza-btm`.
- Before Y-T05a merges, Y-T02 points AppFn at Darwaza's own `handler` from `@darwaza/api/lambda` (file `darwaza/apps/darwaza-api/src/lambda.ts`). Y-T05a switches it to this file.

| Route key | Function (unique name) | File | Task |
|---|---|---|---|
| `POST /api/app/signup` | `signUp` | `darwaza/apps/darwaza-api/src/auth/signup.ts` | built (Darwaza, read-only) |
| `POST /api/app/signin` | `signIn` | `darwaza/apps/darwaza-api/src/auth/signin.ts` | built (Darwaza, read-only) |
| `GET /api/app/me` | `getMe` | `darwaza/apps/darwaza-api/src/me.ts` | built (Darwaza, read-only) |
| `GET /api/app/guests/{id}/pass` | `getGuestPass` | `darwaza/apps/darwaza-api/src/guests/pass.ts` | built (Darwaza, read-only) |
| `POST /api/app/dues/pay` | `payDues` | `darwaza/apps/darwaza-api/src/dues/pay.ts` | built (Darwaza, read-only) |
| `POST /api/app/guests/preapprove` | `preapproveGuest` | `darwaza/apps/darwaza-api/src/guests/preapprove.ts` | built (Darwaza, read-only) |
| anything else | throws `new AppError('NOT_FOUND', 404)` | `darwaza/apps/darwaza-api/src/router.ts` | built (Darwaza, read-only) |

All seven rows already exist in Darwaza as built (commit `619c1d8`, tag `pre-event-2026-12-16`). No BTM card creates or edits them. Code sites and permalinks still use the path without `darwaza/` (`apps/darwaza-api/src/...`). Bug lines: signin.ts 14 (key on line 10), signup.ts 17, me.ts 23, pass.ts 24, pay.ts 17, preapprove.ts 21.

Each route function is `(event: HttpApiEvent) => Promise<HttpResult>` and may throw `AppError`. Request and response bodies are in 5.3.

`btmOptions` (DECIDED HERE; Y-T05a, later tasks change only the fields named):

| Field | Value |
|---|---|
| `app` | `'darwaza'` |
| `captureCodes` | `['NO_SUCH_ID']`; Y-T12 adds `'DISPOSABLE_EMAIL'` |
| `allowHeaders` | `['x-darwaza-user']` |
| `tables` | `{ AppTable: process.env.APP_TABLE ?? 'AppTable' }` (the fallback lets the CLI and tests run with no env) |
| `probes` | `[{ table: 'AppTable', keyAttribute: 'pk', attributes: ['pk', 'sk', 'userId'] }]` |
| `valueKinds` | `{ email: 'email', name: 'text', guestName: 'text', phone: 'text', amount: 'amount', amountPaise: 'amount', flat: 'id', head: 'id', when: 'id', validOn: 'id', type: 'id', slot: 'id', importedFrom: 'id' }` (`flat` is generated by `flatOf`, not personal) |
| `valueLists` | `[]`; Y-T12 adds `{ name: 'disposable-domains', field: 'email', part: 'domain', has: isDisposableDomain }`, with `import { isDisposableDomain } from '@darwaza/api/disposable';` in `apps/darwaza-btm/src/btm-options.ts`. That is the exact predicate Darwaza's `signUp` uses. BTM never adds `disposable-email-domains` as its own dependency |
| `labels` | routes: signup `'sign-up'`, signin `'sign-in'`, me `'home'`, guest pass `'guest pass'`, dues pay `'pay dues'`, preapprove `'pre-approve guest'`; storedBy: `{ 'ACCT#': 'sign-up', 'USER#': 'sign-up', 'PASS#': 'pre-approve guest' }` |
| `keepRecent` | `[]`; Y-T13 sets `['POST /api/app/dues/pay', 'POST /api/app/guests/preapprove']` |
| `expectations` | `{}`; A-T16a and A-T18 (shrunk to BTM-only work) add entries from `apps/darwaza-btm/src/expectations.ts` (ids `stored-amount-equals-screen` and `valid-on-matches-society-date`). They do not touch `darwaza/` |

Darwaza helpers: built, read-only, in `darwaza/apps/darwaza-api/src/`. BTM creates no `http.ts`, `ids.ts` or `db.ts` for Darwaza. As built:
- `@darwaza/api/db`: `ddb` (`new DynamoDBClient({})`); `doc` (`DynamoDBDocument.from(ddb)`, type `DynamoDBDocument`, NOT instrumented by Darwaza); `tableName(logical: 'AppTable'): string` (returns `process.env.APP_TABLE ?? 'AppTable'`, read at call time, not from `btmOptions`). There is no `baseClient` export.
- `@darwaza/api/ids`: `randomHex`, `newUserId` (`'u_' + randomHex(8)`), `newPassId` (`'p_'`), `newPayId` (`'pay_'`), `flatOf` (`flatOf('u_7c1e4a9b2d5f8036') === 'D-374'`).
- `@darwaza/api` (root) also exports `json(statusCode, body, headers?)`, `readJsonBody(event)` (Darwaza's own, 2048 bytes), `requireUser(event)` (`NO_SESSION` 401), `appErrorResult(err, headers?)`, `crashResult(headers?)`, `AppError`, `isAppError`. BTM code does NOT use these. It uses `jsonResult`, `appErrorResult`, `crashResult(ref, headers?)`, `readJsonBody(event, maxBytes)`, `AppError` and `isAppError` from `@btm/shared`. Darwaza's `crashResult` takes headers as its first argument; BTM's takes `ref`.

**The hero bug (`signIn`, as built in `darwaza/apps/darwaza-api/src/auth/signin.ts`; reference only, nobody writes it).** Exact behaviour:
1. Read the body with `readJsonBody`. `email` must be a string that matches `EMAIL_RE` after NFC normalisation and trimming, else `BAD_EMAIL` (400).
2. `GetItem` on `AppTable` with `Key: { pk: 'ACCT#' + email, sk: 'ACCOUNT' }`. The email is used **exactly as typed**. That is the bug: do not normalise it. The key is built on line 10: `const key = { pk: 'ACCT#' + email, sk: 'ACCOUNT' };`.
3. No item → throw an `AppError` with code `NO_SUCH_ID` and status 404. That throw is on **line 14** of `signin.ts`, so real signatures match 8.1. The line cannot move: Darwaza is pinned at commit `619c1d8` (tag `pre-event-2026-12-16`), and `demo/fixed` changes only line 10 (+1/-1).
4. Item found → `200 { userId, name, flat }`. Read only these three attributes, and never call a method on `name` or `flat`: a probe-seeded replay row holds only `pk`, `sk` and `userId`.

**`signUp` (as built in `darwaza/apps/darwaza-api/src/auth/signup.ts`; reference only):**
1. `email` as in `signIn`. `name` is a string of 1 to 60 code points after `trim()`, else `BAD_NAME`.
2. (already in Darwaza, line 17 of signup.ts; Y-T12 only adds `'DISPOSABLE_EMAIL'` to `captureCodes` and the `valueLists` rule in `apps/darwaza-btm/src/btm-options.ts`) The domain is the part after the last `@` of `email.trim().toLowerCase()`. If the disposable list contains that domain, throw `DISPOSABLE_EMAIL` (400). This is bug #6, the package's documented usage on stale data.
3. The canonical email is `email.trim().toLowerCase()` (no NFC: this is the line the bug catalogue quotes).
4. `PutItem` the account item of 6.2 with `ConditionExpression: 'attribute_not_exists(pk)'`. A `ConditionalCheckFailedException` → `ALREADY_REGISTERED` (409).
5. `PutItem` the profile item of 6.2 with `vehicles: []`.
6. Return `201 { userId, name, flat }`.

Only on the **Darwaza** branch `demo/fixed` (repo `Yuvii2109/darwaza`, tag `demo-fixed-2026-12-17`, never merged). Yuvraj (human) creates it by hand on Thu at about 21:15. Line 10 of `apps/darwaza-api/src/auth/signin.ts` is `const key = { pk: 'ACCT#' + email.trim().toLowerCase(), sk: 'ACCOUNT' };`, and nothing else changes. A-T14b clones that branch. On it, Darwaza's own tests DZ8 and DZ10b fail by design. No AI creates or edits this branch, and no BTM branch carries the change.

#### ControlFn: `services/control/src/control.ts` (Y [Y-T10a], btm-live only, no route; workspace `services/control`, package `@btm/control`)

```ts
export function handler(event: { email: string }): Promise<{ statusCode: 404; body: string }>;
```
- ControlFn imports nothing from `@darwaza/api`; its fixed body text below already matches Darwaza's message.
- Behaves like a stock app, on purpose: one `console.error` call with the text `Sign-in failed: no account for` and the email from the event, then it returns `404` with body `{"code":"NO_SUCH_ID","message":"No account with this email"}`. It never throws.
- Yuvraj invokes it once (Mac):

```sh
aws lambda invoke --profile btm --function-name "$CONTROL_FN" --cli-binary-format raw-in-base64-out --payload '{"email":"control.user@example.com"}' /tmp/control-out.json
```
(`$CONTROL_FN` is the `ControlFnName` stack output of section 7.)

#### BtmApiFn: `services/btm-api/src/` (B [B-T06b]; `listPins` B [B-T21a]; reports route Y [Y-T13])

```ts
// handler.ts
export const handler: LambdaHandler;                                   // safeHandler('BtmApiFn', route by event.routeKey)
// routes/episodes.ts
export function isEpisode(value: unknown): value is Episode;
// store.ts
export function queryTrace(traceId: TraceId): Promise<Item[]>;
export function putEpisode(traceId: TraceId, episode: Episode, expiresAt: number, nowEpochMs: number): Promise<void>;
export function deleteTrace(traceId: TraceId): Promise<number>;
export function isPinned(traceId: TraceId): Promise<boolean>;
export function listPins(): Promise<PlaygroundCard[]>;
```
- **`isEpisode`** is `true` only when:
  - `v === 1`;
  - `app` and `release` are non-empty strings;
  - `tabId` matches `/^[0-9a-f]{16}$/`;
  - `isTraceId(traceId)`;
  - `trigger.kind` is `request` or `report`;
  - `steps` is an array of at most `EPISODE_MAX_STEPS`, where each step has a known `kind` and exactly the fields of 3.3 with the right types;
  - `env.lang` and `env.tz` are strings, and `env.viewport.w` and `.h` are numbers.

  Unknown extra keys make it `false`.
- Route behaviour is in 5.3. Every route reads items with `queryTrace` and `ticketFromItems`.

#### AnalyzeFn: `services/analyze/src/` (A [A-T06] shell → A [A-T09a] route and store → A [A-T09b] wiring → A [A-T11b] wording → A [A-T19] zone)

```ts
// handler.ts
export const handler: LambdaHandler;                                   // safeHandler('AnalyzeFn', ...)
// store.ts (A-T09a)
export function loadTraceItems(traceId: TraceId): Promise<Item[]>;
export function putAnalysis(report: CauseReport, expiresAt: number, nowEpochMs: number): Promise<void>;
export function traceQueryInput(tableName: string, traceId: TraceId, startKey?: Record<string, unknown>): QueryCommandInput;
export function analysisItemOf(report: CauseReport, expiresAt: number, nowEpochMs: number): Item;
// route.ts (A-T09a): the route with its side effects passed in, testable without AWS
export interface AnalyzeDeps {
  loadTraceItems: (traceId: TraceId) => Promise<Item[]>;
  putAnalysis: (report: CauseReport, expiresAt: number, nowEpochMs: number) => Promise<void>;
  takeDailySlot: (kind: 'analyses', nowEpochMs: number) => Promise<boolean>;
  runAnalysis: (capsule: Capsule) => Promise<CauseReport>;
  word: ((report: CauseReport) => Promise<BedrockWording>) | null;   // null until A-T11b
  nowEpochMs: () => number;
}
export function createAnalyzeHandler(deps: AnalyzeDeps): AppHandler;
// format.ts (A-T06): pure helpers of `npm run causes`
export function formatCausesTable(report: CauseReport): string[];
export function parseCausesArgs(argv: readonly string[]): { file: string; json: boolean } | null;
```
- **Files** (A owns all of them): `handler.ts` (A-T06 replaces Y-T02's placeholder; A-T09b wires the real dependencies; A-T11b adds `word`), `store.ts` (A-T09a), `local.ts` (A-T06), `route.ts` (A-T09a), `format.ts` (A-T06). `QueryCommandInput` is the type from `@aws-sdk/lib-dynamodb`.
- **The handler, in order** (`createAnalyzeHandler`; the current time is read once):
  1. A route key other than `POST /api/btm/tickets/{id}/analyze` → `NOT_FOUND`. The path parameter `id` must pass `isTraceId`, else `BAD_ID`.
  2. Load the trace items and build the ticket with `ticketFromItems`, passing the current time in seconds; no ticket → `NO_SUCH_TICKET`.
  3. The ticket already has an analysis → 200 with it and `x-btm-cache: hit`. Nothing else is called.
  4. `takeDailySlot` for `analyses` returns false → `DEMO_QUOTA`.
  5. Run `analyze` on the ticket's capsule, with the target `{ app, btmOptions }` from `import { app, btmOptions } from '@btm/darwaza-btm';` (this import also attaches BTM's replay middleware to Darwaza's `ddb`; never take `app` straight from `@darwaza/api`, or replays reach the network; `services/analyze/package.json` depends on `"@btm/darwaza-btm": "0.0.0"`, not `@btm/darwaza-api`), `analyzerSha` from the `GIT_SHA` environment variable (or `'unknown'`), `nowIso` from the wall clock, and `zone` from `SOCIETY_TZ` (A-T19).
  6. (A-T11b) When the verdict is `reproduced` and `word` is set, add the `wordWithBedrock` result as the report's `wording` (model id from `BEDROCK_MODEL_ID`).
  7. `putAnalysis` with the report, the capsule's `expiresAt` and the current time, then 200 with `x-btm-cache: miss`. The 200 body is the report as JSON, with the headers `jsonResult` gives plus `x-btm-cache`. The request body is ignored.
- **`local.ts`** (`npm run causes -- <capsule.json>`):
  - It sets the same env vars as the CLI `replay`, then loads `const { app, btmOptions } = await import('@btm/darwaza-btm');` (a dynamic import after the env vars are set, as in the CLI), and runs `analyze` with `analyzerSha` = the capsule's own `gitSha`.
  - It prints one header line, then one line per row: the label padded to 40 characters, then `failed/runs` (or `n/a`) padded to 5, two spaces, the note. Then the headline lines, then `<totalReplays> replays in <ms> ms`. Exit 0, or 2 on a bad argument.
  - With a second argument `--json` (`npm run causes -- <capsule.json> --json`), it prints only `JSON.stringify(report, null, 2)` and a newline. A-T07 uses this to regenerate `fixtures/reports/hero.json` (DECIDED HERE).
  - Lines are never trimmed: a row with an empty note ends in 4 spaces (`8/8` padded to 5, then the two separating spaces). The hero has 22 lines: 1 header, 16 rows, 4 headline lines, 1 total.
  - First lines for the hero sample (the second line is exactly 47 characters and ends in 4 spaces after `8/8`):

```text
Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14
As reported (3 capitals)                8/8    
All lowercase                           0/8    fixes it
```

---

## 5. HTTP API

### 5.0 Rules for every route

1. There is one API Gateway **HTTP API** (payload format 2.0) with exactly the 12 route keys of 5.2. There is no `$default` route, no authorizer and no CORS configuration.
2. **Where the browser sends requests.** The web app always calls relative paths (`/api/...`), never a full URL.
   - Dev stacks (`btm-yuvraj`, `btm-a`, `btm-b`): the Vite dev server proxies `/api` to `BTM_API_URL` (2.6), the stack's `ApiUrl` output, for example `https://abc123defg.execute-api.ap-southeast-2.amazonaws.com`.
   - `btm-live` and `btm-fixed` (`WithCdn=true`): `https://<id>.cloudfront.net`. The CloudFront behaviour `/api/*` points at the API origin, with the managed cache policy `CachingDisabled`, the managed origin request policy `AllViewerExceptHostHeader`, and allowed methods `GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE` (B-T11a). Browser and API share one origin, so there is no CORS.
3. Every response from our code has `content-type: application/json; charset=utf-8` and a JSON body (`jsonResult`, 4.1).
4. **Error bodies.**
   - Every 4xx from our code is an `ApiError`: `{ "code": <ErrorCode>, "message": ERROR_MESSAGES[code] }`.
   - Every 500 from our code is an `ApiCrash`: `{ "message": "Something went wrong" }`, plus `"ref"` only when a capsule was stored.
   - API Gateway's own bodies have no `code`: 429 `{"message":"Too Many Requests"}` (throttled), 404 `{"message":"Not Found"}` (unknown path), 500 `{"message":"Internal Server Error"}`, 503 `{"message":"Service Unavailable"}`. For `/api/app/*` calls, Darwaza's `@darwaza/web/api` maps them (read-only file `darwaza/apps/darwaza-web/src/api.ts`): 429 with no `code` becomes `RATE_LIMITED`, any other body with no `code` becomes `HTTP_<status>`. BTM's `apps/web/src/api.ts` maps them only for its own `/api/btm/*` calls, to the client-only codes of 5.4.
5. **Request headers that our code reads:**
   - `traceparent`: AppFn only, through `withTimeMachine`. The SDK adds it to `/api/app/*` only (rule B2, 4.7).
   - `x-darwaza-user`: AppFn routes that need a session (5.3.3 to 5.3.6). Its value is the userId from `sessionStorage['darwaza.userId']`.
   - `content-type`: kept in the capsule, never checked.
   - Nothing else. No cookies are set or read anywhere.
6. **Response headers that our code sets:**
   - `x-btm-ref`: AppFn, when a capsule was stored.
   - `x-btm-status`: AppFn, `quota` or `not-stored`, when a capture was wanted but not stored.
   - `x-btm-cache`: analyze route only, `hit` or `miss`.
7. **Body caps.** Checked in Lambda on the UTF-8 bytes of the decoded body, before parsing (`readJsonBody`, 4.1). Over the cap → 413 `TOO_LARGE`.

   | Routes | Cap (bytes) |
   |---|---|
   | the four `POST /api/app/*` routes | 2,048 |
   | `POST /api/btm/episodes` | 8,192 (`EPISODE_MAX_BYTES`) |
   | `POST /api/btm/reports` | 256 |
   | every GET and DELETE route, and analyze | the body is ignored |

   For the six `/api/app/*` routes, rules 3, 4 and 7 are kept by Darwaza's own helpers `json` and `readJsonBody` in `darwaza/apps/darwaza-api/src/http.ts`. They use `BODY_MAX_BYTES` = 2,048 from `@darwaza/api/constants`, the same `TOO_LARGE` 413 and `BAD_JSON` 400 codes, and the same `content-type: application/json; charset=utf-8`. BTM's `jsonResult` and `readJsonBody` (4.1) are used only by BtmApiFn and AnalyzeFn. Do not edit Darwaza's helpers, and do not make Darwaza import BTM's.

8. **Path parameter `{id}`.** Ticket routes need `isTraceId(id)`; the guest pass route needs `PASS_ID_RE`. Otherwise → 400 `BAD_ID`.
9. **Routes not built yet.** Y-T02 declares all 12 route keys on Thursday morning. The six `/api/app/*` routes (AppFn) answer from the first deploy, because AppFn runs pre-built Darwaza code. From Y-T02 it runs Darwaza's plain `handler` from `@darwaza/api/lambda`: responses carry no `x-btm-*` header and 500 bodies have no `ref`. From Y-T05a it runs `apps/darwaza-btm/src/handler.ts`. Only BtmApiFn and AnalyzeFn routes answer 404 `NOT_FOUND` until their handler merges.
10. **Function settings** (Y-T02): arm64, `nodejs24.x`, 512 MB each. Timeouts: AppFn 10 s, BtmApiFn 10 s, AnalyzeFn 8 s, ControlFn 10 s.

### 5.1 `WEB_ROUTES` (`apps/web/src/routes.ts`, B [B-T02])

Hash routes only (`https://<host>/#/signin`). The SDK records each path as its template (rule B8, 4.7).

```ts
export interface WebRoute { path: string; screen: string; task: string }
export const WEB_ROUTES: readonly WebRoute[] = [
  { path: '/',                 screen: 'Landing',          task: 'B-T05' },
  { path: '/signup',           screen: 'SignUp',           task: 'B-T05' },
  { path: '/signin',           screen: 'SignIn',           task: 'B-T05' },
  { path: '/home',             screen: 'Home',             task: 'B-T05' },
  { path: '/dues',             screen: 'PayDues',          task: 'B-T19' },
  { path: '/guests/new',       screen: 'PreapproveGuest',  task: 'B-T20' },
  { path: '/guests/:id/pass',  screen: 'GuestPass',        task: 'B-T20' },
  { path: '/ticket/:id',       screen: 'TicketPage',       task: 'B-T08' },
  { path: '/playground',       screen: 'Playground',       task: 'B-T21b' },
] as const;
export const WEB_ROUTE_PATHS: readonly string[];   // [...DARWAZA_ROUTE_PATHS, '/ticket/:id', '/playground'], DARWAZA_ROUTE_PATHS imported from '@darwaza/web/routes'; passed to init({ routes })
```

The first seven entries are exactly Darwaza's `DARWAZA_ROUTES` from `@darwaza/web/routes` (same path, screen and order; checked against `darwaza/apps/darwaza-web/src/routes.ts`). Those seven screens are pre-built in `@darwaza/web` and rendered by `<App/>` from `@darwaza/web/app`. No BTM card builds them. Their `task` values (`B-T05`, `B-T19`, `B-T20`) are only labels, and no WR test reads `task`. `WEB_ROUTE_PATHS` is built from Darwaza's `DARWAZA_ROUTE_PATHS` plus the two BTM paths, so it never drifts from Darwaza; WR1 still expects the same nine paths in the same order. BTM's Shell uses `matchWebRoute` only to send `/ticket/:id` to TicketPage and `/playground` to Playground. Every other hash renders `<App landingExtra={...} signedInExtra={...} />`.

| Path | Shows | Calls (5.3) |
|---|---|---|
| `/` | Darwaza landing (pre-built): "Sign in", "Sign up". BTM adds the "Playground" link (Sat) through `landingExtra`, which Darwaza renders at the bottom of the landing screen. | none |
| `/signup` | email and name form | 5.3.1 |
| `/signin` | email form (no password: the demo is passwordless) | 5.3.2 |
| `/home` | Darwaza Home (pre-built). From Thursday it calls `GET /api/app/me` every time it opens, so there is no Thu/Fri versus Sat difference. It shows `Welcome, <first word of the name>`, `Flat <flat>`, the vehicles (or `No vehicles on record.`), the links "Pay dues" and "Pre-approve a guest", and a "Sign out" button. An error (for example the bug #4 500) shows `Something went wrong.` in a `role="alert"` paragraph. | 5.3.3 |
| `/dues` | head select and amount box (formats as you type with `Intl.NumberFormat('en-IN')`) | 5.3.5 |
| `/guests/new` | guest name, phone, "today" or "tomorrow" | 5.3.6 |
| `/guests/:id/pass` | the pass and a "Show QR" button | 5.3.4 |
| `/ticket/:id` | the ticket page | 5.3.8, 5.3.9, 5.3.10 |
| `/playground` | one card per pinned bug, and always the "Sign in as an imported resident (demo)" button below the intro, even with no cards (bug #4 starts there) | 5.3.11 |

**Element markers (DECIDED HERE).** The SDK reads only `data-testid`, `aria-label` and `name` (3.3).
1. `data-testid` is `<screen>-<field>`.
2. `aria-label` is the visible label or text: fixed text, never user data. Darwaza's controls already carry it. Every BTM control in the table below (`landing-playground`, `app-report`, `consent-send`, `consent-delete`, `ticket-analyze`, `ticket-delete`, `ticket-issue`, `playground-imported`) must carry an `aria-label` with exactly the text in the table.
3. `name` is the JSON body field the input fills.

No element anywhere has `data-btm-label` or `data-btm-kind`, and nobody adds them. B-T22a and B-T22b (Playwright) and the 8.2 fixture depend on these exact values.

| Screen | Element | `data-testid` | `aria-label` | `name` |
|---|---|---|---|---|
| Landing | link to `/signin` | `landing-signin` | `Sign in` | — |
| Landing | link to `/signup` | `landing-signup` | `Sign up` | — |
| Landing | link to `/playground` | `landing-playground` | `Playground` | — |
| SignUp | `<input type="email" autocomplete="email">` | `signup-email` | `Email` | `email` |
| SignUp | `<input autocomplete="name">` | `signup-name` | `Name` | `name` |
| SignUp | submit button | `signup-submit` | `Sign up` | — |
| SignIn | `<input type="email" autocomplete="email">` | `signin-email` | `Email` | `email` |
| SignIn | submit button | `signin-submit` | `Sign in` | — |
| Home | link to `/dues` | `home-dues` | `Pay dues` | — |
| Home | link to `/guests/new` | `home-guest` | `Pre-approve a guest` | — |
| any Darwaza screen after sign-in | "Report a problem" button (Sat, B-T18) | `app-report` | `Report a problem` | — |
| PayDues | `<select>` of `maintenance`, `corpus` | `dues-head` | `What for` | `head` |
| PayDues | `<input type="text" inputmode="decimal">` | `dues-amount` | `Amount` | `amount` |
| PayDues | submit button | `dues-submit` | `Pay` | — |
| PreapproveGuest | `<input>` | `guest-name` | `Guest name` | `guestName` |
| PreapproveGuest | `<input type="tel">` | `guest-phone` | `Phone` | `phone` |
| PreapproveGuest | `<select>` of `today`, `tomorrow` | `guest-when` | `When` | `when` |
| PreapproveGuest | submit button | `guest-submit` | `Pre-approve` | — |
| GuestPass | button | `pass-show` | `Show QR` | — |
| ConsentPreview | send button | `consent-send` | `Send to developers` | — |
| ConsentPreview | delete button | `consent-delete` | `Delete` | — |
| TicketPage | button | `ticket-analyze` | `Find causes` | — |
| TicketPage | button | `ticket-delete` | `Delete now` | — |
| TicketPage | link from `issueUrl()` | `ticket-issue` | `File GitHub issue` | — |
| Playground | button below the intro, always shown (even with no cards; never only inside card 4), that calls `setUserId(DEMO_IMPORTED_USER_ID)` and then sets `window.location.hash = '#/home'`. Import `setUserId` from `@darwaza/web/session` and `DEMO_IMPORTED_USER_ID` from `@btm/shared` (value `u_00000000000000a4`, the same as Darwaza's). Never write `sessionStorage` directly | `playground-imported` | `Sign in as an imported resident (demo)` | — |

Each Darwaza value in the `aria-label` column was checked against its screen's `aria-label`. The PayDues amount input is `type="text"` with `inputmode="decimal"`; the SDK's kind rule (3.3: `inputmode="numeric"`/`"decimal"` gives `number-like`) already treats it as number-like.

These rows are rendered by Darwaza (`darwaza/apps/darwaza-web/src/screens/*.tsx`, read-only) and already match the table: Landing `landing-signin` and `landing-signup`, SignUp, SignIn, Home, PayDues, PreapproveGuest and GuestPass. BTM renders the rest. `landing-playground` is an `<a href="#/playground">` passed to `<App landingExtra={...}>`. `app-report` is a `<button>` passed to `<App signedInExtra={...}>`, which Darwaza shows at the bottom of Home, PayDues, PreapproveGuest and GuestPass, and only when signed in. The ConsentPreview, TicketPage and Playground rows are on BTM pages.

Darwaza also renders these markers. Nobody adds, renames or removes markers in `darwaza/`.
- Controls with `data-testid` and `aria-label` equal to their visible text: `app-brand` ("Darwaza", the header link), `home-signout` ("Sign out"), `home-signin` ("Sign in", on a signed-out view), `back-home` ("Back to home"), `notfound-start` ("Go to the start").
- Non-control markers with `data-testid` only: `form-error` (the `role="alert"` error paragraph), `dues-paid` (receipt text `Payment saved: ₹<amount>`), `pass-valid-on`, `pass-token`.

The SDK records clicks on these controls with these labels. Playwright cards may use these ids.

### 5.2 Route list and throttles (plan §13.3)

Rates are requests per second (`ThrottlingRateLimit`); bursts are `ThrottlingBurstLimit`. They are set per route key in the HTTP API's route settings and chosen by the SAM parameter `Mode` (section 7). AWS treats them as targets, not hard ceilings.
- Judging burst 2 on every route: DECIDED HERE (the plan gives only judging rates).
- `paused` sets 0 / 0 on every route: kill switch, plan §13.3 item 7.

| # | Route key | Function | Owner [task] | `event` rate / burst | `judging` rate / burst | `paused` |
|---|---|---|---|---|---|---|
| 1 | `POST /api/app/signup` | AppFn | Darwaza (pre-built, read-only) | 0.5 / 3 | 0.2 / 2 | 0 / 0 |
| 2 | `POST /api/app/signin` | AppFn | Darwaza (pre-built, read-only) | 1 / 5 | 0.4 / 2 | 0 / 0 |
| 3 | `GET /api/app/me` | AppFn | Darwaza (pre-built, read-only) | 0.25 / 2 | 0.1 / 2 | 0 / 0 |
| 4 | `GET /api/app/guests/{id}/pass` | AppFn | Darwaza (pre-built, read-only) | 0.25 / 2 | 0.1 / 2 | 0 / 0 |
| 5 | `POST /api/app/dues/pay` | AppFn | Darwaza (pre-built, read-only) | 0.25 / 2 | 0.05 / 2 | 0 / 0 |
| 6 | `POST /api/app/guests/preapprove` | AppFn | Darwaza (pre-built, read-only) | 0.25 / 2 | 0.05 / 2 | 0 / 0 |
| 7 | `POST /api/btm/episodes` | BtmApiFn | B [B-T06b] | 1 / 5 | 0.3 / 2 | 0 / 0 |
| 8 | `GET /api/btm/tickets/{id}` | BtmApiFn | B [B-T06b] | 1 / 5 | 0.4 / 2 | 0 / 0 |
| 9 | `DELETE /api/btm/tickets/{id}` | BtmApiFn | B [B-T06b] | 0.25 / 2 | 0.1 / 2 | 0 / 0 |
| 10 | `POST /api/btm/tickets/{id}/analyze` | AnalyzeFn | A [A-T09a] | 0.5 / 2 | 0.1 / 2 | 0 / 0 |
| 11 | `GET /api/btm/playground` | BtmApiFn | B [B-T21a] | 0.25 / 2 | 0.1 / 2 | 0 / 0 |
| 12 | `POST /api/btm/reports` | BtmApiFn | Y [Y-T13] | 0.25 / 2 | 0.1 / 2 | 0 / 0 |
| | **Total rate** | | | **5.75** | **2.0** | 0 |

Rows 1 to 6 are Darwaza's routes. Do not change their route keys, functions or throttle values. The route keys match Darwaza's `ROUTE_KEYS` in `@darwaza/api/constants`.

### 5.3 Routes

Every route below lists its request, every status it can return, the body for each status, and its database operations (6.2). Routes 5.3.1 to 5.3.6 are Darwaza's: live from the first deploy, and nobody edits them. Their request, status and body tables match Darwaza's source. In examples, the ids are the 8.1 hero ids, and `<ref>` is `4bf92f3577b34da6a3ce929d0e0e4736`.

#### 5.3.1 `POST /api/app/signup`: AppFn `signUp` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/auth/signup.ts`; bug #6 at line 17. Y [Y-T12] adds only the BTM side: `DISPOSABLE_EMAIL` in `captureCodes` and the `disposable-domains` value list)

Request headers: `content-type: application/json`, `traceparent`. Body: `{"email":"kiran.rao@example.com","name":"Kiran Rao"}`. Other keys are ignored.

Checks in order:
1. `BAD_JSON` / `TOO_LARGE`.
2. `BAD_EMAIL`.
3. `BAD_NAME` (a string of 1 to 60 code points after `trim()`).
4. `DISPOSABLE_EMAIL` (live from the first deploy; Darwaza checks the domain of `email.trim().toLowerCase()` with `isDisposableDomain`).
5. Write.

| Status | When | Body | Extra headers |
|---|---|---|---|
| 201 | account created | `{"userId":"u_2b8d4f6a1c3e5079","name":"Kiran Rao","flat":"D-449"}` | — |
| 400 | `BAD_JSON`, `BAD_EMAIL`, `BAD_NAME` | `ApiError` | — |
| 400 | `DISPOSABLE_EMAIL` (a capture code once Y-T12 adds it to `btmOptions.captureCodes`, Sat; before that the 400 carries no `x-btm-*` header) | `{"code":"DISPOSABLE_EMAIL","message":"Disposable email addresses are not allowed"}` | `x-btm-ref` or `x-btm-status` |
| 409 | `ALREADY_REGISTERED` (the ACCT item exists) | `ApiError` | — |
| 413 | `TOO_LARGE` | `ApiError` | — |
| 500 | crash | `ApiCrash` | `x-btm-ref` or `x-btm-status` |

Writes:
- `PutItem` AT1 (ACCT, condition `attribute_not_exists(pk)`);
- `PutItem` AT2 (PROFILE, `vehicles: []`).

Both have `expiresAt` = `floor(timeEpoch/1000) + ACCOUNT_TTL_SECONDS`. On 201 the web stores `userId` in `sessionStorage['darwaza.userId']` and opens `/home`.

#### 5.3.2 `POST /api/app/signin`: AppFn `signIn` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/auth/signin.ts`; HERO BUG #1, key on line 10, throw on line 14; Y [Y-T05a] wires it through `apps/darwaza-btm/src/handler.ts`)

Request: as 5.3.1. Body `{"email":"Tanvi.Rathod@Outlook.com"}` (the plan's fictional persona).

| Status | When | Body | Extra headers |
|---|---|---|---|
| 200 | the ACCT item for the email **exactly as typed** exists (for example the user typed `tanvi.rathod@outlook.com`) | `{"userId":"u_7c1e4a9b2d5f8036","name":"Tanvi Rathod","flat":"D-374"}` | — |
| 400 | `BAD_JSON`, `BAD_EMAIL` | `ApiError` | — |
| 404 | `NO_SUCH_ID`: no item (the hero bug; a capture code) | `{"code":"NO_SUCH_ID","message":"No account with this email"}` | stored: `x-btm-ref: <ref>`; daily cap: `x-btm-status: quota`; too large or write failed: `x-btm-status: not-stored` |
| 413 | `TOO_LARGE` | `ApiError` | — |
| 500 | crash | `ApiCrash` | `x-btm-ref` or `x-btm-status` |

Reads: `GetItem` AT1 with `Key: { pk: 'ACCT#' + email, sk: 'ACCOUNT' }`. On a miss, `withTimeMachine` runs the probes (4.2). On 200, the web stores the session as in 5.3.1.

#### 5.3.3 `GET /api/app/me`: AppFn `getMe` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/me.ts`; bug #4 at line 23)

Request headers: `x-darwaza-user: u_7c1e4a9b2d5f8036`, `traceparent`.

| Status | When | Body | Extra headers |
|---|---|---|---|
| 200 | profile found and it has `vehicles` | `{"userId":"u_7c1e4a9b2d5f8036","name":"Tanvi Rathod","flat":"D-374","vehicles":[]}` (or, for example, `"vehicles":[{"type":"car","slot":"B-12"}]`) | — |
| 401 | `NO_SESSION`: header missing, not `USER_ID_RE`, or no PROFILE item | `ApiError` | — |
| 500 | the PROFILE item has no `vehicles` attribute (imported residents): `TypeError` at the line `vehicles: r.vehicles.map(...)` | `ApiCrash` with `ref` | `x-btm-ref` or `x-btm-status` |

Reads: `GetItem` AT2. The response maps each vehicle to `{ type, slot }`. This is the bug line; there is no `?? []`.

#### 5.3.4 `GET /api/app/guests/{id}/pass`: AppFn `getGuestPass` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/guests/pass.ts`; bug #5 at line 24)

Request headers: `x-darwaza-user`, `traceparent`. Path: `/api/app/guests/p_0123456789abcdef/pass`.

Checks in order: `NO_SESSION`, then `BAD_ID`, then read.

| Status | When | Body | Extra headers |
|---|---|---|---|
| 200 | pass found, owned by the session user, and every character of `guestName` is ≤ U+00FF | `{"passId":"p_0123456789abcdef","guestName":"José Mañas","validOn":"2026-12-18","token":"eyJnIjoiSm9z6SBNYfFhcyIsImYiOiJELTM3NCIsImQiOiIyMDI2LTEyLTE4In0="}` | — |
| 400 | `BAD_ID`: `id` does not match `PASS_ID_RE` | `ApiError` | — |
| 401 | `NO_SESSION` | `ApiError` | — |
| 404 | `NO_SUCH_PASS`: no PASS item, or its `userId` differs from the session | `ApiError` | — |
| 500 | a character above U+00FF: `btoa` throws `InvalidCharacterError` | `ApiCrash` with `ref` | `x-btm-ref` or `x-btm-status` |

- The token is `btoa(JSON.stringify({ g: guestName, f: flat, d: validOn }))`. This is the bug line; the 200 example was checked with Node 24.22.
- The token travels only in this JSON body, never in a URL (plan §6.3 #5).
- Reads: `GetItem` AT4.

#### 5.3.5 `POST /api/app/dues/pay`: AppFn `payDues` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/dues/pay.ts`; bug #2 at line 17; BTM side, Sat: expectation A [A-T16a] in `apps/darwaza-btm/src/expectations.ts`, `keepRecent` from Y [Y-T13])

Request headers: `content-type`, `x-darwaza-user`, `traceparent`. Body: `{"head":"corpus","amount":"1,00,000"}`.

Checks in order: `NO_SESSION`, `BAD_JSON`/`TOO_LARGE`, `BAD_HEAD`, `BAD_AMOUNT`, then write.

| Status | When | Body | Extra headers |
|---|---|---|---|
| 201 | saved | `{"payId":"pay_0123456789abcdef","head":"corpus","amountPaise":100,"createdAt":"2026-12-17T14:30:00.000Z"}` (the bug: ₹1 instead of ₹1,00,000) | none (a pending capsule is written silently, 4.2 `pending.ts`) |
| 400 | `BAD_HEAD`: `head` is not `maintenance` or `corpus` | `ApiError` | — |
| 400 | `BAD_AMOUNT`: `amount` is not a string of 1 to 20 code points, or `parseFloat(amount) > 0` is false (for example `"₹1,00,000"` gives `NaN`) | `ApiError` | — |
| 401 | `NO_SESSION` | `ApiError` | — |
| 413 | `TOO_LARGE` | `ApiError` | — |

- `amountPaise` is `Math.round(parseFloat(amount) * 100)`. This is the bug line: `parseFloat('1,00,000')` is `1`.
- Writes: `PutItem` AT3.
- Expectation (A-T16a, in `apps/darwaza-btm/src/expectations.ts`):
  - id `stored-amount-equals-screen`, text `The stored amount equals the amount on screen`;
  - holds when there is no AT3 write, or when the write's `amountPaise` equals `Math.round(Number(amount.replace(/[, ]/g, '')) * 100)`;
  - for `"1,00,000"`: 100 vs 10000000, so it does not hold.

#### 5.3.6 `POST /api/app/guests/preapprove`: AppFn `preapproveGuest` (Darwaza, pre-built: `darwaza/apps/darwaza-api/src/guests/preapprove.ts`; bug #3 at line 21; BTM side, Sat: expectation A [A-T18] in `apps/darwaza-btm/src/expectations.ts`, `keepRecent` from Y [Y-T13])

Request headers: as 5.3.5. Body: `{"guestName":"Kiran Rao","phone":"+91 98765 43210","when":"tomorrow"}`.

Checks in order: `NO_SESSION`, `BAD_JSON`/`TOO_LARGE`, `BAD_NAME` (1 to 60 code points after trim), `BAD_PHONE`, `BAD_WHEN` (`today` or `tomorrow`), then write.
- `BAD_PHONE` unless `phone` matches `/^\+91 ?[6-9]\d{4} ?\d{5}$/` (Node 24.22: `+91 98765 43210` and `+919876543210` pass; `98765 43210` fails).

| Status | When | Body | Extra headers |
|---|---|---|---|
| 201 | saved | `{"passId":"p_0123456789abcdef","guestName":"Kiran Rao","when":"tomorrow","validOn":"2026-12-18"}` | none (pending capsule) |
| 400 | `BAD_NAME`, `BAD_PHONE`, `BAD_WHEN` | `ApiError` | — |
| 401 | `NO_SESSION` | `ApiError` | — |
| 413 | `TOO_LARGE` | `ApiError` | — |

- Today's date is `new Date().toISOString().slice(0, 10)` (the bug line: a UTC date). `validOn` is that date, plus one day for `tomorrow`.
- Writes: `PutItem` AT4, with `flat` from `flatOf` of the session's `userId`.
- Expectation (A-T18, in `apps/darwaza-btm/src/expectations.ts`):
  - id `valid-on-matches-society-date`, text `The pass date matches the chosen day in the society's time zone`;
  - holds when there is no AT4 write, or when the write's `validOn` equals the expected date: the instant `timeEpoch` (plus 86,400,000 ms for `tomorrow`) formatted as a `YYYY-MM-DD` date in the society's time zone, with an `Intl.DateTimeFormat` for locale `en-CA` and time zone `env.SOCIETY_TZ` (or `SOCIETY_TZ_DEFAULT` when it is not set, A-T18).
- Example (Node 24.22): `timeEpoch` 1797534600000 (2026-12-17T19:10:00Z = 00:40 IST on Dec 18) with `tomorrow` gives `validOn` `2026-12-18`, but the expected value is `2026-12-19`, so it does not hold.

#### 5.3.7 `POST /api/btm/episodes`: BtmApiFn (B [B-T06b])

Request headers: `content-type: text/plain;charset=UTF-8`. Body: one `Episode` (8.2) as JSON text, at most 8,192 bytes.

Steps in order:
1. Read the body with `readJsonBody` and a limit of `EPISODE_MAX_BYTES` → 413 `TOO_LARGE` or 400 `BAD_JSON`.
2. `isEpisode` rejects the body, or the trigger is a `request` whose `ref` differs from the episode's `traceId` → 400 `BAD_EPISODE`.
3. `ticketFromItems` of the trace's items (from `queryTrace`) at the current time is null → 404 `NO_SUCH_TICKET`.
4. `takeDailySlot` for `episodes` returns false → 429 `DEMO_QUOTA`.
5. `putEpisode` with the trace id, the episode, the capsule's `expiresAt` and the current time. A second episode for the same trace replaces the first.
6. 201.

| Status | Body |
|---|---|
| 201 | `{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}` (`EpisodeAccepted`) |
| 400 | `BAD_JSON`, `BAD_EPISODE` |
| 404 | `NO_SUCH_TICKET` |
| 413 | `TOO_LARGE` |
| 429 | `DEMO_QUOTA` |
| 500 | `{"message":"Something went wrong"}` |

#### 5.3.8 `GET /api/btm/tickets/{id}`: BtmApiFn (B [B-T06b])

| Status | When | Body |
|---|---|---|
| 200 | a visible capsule exists (6.3) | `Ticket` (8.4) |
| 400 | `BAD_ID` | `ApiError` |
| 404 | `NO_SUCH_TICKET` | `ApiError` |
| 500 | crash | `ApiCrash` without `ref` |

Reads: `Query` with `pk = TRACE#<id>`, consistent read, every attribute. Then `ticketFromItems`.

#### 5.3.9 `DELETE /api/btm/tickets/{id}`: BtmApiFn (B [B-T06b])

| Status | When | Body |
|---|---|---|
| 200 | always for a valid id (idempotent) | `{"deleted":4}` (`Deleted`): the number of items removed. `{"deleted":0}` when nothing exists, or when the trace is pinned (6.2 rule 4) |
| 400 | `BAD_ID` | `ApiError` |
| 500 | crash | `ApiCrash` without `ref` |

`deleteTrace`:
1. `Query` with `pk = TRACE#<id>`, projection `pk, sk`, all pages.
2. `DeleteItem` per key, including hidden pending capsules.

Daily counters are not decremented. A pinned trace (6.2 rule 4) is never deleted.

#### 5.3.10 `POST /api/btm/tickets/{id}/analyze`: AnalyzeFn (A [A-T09a] route, A [A-T09b] wiring; wording A [A-T11b])

Request: no body (any body is ignored). The handler steps are in 4.9.

| Status | When | Body | Extra headers |
|---|---|---|---|
| 200 | an ANALYSIS item for the newest visible capsule exists | `CauseReport` (8.3) | `x-btm-cache: hit` |
| 200 | it was computed now | `CauseReport` | `x-btm-cache: miss` |
| 400 | `BAD_ID` | `ApiError` | — |
| 404 | `NO_SUCH_TICKET` | `ApiError` | — |
| 429 | `DEMO_QUOTA`: cache miss and the daily analyses cap is reached | `ApiError` | — |
| 500 | crash, or the 8 s Lambda timeout (then API Gateway's own 500 body) | `ApiCrash` without `ref` | — |

- A miss can take up to about 7 s (3 s engine budget plus the 4 s Bedrock abort).
- The web shows a waiting state and never retries by itself. A second click after a miss returns a hit.

#### 5.3.11 `GET /api/btm/playground`: BtmApiFn (B [B-T21a], Sat)

| Status | Body |
|---|---|
| 200 | `{"v":1,"cards":[{"bug":1,"title":"#1 Capital letters in the email: 'No account'","ticketId":"4bf92f3577b34da6a3ce929d0e0e4736","tryIt":"Sign up as test.user@example.com, then sign in as Test.User@Example.com."}]}` (`Playground`): cards sorted by `bug`; `"cards":[]` when nothing is pinned |
| 500 | `ApiCrash` without `ref` |

Reads: `Query` with `pk = PLAYGROUND` (item BT6). A card whose trace has no visible capsule is still listed: pins never expire before the end of judging (6.2 rule 3).

`tryIt` text per bug (DECIDED HERE; `scripts/pin-playground.ts` writes it):

| Bug | `title` | `tryIt` |
|---|---|---|
| 1 | `#1 Capital letters in the email: 'No account'` | `Sign up as test.user@example.com, then sign in as Test.User@Example.com.` |
| 2 | `#2 '1,00,000' saved as ₹1` | `Sign in, pay corpus 1,00,000, then tap Report a problem.` |
| 3 | `#3 A pass for tomorrow gets today's date after midnight` | `Open the pinned ticket: it was captured at 00:40 IST.` |
| 4 | `#4 Imported residents crash Home` | `Tap 'Sign in as an imported resident (demo)'.` |
| 5 | `#5 A Hindi guest name crashes the QR pass` | `Pre-approve a guest named राहुल शर्मा, then tap Show QR. Try José Mañas too.` |
| 6 | `#6 A company domain rejected as disposable` | `Sign up with someone@mailinator.com.` |

#### 5.3.12 `POST /api/btm/reports`: BtmApiFn (Y [Y-T13], Sat, stretch 2; cross-owner, 1.4)

Request headers: `content-type: application/json`. Body: `{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}` (`ReportRequest`), at most 256 bytes.

Steps in order:
1. Read the body with `readJsonBody` and a limit of 256 bytes → 413 `TOO_LARGE` or 400 `BAD_JSON`.
2. `traceId` fails `isTraceId` → 400 `BAD_ID`.
3. Read the trace with `queryTrace`. Take the newest CAP item (by `createdAt`, then `sk`) with:
   - `status` `pending` or `reported`;
   - `expiresAt > nowSeconds`;
   - and, for `pending`, `hiddenAfter > nowSeconds`.

   None → 404 `NOT_REPORTABLE`.
4. If its status is `pending`, re-put it (BT1) with:
   - `status: 'reported'`;
   - the `hiddenAfter` attribute removed;
   - `expiresAt` = `floor(nowMs/1000) + CAPSULE_TTL_SECONDS`.

   Make the same three changes inside the `json` attribute (`hiddenAfter: null`). Then put a REPORT item (BT4).
5. If it is already `reported`, write nothing.
6. 201.

Exports of `services/btm-api/src/routes/reports.ts` (Y-T13; the steps above with the reads split from the writes, so the choice is testable without AWS):

```ts
export type ReportPlan =
  | { kind: 'not-reportable' }
  | { kind: 'already-reported'; ref: TraceId }
  | { kind: 'report'; ref: TraceId; capItem: Item; reportItem: Item };
export function reportPlan(items: readonly Item[], nowEpochMs: number): ReportPlan;          // pure: steps 3 to 5
export function postReport(event: HttpApiEvent, nowEpochMs: number): Promise<HttpResult>;  // may throw AppError
```
The one line Y-T13 adds to B's route map in `services/btm-api/src/handler.ts` maps `POST /api/btm/reports` to `postReport` with the current time (1.4).

| Status | Body |
|---|---|
| 201 | `{"ref":"4bf92f3577b34da6a3ce929d0e0e4736"}` (`ReportAccepted`) |
| 400 | `BAD_JSON`, `BAD_ID` |
| 404 | `NOT_REPORTABLE` |
| 413 | `TOO_LARGE` |
| 500 | `ApiCrash` without `ref` |

After a 201, the web opens the consent preview in report mode for that `ref`. "Send" then posts an episode whose trigger is the `ReportStep`.

### 5.4 Error codes

Every code, its HTTP status and its exact message (`ERROR_MESSAGES`, 3.12). The 15 codes that Darwaza uses have exactly these messages in `@darwaza/api/constants`. "Captured" means the code is in `btmOptions.captureCodes`, so the response can carry `x-btm-ref`.

| Code | Status | Message | Thrown by | Routes | Captured |
|---|---|---|---|---|---|
| `BAD_JSON` | 400 | `The request body is not valid JSON` | `readJsonBody` | every route with a body | no |
| `BAD_EMAIL` | 400 | `Enter a valid email address` | `signUp`, `signIn` | 5.3.1, 5.3.2 | no |
| `BAD_NAME` | 400 | `Enter your name (1 to 60 characters)` | `signUp`, `preapproveGuest` | 5.3.1, 5.3.6 | no |
| `DISPOSABLE_EMAIL` | 400 | `Disposable email addresses are not allowed` | `signUp` (Darwaza, from the first deploy) | 5.3.1 | **yes** (Sat, once Y-T12 adds it to `captureCodes`) |
| `ALREADY_REGISTERED` | 409 | `This email is already registered` | `signUp` | 5.3.1 | no |
| `NO_SUCH_ID` | 404 | `No account with this email` | `signIn` | 5.3.2 | **yes** |
| `NO_SESSION` | 401 | `Please sign in again` | `requireUser`, `getMe` | 5.3.3 to 5.3.6 | no |
| `BAD_HEAD` | 400 | `Choose what you are paying for` | `payDues` | 5.3.5 | no |
| `BAD_AMOUNT` | 400 | `Enter a valid amount` | `payDues` | 5.3.5 | no |
| `BAD_PHONE` | 400 | `Enter a +91 mobile number` | `preapproveGuest` | 5.3.6 | no |
| `BAD_WHEN` | 400 | `Choose today or tomorrow` | `preapproveGuest` | 5.3.6 | no |
| `BAD_ID` | 400 | `That id is not valid` | path or body id checks | 5.3.4, 5.3.8 to 5.3.10, 5.3.12 | no |
| `NO_SUCH_PASS` | 404 | `No such guest pass` | `getGuestPass` | 5.3.4 | no |
| `NOT_FOUND` | 404 | `No such route` | each function's router | BtmApiFn and AnalyzeFn: a declared route whose handler is not built yet. AppFn (Darwaza's router): a route key outside Darwaza's `ROUTE_KEYS`, which API Gateway never sends | no |
| `REPLAY_NOT_ALLOWED` | 403 | `Replay is not allowed on this function` | `withTimeMachine`, `runReplay` | any AppFn event with `__btm` while `BTM_REPLAY_ALLOWED` is not `true` | no |
| `BAD_EPISODE` | 400 | `The episode does not match the contract` | episodes route | 5.3.7 | no |
| `TOO_LARGE` | 413 | `The request body is too large` | `readJsonBody` | every route with a body | no |
| `NO_SUCH_TICKET` | 404 | `No such ticket. It may have been deleted.` | BtmApiFn, AnalyzeFn | 5.3.7, 5.3.8, 5.3.10 | no |
| `DEMO_QUOTA` | 429 | `Demo quota reached, try tomorrow` | `takeDailySlot` callers | 5.3.7, 5.3.10 | no |
| `NOT_REPORTABLE` | 404 | `Nothing to report for this page yet` | reports route | 5.3.12 | no |

**Client-only codes** (made in the browser, never sent by a server; DECIDED HERE). `apps/web/src/api.ts` and the SDK use them:

| Code | Made by | When | Message shown |
|---|---|---|---|
| `TOO_SOON` | SDK `send()` (B10) | a second episode from the tab within 60 s | `You can send one report per minute. Try again shortly.` |
| `NETWORK` | SDK `send()`, `api.ts` | `fetch` rejected | `Could not reach the server. Try again.` |
| `RATE_LIMITED` | `api.ts` | status 429 and the body has no `code` (API Gateway throttle) | `Too many requests right now. Try again in a minute.` |
| `HTTP_<status>` | `api.ts` | any other non-2xx body with neither `code` nor our `ApiCrash` shape | `Something went wrong. Try again.` |

For `/api/app/*` calls, Darwaza's `@darwaza/web/api` (read-only) makes its own client codes. `NETWORK`, `RATE_LIMITED` and `HTTP_<status>` work exactly as in this table, with the same messages. It also makes two more: `CRASH` (a 500 whose body `message` is `Something went wrong`, with or without `ref`; the screen shows `Something went wrong.`) and `NO_SESSION` with status 0 (no stored session, so nothing was sent). These stay inside Darwaza's screens: BTM never makes them and never reads them. `TOO_SOON` exists only in the BTM SDK. BTM's `apps/web/src/api.ts` handles only `/api/btm/*` calls.

The capture headers (`x-btm-ref`, `x-btm-status`) are not error codes. The web shows them as defined in PLAN-B (consent preview, "quota" banner).

---

## 6. DynamoDB

### 6.1 Tables

Two tables per stack, both created by Y-T02 in `template.yaml`.

| Logical name (in code and capsules) | Physical name | Example on `btm-live` | Env var |
|---|---|---|---|
| `AppTable` | `${AWS::StackName}-app` | `btm-live-app` | `APP_TABLE` (AppFn) |
| `BtmTable` | `${AWS::StackName}-btm` | `btm-live-btm` | `BTM_TABLE` (AppFn, BtmApiFn, AnalyzeFn) |

Settings for both tables:
- `AttributeDefinitions`: `pk` type `S`, `sk` type `S`. `KeySchema`: `pk` HASH, `sk` RANGE. Same as `KEY_ATTRIBUTES` (3.12).
- `BillingMode: PAY_PER_REQUEST`. No provisioned capacity, no auto scaling.
- `TimeToLiveSpecification`: attribute `expiresAt`, enabled. TTL deletion is a backstop: it can lag by days, so code always filters on `expiresAt` itself (6.3).
- Point-in-time recovery off. No streams. No global or local secondary indexes. Default encryption (AWS owned key; never a customer managed KMS key, plan §13.3). Table class `STANDARD`. Deletion protection off (teardown uses `sam delete`).
- No `Scan` anywhere in the code, with one exception: `scripts/canary.ts` (Y-T10b), a read-only laptop script, scans BtmTable once per run to count the canary needles (7.4). Lambda code never scans: every read is a `GetItem` or a `Query` on one `pk`.

IAM actions per function (least privilege; Y-T02 writes them as inline policy statements on each function's role):

| Function | `AppTable` | `BtmTable` | Other |
|---|---|---|---|
| AppFn | `dynamodb:GetItem`, `dynamodb:PutItem` | `dynamodb:PutItem`, `dynamodb:UpdateItem` | — |
| BtmApiFn | — | `dynamodb:GetItem`, `dynamodb:PutItem`, `dynamodb:UpdateItem`, `dynamodb:DeleteItem`, `dynamodb:Query` | — |
| AnalyzeFn | — | `dynamodb:Query`, `dynamodb:PutItem`, `dynamodb:UpdateItem` | `bedrock:InvokeModel` on Nova ARNs only: the inference profile ARN of `BedrockModelId` and `arn:aws:bedrock:*::foundation-model/amazon.nova-*` |
| ControlFn | — | — | — |

AnalyzeFn never touches `AppTable`: replays use `FakeTable` only.

### 6.2 Item types

All string attributes are DynamoDB `S`, numbers `N`, lists `L`, maps `M`. An attribute marked "absent when ..." is not written at all (never `null`, never `""`). Times: `createdAt` is ISO 8601 UTC; `expiresAt` and `hiddenAfter` are epoch **seconds**.

**AppTable** (Darwaza as built, read-only. Darwaza's code in `darwaza/apps/darwaza-api/src/**` writes these shapes, and `darwaza/docs/SEAMS.md` lists them. BTM code never changes them. Only BTM's `scripts/seed.ts` writes this table outside Darwaza.) The AT1 to AT4 rows below match Darwaza.

| Id | `pk` | `sk` | Attributes | `expiresAt` | Written by | Read by |
|---|---|---|---|---|---|---|
| AT1 account | `ACCT#<email.trim().toLowerCase()>` | `ACCOUNT` | `userId`, `name`, `flat`, `createdAt` | `floor(t/1000) + ACCOUNT_TTL_SECONDS` | `signUp` (condition `attribute_not_exists(pk)`) | `signIn` (key **as typed**), probes |
| AT2 profile | `USER#<userId>` | `PROFILE` | `userId`, `name`, `flat`, `vehicles` (`L` of `M` `{type, slot}`; **absent for imported residents**), `phone` (imported only), `importedFrom` (imported only, e.g. `sheet-2024`), `createdAt` | same as AT1; **absent for seeded residents** | `signUp`, `scripts/seed.ts` | `getMe` |
| AT3 payment | `USER#<userId>` | `PAY#<payId>` | `payId`, `userId`, `head`, `amountPaise` (`N`), `createdAt` | same as AT1 | `payDues` | nobody (the expectation reads the write in memory) |
| AT4 guest pass | `PASS#<passId>` | `PASS` | `passId`, `userId`, `flat`, `guestName`, `phone`, `when`, `validOn`, `createdAt` | same as AT1 | `preapproveGuest` | `getGuestPass` |

Examples (the hero account, created at the hero instant `t` = 1797517800000):

```json
{ "pk": "ACCT#tanvi.rathod@outlook.com", "sk": "ACCOUNT", "userId": "u_7c1e4a9b2d5f8036", "name": "Tanvi Rathod", "flat": "D-374", "createdAt": "2026-12-17T14:30:00.000Z", "expiresAt": 1797604200 }
{ "pk": "USER#u_7c1e4a9b2d5f8036", "sk": "PROFILE", "userId": "u_7c1e4a9b2d5f8036", "name": "Tanvi Rathod", "flat": "D-374", "vehicles": [], "createdAt": "2026-12-17T14:30:00.000Z", "expiresAt": 1797604200 }
```

Seed (`scripts/seed.ts`, Y [Y-T14]). The script starts with `import { SEED_ITEMS } from '@darwaza/api/seed';`. That is its one import outside `node:*`, an allowed exception to 1.5: Darwaza's `seed.ts` has only a type import, so nothing else loads. It writes every item of `SEED_ITEMS` unchanged, and never types the items itself. Today that is exactly the two fictional AT2 items below. It prints `Seeded ${SEED_ITEMS.length} fictional residents`, which is `Seeded 2 fictional residents`. The JSON below is what `SEED_ITEMS` holds (checked against `darwaza/apps/darwaza-api/src/seed.ts`), shown for reference only:

```json
{ "pk": "USER#u_00000000000000a4", "sk": "PROFILE", "userId": "u_00000000000000a4", "name": "सुनीता देवी", "flat": "D-100", "phone": "+91 98765 43210", "importedFrom": "sheet-2024", "createdAt": "2024-03-01T00:00:00.000Z" }
{ "pk": "USER#u_00000000000000a1", "sk": "PROFILE", "userId": "u_00000000000000a1", "name": "Asha Menon", "flat": "D-100", "vehicles": [{ "type": "car", "slot": "B-12" }], "createdAt": "2024-03-01T00:00:00.000Z" }
```

- The first item is the imported resident of bug #4 (`DEMO_IMPORTED_USER_ID`). It has no `vehicles` and no `expiresAt`, so it lasts until teardown.
- `flat` is `flatOf(userId)`: both ids give `D-100` (Node 24.22).

**BtmTable** (BTM; owners in the "Written by" column)

| Id | `pk` | `sk` | Attributes | `expiresAt` | Written by | Read by |
|---|---|---|---|---|---|---|
| BT1 capsule | `TRACE#<traceId>` | `CAP#<spanId>` | `type: "CAP"`, `status` (`saved`/`pending`/`reported`), `createdAt`, `hiddenAfter` (**absent unless pending**), `bytes` (`N`, UTF-8 bytes of `json`), `json` (`JSON.stringify(capsule)`) | `capsule.expiresAt` | `writeCapsule` (Y-T06a), reports route (Y-T13), pin script | `ticketFromItems`, reports route |
| BT2 episode | `TRACE#<traceId>` | `EPISODE` | `type: "EPISODE"`, `createdAt`, `bytes`, `json` | the ticket capsule's `expiresAt` | episodes route (B-T06b) | `ticketFromItems` |
| BT3 analysis | `TRACE#<traceId>` | `ANALYSIS#<spanId>` (the analysed capsule's span) | `type: "ANALYSIS"`, `createdAt`, `verdict`, `bytes`, `json` | the analysed capsule's `expiresAt` | AnalyzeFn `putAnalysis` (A-T09a) | `ticketFromItems`, AnalyzeFn (cache check) |
| BT4 report | `TRACE#<traceId>` | `REPORT` | `type: "REPORT"`, `createdAt` | the re-put capsule's new `expiresAt` | reports route (Y-T13) | `ticketFromItems` |
| BT5 daily counter | `COUNTER#<YYYY-MM-DD>` (UTC day) | `capsules`, `episodes` or `analyses` | `n` (`N`) | start of that UTC day + `COUNTER_TTL_SECONDS` | `takeDailySlot` (Y-T06a) | `takeDailySlot` |
| BT6 playground card | `PLAYGROUND` | `BUG#<n>` (n = 1..6) | `type: "CARD"`, `bug` (`N`), `title`, `ticketId`, `tryIt` | `1814313600` (2027-06-30T00:00:00Z) | `scripts/pin-playground.ts` (B-T21c) | playground route |
| BT7 pin marker | `TRACE#<traceId>` | `PIN` | `type: "PIN"`, `bug` (`N`) | `1814313600` | `scripts/pin-playground.ts` | `isPinned`, `deleteTrace` |

Rules:
1. Capsules, episodes and analyses are stored as one JSON **string** attribute `json`, never as DynamoDB maps. That keeps absent-versus-null and every number exactly as written. Readers use `JSON.parse(item.json)`. The other attributes are copies used for filtering only.
2. A capsule is written once (`PutItem`, no condition). It is never changed with `UpdateItem`. Episodes and analyses are separate items (plan §13.3 item 4). The only re-put is the reports route (5.3.12) and the pin script.
3. **Pin script** (`npm run pin -- <bug> <traceId> [--stack <name>]`, B-T21c; no other option):
   1. Query the trace.
   2. Re-put every item with `expiresAt = 1814313600`. Inside each `json` that has an `expiresAt` key (capsules), set it to 1814313600 too. Remove `hiddenAfter` from pending capsules and set their `status` to `reported`.
   3. Put BT6 and BT7.
   4. Print `Pinned bug <n>`.

   Only Yuvraj or Samarth runs it, against `btm-live`.
4. A pinned trace (BT7 exists) is never deleted. `DELETE` returns `{"deleted":0}` for it (5.3.9).

Example BT1 (the hero capsule):

```json
{ "pk": "TRACE#4bf92f3577b34da6a3ce929d0e0e4736", "sk": "CAP#00f067aa0ba902b7", "type": "CAP", "status": "saved", "createdAt": "2026-12-17T14:30:00.000Z", "expiresAt": 1798122600, "bytes": 2874, "json": "<JSON.stringify of the 8.1 object, 2,874 bytes>" }
```

### 6.3 Visibility rules (`ticketFromItems`, 4.1; B [B-T06a])

Input: every item with `pk = TRACE#<id>` (one `Query`, consistent read) and `nowEpochSeconds`. Items whose `json` does not parse are treated as absent.

- **T1** The ticket's `capsule` is the **newest visible capsule**. Sort the visible BT1 items by `createdAt` descending, then by `sk` descending, and take the first. Its parsed `json` is `Ticket.capsule`.
- **T2** A BT1 item is **visible** when `expiresAt > now`, and also one of:
  - it has no `hiddenAfter`;
  - `hiddenAfter > now`;
  - a BT4 item with `expiresAt > now` exists in the trace.
- **T3** No visible BT1 item → `null` (the routes answer 404 `NO_SUCH_TICKET`), even if BT2 or BT3 items remain.
- **T4** `otherCapsules` = the number of visible BT1 items minus 1.
- **T5** `episode` = the parsed BT2 when it exists and `expiresAt > now`; else `null`.
- **T6** `analysis` = the parsed `ANALYSIS#<capsule.spanId>` item when it exists and `expiresAt > now`; else `null`. Analyses of other spans are ignored.
- **T7** `reported` = a BT4 item with `expiresAt > now` exists.
- `v: 1`, `id: <traceId>`.

Test table (`packages/shared/test/ticket.test.ts`). `CAP(x)` is a BT1 item built from the 8.1 capsule with the changes listed; `now` = 1797517900 unless stated.

| # | Items | `now` | Expected |
|---|---|---|---|
| TK1 | `[CAP()]` | default | `{ v: 1, id: <ref>, capsule: <8.1>, otherCapsules: 0, episode: null, analysis: null, reported: false }` |
| TK2 | `[CAP(), BT2 of 8.2, ANALYSIS#00f067aa0ba902b7 of 8.3]` | default | deep-equals 8.4 |
| TK3 | `[CAP()]` | 1798122600 (equal to `expiresAt`) | `null` |
| TK4 | `[CAP with status pending, hiddenAfter 1797518700]` | 1797518699 | a ticket |
| TK5 | the same | 1797518700 | `null` |
| TK6 | TK4's item plus a BT4 item with `expiresAt` 1798122600 | 1797518800 | a ticket with `reported: true` |
| TK7 | two CAP items, `createdAt` `…14:30:00.000Z` (sk `CAP#00f067aa0ba902b7`) and `…14:30:05.000Z` (sk `CAP#1111111111111111`) | default | `capsule` is the second one; `otherCapsules: 1` |
| TK8 | `[CAP(), ANALYSIS#1111111111111111]`: the second item is a BT3 item holding the 8.3 report, `sk` `ANALYSIS#1111111111111111`, `expiresAt` 1798122600 | default | `analysis: null` |
| TK9 | `[{ ...CAP(), json: '{bad' }]` (TK1's item with its `json` attribute replaced) | default | `null` |
| TK10 | `[]` | default | `null` |

### 6.4 Access patterns

| # | Who | Operation | Key and details |
|---|---|---|---|
| AP1 | `signUp` | `PutItem` AT1 | `ConditionExpression: 'attribute_not_exists(pk)'` |
| AP2 | `signUp` | `PutItem` AT2 | no condition |
| AP3 | `signIn` | `GetItem` AT1 | `pk` built from the email as typed |
| AP4 | probes (4.2) | `GetItem` AT1 | re-spelled `pk`, `ProjectionExpression` of `ProbeRule.attributes`, uninstrumented client |
| AP5 | `getMe` | `GetItem` AT2 | |
| AP6 | `payDues` | `PutItem` AT3 | |
| AP7 | `preapproveGuest` | `PutItem` AT4 | |
| AP8 | `getGuestPass` | `GetItem` AT4 | |
| AP9 | `takeDailySlot` | `UpdateItem` BT5 | exact parameters below |
| AP10 | `writeCapsule` | `PutItem` BT1 | after AP9 returned `true` |
| AP11 | `queryTrace`, `loadTraceItems` | `Query` | `KeyConditionExpression: 'pk = :pk'`, `:pk` = `TRACE#<id>`, `ConsistentRead: true`, all pages |
| AP12 | episodes route | AP11, AP9 (`episodes`), `PutItem` BT2 | |
| AP13 | `deleteTrace` | `GetItem` BT7, then AP11 with `ProjectionExpression: 'pk, sk'`, then `DeleteItem` per key | stops at the BT7 check when pinned |
| AP14 | AnalyzeFn | AP11; on a miss AP9 (`analyses`), then `PutItem` BT3 | |
| AP15 | reports route | AP11, `PutItem` BT1 (re-put), `PutItem` BT4 | |
| AP16 | playground route | `Query` `pk = PLAYGROUND` | |
| AP17 | `scripts/pin-playground.ts` | AP11, `PutItem` per item, `PutItem` BT6, BT7 | through `aws dynamodb` CLI calls (scripts use `node:*` only, 1.5) |
| AP18 | `scripts/seed.ts` | `PutItem` AT2, once per item of `SEED_ITEMS` from `@darwaza/api/seed` (2 items) | through `aws dynamodb put-item --profile btm --table-name <AppTableName> --item <json>`, run with `run` from `guard.ts`. The script turns each plain item into DynamoDB JSON itself with a local function: string → `{"S":...}`, number → `{"N":"..."}`, array → `{"L":[...]}`, plain object → `{"M":{...}}`. The seed has no numbers or booleans today. Do not import `@aws-sdk/util-dynamodb` |

AP9, the daily counter (exact `UpdateItem` input for `kind = 'capsules'` at `nowEpochMs` 1797517800000):

```json
{
  "TableName": "<BTM_TABLE>",
  "Key": { "pk": "COUNTER#2026-12-17", "sk": "capsules" },
  "UpdateExpression": "SET #e = if_not_exists(#e, :exp) ADD #n :one",
  "ConditionExpression": "attribute_not_exists(#n) OR #n < :cap",
  "ExpressionAttributeNames": { "#n": "n", "#e": "expiresAt" },
  "ExpressionAttributeValues": { ":one": 1, ":exp": 1797724800, ":cap": 2000 }
}
```

- `:exp` = start of the UTC day in seconds (1797465600) + `COUNTER_TTL_SECONDS` (259200) = 1797724800.
- `:cap` = `DAILY_CAPS[kind]`.
- A `ConditionalCheckFailedException` means the cap is reached (`takeDailySlot` returns `false`).

---

## 7. Environment variables, SAM parameters and local settings

Rule: code reads only the variables listed here. A new variable needs a `contract:` PR. Values that differ per person live in `.env.local` (git-ignored) and are never pasted into chats, PRs or issues.

### 7.1 SAM parameters (`template.yaml`, Y [Y-T02])

| Parameter | Type | Allowed values | Default | Set by |
|---|---|---|---|---|
| `GitSha` | String | `AllowedPattern` `^([0-9a-f]{40}\|unknown)$` | `unknown` | `scripts/deploy.ts`: `git -C darwaza rev-parse HEAD`, the commit of the Darwaza submodule, for every function. Signatures and permalinks (`https://github.com/Yuvii2109/darwaza/blob/<sha>/apps/darwaza-api/src/...`) point at that commit. The BTM tree must still be clean (7.4 `deploy.ts` step 2) |
| `Mode` | String | `event`, `judging`, `paused` | `event` | `deploy.ts --mode`; `scripts/kill-switch.ts` deploys `paused`; Mon Dec 21 redeploy uses `judging` |
| `WithCdn` | String | `true`, `false` | `false` | `deploy.ts`: `true` exactly for `btm-live` and `btm-fixed` |
| `BedrockModelId` | String | any | `apac.amazon.nova-micro-v1:0` (UNVERIFIED example; Sachin records the real Nova Micro profile id in plan §9 item 17; fallback `global.amazon.nova-2-lite-v1:0`, plan §12) | `deploy.ts` passes `BEDROCK_MODEL_ID` from `.env.local` when it is set |
| `AlarmEmail1`, `AlarmEmail2`, `AlarmEmail3` | String | an email address or `""` | `""` | `deploy.ts` passes `ALARM_EMAIL_1..3` from `.env.local`, for `btm-live` only |

Conditions:
- `IsLive`: `AWS::StackName` equals `btm-live`. It gates ControlFn, the SNS topic and its email subscriptions, the request-count alarm and the findings alarm (plan §13.3 item 6; Y-T10a).
- `UseCdn`: `WithCdn` equals `true`. It gates the web bucket, the Origin Access Control, the CloudFront distribution and their outputs (B-T11a, between the CDN marker comments, 1.4).

Throttle mapping: a `Mappings` entry keyed by `Mode` gives the rate and burst of every route in 5.2. Each of the 12 route keys gets its own route settings entry. There is no route without one.

Other template settings that code depends on (Y-T02 unless stated):
- `Globals.Function`:
  - `Runtime: nodejs24.x`, `Architectures: [arm64]`, `MemorySize: 512`;
  - the shared environment variables of 7.2.
- Each function sets `LoggingConfig` with `LogFormat: JSON` and `LogGroup` pointing at its own log group.
- Every function has one `AWS::Logs::LogGroup`, logical id `<LogicalId>LogGroup`, named `/aws/lambda/<stack>-<LogicalId>`, for example `/aws/lambda/btm-live-AppFn`, `/aws/lambda/btm-yuvraj-BtmApiFn`, `/aws/lambda/btm-a-AnalyzeFn`, `/aws/lambda/btm-live-ControlFn`. `RetentionInDays: 1`. The data-protection policy is added by Y-T10a. DECIDED HERE (Y-T02): function names stay generated by CloudFormation, so a log group cannot be named after the function name without a cycle; `LoggingConfig.LogGroup` ties each function to its group instead.
- No reserved or provisioned concurrency (only the kill switch sets reserved concurrency to 0). No VPC. Zip packages only.
- Top-level `Metadata` → `cfn-lint` → `config` → `ignore_checks`: one entry, `W8001` (condition not used). `sam validate --lint` fails on any cfn-lint match, warnings included, and `UseCdn` has no user until B-T11a and `IsLive` none until Y-T10a. Y-T10a removes the setting once both have users. Never delete a parameter or condition of this section to quiet the linter. cfn-lint skips its unused-parameter check in a template with a `Transform`, so `AlarmEmail1..3` need no entry.
- `samconfig.toml` (settings, Y-T02):
  - `profile = "btm"`, `region = "ap-southeast-2"`;
  - `capabilities = "CAPABILITY_IAM"`, `resolve_s3 = true`, `confirm_changeset = false`;
  - no `stack_name` (deploy.ts always passes `--stack-name`).

### 7.2 Lambda environment variables

| Variable | AppFn | ControlFn | BtmApiFn | AnalyzeFn | Example value | Set by |
|---|---|---|---|---|---|---|
| `NODE_OPTIONS` | yes | yes | yes | yes | `--enable-source-maps` | template `Globals` (needed by `siteFromStack`, 4.1) |
| `GIT_SHA` | yes | yes | yes | yes | `3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b` | template, from `GitSha` |
| `BTM_TABLE` | yes | — | yes | yes | `btm-live-btm` | template, `!Ref BtmTable` |
| `APP_TABLE` | yes | — | — | — | `btm-live-app` | template, `!Ref AppTable` |
| `BTM_REPLAY_ALLOWED` | `false` | — | — | `true` | `false` | template |
| `AWS_ENDPOINT_URL_DYNAMODB` | yes | — | — | — | `https://dynamodb.ap-southeast-2.amazonaws.com` (template value `!Sub https://dynamodb.${AWS::Region}.amazonaws.com`) | template |
| `SOCIETY_TZ` | yes | — | — | yes | `Asia/Kolkata` | template |
| `BEDROCK_MODEL_ID` | — | — | — | yes | `apac.amazon.nova-micro-v1:0` | template, from `BedrockModelId` |

Notes:
1. **Why AppFn declares `BTM_REPLAY_ALLOWED`, `AWS_ENDPOINT_URL_DYNAMODB` and `APP_TABLE`.** `sam local invoke --env-vars` overrides only variables that the template already declares for that function. AppFn declares all three with safe values: the real regional DynamoDB endpoint and replay off. Only `replay.env.json` (7.4) changes them on a laptop.
2. **AnalyzeFn has `BTM_REPLAY_ALLOWED=true` and no `APP_TABLE`.** It imports Darwaza's raw `app` from `@darwaza/api`. `btmOptions.tables` falls back to `'AppTable'` (4.9), and so does Darwaza's own `tableName('AppTable')`, which reads `APP_TABLE` at call time. Every DynamoDB call goes to `FakeTable` through the replay middleware.
3. **Set by Lambda itself; never set them:** `AWS_REGION` (`ap-southeast-2`), `TZ` (`:UTC`), `AWS_LAMBDA_FUNCTION_NAME`, and the credential variables. `Instant.tz` records `process.env.TZ`.
4. Code reads `process.env` only in these places:
   - `apps/darwaza-btm/src/btm-options.ts`;
   - `apps/darwaza-btm/src/expectations.ts` (through `ExpectationContext.env`);
   - `packages/node/src/*`: `BTM_TABLE`, `BTM_REPLAY_ALLOWED`, `TZ`, `SOCIETY_TZ`, `GIT_SHA` (the capsule's `gitSha`, 4.2);
   - `packages/replay/src/run-replay.ts`: `BTM_REPLAY_ALLOWED`, `TZ`, `SOCIETY_TZ` (passed to expectations as `ExpectationContext.env`, A-T01b);
   - `services/*/src/handler.ts` and `store.ts` (AnalyzeFn also reads `GIT_SHA`, `SOCIETY_TZ` and `BEDROCK_MODEL_ID` in `handler.ts`);
   - `apps/web/vite.config.ts`: `BTM_API_URL` (2.6);
   - `tools/cli/src/*`, `scripts/*`;
   - Darwaza's own code (read-only, not BTM code) reads `APP_TABLE` in `darwaza/apps/darwaza-api/src/db.ts`. Its dev tools read `DARWAZA_LOCAL_PORT` (`npm run local`) and `DARWAZA_API_URL` (its standalone Vite on 5180). BTM code never reads or sets these two.

### 7.3 Stack outputs (Y [Y-T02]; `ControlFnName` Y [Y-T10a]; CDN outputs B [B-T11a])

| Output | Condition | Example | Read by |
|---|---|---|---|
| `ApiUrl` | always | `https://abc123defg.execute-api.ap-southeast-2.amazonaws.com` | each person copies it into `.env.local` `BTM_API_URL` (DEPLOY.md) |
| `AppTableName` | always | `btm-a-app` | `scripts/seed.ts` |
| `BtmTableName` | always | `btm-a-btm` | `scripts/pin-playground.ts`, `scripts/canary.ts` |
| `ControlFnName` | `IsLive` | `btm-live-ControlFn-1A2B3C4D5E6F` | Yuvraj's control invoke (4.9) |
| `WebBucketName` | `UseCdn` | `btm-live-webbucket-1a2b3c4d5e6f` | `scripts/deploy-web.ts` |
| `DistributionId` | `UseCdn` | `E2ABCDEF123456` | `scripts/deploy-web.ts` (invalidation) |
| `WebUrl` | `UseCdn` | `https://d111111abcdef8.cloudfront.net` | README, judges |

Scripts read outputs with `aws cloudformation describe-stacks --profile btm --stack-name <stack> --query "Stacks[0].Outputs"`.

### 7.4 Laptop files and variables

**`.env.local`** (repo root, git-ignored, one per person; `.env.local.example` lists the key names only, Y-T02):

| Key | Example | Read by | Required |
|---|---|---|---|
| `TEAM_ACCOUNT_ID` | `123456789012` (placeholder; the real id is never written in the repo) | every `scripts/*.ts` that calls AWS (account guard, plan §13.3 item 2) | yes |
| `BTM_STACK` | `btm-a` | `scripts/*.ts` default stack | yes |
| `BTM_API_URL` | `https://abc123defg.execute-api.ap-southeast-2.amazonaws.com` | Vite proxy (2.6), `npm run btm -- pull` (4.8) | after the first deploy |
| `BEDROCK_MODEL_ID` | `apac.amazon.nova-micro-v1:0` | `deploy.ts` | no |
| `ALARM_EMAIL_1`, `ALARM_EMAIL_2`, `ALARM_EMAIL_3` | `ops1@example.com` | `deploy.ts` for `btm-live` | only on the machine that deploys `btm-live` |

Format: one `KEY=value` per line, no quotes, no spaces around `=`, LF line endings. Lines starting with `#` are comments.

**`scripts/guard.ts`** (Y [Y-T01b]). Node built-ins only; every AWS script imports it with `./guard.ts`. Declarations:

```ts
export const STACK_RE: RegExp;                                                    // /^btm-(yuvraj|a|b|live|fixed)$/
export function fail(prefix: string, message: string): never;                    // prints "<prefix>: <message>" to stderr, exit code 1
export function loadEnvLocal(prefix: string): void;
export function argValue(argv: readonly string[], flag: string): string | undefined;
export function hasFlag(argv: readonly string[], flag: string): boolean;
export function stackFrom(argv: readonly string[], prefix: string): string;
export function run(cmd: 'git' | 'aws' | 'sam', args: readonly string[], inherit?: boolean): string;
export function accountGuard(prefix: string): void;
export function stackOutputs(stack: string): Record<string, string>;
```
- **`loadEnvLocal`** reads `.env.local` from the repo root (npm runs scripts there) with Node's `process.loadEnvFile`; variables already set in the shell win.
- **`stackFrom`**: the value after `--stack`, else `BTM_STACK`. Every script that takes a stack uses it, including `deploy-web.ts` and `pin-playground.ts`.
- **`run`** uses `execFileSync` with an argument array (AGENTS R40), never a shell string. When it returns the output (no `inherit`), it reads it as UTF-8 with `maxBuffer` set to 256 MiB (`256 * 1024 * 1024`): Node's 1 MiB default is too small for the canary's 24 hours of `btm-live` logs or a full BtmTable scan, and would fail as if `--unmask` were denied. On Windows, `sam` is `sam.cmd`, which Node cannot start without a shell: there, and only for `sam`, every argument must match `/^[A-Za-z0-9@._:=\/,+-]+$/`, and the call goes through `cmd.exe` with the fixed switches `/d /s /c`. `git` and `aws` run directly.
- **`accountGuard`** checks, in order: `TEAM_ACCOUNT_ID` is 12 digits; `aws sts get-caller-identity --profile btm --query Account --output text` equals it; no environment variable name starts with `AWS_` (plan §9 item 12). It never prints either account id (R37).
- **`stackOutputs`** reads `aws cloudformation describe-stacks --profile btm --stack-name <stack> --query "Stacks[0].Outputs" --output json` into an `OutputKey` → `OutputValue` map.
- **Messages** (exact; `<p>` is the script's prefix, for example `deploy`, `deploy-web`, `canary`):

| When | Message |
|---|---|
| no `.env.local` | `<p>: no .env.local; copy .env.local.example and fill it in (docs/DEPLOY.md)` |
| no stack | `<p>: no stack; pass --stack <name> or set BTM_STACK in .env.local` |
| stack not matching `STACK_RE` | `<p>: unknown stack "<s>"; use btm-yuvraj, btm-a, btm-b, btm-live or btm-fixed` |
| unsafe `sam` argument on Windows | `<p>: unsafe argument for sam on Windows` |
| `TEAM_ACCOUNT_ID` missing or not 12 digits | `<p>: TEAM_ACCOUNT_ID is missing or not 12 digits in .env.local` |
| `aws sts` fails | `<p>: cannot read the account of profile btm; sign in again (docs/DEPLOY.md section 1)` |
| account differs | `<p>: profile btm is signed in to a different AWS account than TEAM_ACCOUNT_ID` |
| `AWS_*` variables set | `<p>: unset these variables first: <names, comma-separated>` (names only, never values) |
| dirty tree (deploy scripts) | `<p>: the working tree is not clean; commit or stash your changes first` |

**`scripts/deploy.ts`** (Y [Y-T02]). Command: `npm run deploy -- [--stack <name>] [--mode event|judging|paused]`. Steps, in order; any failure prints one line starting `deploy: ` and exits 1:
1. Load `.env.local`; the stack comes from `stackFrom` (`--stack`, else `BTM_STACK`, checked against `STACK_RE`). A mode other than `event`, `judging` or `paused` → `deploy: unknown mode "<mode>"; use event, judging or paused`.
2. If `darwaza/package.json` does not exist → `deploy: the darwaza submodule is not checked out; run git submodule update --init`. Then refuse (the dirty-tree message) when `git status --porcelain --ignore-submodules=all` prints anything in the BTM root, or when `git -C darwaza status --porcelain` prints anything. The `darwaza` submodule may be at any commit (for `btm-fixed`, the `demo-fixed-2026-12-17` commit), but it must have no local edits.
3. and 4. `accountGuard`.
5. Run `sam build --build-in-source`. Failure → `deploy: sam build failed (see the output above)`.
6. Run `sam deploy --stack-name <stack> --no-fail-on-empty-changeset --parameter-overrides GitSha=<sha> Mode=<mode> WithCdn=<true|false>`, adding `BedrockModelId=` and `AlarmEmail1..3=` per 7.1 (only non-empty values; alarm emails for `btm-live` only). `<sha>` in `GitSha=<sha>` is the output of `run('git', ['-C', 'darwaza', 'rev-parse', 'HEAD'])`, not the BTM commit. `--no-fail-on-empty-changeset` lets a repeat deploy of the same commit succeed. Failure → `deploy: sam deploy failed (see the output above)`.
7. Print `Deployed <stack> at <sha>`, where `<sha>` is the BTM commit (`git rev-parse HEAD`), not the Darwaza commit of step 6, so the posted line still names the deployed BTM commit. For example `Deployed btm-yuvraj at 3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b`.

**`scripts/deploy-web.ts`** (B [B-T11b]). Command: `npm run deploy-web -- [--stack <name>]`, for example `npm run deploy-web -- --stack btm-fixed` (A-T14b) or `--stack btm-live` (B-C06, or A-T13a as its fallback). The stack comes from `stackFrom`: `--stack`, else `BTM_STACK`, with the same `STACK_RE` check and messages as `deploy.ts`, prefix `deploy-web`. It works only on a `WithCdn=true` stack (10.4 B-T11a and B-T11b, step 6). A stack without the CDN outputs → `deploy-web: the stack has no web bucket; deploy-web works only on btm-live and btm-fixed (WithCdn=true)`, before any build.

**Other AWS scripts** (Y; each uses `guard.ts`, prefix = the script name, last line exact):

| Script (task) | Command | Last line on success |
|---|---|---|
| `canary.ts` (Y-T10b) | `npm run canary -- [--stack <name>]` | `Canary: <total> hits` (exit 1 when above 0); each hit prints `hit: <group or table> <needle> <count>`, never the matching text |
| `kill-switch.ts` (Y-T10b) | `npm run kill-switch -- [--stack <name>] [--undo] [--mode event\|judging]` | `Paused <stack>`, or `Unpaused <stack>` with `--undo` |
| `seed.ts` (Y-T14) | `npm run seed -- [--stack <name>]` | `Seeded <n> fictional residents` |
| `pin-playground.ts` (B-T21c) | `npm run pin -- <bug> <traceId> [--stack <name>]` | `Pinned bug <n>` |

The canary reads every stack log group except ControlFn's with `aws logs filter-log-events --unmask` for the last 24 hours, and scans BtmTable (6.1 exception), skipping the BT6 `PLAYGROUND` cards, whose fixed 5.3.11 `tryIt` texts contain needles on purpose. Its needles and the kill switch's steps are in PLAN-Y Y-T10b (rules 4 and 5 of the "Y-T10a and Y-T10b" card).

**`replay.env.json`** (repo root, Y [Y-T02]), as settings. It has one top-level key, `AppFn`, whose object holds exactly:
- `BTM_REPLAY_ALLOWED`: `"true"`
- `AWS_ENDPOINT_URL_DYNAMODB`: `"http://127.0.0.1:9"` (port 9 refuses connections, so any real DynamoDB call fails at once instead of reaching AWS)
- `APP_TABLE`: `"AppTable"`

It holds no credentials and no other variables. It is used only as `sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json`.

**Web build variable.** `VITE_GIT_SHA` is set by `scripts/deploy-web.ts` to `git rev-parse HEAD` (the BTM commit) for `vite build`. `apps/web/src/btm.ts` passes it as `release` when it is a non-empty string, else `'dev'`. The dev server leaves it unset, so `release` is `"dev"`.

**Set in-process by tools, never in a shell profile:**
- `tools/cli/src/replay.ts`, `tools/cli/src/browser/run.ts` and `services/analyze/src/local.ts` set `BTM_REPLAY_ALLOWED`, `AWS_ENDPOINT_URL_DYNAMODB`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` (the dummy values of 4.8) before they import the app. These three files are the only AGENTS R36 carve-out (4.8).
- Tests set `BTM_REPLAY_ALLOWED` to `'true'` themselves (in a `before` hook) and restore it afterwards.

---

## 8. Fixtures (the hero, end to end)

These four objects are the hand-written samples of the hero bug. Every name, count and string in them follows sections 3 to 6, and the values marked "checked" were computed with Node 24.22.

Y-T01b copies each one **verbatim** into its `fixtures/*/hero.sample.json` file (1.2) and never changes them afterwards. `fixtures/*/hero.json` start as copies and are replaced by real exports on Thursday evening (Y-T08, A-T07).

The story they tell:
1. A user signed up with the fictional address of plan §6.3 #1, and sign-up stored it lowercased.
2. A week later the laptop autofilled it with 3 capitals.
3. Sign-in looked it up exactly as typed and returned 404 `NO_SUCH_ID`.

The real value is `Tanvi.Rathod@Outlook.com` (the plan's fictional persona). It appears **only** as fingerprints. Every stored copy is a stand-in:
- typed: `Ashok.Bhadra@Example.com`;
- stored (canonical): `ashok.bhadra@example.com`.

Fixed values used by every fixture:

| Name | Value |
|---|---|
| traceId = ref = ticket id | `4bf92f3577b34da6a3ce929d0e0e4736` |
| spanId (the browser's parent-id) | `00f067aa0ba902b7` |
| request instant | `timeEpoch` 1797517800000 = `2026-12-17T14:30:00.000Z` = 20:00 IST |
| gitSha | `3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b` |
| userId of the stored account | `u_7c1e4a9b2d5f8036` (`flatOf` gives `D-374`) |
| tabId | `9f2b6c1d8e4a7035` |

### 8.1 Hero capsule (`fixtures/capsules/hero.sample.json`)

```json
{
  "v": 1,
  "ref": "4bf92f3577b34da6a3ce929d0e0e4736",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "spanId": "00f067aa0ba902b7",
  "app": "darwaza",
  "status": "saved",
  "trigger": {"kind":"capture-code","code":"NO_SUCH_ID"},
  "createdAt": "2026-12-17T14:30:00.000Z",
  "expiresAt": 1798122600,
  "hiddenAfter": null,
  "gitSha": "3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b",
  "instant": {"timeEpoch":1797517800000,"tz":":UTC"},
  "request": {"method":"POST","routeKey":"POST /api/app/signin","rawPath":"/api/app/signin","pathParameters":{},"headers":{"content-type":"application/json","traceparent":"00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"},"body":{"email":"Ashok.Bhadra@Example.com"}},
  "response": {"statusCode":404,"code":"NO_SUCH_ID"},
  "signature": "NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14",
  "site": {"fn":"signIn","path":"apps/darwaza-api/src/auth/signin.ts","line":14},
  "labels": {"route":"sign-in","storedBy":{"ACCT#":"sign-up"}},
  "standIns": [
    {
      "id": "v1",
      "kind": "email",
      "canonical": "ashok.bhadra@example.com",
      "kept": [
        "total length",
        "each part's length",
        "capitals pattern",
        "dots",
        "plus-tag",
        "digit count",
        "script",
        "name↔email link"
      ],
      "notKept": ["actual letters","real provider"],
      "copies": [
        {"path":"request.body.email","role":"input","value":"Ashok.Bhadra@Example.com","shape":{"prefix":"","lead":"","trail":"","form":"NFC","parts":[[{"c":"title"},{"c":"title"}],[{"c":"title"},{"c":"lower"}]]}},
        {"path":"dbTape[0].input.Key.pk","role":"lookup","value":"ACCT#Ashok.Bhadra@Example.com","shape":{"prefix":"ACCT#","lead":"","trail":"","form":"NFC","parts":[[{"c":"title"},{"c":"title"}],[{"c":"title"},{"c":"lower"}]]}},
        {"path":"probes[0].key.pk","role":"lookup","value":"ACCT#ashok.bhadra@example.com","shape":{"prefix":"ACCT#","lead":"","trail":"","form":"NFC","parts":[[{"c":"lower"},{"c":"lower"}],[{"c":"lower"},{"c":"lower"}]]}},
        {"path":"probes[0].item.pk","role":"stored","value":"ACCT#ashok.bhadra@example.com","shape":{"prefix":"ACCT#","lead":"","trail":"","form":"NFC","parts":[[{"c":"lower"},{"c":"lower"}],[{"c":"lower"},{"c":"lower"}]]}}
      ]
    }
  ],
  "fingerprints": {
    "request.body.email": {
      "v": 1,
      "kind": "email",
      "graphemes": 24,
      "codePoints": 24,
      "utf16": 24,
      "utf8Bytes": 24,
      "letters": 21,
      "capitals": 3,
      "digits": 0,
      "casePattern": "Title",
      "shape": "Xx+.Xx+@Xx+.x+",
      "leadingSpaces": 0,
      "trailingSpaces": 0,
      "innerSpaces": 0,
      "nbsp": 0,
      "zeroWidth": 0,
      "scripts": ["Latin"],
      "mixedScript": false,
      "normalization": "ascii",
      "maxCodePoint": 118,
      "codePointClass": "ascii",
      "commas": 0,
      "dots": 2
    }
  },
  "dbTape": [
    {"i":0,"op":"GetItem","table":"AppTable","input":{"Key":{"pk":"ACCT#Ashok.Bhadra@Example.com","sk":"ACCOUNT"}},"outcome":{"kind":"not-found"}}
  ],
  "probes": [
    {"ofCall":0,"operator":"lower","table":"AppTable","key":{"pk":"ACCT#ashok.bhadra@example.com","sk":"ACCOUNT"},"found":true,"item":{"pk":"ACCT#ashok.bhadra@example.com","sk":"ACCOUNT","userId":"u_7c1e4a9b2d5f8036"}}
  ],
  "sceneFacts": {},
  "expectation": null,
  "logs": []
}
```

Checked facts (each is also a test, owner in brackets):

| # | Fact | Value |
|---|---|---|
| CF1 | UTF-8 bytes of `JSON.stringify(capsule)` | 2,874 (under `CAPSULE_MAX_BYTES` 16,384) |
| CF2 | `fingerprints["request.body.email"]` deep-equals `fingerprint('Tanvi.Rathod@Outlook.com', 'email')` | yes (F23, B-T01a) |
| CF3 | `fingerprintsMatch(fingerprint('Ashok.Bhadra@Example.com','email'), fingerprints["request.body.email"])` | `true` (the stand-in's `maxCodePoint` is 120, which is ignored) |
| CF4 | `describe` of that fingerprint | `email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+` |
| CF5 | for each copy, the value at `copy.path` equals `copy.value` | yes (FK4, A-T03b) |
| CF6 | `applyShape('ashok.bhadra@example.com', copy.shape, 'email')` equals each `copy.value` | yes (SH tables, A-T03a) |
| CF7 | `SIGNATURE_RE` matches `signature`, and its groups equal `site` | yes (Y-T01b) |
| CF8 | `expiresAt` = `floor(1797517800000/1000) + CAPSULE_TTL_SECONDS` | 1798122600 |
| CF9 | the string `Tanvi`, `tanvi`, `Rathod`, `rathod`, `Outlook` or `outlook` appears anywhere in the file | **no** (canary, plan §4.3) |
| CF10 | `probes` | one probe, operator `lower` (`trim` and `nfc` give the same key; `canonical` equals `lower`) |

Why these key paths: copies are listed in walk order (4.4 step 1). `sk: "ACCOUNT"` and `userId` are `id` values and are kept as they are.

### 8.2 Hero episode (`fixtures/episodes/hero.sample.json`)

```json
{
  "v": 1,
  "app": "darwaza",
  "release": "dev",
  "tabId": "9f2b6c1d8e4a7035",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "trigger": {"kind":"request","t":6490,"method":"POST","route":"/api/app/signin","status":404,"ms":187,"spanId":"00f067aa0ba902b7","ref":"4bf92f3577b34da6a3ce929d0e0e4736"},
  "steps": [
    {"kind":"nav","t":310,"route":"/"},
    {"kind":"click","t":2140,"target":{"role":"link","label":"Sign in","name":null,"testId":"landing-signin"}},
    {"kind":"nav","t":2150,"route":"/signin"},
    {
      "kind": "input",
      "t": 6020,
      "target": {"role":"textbox","label":"Email","name":"email","testId":"signin-email"},
      "fp": {
        "v": 1,
        "kind": "email",
        "graphemes": 24,
        "codePoints": 24,
        "utf16": 24,
        "utf8Bytes": 24,
        "letters": 21,
        "capitals": 3,
        "digits": 0,
        "casePattern": "Title",
        "shape": "Xx+.Xx+@Xx+.x+",
        "leadingSpaces": 0,
        "trailingSpaces": 0,
        "innerSpaces": 0,
        "nbsp": 0,
        "zeroWidth": 0,
        "scripts": ["Latin"],
        "mixedScript": false,
        "normalization": "ascii",
        "maxCodePoint": 118,
        "codePointClass": "ascii",
        "commas": 0,
        "dots": 2
      },
      "secret": null,
      "pasted": 0,
      "edits": 1
    },
    {"kind":"click","t":6480,"target":{"role":"button","label":"Sign in","name":null,"testId":"signin-submit"}},
    {"kind":"request","t":6490,"method":"POST","route":"/api/app/signin","status":404,"ms":187,"spanId":"00f067aa0ba902b7","ref":"4bf92f3577b34da6a3ce929d0e0e4736"},
    {"kind":"flag","t":6690,"code":"NO_SUCH_ID"}
  ],
  "env": {"lang":"en-IN","tz":"Asia/Kolkata","viewport":{"w":1280,"h":720}}
}
```

| # | Fact | Value |
|---|---|---|
| EF1 | UTF-8 bytes | 1,380 (under `EPISODE_MAX_BYTES` 8,192) |
| EF2 | the input step's `fp` deep-equals the 8.1 fingerprint | yes: the browser and the server fingerprint the same typed value |
| EF3 | `edits: 1` | the browser autofill fired one `input` event; `pasted: 0` |
| EF4 | the `flag` step | The BTM SDK adds this step from its own fetch wrap (autoFlag), after any `/api/app/*` response with a 4xx status whose JSON body has a `code`. Darwaza never calls `btm.flag`, and BTM does not use `setApiObserver`. It is a step only (B12) |
| EF5 | `stepText` of the 7 steps | `Opened /` · `Clicked "Sign in" (link)` · `Opened /signin` · `Entered "Email" (email: 24 chars · 3 capitals)` · `Clicked "Sign in" (button)` · `POST /api/app/signin → 404 in 187 ms` · `App flagged NO_SUCH_ID` |
| EF6 | `isEpisode` | `true` |

### 8.3 Hero cause report (`fixtures/reports/hero.sample.json`)

Control 3/3; capitals 64/64; edge spaces 16/16; all-lowercase with no edge spaces 40/40; 3 + 15 rows × 8 = 123 replays. Checked by a simulation of the rules in 3.7 and 4.5, including FakeTable rule R3.

```json
{
  "v": 1,
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "spanId": "00f067aa0ba902b7",
  "field": "request.body.email",
  "verdict": "reproduced",
  "verdictText": "Reproduced with stand-ins.",
  "createdAt": "2026-12-17T14:31:05.000Z",
  "sha": {"capsule":"3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b","analyzer":"3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b","same":true},
  "control": {"runs":3,"sameFailure":3,"signature":"NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14"},
  "namesPerFlip": 8,
  "totalReplays": 123,
  "rows": [
    {"flip":"as-reported","label":"As reported (3 capitals)","group":"as-reported","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"","properties":["capital"]},
    {"flip":"lower","label":"All lowercase","group":"shape","casing":null,"param":null,"runs":8,"failed":0,"passed":8,"differentFailure":0,"inconclusive":0,"outcome":"passes","note":"fixes it","properties":[]},
    {"flip":"upper","label":"ALL UPPERCASE","group":"shape","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"","properties":["capital"]},
    {"flip":"first-capital-only","label":"Capital on first letter only","group":"shape","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"","properties":["capital"]},
    {"flip":"domain-capitals-only","label":"Capital in domain only","group":"shape","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"","properties":["capital"]},
    {"flip":"lower-trailing-space","label":"Lowercase + trailing space","group":"shape","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"also breaks it","properties":["edge-space"]},
    {"flip":"lower-leading-space","label":"Lowercase + leading space","group":"shape","casing":null,"param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"also breaks it","properties":["edge-space"]},
    {"flip":"to-nfd","label":"Decomposed accents (NFD)","group":"shape","casing":null,"param":null,"runs":0,"failed":0,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"n/a","note":"no accents in this value","properties":[]},
    {"flip":"shorter-local","label":"Shorter local part, recorded casing","group":"identity","casing":"recorded","param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"no effect","properties":["capital","length"]},
    {"flip":"shorter-local","label":"Shorter local part, lowercase","group":"identity","casing":"lower","param":null,"runs":8,"failed":0,"passed":8,"differentFailure":0,"inconclusive":0,"outcome":"passes","note":"no effect","properties":["length"]},
    {"flip":"other-domain","label":"Other domain, recorded casing","group":"identity","casing":"recorded","param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"no effect","properties":["capital","domain"]},
    {"flip":"other-domain","label":"Other domain, lowercase","group":"identity","casing":"lower","param":null,"runs":8,"failed":0,"passed":8,"differentFailure":0,"inconclusive":0,"outcome":"passes","note":"no effect","properties":["domain"]},
    {"flip":"plus-tag","label":"+tag, recorded casing","group":"identity","casing":"recorded","param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"no effect","properties":["capital","plus-tag"]},
    {"flip":"plus-tag","label":"+tag, lowercase","group":"identity","casing":"lower","param":null,"runs":8,"failed":0,"passed":8,"differentFailure":0,"inconclusive":0,"outcome":"passes","note":"no effect","properties":["plus-tag"]},
    {"flip":"digits","label":"Digits, recorded casing","group":"identity","casing":"recorded","param":null,"runs":8,"failed":8,"passed":0,"differentFailure":0,"inconclusive":0,"outcome":"fails","note":"no effect","properties":["capital","digits"]},
    {"flip":"digits","label":"Digits, lowercase","group":"identity","casing":"lower","param":null,"runs":8,"failed":0,"passed":8,"differentFailure":0,"inconclusive":0,"outcome":"passes","note":"no effect","properties":["digits"]}
  ],
  "rules": [
    {"property":"capital","label":"capitals","presentRuns":64,"presentFails":64,"absentRuns":56,"absentPasses":40,"kind":"primary"},
    {"property":"edge-space","label":"edge spaces","presentRuns":16,"presentFails":16,"absentRuns":104,"absentPasses":40,"kind":"also-fails"},
    {"property":"nfd","label":"accent form","presentRuns":0,"presentFails":0,"absentRuns":120,"absentPasses":40,"kind":"not-tested"},
    {"property":"length","label":"length","presentRuns":16,"presentFails":8,"absentRuns":104,"absentPasses":32,"kind":"no-effect"},
    {"property":"domain","label":"domain","presentRuns":16,"presentFails":8,"absentRuns":104,"absentPasses":32,"kind":"no-effect"},
    {"property":"plus-tag","label":"+tag","presentRuns":16,"presentFails":8,"absentRuns":104,"absentPasses":32,"kind":"no-effect"},
    {"property":"digits","label":"digits","presentRuns":16,"presentFails":8,"absentRuns":104,"absentPasses":32,"kind":"no-effect"}
  ],
  "headline": [
    "Every replay with a capital letter in the email failed (8 kinds of change × 8 names = 64/64).",
    "Every replay with a space at either end failed (16/16).",
    "Every all-lowercase replay with no edge spaces passed (40/40).",
    "Length, domain, +tag and digits made no difference."
  ],
  "sentence": "Every replay with a capital letter in the email failed (8 kinds of change × 8 names = 64/64). Every replay with a space at either end failed (16/16). Every all-lowercase replay with no edge spaces passed (40/40). Length, domain, +tag and digits made no difference.",
  "linkDiff": "sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.",
  "probeLine": "At crash time we checked 2 spellings: as typed (not found), lowercase (found).",
  "notTested": [
    "Decomposed accents (NFD): no accents in this value",
    "Combinations of two changes, except lowercase plus a space at one end."
  ],
  "clock": null,
  "honest": null,
  "wording": {
    "modelId": "apac.amazon.nova-micro-v1:0",
    "input": {
      "field": "email",
      "verdict": "reproduced",
      "rows": [
        {"change":"As reported (3 capitals)","failed":8,"runs":8,"note":""},
        {"change":"All lowercase","failed":0,"runs":8,"note":"fixes it"},
        {"change":"ALL UPPERCASE","failed":8,"runs":8,"note":""},
        {"change":"Capital on first letter only","failed":8,"runs":8,"note":""},
        {"change":"Capital in domain only","failed":8,"runs":8,"note":""},
        {"change":"Lowercase + trailing space","failed":8,"runs":8,"note":"also breaks it"},
        {"change":"Lowercase + leading space","failed":8,"runs":8,"note":"also breaks it"},
        {"change":"Shorter local part, recorded casing","failed":8,"runs":8,"note":"no effect"},
        {"change":"Shorter local part, lowercase","failed":0,"runs":8,"note":"no effect"},
        {"change":"Other domain, recorded casing","failed":8,"runs":8,"note":"no effect"},
        {"change":"Other domain, lowercase","failed":0,"runs":8,"note":"no effect"},
        {"change":"+tag, recorded casing","failed":8,"runs":8,"note":"no effect"},
        {"change":"+tag, lowercase","failed":0,"runs":8,"note":"no effect"},
        {"change":"Digits, recorded casing","failed":8,"runs":8,"note":"no effect"},
        {"change":"Digits, lowercase","failed":0,"runs":8,"note":"no effect"}
      ],
      "headline": [
        "Every replay with a capital letter in the email failed (8 kinds of change × 8 names = 64/64).",
        "Every replay with a space at either end failed (16/16).",
        "Every all-lowercase replay with no edge spaces passed (40/40).",
        "Length, domain, +tag and digits made no difference."
      ],
      "linkDiff": "sign-up stored the email in lowercase; sign-in looked it up with 3 capitals."
    },
    "reply": "In every replay, sign-in failed when the email had a capital letter or a space at either end, and worked when it was all lowercase. Users whose browser fills in capitals can't sign in.",
    "accepted": true,
    "rejectedBecause": null,
    "shown": "In every replay, sign-in failed when the email had a capital letter or a space at either end, and worked when it was all lowercase. Users whose browser fills in capitals can't sign in.",
    "ms": 812
  },
  "ms": 412
}
```

| # | Fact | Value |
|---|---|---|
| RF1 | UTF-8 bytes | 8,153 |
| RF2 | `totalReplays` = 3 + (number of rows with `runs > 0`) × 8 = 3 + 15 × 8 | 123 |
| RF3 | `capital` present: as-reported, upper, first-capital-only, domain-capitals-only and the 4 identity "recorded casing" rows = 8 rows × 8 | 64 runs, 64 failed |
| RF4 | `edge-space` present: the two space rows | 16 runs, 16 failed |
| RF5 | rows with neither property: lower and the 4 identity "lowercase" rows = 5 rows × 8 | 40 runs, 40 passed |
| RF6 | the ALL UPPERCASE and edge-space rows reach `failed` (not `inconclusive`) | because of FakeTable rule R3 (4.3); each such run's `assumptions` holds the R3 sentence |
| RF7 | `checkWording(wording.reply, wording.input)` | `{ accepted: true, rejectedBecause: null }` (K1) |
| RF8 | `wording.modelId` | an example only (UNVERIFIED); the real value is whatever `BEDROCK_MODEL_ID` holds |
| RF9 | `createdAt`, `ms`, `wording.ms` | example values; tests never compare them (CE tests compare the other fields) |

### 8.4 Hero ticket (`fixtures/tickets/hero.sample.json`)

Y-T01b assembles this file from the three objects above. It is one JSON object with exactly these keys, in this order:

| Key | Value |
|---|---|
| `v` | `1` |
| `id` | `"4bf92f3577b34da6a3ce929d0e0e4736"` |
| `capsule` | the 8.1 object, unchanged |
| `otherCapsules` | `0` |
| `episode` | the 8.2 object, unchanged |
| `analysis` | the 8.3 object, unchanged |
| `reported` | `false` |

- It is exactly what `ticketFromItems` returns for the items of TK2 (6.3), and the 200 body of `GET /api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736` after "Send" and "Find causes".
- UTF-8 bytes of `JSON.stringify(ticket)`: 12,523.
- The pretty file uses `JSON.stringify(ticket, null, 2)` plus a final newline.

### 8.5 Hero replay event (`events/4bf92f3577b34da6a3ce929d0e0e4736.json`)

This is what `npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736` writes (B-T13): `{ ...eventFromCapsule(capsule), __btm: replayBlockOf(capsule) }` (4.3), saved with `JSON.stringify(x, null, 2)` plus a final newline. It is git-ignored; it is shown here so the CLI test (CL5) and the Finch smoke test have an exact target.

```json
{
  "version": "2.0",
  "routeKey": "POST /api/app/signin",
  "rawPath": "/api/app/signin",
  "rawQueryString": "",
  "headers": {"content-type":"application/json","traceparent":"00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"},
  "pathParameters": {},
  "body": "{\"email\":\"Ashok.Bhadra@Example.com\"}",
  "isBase64Encoded": false,
  "requestContext": {"routeKey":"POST /api/app/signin","requestId":"replay-00f067aa0ba902b7","timeEpoch":1797517800000,"http":{"method":"POST","path":"/api/app/signin"}},
  "__btm": {
    "v": 1,
    "ref": "4bf92f3577b34da6a3ce929d0e0e4736",
    "signature": "NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14",
    "gitSha": "3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b",
    "instant": {"timeEpoch":1797517800000,"tz":":UTC"},
    "dbTape": [
      {"i":0,"op":"GetItem","table":"AppTable","input":{"Key":{"pk":"ACCT#Ashok.Bhadra@Example.com","sk":"ACCOUNT"}},"outcome":{"kind":"not-found"}}
    ],
    "probes": [
      {"ofCall":0,"operator":"lower","table":"AppTable","key":{"pk":"ACCT#ashok.bhadra@example.com","sk":"ACCOUNT"},"found":true,"item":{"pk":"ACCT#ashok.bhadra@example.com","sk":"ACCOUNT","userId":"u_7c1e4a9b2d5f8036"}}
    ],
    "expectation": null
  }
}
```

- UTF-8 bytes (compact): 1,110.
- Replaying it in plain Node (`npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736`) prints the three lines of 4.8 and exits 0.
- With `sam local invoke AppFn -e events/4bf92f3577b34da6a3ce929d0e0e4736.json --env-vars replay.env.json`, AppFn writes one `BTM_REPLAY` line with `result: "reproduced"` and returns the 404 body.

---

## 9. Stubs and fallbacks

### 9.1 Test-only hero handler (`packages/causes/test/fixtures/hero-handler.ts`, A [A-T04a])

**Why it exists.** `@btm/causes` may not import `@darwaza/api` or `@btm/darwaza-btm` (1.5 rule 2). Its tests still need an app with the hero bug. This file is that app: the same mistake as `signIn`, in about 20 lines, test-only. It is never imported from any `src/` folder.

```ts
export const HERO_TEST_SIGNATURE = 'NO_SUCH_ID @ signIn, packages/causes/test/fixtures/hero-handler.ts:14';
export const HERO_OPTIONS: WithTimeMachineOptions;   // { app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'AppTable' } }
export const heroApp: AppHandler;
export const heroTarget: ReplayTarget;               // { app: heroApp, btmOptions: HERO_OPTIONS }
export function heroTestCapsule(): Capsule;
```

`heroApp(event)`, exact behaviour:
1. Parse the event's body as JSON (a missing body counts as `null`). If the body has no string `email`, throw `BAD_EMAIL` (400).
2. Return the result of `signIn` with that email. `signIn` is a module-level async function named exactly `signIn`, so signatures name it.
3. In `signIn`: take the active table with `activeFakeTable()` (from `@btm/replay`). If there is none, throw a plain `Error` with the message `hero-handler runs only inside a replay`. There is no SDK and no network.
4. Look up the row with the table's `get`, on `AppTable`, key `pk` = `'ACCT#' + email` and `sk` = `'ACCOUNT'`. The email is used exactly as given: that is the bug.
5. No row → throw `NO_SUCH_ID` (404). That throw is on **line 14** of the file. Pad with comment lines if needed.
6. Else return `jsonResult` with status 200 and a body holding only the row's `userId`.

`heroTestCapsule()`:
- Returns a deep copy of `fixtures/capsules/hero.sample.json` (read once with `readFileSync`, path built from `import.meta.dirname`).
- `signature` and `site` are replaced by what the current code produces. When the module loads, it replays the sample once (`runReplay` with `heroTarget`, the sample's `eventFromCapsule` and `replayBlockOf`, using a top-level `await`). It copies the outcome's `signature`, and sets `site` from the `SIGNATURE_RE` groups, or `null` for `@ unknown`.
- So the tests pass on Thursday with the `site.ts` stub (`NO_SUCH_ID @ unknown`) and after A-T10 (`HERO_TEST_SIGNATURE`, checked by CE0).

The twin for the replay package: `packages/replay/test/fixtures/hero-app.ts` (A [A-T01b]) exports `heroApp` and `HERO_OPTIONS` with exactly steps 1 to 6 above, its own `throw` also on line 14. It is used by RR1 to RR6 (4.3). The two files are copies on purpose: tests never import across packages except through package roots (1.5 rule 4).

**Done when:** CE1 to CE10 pass with `heroTarget`. Adding a line above line 14 makes CE0 fail (after A-T10).
**Do NOT:** import this file from `src/`; give it a database client; change the line of the `throw` without updating CE0.

### 9.2 Samarth's local mock API (`apps/web/mock/server.ts` and `mock/routes.ts`, B [B-T02M]; later routes B-T18 to B-T21b)

**Why it exists.** Samarth builds the UI on Windows on Thursday before any stack has real data, and must never depend on Yuvraj's deploy. The mock answers the six `/api/btm/*` routes of section 5 itself, with the 8.x fixtures. It forwards every `/api/app/*` request to Darwaza's real local API on `127.0.0.1:8780` (`npm run local -w @darwaza/api`) and adds the `x-btm-*` headers a deployed AppFn would add. Vite proxies `/api` to the mock on 8787 whenever `BTM_API_URL` is not set (2.6).

Settings:
- **Files:** `mock/routes.ts` holds the pure answer function for `/api/btm/*` (request in, status, headers and body out) and the pure `decorateAppResponse` (below), so both are tested without a network; `mock/server.ts` is the `node:http` listener around them and does the forwarding of `/api/app/*`.
- **Tool:** `node:http` only (no Express, no new dependency). Run with `npm run mock`. It listens on `127.0.0.1:8787` and prints `mock API on http://127.0.0.1:8787`. It logs one line per request, `<METHOD> <path> -> <status>` (`console` is allowed in `apps/web/mock/**`, 2.4).
- **Types (DECIDED HERE):** the file's first line is `/// <reference types="node" />`. `@btm/web`'s tsconfig lists only `vite/client` types (2.3), and this line lets `tsc` see `node:http` without a config change.
- **Data:** at start it reads `fixtures/tickets/hero.sample.json`, `fixtures/reports/hero.sample.json` and `fixtures/episodes/hero.sample.json`, with paths built from `import.meta.dirname` (`../../../fixtures/...`). It never writes files.
- **State:** in memory only, reset on restart:
  - `deleted` (boolean);
  - `analysed` (boolean);
  - `episode` (starts as the 8.2 object).

  Guest passes, accounts and profiles live in Darwaza's local API, in its own in-memory table, which starts with `SEED_ITEMS` and is reset when that server restarts.
- **Every ref points at the hero ticket** `4bf92f3577b34da6a3ce929d0e0e4736`, whatever bug produced it. The mock is for UI work, not for checking causes.
- **Response details:** every response is JSON with `content-type: application/json; charset=utf-8`. The mock's own `/api/btm/*` 4xx bodies use `ERROR_MESSAGES` from `@btm/shared`. There are no artificial delays, except analyze.

| Route | Request | Response |
|---|---|---|
| any `/api/app/*` path | any | forwarded to `http://127.0.0.1:8780` with the same method, path, query and body, and only the request headers `content-type` and `x-darwaza-user` when present (use global `fetch` or `node:http`; never set `DARWAZA_LOCAL_PORT`). The mock returns the upstream status and body with `content-type: application/json; charset=utf-8`, decorated by `decorateAppResponse` (below). If the forward fails (nothing listens on 8780), the mock answers 503 `{"message":"Service Unavailable"}` and logs `<METHOD> <path> -> 503` |
| `POST /api/btm/episodes` | over 8,192 bytes | 413 `TOO_LARGE` |
| | not JSON | 400 `BAD_JSON` |
| | `v !== 1` or `traceId` not `TRACE_ID_RE` | 400 `BAD_EPISODE` (the mock checks only these two; the real `isEpisode` is stricter) |
| | `traceId` is not the hero ref, or `deleted` | 404 `NO_SUCH_TICKET` |
| | otherwise | 201 `{"ok":true,"ticket":<traceId>}`; keeps the body as `episode` |
| `GET /api/btm/tickets/{id}` | `id` not `TRACE_ID_RE` | 400 `BAD_ID` |
| | not the hero ref, or `deleted` | 404 `NO_SUCH_TICKET` |
| | otherwise | 200: the 8.4 ticket with `episode` = the state's `episode` and `analysis` = the 8.3 object if `analysed`, else `null` |
| `DELETE /api/btm/tickets/{id}` | `id` not `TRACE_ID_RE` | 400 `BAD_ID` |
| | hero ref, not yet deleted | 200 `{"deleted":3}`; sets `deleted` |
| | otherwise | 200 `{"deleted":0}` |
| `POST /api/btm/tickets/{id}/analyze` | `id` not `TRACE_ID_RE` | 400 `BAD_ID` |
| | not the hero ref, or `deleted` | 404 `NO_SUCH_TICKET` |
| | `id` is the hero ref and `analysed` is false | waits 1,500 ms, sets `analysed`, 200 with the 8.3 object and `x-btm-cache: miss` |
| | `analysed` is true | 200 at once with `x-btm-cache: hit` |
| `GET /api/btm/playground` | — | 200 `{"v":1,"cards":[<the bug 1 card of 5.3.11 with ticketId = hero ref>]}`. The Playground page shows the imported-resident button even so (5.1), and with the mock it leads to Darwaza's real 500 for `u_00000000000000a4` (seeded in Darwaza's local table), which decoration rule 5 turns into a 500 with `ref` and `x-btm-ref` |
| `POST /api/btm/reports` | not JSON | 400 `BAD_JSON` |
| | `traceId` not `TRACE_ID_RE` | 400 `BAD_ID` |
| | otherwise (any valid `traceId`) | 201 `{"ref":"4bf92f3577b34da6a3ce929d0e0e4736"}`: always the hero ref, so the ticket link opens (B-T18 rule 4; MK19, MK20) |
| anything else | — | 404 `{"code":"NOT_FOUND","message":"No such route"}` |

**Decoration of forwarded `/api/app/*` answers** (DECIDED HERE). `mock/routes.ts` exports this pure function, tested without a network (one test per rule below):

```ts
export function decorateAppResponse(
  req: { method: string; path: string; body: string },
  upstream: { status: number; body: string },
): { status: number; headers: Record<string, string>; body: string };
```

The headers it returns always include `content-type: application/json; charset=utf-8`. Match the first rule that fits:
1. upstream 404 with body `code` `NO_SUCH_ID`, and the request body's `email` is exactly `quota@example.com` → add `x-btm-status: quota`.
2. the same, with `email` exactly `notstored@example.com` → add `x-btm-status: not-stored`.
3. any other upstream 404 `NO_SUCH_ID` → add `x-btm-ref: 4bf92f3577b34da6a3ce929d0e0e4736`.
4. upstream 400 with `code` `DISPOSABLE_EMAIL` → add `x-btm-ref: 4bf92f3577b34da6a3ce929d0e0e4736`.
5. any upstream 500 → the body becomes `{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}`, and add `x-btm-ref: 4bf92f3577b34da6a3ce929d0e0e4736`.
6. anything else → unchanged.

`mock/server.ts` does the forwarding and calls `decorateAppResponse` on the upstream answer.

Special emails for UI work: `Test.User@Example.com` (the hero path: sign-up stores emails in lowercase, so this always gives 404 `NO_SUCH_ID`), `quota@example.com`, `notstored@example.com`, `someone@mailinator.com` (real bug #6 400). `taken@example.com` is no longer special: to see 409 `ALREADY_REGISTERED`, sign up the same email twice. Any email that was never signed up also gives the captured 404, as on a deployed stack.

**Done when:** the human runs three commands, each in its own terminal: `npm run local -w @darwaza/api` (prints `Darwaza local API on http://127.0.0.1:8780 (in-memory table, 2 seeded residents)`), then `npm run mock`, then `npm run dev` (no `BTM_API_URL` in `.env.local`). The AI runs none of the three (AGENTS R28). Signing in as `Test.User@Example.com` then shows the consent preview. "Send" then opens `/ticket/4bf92f3577b34da6a3ce929d0e0e4736` with 7 steps, and "Find causes" fills the causes table after about 1.5 s.
**Do NOT:** import `@btm/node`, `@btm/replay`, `@btm/causes` or any AWS SDK in the mock; import `@darwaza/api`, `@darwaza/web` or any file under `darwaza/` in the mock (reach Darwaza only over HTTP); add Express or any other package; bind to `0.0.0.0`.
**If stuck** on Windows paths: build every path with `new URL('../../../fixtures/...', import.meta.url)` and `fileURLToPath`; never join strings with `/` or `\`.

### 9.3 Other stubs and fallbacks

Deleted row "Darwaza routes 3 to 6": all six Darwaza routes and all six bugs answer from the first deploy. The playground still shows a card only for pinned bugs (5.3.11).

| Item | Stub or first version | Replaced by | If the real one is late |
|---|---|---|---|
| `siteFromStack` (`packages/shared/src/site.ts`) | Y-T01b: returns `null`, so signatures end in `@ unknown` | A-T10 (Fri 11:30–13:00) | Signatures stay `@ unknown`: the ticket shows "Where it failed: unknown" and no permalink. The engine works unchanged |
| `withTimeMachine` side effects | Y-T04a: the stubs of 4.2 (`createWithTimeMachine`) | Y-T06b (Thu 17:00–18:00) | No capsule is stored. `BTM_CRASH` still prints. The T2 gate (1) fails, so follow plan §8 "If T2 fails" |
| `fixtures/*/hero.json` | Y-T01b: copies of the samples | Y-T08 (capsule, episode, ticket), A-T07 (report) | Everyone keeps using the samples. The engine runs on `hero.sample.json` only after A-T10 (4.5 Done when) |
| AnalyzeFn route | A-T06 shell (router answers 404 `NOT_FOUND` for the route) | A-T09a and A-T09b (Fri 09:15–11:30) | F1 gate fallback: B renders the analysis from engine JSON (`fixtures/reports/hero.json`) |
| Bedrock wording | none; `wording: null` | A-T11b | The page shows `CauseReport.sentence` and hides the chip (plan §8 S1) |
| CloudFront (`WithCdn`) | dev stacks use the Vite proxy | B-T11a, B-T11b | Amplify Basic fallback (plan §12); same-origin rules of 5.0 still hold |
| `sam local invoke` on a Mac | Finch 1.19 | — | Docker Desktop (plan §13.4) |
| #3 night capture | — | A-T22 (Sun 00:30–00:50) | A daytime capsule replayed with the sweep, labelled "clock set by replay" (plan §6.3 #3) for the video only. The pin script has no clock option, so a daytime #3 ticket is not pinned |
| Node type stripping across workspaces | Y-T01a checks it (2.5, WS1) | — | Add `tsx` by a `contract:` PR (2.5) |
| Windows deploy at T1 | B-C02 tries for 30 minutes | — | Sachin deploys `btm-b` from his Mac (plan §8) |

---

## 10. Tasks, owners and due times

> **Schedule rule (Yuvraj, Dec 17).** Work started at about 16:00 IST on Thursday, not 08:00. The clock times in this section are now only a guide to order and size. Everyone does their cards in order. A time-based trigger or fallback ("if X is not merged by HH:MM", "at 09:30 do Y", "post at 09:00") does NOT fire on the clock: ask Yuvraj in the team chat instead. Event-based instructions ("when Y-T01a is merged, do Z") still apply.

### 10.1 How to read this section

1. **Task ids.**
   - `Y-Txx` is Yuvraj's, `A-Txx` is Sachin's, `B-Txx` is Samarth's (1.1). Numbers follow plan §8 order.
   - **Split ids.** A card that runs over 90 minutes is split into lettered parts, each its own branch and PR: `Y-T01a` and `Y-T01b`, `A-T03a` and `A-T03b`, `B-T03a` and `B-T03b`, and so on. `B-T02M` is the mock API part of B-T02. A split id is always written with its letter. A line that means both parts names both, for example "A-T03a and A-T03b". The part that produces a given item is named in 10.3.
   - **Card headings are the source of truth** for ids, times and PR titles. 10.2 copies them; if they ever differ, the plan's heading wins.
   - `B-Cxx` (Samarth) are checkpoints, calls and deploys with no code task id; `JOB-*` (Yuvraj) are his non-code jobs (handoff call, audit, video, writeup, submission). `JOB-README` is the one JOB with a PR.
   - `A-T22` to `A-T29` are Sachin's Saturday-night, Sunday, billing and Friday-review cards (PLAN-A).
2. **Branches.** One branch and one PR per task or part: `<letter>/<ID>-<slug>`, for example `y/Y-T01a-skeleton`, `a/A-T03a-fake-shapes`, `b/B-T03a-sdk-steps` (REPO-SETUP 6.1). The card's Steps give the exact name. A follow-up gets its own branch.
   - Every branch starts from an up-to-date `origin/main`, except a stacked branch. The next lettered part of a split card may branch from the previous part's branch while that part's PR is still open. So may a Saturday chain step that its plan names. Its PR still targets `main`.
   - A card whose "Before you start" says **Stack on `<branch>`** may also branch from one of its owner's earlier branches (usually the previous card's) (AGENTS R23). It opens its PR only after the earlier PR merges and `origin/main` is merged in.
   - Once an earlier PR merges, the human (never the AI) runs, on each open later branch: `git fetch origin`, then `git merge --no-edit origin/main`, then `git submodule update --init`, then `npm ci`, then pushes. Never rebase. `git submodule update --init` fills `darwaza/` the first time and does nothing after that. If you skip it, `npm ci` fails because the workspaces `darwaza/apps/darwaza-api` and `darwaza/apps/darwaza-web` are empty folders. The AI may run only `git submodule status`, and only to check the result: one line that starts with a space (not `-` or `+`), then `619c1d8`, and has ` darwaza` after the full sha. Ignore any text in parentheses after `darwaza`.
3. **Commits.** The AI stops at every checkpoint (START-HERE). The human runs the git commands. PRs merge with a merge commit, never squash or rebase. Only Yuvraj merges into `main` or pushes to it (ruleset `main`: 1 approval, checks `check` and `guard`). Sachin and Samarth approve each other's PRs; any teammate's approval counts. Where a card says Sachin or Samarth merges, Yuvraj merges instead.
4. **"Due"** means the PR is **merged into `main`** by that time (IST). A task with no code (a deploy or rehearsal) is due when its result is posted in the team chat. A card opens its PR at least 20 minutes before its due time, for CI and review; the card's PR step gives that time.
5. **Thursday morning.**
   - BOOT is done (10.2 BOOT row). Sachin and Samarth each clone once:
     ```
     git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git
     cd bug-time-machine
     git config submodule.recurse true
     ```
     On Windows, run `git config --global core.longpaths true` before cloning. If you cloned without submodules, run `git submodule update --init`. `darwaza/` is read-only for every person except Yuvraj and for every AI; an AI may run only `git submodule status` on it.
   - A-T01a and B-T01a both start at 08:50, after the REPO-SETUP section 5 tests of A-C01 and B-C01. A-T01a's first step is the human's: Sachin runs V21 and V22 (08:50–09:00). (V24 is deleted: there is no tag ruleset.) They work on branches cut from `main` at BOOT's last commit `41ab1d3`, before `main` has any package files.
   - **Y-T01a merges by 09:30.** It holds the root `package.json` with the explicit workspace list of the 10.2 Y-T01a row (it includes `darwaza/apps/darwaza-api` and `darwaza/apps/darwaza-web`) and Darwaza's `overrides`, every BTM workspace with its `typecheck` and `test` scripts (2.8; the two Darwaza workspaces already have theirs and are never edited), the shared types and constants (section 3), the root `.npmrc` (1.2) and the final CI. Once Y-T01a is merged (planned 09:30), Sachin and Samarth merge `main` into their branch (`git fetch origin`, then `git merge --no-edit origin/main`, never rebase), run `git submodule update --init`, then run `npm ci`, then follow their card's 09:30 step. Their tests run for real from then. `npm test` also runs Darwaza's own tests (`@darwaza/api`, `@darwaza/web`); they pass on the pinned commit. They do not run `npm run check` at 09:30: a red `check` is expected while BTM stubs still throw "not implemented". DECIDED HERE.
   - Y-T01b (shared helpers, fixtures, `scripts/guard.ts`, root `tsconfig.json`) merges by 10:00. They merge `main` again once it is merged.
6. **Times** are from plan §8, except the deviations in rule 7. If a gate fails (T1, T2, F1, F2, S1, S2), plan §8 says what moves.
7. **Deviations from plan §8 (DECIDED HERE).**
   - The SDK fetch wrapper (B-T03b) merges at Thu 15:30, not in plan §8's 11:00–13:30 SDK slot. Nothing before B-T04 needs it; B-T03a (ring, ids, inputs, clicks) keeps the 13:30 slot.
   - Plan §8 has one skeleton-and-helpers block (08:50 to about 10:30). Here it is split into Y-T01a (merged 09:30) and Y-T01b (merged 10:00), so tests can run from 09:30 (rule 5). Y-T02 runs 10:00–10:30.
   - Sachin's Thursday: `refake` is its own card, A-T03c, so A-T04a to A-T06 run 25 minutes later than plan §8, and A-T08 runs before A-T07 in the evening. Samarth's ticket page v0 is B-T08's first checkpoint, and his pin script is its own card, B-T21c, on Saturday evening. The 10.2 notes give the times.

### 10.2 Task list

Generated from the `###` card headings of PLAN-A, PLAN-B and PLAN-Y (Dec 8): one row per card or lettered part, with the heading's times. Each branch slug is the one the card's Steps give; the full branch is `<letter>/<ID>-<slug>`. If a card's time changes, change it in the plan and here in the same PR. "Sections" points into this file.

**Thursday Dec 17** (all three; Y-T01a starts at 08:50 after the repo runbook)

| ID | Who | When | Branch slug | What (files) | Sections | Done when |
|---|---|---|---|---|---|---|
| A-T28 | A | 07:45 (then daily) | (no PR) | Daily billing check | plan §13 | The day's BL1–BL3 numbers posted |
| BOOT | Y | DONE Thu Dec 17, 15:12–15:50 | (no PR) | DONE by Claude Code at Yuvraj's request, as direct pushes to `main`: `4481850` "docs: plans written before the event"; `6e1a9b7` "chore: fill in real GitHub logins"; `c1d23fe` "ci: CODEOWNERS, check and guard workflows" (bootstrap `ci.yml` with `submodules: true` on checkout); `41ab1d3` "chore: mount Darwaza (demo app built before the event) at darwaza/" (submodule from `https://github.com/Yuvii2109/darwaza`, pinned at `619c1d8`). Ruleset `main` (id 29792266) is on. No AI runs the submodule commands | — | Done: CI green on `c1d23fe` and `41ab1d3`; `git submodule status` prints one line that starts with a space, then `619c1d8`, and has ` darwaza` after the full sha |
| B-C01 | B | 08:00–08:50 | (no PR) | Kickoff, clone (the commands in 10.1 rule 5), rules tests (REPO-SETUP 5) | — | Every expected refusal happened |
| A-C01 | A | 08:30–08:50 | (no PR) | Ruleset tests V2, V4, V8, V9, V10, V12, V13, V15, V16, V17 (REPO-SETUP 5) | — | The result line is in the team chat before A-T01a starts; every test PR and test branch is closed or deleted |
| A-T01a | A | 08:50–10:05 | `fake-table` | V21 and V22 first (08:50–09:00, the human's). `packages/replay`: `errors.ts`, `fake/canonical.ts`, `fake-table.ts`, their `index.ts` lines, `test/fake-table.test.ts` | 4.3, 4.4 `canonical.ts` | FT1–FT19 pass (FT13–FT19 are in PLAN-A); PR by 10:05; merged by 11:10 |
| Y-T01a | Y | 08:50–09:30 | `skeleton` | (1) Root `package.json` with `workspaces` listed explicitly, no globs, in this order: `packages/shared`, `packages/node`, `packages/replay`, `packages/causes`, `packages/browser`, `apps/darwaza-btm`, `apps/web`, `services/btm-api`, `services/analyze`, `services/control`, `tools/cli`, `darwaza/apps/darwaza-api`, `darwaza/apps/darwaza-web`; and `"overrides": { "@aws-sdk/util-dynamodb": "3.996.9" }`, copied from Darwaza. (2) Root devDependencies at Darwaza's exact pins: typescript 6.0.3, typescript-eslint 8.74.0, eslint 10.16.0, @eslint/js 10.0.1, @types/node 24.19.4; esbuild 0.28.2 and fast-check 4.11.x as before. (3) `eslint.config.js` with `darwaza/**` in its `ignores`. (4) No root `tsconfig.json`; the root `.npmrc` and the `.gitignore` entries of 1.2. (5) Every BTM workspace gets `package.json` (with `typecheck` and `test`), `tsconfig.json` and `README.md`; every BTM workspace except `@btm/shared` also gets `test/workspace.test.ts` (ten workspaces). The Darwaza wiring workspace is `apps/darwaza-btm` (`@btm/darwaza-btm`, dependency `"@darwaza/api": "1.0.0"`, `exports` `{ ".": "./src/handler.ts" }`). `services/control` is workspace `@btm/control`, created empty here (Y-T10a adds its files). Create no `apps/darwaza-api` or `apps/darwaza-web` at the repo root. (6) `@btm/web` adds the dependency `"@darwaza/web": "1.0.0"` and uses Darwaza's pins: react and react-dom 19.3.1, vite 8.4.1, @vitejs/plugin-react 6.3.1, @types/react 19.3.3, @types/react-dom 19.3.0. (7) Every AWS SDK package is at 3.1185.0. (8) `packages/shared`: `types.ts`, `constants.ts` (with `GITHUB_REPO = 'Yuvii2109/darwaza'` in place of the `'ORG/REPO'` of 3.12), two-line `index.ts`, `test/constants.test.ts`. (9) Final `ci.yml` (by hand); its `actions/checkout@v6` step keeps `submodules: true` next to `persist-credentials: false` (BOOT's bootstrap `ci.yml` already has it). Create or edit nothing under `darwaza/` | 1, 2, 3 | CI `check` green; CN1, CN2 pass; WS1, WS2 pass in the ten other workspaces (the type-stripping check of 2.5); `node node_modules/esbuild/bin/esbuild --version` prints `0.28.2`; `npm test` also runs `@darwaza/api` and `@darwaza/web` tests and they pass; `git submodule status` is unchanged |
| B-T01a | B | 08:50–10:10 | `fingerprint` | `packages/shared/src/fingerprint.ts`, `test/fingerprint.test.ts`, one `index.ts` line | 3.2, 4.1 | F1–F24, M1–M5 and PLAN-B's FE1–FE46, ME1–ME12 pass; PR by about 10:20; merged by 11:00 |
| Y-T01b | Y | 09:30–10:00 | `shared-helpers` | `packages/shared`: `errors`, `http`, `ids`, `signature`, `site.ts` stub, five more `index.ts` lines, their tests and `fixtures.test.ts`; `fixtures/*` samples and `hero.json` copies; `events/.gitkeep`; `scripts/guard.ts`; root `tsconfig.json` and the root `tsc` step | 2.3, 2.7, 4.1, 7.4, 8 | H1–H7, I1–I8, SG1–SG9, AE1–AE5, FX1–FX6 pass; `npm run typecheck` checks `scripts/` |
| Y-T02 | Y | 10:00–10:30 | `sam-v0` | `template.yaml` v0 (3 functions, 2 tables, HTTP API with all 12 routes and the throttle mapping, log groups, parameters, outputs, both CDN marker pairs), `samconfig.toml`, `replay.env.json`, `.env.local.example`, `scripts/deploy.ts`; a placeholder `handler.ts` only for BtmApiFn (`services/btm-api/src/handler.ts`) and AnalyzeFn (`services/analyze/src/handler.ts`) that answers every route with 404 `NOT_FOUND` (DECIDED HERE: B-T06b and A-T06 replace them). AppFn has no placeholder. Its `CodeUri` is `apps`, its esbuild `EntryPoints` is `[../darwaza/apps/darwaza-api/src/lambda.ts]` and its `Handler` is `lambda.handler`: Darwaza's own plain `handler` (`@darwaza/api/lambda`). Y-T05a changes these two values to `[apps/darwaza-btm/src/handler.ts]` and `handler.handler`. In `scripts/deploy.ts`, the `GitSha` parameter value is `git -C darwaza rev-parse HEAD` | 5.0, 5.2, 6.1, 7 | TV1–TV3 (`sam validate --lint` passes; `sam build --build-in-source` succeeds), DP1 and DP2 pass before approval (the PR opens by 10:10, right after COMMIT 1); DP3–DP6 run after T1, results posted by 11:30 |
| A-T01b | A | 10:05–10:40 and 11:00–11:15 | `replay-run` | `packages/replay`: `replay-middleware.ts`, `event.ts`, `run-replay.ts` (no clock yet), their `index.ts` lines, `test/fixtures/hero-app.ts`, and their tests | 4.3, 9.1 | MW1–MW6, RR1–RR5, L1–L5 and PLAN-A's MW7, MW8, EV1–EV4, RX1–RX5 pass; PR by 11:15; merged by 12:15 |
| B-T01b | B | 10:10–10:45 | `describe` | `packages/shared/src/describe.ts`, `test/describe.test.ts`, one `index.ts` line | 3.2.2, 4.1 | D1–D24, ST1–ST10 and PLAN-B's DE1–DE46 pass; PR by 10:45 (before B-C02); merged by 12:00 |
| Y-T03 | Y | 10:30–11:00 | `deploy-doc` | First deploy to `btm-yuvraj`; `docs/DEPLOY.md` (Mac and PowerShell steps). `docs/DEPLOY.md` starts both the Mac and the PowerShell steps with `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git`, then `cd bug-time-machine`, then `git config submodule.recurse true` (Windows: `git config --global core.longpaths true` before cloning; in an existing clone: `git submodule update --init`), before `npm ci` | 7.4 | `Deployed btm-yuvraj at <sha>`; `POST <ApiUrl>/api/app/signin` with body `{"email":"a@example.com"}` answers 404 `{"code":"NO_SUCH_ID","message":"No account with this email"}` with no `x-btm-ref` and no `x-btm-status` header. This is Darwaza's plain handler on an empty table; BTM headers appear only after Y-T05a is deployed |
| A-T02 | A | 10:40–11:00 | (no PR) | Check SAM CLI 1.174.x and Finch 1.19 on Sachin's Mac; **T1**: deploy `btm-a` at 11:00 | 7.4 | `Deployed btm-a at <sha>` posted |
| B-C02 | B | 10:45–11:30 | (no PR) | **T1**: deploy `btm-b` from Windows (Sachin deploys it if Windows fails for 30 min) | 7.4 | `Deployed btm-b at <sha>` and the smoke test's 404 `{"code":"NO_SUCH_ID","message":"No account with this email"}` posted |
| Y-T04a | Y | 11:00–12:15 | `time-machine-core` | `packages/node`: `context.ts`, `headers.ts`, `log.ts`, `recorder.ts` (record mode), `safe-handler.ts`, `scrubber.ts` (interface only), `with-time-machine.ts` (classification, stub deps), `index.ts` | 4.2 | HD1–HD2, RC1–RC3, TM2, TM5, TM6 and the SA rows pass |
| A-T03a | A | 11:15–12:20 | `fake-shapes` | `packages/replay/src/fake/`: `paths.ts`, `classify.ts`, `shape.ts`, `names.ts`, `domains.ts`; their `index.ts` lines; `test/classify.test.ts`, `shape.test.ts`, `names.test.ts` | 3.5.1, 4.4 | CK1–CK20 (10.4), SH1–SH13 and PLAN-A's LR1–LR4, PA1–PA4, ND1–ND4, DM1–DM6 pass; PR by 12:20 |
| B-T02 | B | 11:30–12:00 | `web-scaffold` | `apps/web`: `index.html`, `vite.config.ts` (port 5173, the proxy order of 2.6, plus `resolve.dedupe: ['react', 'react-dom']`), `src/main.tsx`, `src/App.tsx` (the Shell: `#/ticket/:id` and `#/playground` render BTM pages; every other hash renders `<App/>` imported from `@darwaza/web/app`), `src/routes.ts` (5.1; `WEB_ROUTE_PATHS` built from `DARWAZA_ROUTE_PATHS` of `@darwaza/web/routes`), `src/copy.ts`, `src/styles.css`. No `src/screens/` folder: Landing and the six other Darwaza screens come from `@darwaza/web/app` | 2.6, 5.1 | WR1–WR9 pass; with `npm run dev`, `http://localhost:5173/#/` shows Darwaza's landing screen (links with `data-testid` `landing-signin` and `landing-signup`); `#/ticket/<any ref>` and `#/playground` show the BTM placeholder text, not Darwaza's `Page not found.` |
| B-T03a | B | 12:00–13:30 | `sdk-steps` | `packages/browser`: `index.ts` (`init`), `ring.ts`, `ids.ts`, `inputs.ts`, `clicks.ts`, `targets.ts`; `apps/web/src/btm.ts` | 3.3, 4.7 B1, B5–B7, B9, B12 | ID, RG, TG, IK rows pass; in Chrome, clicking Sign in on the landing page records one click step, and `btm.flag` records only a valid code |
| Y-T04b | Y | 12:15–13:30 | `time-machine-capture` | `with-time-machine.ts` capture line, capture headers and replay branch; `instrumentDynamo` in `recorder.ts` (needs B-T01a, B-T01b, A-T01a and A-T01b) | 4.2 | TM1, TM3, TM4, TM7, TM8, TM9, TM11, TM12, IN1, IN2 pass with fakes |
| A-T03b | A | 12:20–13:30 | `fake-capsule` | `packages/replay/src/fake/fake-capsule.ts`, its `index.ts` line; `test/fake.test.ts` (without FK7), `test/fixtures/hero-raw.ts` | 4.4 | FK1–FK6, FK8 and PLAN-A's FK9–FK11 pass; PR by about 13:05; `fakeCapsule` merged by **13:30** |
| B-T02M | B | 14:15–15:00 | `mock` (branch `b/B-T02M-mock`) | `apps/web/mock/server.ts`, `mock/routes.ts` (the Thursday `/api/btm/*` routes of 9.2, answered by the mock itself, and `decorateAppResponse`; every `/api/app/*` request is forwarded to Darwaza's real local API at `http://127.0.0.1:8780`, and the mock adds the `x-btm-*` decorations of 9.2), `test/mock.test.ts`. The mock answers no `/api/app/*` route from its own table | 9.2 | MK11–MK18 pass, plus one `decorateAppResponse` test per decoration rule 1 to 6 of 9.2 (these replace MK1–MK10); with `npm run local -w @darwaza/api` running in another terminal (the human starts it: it listens on 127.0.0.1:8780), `npm run mock` prints `mock API on http://127.0.0.1:8787` |
| Y-T05a | Y | 14:15–15:15 | `darwaza-signin` | `apps/darwaza-btm/src/handler.ts`: attach BTM's DynamoDB recorder (`instrumentDynamo`, Y-T04b) to `ddb` imported from `@darwaza/api/db`, and export `handler` = `withTimeMachine` applied to `app` imported from `@darwaza/api` and `btmOptions`; also re-export `app` and `btmOptions`, so consumers import `{ app, btmOptions } from '@btm/darwaza-btm'`. `apps/darwaza-btm/src/btm-options.ts`: `btmOptions`, the 4.9 table. Their tests go in `apps/darwaza-btm/test/`. In `template.yaml`, set AppFn `CodeUri` to `apps/darwaza-btm/src`, `EntryPoints` to `[handler.ts]` and `Handler` to `handler.handler` (2.6). No `http.ts`, `db.ts`, `ids.ts`, `router.ts` or `auth/signin.ts`: those are Darwaza's, read-only under `darwaza/apps/darwaza-api/src/`. The rest of the 14:15–15:15 slot is buffer | 4.9, 5.3.2, 6.2 | BO1 and the card's wiring rows pass; tests check errors with a structural `isAppError` (name, code, status), never `instanceof AppError`; `npm test -w @darwaza/api` passes (Darwaza's DZ9 pins the `NO_SUCH_ID` throw on line 14 of `darwaza/apps/darwaza-api/src/auth/signin.ts`) |
| A-T03c | A | 14:15–14:40 | `refake` | `packages/replay/src/fake/refake.ts`, its `index.ts` lines; FK7 in `test/fake.test.ts` | 4.4 | FK7 passes; PR by 14:40; merged by 15:00 |
| A-T04a | A | 14:40–15:45 | `causes-variants` | `packages/causes`: `runner.ts`, `properties.ts`, `flips/email-shape.ts`, `variants.ts` (shape flips), their `index.ts` lines, `test/fixtures/hero-handler.ts` | 3.7, 4.5, 9.1 | X1–X7, PP1–PP5, RO1–RO6 (10.4) and PLAN-A's OC1–OC6, BV1–BV6 pass; PR by 15:45 |
| B-T03b | B | 15:00–15:30 | `fetch-wrapper` | `packages/browser/src/fetch-wrapper.ts` (`traceparent`, request steps, `routeTemplateOf`) | 4.7 B2, B3 | BR1–BR4 and the FW rows pass |
| Y-T05b | Y | 15:15–16:00 | (no PR) | SHRUNK (Darwaza was built before the event): no files. `signUp` is Darwaza's (`darwaza/apps/darwaza-api/src/auth/signup.ts`) and is already routed. Its tests are Darwaza's own (`npm test -w @darwaza/api`). Only the deployed check remains, after Y-T05a is merged and deployed to `btm-yuvraj`. The rest of 15:15–16:00 is buffer for Yuvraj | 5.3.1 | On `btm-yuvraj`, sign-up as `test.user@example.com` then sign-in as `Test.User@Example.com` returns 404 `NO_SUCH_ID` with `x-btm-status: not-stored` |
| B-T04 | B | 15:30–16:30 | `sdk-triggers` | `nav.ts`, `episode.ts`, `transport.ts`, `errors.ts`; ref trigger in `fetch-wrapper.ts` and `index.ts` (`flag()` comes with `init` in B-T03a) | 4.7 B4, B8, B10–B12, B14 | BR5–BR8 pass; with the mock, `onCapture` fires once for the hero sign-in |
| A-T04b | A | 15:45–16:55 | `causes-analyze` | `packages/causes/src/analyze.ts` (`pickField`, control runs, verdicts, rows), its `index.ts` line, `test/causes.test.ts` | 3.7, 4.5 | CE1, CE9, CE10 and PLAN-A's AN1–AN3 pass; PR by 16:55; merged by 17:40 |
| Y-T06a | Y | 16:00–17:00 | `counter-writer` | `counters.ts`, `capsule-writer.ts` | 4.2, 6.4 | CT and CW rows pass; `dayKey(1797517800000) === '2026-12-17'` |
| B-T05 | B | 16:30–18:00 | `darwaza-screens` | SHRUNK (Darwaza was built before the event; about 30 minutes): no Darwaza files. SignUp, SignIn, Home, `api.ts` and `session.ts` are Darwaza's (`@darwaza/web/app`, `@darwaza/web/api`, `@darwaza/web/session`). BTM-only work: the `onCapture` hook in the Shell `apps/web/src/App.tsx` that sets the consent target state B-T07's ConsentPreview reads. Touch only `apps/web/src/App.tsx`. The rest of 16:30–18:00 is buffer for Samarth | 5.1, 5.3.1, 5.3.2, 5.4 | With Darwaza local (8780) and the mock (8787): sign up `test.user@example.com`, then sign in `Test.User@Example.com`. Darwaza shows `No account with this email` and the consent-preview hook fires. Darwaza's controls carry `data-testid` and `aria-label` (no `data-btm-label`) |
| A-T05 | A | 16:55–18:25 | `causes-rules` | `rules.ts`, `sentences.ts`; their use in `analyze.ts` | 3.7.2, 4.5 | TH1–TH5 (10.4) and PLAN-A's RU1–RU4, SE1–SE6 pass |
| Y-T06b | Y | 17:00–18:00 | `probes-real-deps` | `probes.ts`; real deps in `with-time-machine.ts` (needs A-T03b) | 4.2 | PR rows, TM10 and every earlier TM row pass; the deployed check (the capitals sign-in returns `x-btm-ref`, the BT1 item holds stand-ins only) is Y-T07 |
| Y-T07 | Y | 18:00–19:00 | (no PR unless fixes) | Deploy `btm-yuvraj`; capture the first real capsule from the deployed UI | — | A BT1 item exists; the `BTM_CRASH` line shows `stored: true` |
| B-T06a | B | 18:00–18:30 | `ticket` | `packages/shared/src/ticket.ts` (`ticketFromItems`), its test and `test/fixtures/items.ts` | 6.3 | TK1–TK16 pass |
| A-T06 | A | 18:25–19:25 | `analyze-shell` | `services/analyze`: `handler.ts` (route still 404 `NOT_FOUND`), `format.ts`, `local.ts` | 4.9 | `npm run causes -- fixtures/capsules/hero.json` prints the table |
| B-T06b | B | 18:30–19:15 | `btm-api` | `services/btm-api`: `handler.ts`, `store.ts`, `routes/episodes.ts`, `routes/tickets.ts` | 4.9, 5.3.7–5.3.9 | EP, RT, SQ rows pass; `isEpisode(8.2) === true`; on `btm-yuvraj` an episode joins its capsule |
| Y-T08 | Y | 19:45–21:00 | `hero-export` | `fixtures/capsules/hero.json`, `episodes/hero.json`, `tickets/hero.json` from the real trace (10.4 "Y-T08 export") | 8 | The three files parse, and the canary finds no typed value in them |
| A-T08 | A | 19:45–21:15 | `identity-flips` | `flips/email-identity.ts`; identity rows in `variants.ts`; `test/causes.test.ts` (CE2–CE8 replace TH1–TH5, a card-directed test change) | 3.7.1, 4.5 | X8–X12 and CE2–CE8 pass; PR by 20:55; merged by 21:15 (may slip to Fri morning, plan §8) |
| B-T07 | B | 20:00–21:00 | `consent-ticket` | `ticket/view.ts`, `consent/ConsentPreview.tsx` with Send | 4.1 `stepText`, 4.7, 8.4 | VW rows pass; with the mock, the consent preview lists the steps and Send posts the episode |
| Y-T09 | Y | 21:00–22:30 | `handoff-docs` | Capture fixes only; `docs/HANDOFF-FRI.md`, `docs/RECOVERY.md` | — | Both files merged before the T2 call |
| B-T08 | B | 21:00–22:30 | `ticket-real` | `ticket/TicketPage.tsx`: v0 first (the steps and the fingerprint line), then the real data from `GET /api/btm/tickets/{id}` (tape, probes, replay commands); the copy button last (cut first if late) | 4.1 `stepText`, 5.1, 5.3.8, 8.4 | VT rows pass; with the mock, the ticket page shows the 7 step lines of EF5 and the fingerprint line CF4; the real hero ticket renders from `btm-yuvraj` |
| A-T07 | A | 21:15–21:45 | `hero-report` | `fixtures/reports/hero.json` from `npm run causes -- fixtures/capsules/hero.json --json`, branched from `origin/main` after A-T08 and Y-T08 merge; skipped if Y-T08 is not merged at 22:00 | 4.9 | The verdict is `reproduced`; 16 rows, as 8.3; PLAN-A's RP rows pass; merged by 21:45 |
| JOB-T2 | Y | 22:30–23:00 | (no PR) | T2 handoff call | plan §8 | The three gates called pass or fail, with fallbacks |
| B-C03 | B | 22:30–23:00 | (no PR) | T2 gate part (3) | plan §8 | The T2 (3) line is posted |

**Friday Dec 18** (A and B; Yuvraj at work, offline)

Friday merging: only Yuvraj merges, and he is offline most of Friday. A PR opened on Friday waits for Yuvraj, who merges it in the evening or on a break. Approve each other's PRs as usual. Meanwhile keep working: stack the next card on your own unmerged branch (AGENTS R23).

| ID | Who | When | Branch slug | What (files) | Sections | Done when |
|---|---|---|---|---|---|---|
| A-T28 | A | 08:45 | (no PR) | Daily billing check | plan §13 | Posted |
| A-T29 | A | 09:00–22:30 | (no PR) | Friday reviews: approve or request changes (Yuvraj merges in the evening or on a break) | — | Every PR assigned to Sachin has an approval or a change request |
| B-C04 | B | 09:00–09:15 | (no PR) | Friday standup | — | Three lines posted; `main` green locally |
| B-C05 | B | all day | (no PR) | Reviews of Sachin's PRs | — | No PR waits on Samarth over 30 minutes |
| A-T09a | A | 09:15–10:30 | `analyze-store-route` | `services/analyze/src/route.ts`, `store.ts` and their tests | 4.9, 5.3.10, 6.4 AP14 | PLAN-A's AZ1–AZ7, ST1–ST3 pass; PR by 10:30 |
| B-T09a | B | 09:15–10:30 | `causes-table` | "Find causes" button; `ticket/CausesTable.tsx`, `ticket/causes.ts` | 3.7.1, 3.7.2, 8.3 | CV1–CV8 pass; with the mock, the 9-row table shows |
| A-T09b | A | 10:30–11:30 | `analyze-wiring` | `services/analyze/src/handler.ts` (the real dependencies) | 4.9, 5.3.10 | On `btm-a`, "Find causes" returns the report with `x-btm-cache: miss`, then `hit`; an unknown ref gets 404; "F1 green" is posted |
| B-T09b | B | 10:30–11:30 | `causes-summary` | Verdict, control, headline, link diff, probe line, limits | 3.7.2, 8.3 | CV9–CV14 pass |
| A-T10 | A | 11:30–13:00 | `clock-site` | `clock.ts`, `silence.ts`, the A-T10 part of `run-replay.ts`, `packages/shared/src/site.ts` real body | 4.1 `site.ts`, 4.3 | SF1–SF12, RR6, CE0 pass; a new capture's signature names `signin.ts:14` |
| B-T10 | B | 11:30–13:00 | `delete` | `ConsentPreview.tsx` Delete; ticket page "Delete now"; `ticket/delete.ts` | 4.7 B11; 5.3.9 | DL rows pass; Delete → `{"deleted":n}` and the ticket shows the 404 text |
| A-T11a | A | 14:00–15:30 | `checker` | `packages/causes/src/checker.ts`; `bedrock.ts` (only `BEDROCK_SYSTEM_PROMPT` and `bedrockInputOf`, no SDK import) | 4.6 | K1–K12 (4.6) and PLAN-A's K13, BP1, BI1, BI2 pass |
| B-T11a | B | 14:00–15:00 | `cdn` | `template.yaml` CDN block only | 5.0 rule 2, 7.3, 10.4 | CDN1–CDN4 pass |
| B-T11b | B | 15:00–16:00 | `deploy-web` | `scripts/deploy-web.ts` | 7.4, 10.4 | DW1–DW5 pass; DW6 on a `WithCdn=true` stack prints `Web deployed: https://<id>.cloudfront.net` |
| A-T11b | A | 15:30–17:00 | `bedrock-call` | `bedrock.ts` (`wordWithBedrock`); `word` in AnalyzeFn's `handler.ts` | 4.6, 4.9 | PLAN-A's BW1–BW5, AZ8, AZ9 pass; one real call on `btm-a` returns accepted wording or the template fallback |
| B-T13 | B | 16:00–17:15 | `cli-pull` | `tools/cli`: `main.ts`, `api-url.ts`, `pull.ts` | 4.8, 8.5 | CL1–CL4 pass; `npm run btm -- pull <real ref>` writes `events/<ref>.json` |
| A-T12 | A | 17:00–18:00 | `permalink` | `packages/shared/src/permalink.ts` | 4.1 | P1–P3 pass |
| B-T14 | B | 17:15–18:00, 19:00–19:45 | `cli-replay` | `tools/cli/src/replay.ts` | 4.8 | CL5, CL6 pass; `npm run btm -- replay <real ref>` prints `Reproduced: ...` |
| A-T13a | A | 19:00–20:30 | (no PR) | Deploy **`btm-live`** from a fresh clone (`~/btm-live-clone`), made with `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git btm-live-clone`, using only `DEPLOY.md` and `RECOVERY.md`. Before `npm ci`, `git submodule status` must print one line that starts with a space, then `619c1d8`, and has ` darwaza` after the full sha. If DEPLOY.md lacks this step, the scratch note lists it as a doc problem. Doc problems go to a scratch note | 7 | `Deployed btm-live at <sha>` posted by 20:30; `ApiUrl` and `WebUrl` noted; the scratch note lists every doc problem, or "none" |
| B-T12 | B | 19:45–20:30 | `issue-button` | `src/issue-url.ts`, the button, the "where it failed" permalink | 4.7 `issueUrl` | U1–U3 pass; the ticket link opens `https://github.com/Yuvii2109/darwaza/blob/<sha>/apps/darwaza-api/src/auth/signin.ts#L14`, where `<sha>` is the capsule's `gitSha`, that is `git -C darwaza rev-parse HEAD` at deploy time (the Darwaza commit, not the BTM commit) |
| A-T13b | A | 20:30–22:30 | `live-rehearsal` (only if docs need fixes) | Smoke tests on `btm-live` (MVP-core twice, signed out, on `WebUrl`; Finch replay); `docs/DEPLOY.md` and `docs/RECOVERY.md` fixes from A-T13a's note; F2 | 7, 8.5 | The `BTM_REPLAY` line shows `"result":"reproduced"`; any doc fixes merged; the F2 post is in the chat |
| B-C06 | B | 20:30–21:30 | (no PR) | Web build on `btm-live` (`npm run deploy-web -- --stack btm-live`; A-T13a runs it only if this fails for 30 min); **F2** by 22:30 | — | The web build is live from the stack's commit; the F2 line is posted |
| B-T15 | B | 21:30–22:30 | `readme` | `README.md` skeleton, with a short "Provenance" section (owned by B); `docs/bug-provenance.md`. The README "Provenance" section and the top of `docs/bug-provenance.md` carry this disclosure, word for word: `Darwaza (the demo app) was built Dec 9–16 by Yuvraj with Claude Code in its own repo (https://github.com/Yuvii2109/darwaza, tag pre-event-2026-12-16). All Bug Time Machine code and every integration line were written Dec 17–20. The demo/fixed branch was made at the event.` `docs/bug-provenance.md` cites each bug's line in the submodule: signin.ts:10 and :14, pay.ts:17, preapprove.ts:21, me.ts:23, pass.ts:24, signup.ts:17 (all under `apps/darwaza-api/src/`) | — | RM1–RM3 pass; PR open by 22:30, merged by Sat 09:00 |

**Saturday Dec 19** (all three)

| ID | Who | When | Branch slug | What (files) | Sections | Done when |
|---|---|---|---|---|---|---|
| A-T28 | A | 08:15 | (no PR) | Daily billing check | plan §13 | Posted |
| JOB-AUDIT | Y | 08:30–09:00 | (no PR) | Standup; audit Friday's merged PRs (REPO-SETUP 6.10) | — | By 09:00: settings diff empty; workflow-runs audit clean; hand checks done for every PR; full reviews posted for the risky PRs (capture, privacy, protected paths, CONTRACTS, A-T10); the other reviews listed in the chat with a time in the Saturday gaps after S1 |
| B-C07 | B | 08:30–09:00 | (no PR) | Standup and the audit | — | `main` green; `btm-b` deployed from it |
| Y-T10a | Y | 09:00–10:00 | `cloudwatch` | `template.yaml`: data protection on every log group, ControlFn (`IsLive`), `BTM_CRASH` metric filter, alarms, SNS; `services/control/src/control.ts` and its test `services/control/test/control.test.ts` (workspace `@btm/control`, created empty by Y-T01a). In `template.yaml`, ControlFn's esbuild `EntryPoints` is `[services/control/src/control.ts]` and its `Handler` is `control.handler`. ESLint's `no-console` override names `services/control/src/control.ts` (not `apps/darwaza-api/src/control.ts`). Nothing under `darwaza/` is touched | 4.9 ControlFn, 7.1 | CO rows pass; `sam validate --lint` passes; DPR checks on `btm-yuvraj` |
| A-T14a | A | 09:00–09:45 | `fix-<slug>` (one branch and PR per gap) | Fix MVP gaps in Sachin's own files: the file with the gap and its test | — | Every gap in Sachin's files has a merged fix PR or is posted as parked at 09:45 |
| B-T16 | B | 09:00–10:00 | `bedrock-chip` | `ticket/BedrockChip.tsx` showing `wording.input` exactly | 4.6 | BC1–BC4 pass; hidden when `wording` is null |
| A-T14b | A | 09:45–11:00 | (BTM branch `demo/fixed`, pushed, never merged; no PR) | Nobody at BTM writes the fix. `demo/fixed` is a Darwaza branch that Yuvraj (human) creates on Thu at about 21:15: +1/-1 on line 10 of `apps/darwaza-api/src/auth/signin.ts`, giving `const key = { pk: 'ACCT#' + email.trim().toLowerCase(), sk: 'ACCOUNT' };`, tagged `demo-fixed-2026-12-17`, never merged. First, redeploy `btm-live` from `main` right after Y-T10a merges (about 10:00, when Yuvraj posts "Y-T10a merged"). Then deploy **`btm-fixed`** from a BTM checkout whose `darwaza` submodule is at tag `demo-fixed-2026-12-17`: the human clones `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git btm-fixed-clone` into `~/btm-fixed-clone`, creates BTM branch `demo/fixed`, runs `git -C darwaza fetch --tags origin`, then `git -C darwaza checkout demo-fixed-2026-12-17`, then `git add darwaza`, then commits `chore(repo): A-T14b point darwaza at demo-fixed-2026-12-17 (never merged)` and pushes the branch (never a PR, never merged). This moves only the submodule pointer; no file under `darwaza/` is edited. Then `npm run deploy -- --stack btm-fixed`, then `npm run deploy-web -- --stack btm-fixed`; rehearse the Finch take. After every `git switch` in that clone, run `git submodule update --init` before `sam build`. Darwaza's own tests DZ8 and DZ10b fail on `demo/fixed` by design; do not run or fix them | 1.4, 7.4 | `Deployed btm-live at <sha>` for Y-T10a's merge is posted; PLAN-A's FX1–FX5 hold (FX1 is now: `git diff main demo/fixed --stat` lists one entry, `darwaza`, with `1 insertion(+), 1 deletion(-)`); in `~/btm-fixed-clone`, `git -C darwaza rev-parse HEAD` equals the commit of tag `demo-fixed-2026-12-17`; on `btm-fixed`, the hero sign-in returns 200 |
| B-C08 | B | 10:00–10:30 (fixes to 11:00) | (no PR, or `b/B-C08-fix-mobile`) | Judge path on a phone | — | The five checks pass |
| Y-T10b | Y | 10:00–11:00 | `canary-kill-switch` | `scripts/canary.ts`, `scripts/kill-switch.ts` (tested on `btm-yuvraj`), `docs/DEPLOY.md` sections 11 and 12 | 7.4 | `npm run canary` ends `Canary: 0 hits`; `npm run kill-switch` ends `Paused btm-yuvraj`, then `--undo` restores it (the human runs KS1–KS5 on a clean tree after the kill-switch checkpoint); merged by 10:45 |
| B-C09 | B | 11:00 | (no PR) | Gate S1, web part | — | The S1 line is posted |
| Y-T11a | Y | 11:00–12:00 | `scrubber` | `@aws-lambda-powertools/logger` 2.37.0; `createScrubber` in `scrubber.ts` | 4.2 | SC1–SC7, SR1–SR4 pass |
| A-T15 | A | 11:00–11:45 | `honest-card` | `honestCard` in `sentences.ts`; the `needs-real-value` path | 3.7.2 rule 9 | With a hand-made #6 capsule, `honest` matches the plan §6.3 #6 lines |
| B-T17 | B | 11:00–11:45 | `honest-card` | `ticket/HonestCard.tsx` | 3.7 `HonestCard` | HC1–HC3 pass |
| A-T16a | A | 11:45–12:40 | `bug2-dues` | SHRUNK (Darwaza was built before the event; the rest of the slot is buffer): `apps/darwaza-btm/src/expectations.ts` (`storedAmountEqualsScreen`), the `expectations` field and its import in `apps/darwaza-btm/src/btm-options.ts`, BO1's `expectations` value (1.4), and their tests in `apps/darwaza-btm/test/` (import `{ app, btmOptions } from '@btm/darwaza-btm'`; check errors with a structural `isAppError`). No `dues/pay.ts` and no router line: `payDues` is Darwaza's (`darwaza/apps/darwaza-api/src/dues/pay.ts`, the `parseFloat` bug on line 17) and is already routed. Darwaza's own `test/pay.test.ts` (its DU1–DU9 are different rows with the same ids) lives in the submodule and is never edited | 1.4, 4.9, 5.3.5 | PLAN-A's EX1–EX3, BO1, DU1 and DU2 pass (DU3–DU7 are not written: they only re-test Darwaza); PR by 12:40; merged after Y-T12, or by 13:45 |
| B-T18 | B | 11:45–12:45 | `report` | SDK `report()` (B13); `ConsentPreview` report mode; the `app-report` button (`data-testid="app-report"`, `aria-label="Report a problem"`, no `data-btm-label`), passed as `<App signedInExtra={...}/>` from the Shell `apps/web/src/App.tsx`, so it shows only on Darwaza's four signed-in screens; mock route `/api/btm/reports` | 4.7, 5.3.12 | RE1–RE6, MK19, MK20 pass |
| Y-T11b | Y | 12:00–13:00 | `formatter` | `BtmFormatter` in `powertools.ts`; a new scrubber per invocation in `with-time-machine.ts`, which registers the body's email and text fields; `BtmFormatter` puts the scrubbed lines in `ctx.logs`, so the capsule's log lines hold scrubber tokens | 4.2, 4.4 step 8 | BF1–BF5 and TM13 pass |
| A-T16b | A | 12:40–13:30 | `number-flips` | `flips/number.ts`; number rows in `variants.ts`; `pickField` in `analyze.ts`; `PROPERTY_PHRASES` and `rowNote` in `sentences.ts`; `test/fixtures/pay-handler.ts` | 4.5 Saturday catalogue | PLAN-A's NF1–NF10, NR1–NR4 pass. Number rows: grouped 8/8, no separators 0/8, `.00` 0/8, `₹` fails differently 8/8 |
| B-T19 | B | 12:45–13:30 | (no PR) | DELETED: Darwaza's Pay dues screen and `dues.ts` are pre-built (`@darwaza/web/app`; its FA1–FA11 and PT1 tests are Darwaza's). The mock forwards `/api/app/dues/pay` to Darwaza local, so MK21–MK24 are not written. 12:45–13:30 is buffer for Samarth. B-T20 no longer waits for B-T19 | — | — |
| Y-T12 | Y | 13:00–13:30 | `disposable` | SHRUNK (the disposable check is already in Darwaza): `packages/node/src/scene-facts.ts`; in `apps/darwaza-btm/src/btm-options.ts`, `captureCodes` gains `'DISPOSABLE_EMAIL'` and `valueLists` gets `{ name: 'disposable-domains', field: 'email', part: 'domain', has }`, where `has` uses `isDisposableDomain` imported from `@darwaza/api/disposable` (the exact predicate `signUp` uses; it takes a lowercase domain). No `signup.ts` edit: the check is line 17 of `darwaza/apps/darwaza-api/src/auth/signup.ts` | 4.2, 5.3.1 | `someone@mailinator.com` sign-up returns 400 `DISPOSABLE_EMAIL` with `x-btm-ref`; `sceneFacts` has `matchedAppValueList: true` |
| Y-T13 | Y | 14:15–15:45 | `pending-reports` | `pending.ts`; `keepRecent` in `apps/darwaza-btm/src/btm-options.ts`; `services/btm-api/src/routes/reports.ts` and its handler line | 4.2, 5.3.12, 6.2 | A pay request writes a pending BT1 item; the report makes it `reported` and visible |
| A-T17 | A | 14:15–15:45 | `text-kind` | `fake/text.ts`; `text` leaves faked instead of `[DROPPED]` | 4.4, plan §4.2 | A Devanagari name stays Devanagari, the same length in code points |
| B-T20 | B | 14:15–15:30 | (no PR) | DELETED: Darwaza's Pre-approve and Guest pass screens are pre-built (`@darwaza/web/app`). The mock forwards the guest routes to Darwaza local, so MK25–MK34 are not written. 14:15–15:30 is buffer for Samarth. B-T21b no longer waits for B-T20 | — | — |
| B-T21a | B | 15:30–16:15 | `playground-route` | `routes/playground.ts`, `listPins` in `store.ts`, the handler's route line | 5.3.11 | PL1–PL5 pass |
| Y-T14 | Y | 15:45–17:00 (seed `btm-live` after 22:30) | `bug4-home` | SHRUNK (`getMe` is Darwaza's; the slot beyond the script is buffer): `scripts/seed.ts` only. It imports `SEED_ITEMS` from `@darwaza/api/seed` (the two fictional PROFILE items, `u_00000000000000a4` and `u_00000000000000a1`); this one import is an allowed exception to 1.5's `scripts/*.ts → node:* only`. For each item, a local function of about 10 lines turns it into DynamoDB JSON (string `S`, number `N`, list `L`, map `M`), then `run('aws', ['dynamodb', 'put-item', '--profile', 'btm', '--table-name', <AppTableName>, '--item', <json>])` writes it (6.4 AP18; no new dependency). No `me.ts`: `getMe` is Darwaza's (crash on line 23 of `darwaza/apps/darwaza-api/src/me.ts`). No router edit, so there is no merge order with A-T18 | 5.3.3, 6.2 seed | The imported resident's Home returns 500 with `x-btm-ref`; `npm run seed` ends `Seeded 2 fictional residents` |
| A-T18 | A | 15:45–16:45 | `bug3-preapprove` | SHRUNK (`preapproveGuest` is Darwaza's; the rest of the slot is buffer): the `validOnMatchesSocietyDate` expectation in `apps/darwaza-btm/src/expectations.ts`, its entry in the `expectations` field of `apps/darwaza-btm/src/btm-options.ts`, BO1's `expectations` value (1.4), and their tests in `apps/darwaza-btm/test/`: PLAN-A's PG1 and PG2 only (PG3–PG6 are not written: they only re-test Darwaza), importing `{ app, btmOptions } from '@btm/darwaza-btm'`. No `guests/preapprove.ts` and no router line: the `new Date()` bug is on line 21 of `darwaza/apps/darwaza-api/src/guests/preapprove.ts` | 5.3.6 | The example of 5.3.6 gives `held: false` |
| B-T21b | B | 16:15–17:00 | `playground-page` | SHRUNK (Darwaza's Home already loads `GET /api/app/me`; the rest of the slot is buffer): `apps/web/src/playground/Playground.tsx` (the BTM page at `#/playground`). Its "Sign in as an imported resident (demo)" button (`data-testid="playground-imported"`, `aria-label` equal to its text) calls `setUserId(DEMO_IMPORTED_USER_ID)` (`setUserId` from `@darwaza/web/session`, `DEMO_IMPORTED_USER_ID` from `@btm/shared`), then sets `location.hash = '#/home'`. The Playground link on the landing page goes in through `<App landingExtra={...}/>` in the Shell. No Home or `getMe` work | 5.1, 5.3.3, 5.3.11 | MK38 passes (MK35–MK37 are not written: the mock forwards `/api/app/me`); the button shows below the intro, even with no cards |
| A-T19 | A | 16:45–18:00 | `clock-sweep` | `flips/clock.ts` (`clockFinding`); `AnalyzeOptions.zone` | 3.7 `ClockFinding`, 4.5 | Hours 00:00–05:00 wrong, 06:00–23:00 right; boundaries `05:29`/`05:30` and `23:59`/`00:00` |
| Y-T15 | Y | 17:00–18:00 | (no PR) | SHRUNK (Darwaza was built before the event): no files. `getGuestPass` is Darwaza's (the `btoa` crash on line 24 of `darwaza/apps/darwaza-api/src/guests/pass.ts`). A deployed check only, about 15 minutes, on `btm-yuvraj`; the rest of 17:00–18:00 is buffer | 5.3.4 | A pass for `राहुल शर्मा` gives 500 with `x-btm-ref` and signature `InvalidCharacterError @ getGuestPass, apps/darwaza-api/src/guests/pass.ts:24`; `José Mañas` gives 200 |
| B-T22a | B | 17:00–18:00 | `spec-generator` | `tools/cli/src/browser/generate.ts`; `pull.ts` saves the ticket | 4.8 | GN1–GN13, PU7 pass |
| B-C10 | B | 18:00 | (no PR, or `b/B-C10-cut-bugs`) | Gate S2: keep only correct bugs. A cut bug stays in Darwaza's code, because `darwaza/` is read-only. A cut-bugs PR changes only BTM files: playground cards and pins, `apps/darwaza-btm/src/expectations.ts`, `apps/darwaza-btm/src/btm-options.ts`, README lines. It never touches `darwaza/` or the submodule pointer | — | The S2 line is posted; a cut-bugs PR, if any, opens by 18:40 and merges by 19:00 |
| A-T24a | A | 19:00–19:20 (Sun part 08:45–10:00) | (no PR) | Storyboard lines and the `btm-fixed` check (TK1, TK2) | plan §10 | TK1 held; TK2 posted for Yuvraj |
| B-T22b | B | 18:20–19:00 (Playwright install and COMMIT 1, after Yuvraj's OK at S2), then 19:20–20:30 | `browser-run` | `tools/cli/src/browser/replay-server.ts`, `run.ts`; `@playwright/test` 1.65.2 | 4.8 | RS1–RS3 pass; BRW1 ends `Browser replay: saw 404 on POST /api/app/signin (recorded 404).` |
| JOB-STORY | Y | 19:00–22:00 | (no PR) | Storyboard, voice lines, hero B-roll | plan §10 | Storyboard pinned; stills and B-roll in the shared folder |
| A-T20 | A | 19:20–20:30 | `state-flips` | `flips/state.ts` | 4.5 Saturday catalogue | #4: absent `vehicles` 8/8, `vehicles = []` 0/8 |
| A-T21 | A | 20:30–22:00 | `script-flips` | `flips/script.ts` | 4.5 Saturday catalogue | #5: above-Latin-1 rows 8/8, ASCII and Latin-1 0/8 |
| B-T21c | B | 20:30–21:10 (19:20–20:00 if B-T22b is cut) | `pin-script` | `scripts/pin-playground.ts` | 5.3.11, 6.2 rule 3, 7.4 | PG1–PG3 pass; PR by 21:10 (20:00); merged by 21:40 (20:30), before the 22:00 freeze |
| B-T23 | B | 21:10–22:00 (20:00–22:00 if B-T22b is cut) | `readme-draft` | `docs/architecture.drawio`, `docs/architecture.png`, README draft | — | AR1–AR3 pass; PR open by 22:00 |
| A-T22 | A | 22:00–22:30, then Sun 00:30–00:50 | (no PR) | Final `btm-live` deploy (`apps/darwaza-btm` frozen; the `darwaza` submodule stays at `619c1d8`, tag `pre-event-2026-12-16`); the #3 night capture, posted for Samarth's pin (B-C11) | plan §8 | `Deployed btm-live` posted by 22:45; a #3 ticket captured between 00:00 and 05:29 IST posted by 00:50, which Samarth pins at 08:15 with B-T21c's script (B-C11); with no night capture, #3 is not pinned (a daytime #3 ticket never is), and "clock set by replay" is a video-only fallback, posted by 08:30 |
| B-C11 | B | 22:30–23:00 (Sun 00:30–00:50 if asked; Sun 08:15–08:30) | (no PR) | Playground pins on `btm-live` (`npm run pin`, B-T21c) | 5.3.11, 7.4 | Every kept bug has a pinned, analysed ticket; #3 only from a night capture |

**Sunday Dec 20** (all three)

| ID | Who | When | Branch slug | What (files) | Sections | Done when |
|---|---|---|---|---|---|---|
| A-T28 | A | 08:00 (and Mon morning) | (no PR) | Daily billing check | plan §13 | Posted |
| A-T23 | A | 08:30–08:45 | (no PR) | Sunday canary on `btm-live` | 7.4 | `Canary btm-live: 0 hits` posted before 08:45 |
| JOB-TAKES | Y | 08:30–11:30 | (no PR) | Yuvraj's takes and voice lines | plan §10 | Takes in the shared folder by 11:30 |
| B-C12 | B | 08:30–11:30 | (no PR) | Samarth's takes and voice lines | plan §10 | One clean take per segment by 11:30 |
| A-T24a | A | 08:45–10:00 (Sat part 19:00–19:20) | (no PR) | Take 1 (TK3 to TK5) | plan §10 | Take 1 files are in the shared folder and listed in the chat by 10:00 |
| A-T24b | A | 10:00–11:30 | (no PR) | Takes 2 and 3 and Sachin's voice lines | plan §10 | Takes and voice files in the shared folder and listed in the chat by 11:30 |
| JOB-EDIT | Y | 11:30–16:00 | (no PR) | Edit the video with Samarth | plan §10 | A 1080p MP4 of 2:55 or less by 16:00 |
| B-C13 | B | 11:30–16:00 | (no PR) | Edit the video with Yuvraj | plan §10 | Exported by 16:00 |
| A-T25a | A | 11:30–13:00 | `readme-limits` | README sections "Architecture", "Privacy design", "Honesty / Known limits" | plan §11 | RM1–RM5 hold; PR open by 13:00, merged before A-T25b's PR opens |
| A-T25b | A | 14:00–15:30 | `readme-cost` | README sections "Cost so far" and `How "possible causes" works` | plan §11 | RM1–RM6 hold; the `Bills:` line has real numbers; merged by 15:30 |
| JOB-UPLOAD | Y | 16:00–17:00 | (no PR) | YouTube upload | plan §11 | Plays signed out, with captions |
| B-C14 | B | 16:00–17:00 | `screenshots` | `docs/img/` screenshots in the README | — | Four screenshots render on GitHub |
| A-T26 | A | 16:00–17:00 | (no PR) | Judge path in incognito, phone and laptop | — | "Judge path OK (laptop, phone)" posted |
| JOB-README | Y | 17:00–17:45 | `writeup-links` | README writeup links and the AI tools list; the AI tools list includes the B-T15 disclosure sentence, word for word | plan §11 | Merged before 19:30 |
| A-T27 | A | 17:00–19:30 (and Mon Dec 21) | `teardown` | README teardown dates; Monday teardown | plan §13.5 | Merged before 19:30; Monday checks hold |
| B-C15 | B | 17:00–19:30 | `readme-fixes` | README fixes | — | Merged by 19:15 |
| JOB-WRITEUP | Y | 17:45–19:30 | (no PR) | Submission text; it includes the B-T15 disclosure sentence, word for word | plan §11 | Both teammates replied "ok" |
| JOB-SUBMIT | Y | 19:30–21:00 | (no PR) | Submit and tag | plan §11 | Submitted; the tag is on `origin` |
| JOB-FREEZE | Y | 23:59 | (no PR) | Repo to read-only: `Yuvii2109/bug-time-machine` is a personal repo with no team, so Yuvraj archives it (Settings → General → Archive this repository) | — | GitHub shows the repo as archived |

Notes:
- **B-T22b and Vite (DECIDED HERE).** `vite.config.ts` (B-T02) chooses the proxy target in the order of 2.6: `process.env.BTM_API_URL`, then `BTM_API_URL` from `.env.local`, then `http://127.0.0.1:8787`. B-T22b starts Vite with `BTM_API_URL=http://127.0.0.1:8788` in the child process only.
- **Hero captures use test addresses.** Real captures on dev stacks use `@example.com` addresses typed with capitals (`Test.User@Example.com`). The video take uses the plan's fictional persona.
- **A-T03c (planned).** `refake` and `rebuildCopies` (FK7) are their own card, A-T03c "refake": Thu 14:15–14:40, branch `a/A-T03c-refake`, PR title "A-T03c refake", PR by 14:40, merged by 15:00. A-T03b opens its PR at about 13:05 with `fakeCapsule` only. A-T04a starts at 14:40, stacked on `a/A-T03c-refake` until A-T03c merges (PLAN-A A-T04a, "Before you start"), and the rest of Sachin's Thursday runs 25 minutes after plan §8.
- **Thursday evening (Sachin).** A-T08 runs first (19:45–21:15, PR by 20:55). A-T07 runs at 21:15 from `origin/main` once A-T08 and Y-T08 are merged, so `fixtures/reports/hero.json` is generated once, with 16 rows. If Y-T08 is not merged by 22:00, A-T07 is skipped that night and Samarth keeps `fixtures/reports/hero.sample.json`.
- **Thursday 10:00–11:00 reviews.** Yuvraj reviews no PR while he runs Y-T02 and Y-T03. Samarth approves A-T01a; Sachin approves B-T01a and B-T01b (REPO-SETUP 6.5).
- **Saturday evening (Samarth).** B-T22b goes ahead only with Yuvraj's OK at S2 (18:00). Its Playwright install and COMMIT 1 run 18:20–19:00; after the 19:00–19:20 storyboard call it starts at COMMIT 2. The pin script is B-T21c (STRETCH): 20:30–21:10 after B-T22b, then B-T23 21:10–22:00. If B-T22b is cut, B-T21c runs 19:20–20:00 in its slot, then B-T23 20:00–22:00. Either way B-T21c merges before the 22:00 freeze, ready for B-C11 at 22:30.

### 10.3 Contract items: producer, due time, consumers

| Contract item | Produced by | Due (merged) | Consumed by |
|---|---|---|---|
| Root `package.json` (the explicit workspace list of the 10.2 Y-T01a row, including `darwaza/apps/darwaza-api` and `darwaza/apps/darwaza-web`; Darwaza's `overrides`; the 14 scripts of 2.7), every BTM workspace's `typecheck` and `test` scripts, `apps/darwaza-btm` (`@btm/darwaza-btm`), `services/control` (`@btm/control`), `eslint.config.js` ignoring `darwaza/**`, root `.npmrc` and `.gitignore` (1.2), `ci.yml` final (2.9) with checkout `submodules: true` | Y-T01a | Thu 09:30 | every task and PR |
| Section 3 `types.ts`, `constants.ts` | Y-T01a | Thu 09:30 | every task |
| `AppError`, `http.ts`, `ids.ts`, `signature.ts` (4.1) | Y-T01b | Thu 10:00 | Y-T02 (placeholder handlers), Y-T04a, Y-T05a, A-T01b, B-T03b, B-T06b, A-T09a |
| `site.ts` stub → real body | Y-T01b → A-T10 | Thu 10:00 → Fri 13:00 | Y-T04b; then A-T12, B-T12, B-T14, A-T13a |
| Fixture samples 8.1–8.4 | Y-T01b | Thu 10:00 | B-T01a (F23), A-T01a and A-T01b (FT, RR), A-T03a, A-T03b, A-T04a, B-T02M (mock), B-T06a (TK), B-T07, B-T08 |
| `scripts/guard.ts` (7.4) | Y-T01b | Thu 10:00 | Y-T02, Y-T10b, Y-T14, B-T11b, B-T21c |
| `template.yaml` v0, 12 routes, throttles (5.2), tables (6.1), log groups (7.1), `deploy.ts`, `replay.env.json` | Y-T02 | Thu 10:30 | Y-T03, A-T02, B-C02 (T1 at 11:00), B-T11a (CDN markers), A-T13a |
| `DEPLOY.md` | Y-T03 | Thu 11:00 | A-T02, B-C02, A-T13a, A-T13b (doc fixes) |
| `FakeTable`, `keyOf`, `familyOf`, `keyLabel`, `ReplayUnknownKeyError`, `ReplayUnsupportedError`, `canonical`, `splitPrefix` | A-T01a | PR by Thu 10:05; merged by 11:10, before A-T01b's PR | A-T01b, A-T03a, A-T03b, Y-T04b (tests) |
| `replayMiddleware`, `attachReplay`, `withFakeTable`, `activeFakeTable`, `runReplay`, `formatReplayLine`, `eventFromCapsule`, `replayBlockOf` | A-T01b | Thu 12:15 | Y-T04b (`instrumentDynamo`), A-T04a, A-T06, B-T13, B-T14, B-T22b |
| `fingerprint`, `fingerprintsMatch` | B-T01a | Thu 11:00 | B-T01b, Y-T04b, A-T03b (FK5), A-T04a, B-T03a |
| `describe`, `describeShort`, `stepText` | B-T01b | Thu 12:00 | Y-T04b (`BTM_CRASH`), A-T04a (`describeShort`), B-T07, B-T08, B-T12 |
| `InvocationContext`, `runInContext`, `reduceEvent`, `writeLogLine`, `safeHandler`, `attachRecorder`, the `Scrubber` interface | Y-T04a | Thu 12:15 | Y-T04b, B-T06b, A-T06 |
| `withTimeMachine`, `createWithTimeMachine`, `instrumentDynamo` | Y-T04b | Thu 13:30 | Y-T05a, Y-T06b |
| `getAtPath`, `setAtPath`, `leafRoleOf`, `classifyLeaf`, `copyShapeOf`, `applyShape`, `NAME_PARTS`, `standInDomain` | A-T03a | PR by Thu 12:20; merged by 12:45, before A-T03b's PR | A-T03b, A-T04a, A-T08, A-T16b, A-T17 |
| `fakeCapsule` | A-T03b | Thu 13:30 (PR by about 13:05) | Y-T06b, A-T17 |
| `refake`, `rebuildCopies` | A-T03c | Thu 15:00 (PR by 14:40) | A-T04a (its variant slice), A-T08, A-T16b, A-T17 |
| SDK `init`, ring, ids, input and click steps; `apps/web/src/btm.ts` | B-T03a | Thu 13:30 | B-T03b, B-T04, B-T05 |
| Mock API, Thursday routes (9.2) (answers `/api/btm/*`; forwards `/api/app/*` to Darwaza local `npm run local -w @darwaza/api` on 127.0.0.1:8780, which must be running) | B-T02M | Thu 15:00 | B-T03b to B-T10 hand checks |
| SDK fetch wrapper, `traceparent`, request steps, `routeTemplateOf` | B-T03b | Thu 15:30 (plan deviation, 10.1 rule 7) | B-T04, B-T05 |
| Darwaza `app`, `signIn` (throw on line 14), `ddb`, `doc`, `AppError`, `isAppError` (`@darwaza/api`, `@darwaza/api/db`) | pre-built (submodule, BOOT) | done (BOOT) | Y-T05a, Y-T06b, Y-T07, A-T06, B-T13, B-T14 |
| `btmOptions`, the BTM-wrapped AppFn `handler` and the re-exported `app` (`@btm/darwaza-btm`, file `apps/darwaza-btm/src/handler.ts`; consumers import `{ app, btmOptions } from '@btm/darwaza-btm'` and depend on `"@btm/darwaza-btm": "0.0.0"`) | Y-T05a | Thu 15:15 | Y-T05b (deployed check), Y-T06b, Y-T07, A-T06, A-T09b, B-T13, B-T14, B-T22b |
| `signUp` (`@darwaza/api`, with the disposable check) | pre-built (submodule, BOOT) | done (BOOT) | Y-T07, Y-T12 |
| SDK triggers, nav, `send`, `discard` | B-T04 | Thu 16:30 | B-T05, B-T07, B-T10 |
| `buildVariants`, `runVariant`, `classify`, `propertiesOf`, `rowOutcome`, shape flips, 9.1 fixture | A-T04a | PR by Thu 15:45; merged by 16:35, before A-T04b's PR | A-T04b, A-T05, A-T08 |
| `analyze`, `pickField`, `AnalyzeOptions` | A-T04b | Thu 17:40 (PR by 16:55) | A-T05, A-T06 |
| `takeDailySlot`, `writeCapsule`, `capItemOf`, `btmDocumentClient` | Y-T06a | Thu 17:00 | Y-T06b, B-T06b, A-T09a, A-T09b |
| `runProbes`, real deps in `withTimeMachine` | Y-T06b | Thu 18:00 | Y-T07 |
| `computeRules`, sentences | A-T05 | Thu 18:25 (PR by 18:05) | A-T07, B-T09a |
| Darwaza screens and API calls (`@darwaza/web/app`, `@darwaza/web/api`, `@darwaza/web/session`) | pre-built (submodule, BOOT); rendered by B-T02's Shell | Thu 12:00 (B-T02 merged) | Y-T07, B-T07, B-T18, B-T21b |
| `ticketFromItems` (6.3) | B-T06a | Thu 18:30 | B-T06b, A-T09a |
| First real capsule | Y-T07 | Thu 19:00 | Y-T08 |
| `local.ts` (`npm run causes`), `format.ts` | A-T06 | Thu 19:25 | A-T07 |
| Episodes and tickets routes, `isEpisode`, `queryTrace` | B-T06b | Thu 19:15 | B-T07, B-T08, Y-T08, Y-T13 |
| `fixtures/*/hero.json` (capsule, episode, ticket) | Y-T08 | Thu 21:00 | A-T07, B-T08 |
| `fixtures/reports/hero.json` | A-T07 | Thu 21:45 (after A-T08; skipped if Y-T08 is not merged at 22:00) | B-T08, B-T09a |
| `HANDOFF-FRI.md`, `RECOVERY.md` | Y-T09 | Thu 22:30 | A-T09a, A-T13a, A-T13b |
| Identity flips | A-T08 | Thu 21:15 (Fri 11:30 at the latest) | A-T07, B-T09a |
| `createAnalyzeHandler`, `loadTraceItems`, `putAnalysis` | A-T09a | PR by Fri 10:30 | A-T09b |
| Analyze route (5.3.10) wired and live on `btm-a` | A-T09b | Fri 11:30 | B-T09a, B-T09b, B-T10, F1 |
| `freezeClock`, `silenceLogs` | A-T10 | Fri 13:00 | A-T19 |
| Consent Send/Delete | B-T10 | Fri 13:00 | F2 |
| CDN block, CDN outputs | B-T11a | Fri 15:00 | B-T11b, A-T13a |
| `deploy-web.ts` | B-T11b | Fri 16:00 | B-C06 (A-T13a as its fallback), A-T14b, B-T16 |
| `checkWording`, `BEDROCK_SYSTEM_PROMPT`, `bedrockInputOf` | A-T11a | PR by Fri 15:30 | A-T11b |
| `wordWithBedrock`; `word` in AnalyzeFn | A-T11b | Fri 17:00 | B-T16 |
| CLI `pull` | B-T13 | Fri 17:15 | A-T13b, B-T14 |
| `permalink` | A-T12 | Fri 18:00 | B-T12 (Fri 19:45; swaps with B-T15 if `permalink` is late) |
| CLI `replay` | B-T14 | Fri 19:45 | A-T13b, Sunday video |
| `issueUrl` | B-T12 | Fri 20:30 | F2 |
| README skeleton | B-T15 | Fri 22:30 (merged by Sat 09:00) | B-T23, A-T25a, A-T25b, JOB-README |
| `btm-live` stack | A-T13a | Fri 20:30 (`Deployed btm-live` posted) | B-C06, A-T13b and all Saturday work |
| `btm-live` smoke tests, doc fixes, F2 | A-T13b | Fri 22:30 | A-T14a (the F2 notes) |
| ControlFn, data protection, alarms | Y-T10a | Sat 10:00 | A-T14b (`btm-live` redeploy), S1 |
| Canary, kill switch | Y-T10b | Sat 10:45 | A-T23 (Sunday canary run) |
| `btm-live` redeployed from `main` with Y-T10a | A-T14b | Sat about 10:00 (right after Y-T10a merges) | Yuvraj's LV1–LV7 by 10:45, S1 |
| `btm-fixed` | A-T14b | Sat 11:00 | Sunday video (A-T24a) |
| Bedrock chip | B-T16 | Sat 10:00 | S1 |
| `createScrubber` | Y-T11a | Sat 12:00 | Y-T11b |
| `BtmFormatter`; the capsule's log lines scrubbed (4.4 step 8) | Y-T11b | Sat 13:00 | capsule `logs` |
| Scene facts; `DISPOSABLE_EMAIL` in `captureCodes`; the disposable `valueLists` entry | Y-T12 | Sat 13:30 | A-T15 (end-to-end check), B-T17 |
| Honest card | A-T15 | Sat 11:45 | B-T17 |
| `storedAmountEqualsScreen` expectation (`payDues` itself is pre-built in `@darwaza/api`) | A-T16a | Sat: after Y-T12 merges, or by 13:45 | Y-T13 (deployed check), A-T16b, A-T18 |
| Number flips | A-T16b | Sat 13:30 | S2 (the #2 rows) |
| Report modal, SDK `report()` | B-T18 | Sat 12:45 | Y-T13 end-to-end |
| Pending capsules, reports route | Y-T13 | Sat 15:45 | B-T18 (live), A-T16b (bug #2 end-to-end check), A-T19 (bug #3 S2 check), A-T22 |
| Seed script (`npm run seed`; `getMe` is pre-built) | Y-T14 | Sat 17:00 | A-T20, B-T21b |
| `getGuestPass` | pre-built (submodule, BOOT) | — | A-T21 |
| Text stand-ins | A-T17 | Sat 15:45 | Y-T14, Y-T15 captures, A-T21 |
| `validOnMatchesSocietyDate` expectation (`preapproveGuest` is pre-built) | A-T18 | Sat 16:45 | A-T19, A-T22 |
| Playground route, `listPins` | B-T21a | Sat 16:15 | B-T21b, B-C11 |
| Pin script (`npm run pin`) | B-T21c | Sat 21:40 (20:30 if B-T22b is cut) | A-T22, B-C11 |
| Playground page | B-T21b | Sat 17:00 | judges |

### 10.4 Slices for the hard tasks, and extra test tables

Each slice is one checkpoint and one commit of about 100 changed lines or fewer, outside tests (START-HERE). Write the slice's tests first, see them fail, then make them pass.

**A-T01a and A-T01b: FakeTable and replay middleware**
1. (A-T01a) `errors.ts`, `fake/canonical.ts`; `keyOf`, `familyOf`, `keyLabel` (FT11, FT12).
2. (A-T01a) Seeding rules SD1 to SD6 and `state()` (FT9, FT10).
3. (A-T01a) `get` with R1 to R4 (FT1 to FT6).
4. (A-T01a) `put` and `delete` with WR1 to WR3 (FT7, FT8).
5. (A-T01b) `withFakeTable`, `activeFakeTable`, `replayMiddleware`, `attachReplay` (MW1 to MW6).
6. (A-T01b) `event.ts`, `run-replay.ts` without the clock, `test/fixtures/hero-app.ts` (RR1 to RR5, L1 to L5).

**Y-T04a and Y-T04b: wrapper and DynamoDB recorder**
1. (Y-T04a) `context.ts`, `headers.ts`, `log.ts` (HD1, HD2).
2. (Y-T04a) `recorder.ts` record mode (RC1 to RC3).
3. (Y-T04a) `createWithTimeMachine` classification and responses with the stub deps (TM2, TM5, TM6); `safeHandler`; `index.ts`.
4. (Y-T04b, after B-T01a and B-T01b) Capture line and headers with fake deps (TM1, TM3, TM4, TM7, TM8).
5. (Y-T04b, after A-T01b) `instrumentDynamo` and the replay branch.

**A-T03a, A-T03b and A-T03c: fake engine.** Extra test table `classify.test.ts` (A-T03a; rules of 4.4, checked by hand against `ID_VALUE_RES`, `EMAIL_RE` and `SECRET_FIELD_RE`):

| # | Call | Expected |
|---|---|---|
| CK1 | `classifyLeaf('password', 'x')` | `'secret'` |
| CK2 | `classifyLeaf('email', 'Ashok.Bhadra@Example.com')` | `'email'` |
| CK3 | `classifyLeaf('pk', 'ACCT#ashok.bhadra@example.com')` | `'email'` |
| CK4 | `classifyLeaf('sk', 'ACCOUNT')` | `'id'` |
| CK5 | `classifyLeaf('userId', 'u_7c1e4a9b2d5f8036')` | `'id'` |
| CK6 | `classifyLeaf('pk', 'USER#u_7c1e4a9b2d5f8036')` | `'id'` |
| CK7 | `classifyLeaf('name', 'Kiran Rao')` | `'text'` |
| CK8 | `classifyLeaf('amount', '1,00,000', { amount: 'amount' })` | `'amount'` |
| CK9 | `classifyLeaf('createdAt', '2026-12-17T14:30:00.000Z')` | `'id'` |
| CK10 | `classifyLeaf('note', '')` | `'id'` |
| CK11 | `classifyLeaf('passId', 'p_0123456789abcdef')` | `'secret'` (`SECRET_FIELD_RE` matches "pass"; the id is dropped, which is harmless: Known limit) |
| CK12 | `leafRoleOf('request.body.email')` | `'input'` |
| CK13 | `leafRoleOf('request.pathParameters.id')` | `'input'` |
| CK14 | `leafRoleOf('dbTape[0].input.Key.pk')` | `'lookup'` |
| CK15 | `leafRoleOf('probes[0].item.pk')` | `'stored'` |
| CK16 | `leafRoleOf('request.headers.traceparent')` | `'structural'` |
| CK17 | `leafRoleOf('dbTape[0].input.ConditionExpression')` | `'structural'` |
| CK18 | `leafRoleOf('dbTape[0].input.ExpressionAttributeValues[":pk"]')` | `'lookup'` |
| CK19 | `leafRoleOf('probes[0].item["first name"]')` | `'stored'` |
| CK20 | `leafRoleOf('dbTape[0].input.ExpressionAttributeValues.x.y')` | `'structural'` (a nested value under a key name is not a key leaf) |

Slices:
1. (A-T03a) `paths.ts`, `leafRoleOf`, `classifyLeaf` (CK1 to CK20). `canonical` and `splitPrefix` already exist (A-T01a).
2. (A-T03a) `copyShapeOf` (SH1 to SH5).
3. (A-T03a) `applyShape` (SH6 to SH13).
4. (A-T03a) `names.ts` and `domains.ts` (data checks: lengths, no duplicates, reserved domains).
5. (A-T03b) Step 4 of 4.4: the email stand-in with the anti-match. No FK row passes yet, because each one calls `fakeCapsule`.
6. (A-T03b) `fakeCapsule` steps 1 to 3, 5 and 6 of 4.4: the walk, classify, group, claims and copies (FK1 to FK6, FK8, and PLAN-A's FK9 and FK11 pass).
7. (A-T03b) Steps 7 and 8 of 4.4: fingerprints and the output (PLAN-A's FK10).
8. (A-T03c) `refake`, `rebuildCopies` (FK7).

**A-T04a, A-T04b and A-T05: causes engine.** Extra test tables (PP and RO are A-T04a's; TH is A-T05's):

| # | `propertiesOf(value)` | Expected |
|---|---|---|
| PP1 | `'Ashok.Bhadra@Example.com'` | `['capital']` |
| PP2 | `'ashok.bhadra@example.com '` | `['edge-space']` |
| PP3 | `' ASHOK@EXAMPLE.COM'` | `['capital', 'edge-space']` |
| PP4 | `'Jose\u{0301}@example.com'`: an `e` followed by U+0301 (COMBINING ACUTE ACCENT). Write the escape `\u{0301}` as plain ASCII in the test, never the raw character | `['capital', 'nfd']` |
| PP5 | `'ashok@example.com'` | `[]` |

| # | `rowOutcome(...)` (missing counts are 0) | Expected |
|---|---|---|
| RO1 | `{ runs: 0 }` | `'n/a'` |
| RO2 | `{ runs: 8, failed: 8 }` | `'fails'` |
| RO3 | `{ runs: 8, passed: 8 }` | `'passes'` |
| RO4 | `{ runs: 8, differentFailure: 8 }` | `'fails-differently'` |
| RO5 | `{ runs: 8, inconclusive: 8 }` | `'inconclusive'` |
| RO6 | `{ runs: 8, failed: 4, passed: 4 }` | `'mixed'` |

Thursday values (shape flips only, before A-T08), with `heroTarget` and `heroTestCapsule()`:

| # | Field | Expected |
|---|---|---|
| TH1 | `rows` | the first 8 rows of 8.3, identical |
| TH2 | `headline` | `["Every replay with a capital letter in the email failed (4 kinds of change × 8 names = 32/32).", "Every replay with a space at either end failed (16/16).", "Every all-lowercase replay with no edge spaces passed (8/8)."]` |
| TH3 | `rules` kinds | capital `primary` (32/32), edge-space `also-fails` (16/16), nfd `not-tested`, length, domain, plus-tag and digits `not-tested` |
| TH4 | `totalReplays` | 59 (3 + 7 × 8) |
| TH5 | `linkDiff`, `probeLine`, `notTested` | the same as 8.3 |

A-T08 deletes TH1 to TH5 from `causes.test.ts` and adds CE2 to CE8 (4.5) in their place: a card-directed test change (AGENTS R4 and R45).

Slices:
- A-T04a:
  1. `classify` and `runVariant` (an outcome table built from L1 to L5); `propertiesOf`, `rowOutcome` (PP, RO).
  2. `buildVariants` for shape flips (X1 to X7; 7 applicable flips × 8 names, plus the `to-nfd` n/a row).
- A-T04b:
  1. `pickField`, control and verdict (CE1, CE9, CE10).
  2. Running the variants, the time budget, row aggregation and the report fields.
- A-T05:
  1. `computeRules` (TH3).
  2. `headline`, `rowNote` (TH1, TH2).
  3. `linkDiff`, `probeLine`, `notTested` (TH5, TH4).
  4. Wiring them into `analyze.ts`; TH1 to TH3 and TH5 pass only from this slice (TH4 passes from COMMIT 1).

**B-T01a and B-T01b: fingerprint and Unicode**
1. (B-T01a) PLAN-B's rules 1 to 7 (counts, spaces, the shape grammar, `casePattern`, `scripts`, `normalization`, `maxCodePoint`, `codePointClass`, `commas`, `dots`): every `email` and `text` row of F1 to F22 passes (F1 to F9, F16 to F22).
2. (B-T01a) Number-like fields, key order and `fingerprintsMatch` (F10 to F15, M1 to M5, F23, F24). F23 and F24 pass once `main` with Y-T01b is merged in (10:00).
3. (B-T01b) `describe`, `describeShort` and `stepText` (D1 to D24, ST1 to ST10, and PLAN-B's DE1 to DE46).

**B-T11a and B-T11b: CloudFront (settings only; inside the CDN markers) and `deploy-web`**
1. **Web bucket.**
   - Block all public access; `BucketOwnerEnforced`; no website hosting; condition `UseCdn`.
   - Bucket policy: allow `s3:GetObject` to the CloudFront service principal, only when `AWS:SourceArn` is this distribution.
2. **Origin Access Control** for S3 (signing `always`, `sigv4`).
3. **Distribution: default behaviour.**
   - S3 origin, managed cache policy `CachingOptimized`, `redirect-to-https`;
   - `DefaultRootObject: index.html`; price class left at the default;
   - no custom domain, no certificate, no WAF (plan §13.3).
4. **Distribution: `/api/*` behaviour.**
   - Origin domain `${HttpApi}.execute-api.${AWS::Region}.amazonaws.com`, HTTPS only;
   - `CachingDisabled`, `AllViewerExceptHostHeader`, all methods (5.0 rule 2).
5. **Outputs:** `WebBucketName`, `DistributionId`, `WebUrl` (7.3).
6. **`scripts/deploy-web.ts`** (B-T11b). Stack from `--stack`, else `BTM_STACK`, with the same check as `deploy.ts` (7.4); clean tree; account guard; the stack must have the three CDN outputs. Then:
   1. build the web app (`npm run build -w @btm/web`) with `VITE_GIT_SHA` set to the commit sha in the child process's environment only;
   2. `aws s3 sync apps/web/dist s3://<WebBucketName> --delete --profile btm`;
   3. `aws cloudfront create-invalidation --distribution-id <DistributionId> --paths "/*" --profile btm`;
   4. print `Web deployed: <WebUrl>`.

   Hash routes need no error-page rewrites.

**Y-T08 export (exact steps, Mac).**
1. Find the ref in the hero `BTM_CRASH` line (`aws logs tail /aws/lambda/btm-yuvraj-AppFn --profile btm --since 1h`).
2. Run `aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/hero-items.json`.
3. Copy the `json` string of the BT1 item (parsed, pretty) into `fixtures/capsules/hero.json`, and of BT2 into `fixtures/episodes/hero.json`.
4. Assemble `fixtures/tickets/hero.json` as in 8.4, with `analysis: null`.
5. Delete `/tmp/hero-items.json`.

### 10.5 Decisions made in this file, and what is still unverified

Every "DECIDED HERE" closes an open choice; change one only by a `contract:` PR approved by Yuvraj.

| Decision | Where |
|---|---|
| `Ref` = traceId; `capsule.spanId` = the browser's parent-id; random ids when there is no valid `traceparent` | 3.1, 4.2 |
| Signature grammar; repo-relative paths; `REPO_PATH_RE`; unique handler names | 3.8, 4.1 `site.ts` |
| Shape grammar and `describe` grammar | 3.2.1, 3.2.2 |
| `fingerprintsMatch` ignores `maxCodePoint` and `graphemes` | 4.1 |
| FakeTable rule R3 (spelling family → assumed no row, with an assumption line) | 4.3 |
| Fakeable paths (`leafRoleOf`) and classification order | 4.4 |
| `createWithTimeMachine` and the Thursday stub deps | 4.2 |
| `BEDROCK_SYSTEM_PROMPT` text, checker order and word lists | 4.6 |
| `init` singleton; sending only on the user's click; `flag` records a step only | 4.7 |
| Darwaza element markers are Darwaza's as built: every control has `data-testid` and `aria-label` (equal to its visible text); inputs also have `name`. There is no `data-btm-label` or `data-btm-kind`. The SDK reads labels from `aria-label` | `darwaza/docs/SEAMS.md` "Markers the web app keeps"; 5.1 |
| Judging burst 2 on every route | 5.2 |
| Expectations (`stored-amount-equals-screen`, `valid-on-matches-society-date`). Darwaza's request and response bodies, validation order, item shapes and error messages are not decided here: they are Darwaza's as built (`darwaza/docs/SEAMS.md` and `darwaza/apps/darwaza-api/src/`), with 15 error codes including `TOO_LARGE` and `BODY_MAX_BYTES` 2048 | 5.3 |
| Client-only codes `TOO_SOON`, `NETWORK`, `RATE_LIMITED`, `HTTP_<status>` | 5.4 |
| Key design of both tables; JSON string attribute; BT7 pin marker; visibility rules T1 to T7 | 6.2, 6.3 |
| Counter `UpdateItem` | 6.4 |
| AppFn declares replay variables with safe values so `--env-vars` can override them | 7.2 |
| `deploy.ts` steps; `.env.local` keys | 7.4 |
| Mock API behaviour for `/api/btm/*`; forwarding of `/api/app/*` to Darwaza local on 127.0.0.1:8780 with the `x-btm-*` decorations (`decorateAppResponse`), and 503 `{"message":"Service Unavailable"}` when the forward fails; the triple-slash `node` types line; `POST /api/btm/reports` always answers the hero ref | 9.2 |
| Y-T02 placeholder handlers for BtmApiFn and AnalyzeFn only (AppFn starts on Darwaza's `handler`, `darwaza/apps/darwaza-api/src/lambda.ts`); the 08:50 branch rule (A-T01a and B-T01a from BOOT's last commit `41ab1d3`); the `--json` flag of `local.ts`; Vite proxy order for B-T22b | 10.1, 10.2, 4.9 |
| The Y-T01a and Y-T01b split: Y-T01a skeleton merged by 09:30 with every BTM workspace's `typecheck` and `test` scripts and `test/workspace.test.ts` (none in `darwaza/`); Y-T01b helpers, fixtures, `guard.ts` and root `tsconfig.json` by 10:00 | 2.3, 2.7, 2.8, 10.1 |
| Log group names `/aws/lambda/<stack>-<LogicalId>` through `LoggingConfig.LogGroup`; function names stay generated | 7.1 |
| `scripts/guard.ts`: declarations, messages, the Windows `sam` rule | 7.4 |
| The one test phone number `+91 98765 43210`; no other phone number anywhere | 0 |
| `["name"]` path segments are JSON strings; `leafRoleOf` accepts them as a last segment | 3.5.1, 4.4 |
| `standInDomain` choices; letter runs outside 3 to 8 and digits; claims include "domain differs"; 20 attempts, then `[DROPPED]` | 4.4 (A-T03a, A-T03b) |
| The `NAME_PARTS` anti-match: a picked entry equal to the run itself moves to index `(i + 1)` (FK11) | 4.4 step 4 (A-T03b) |
| `fakeCapsule` passes `raw.logs` through unchanged; Y-T11b scrubs the capsule's log lines with scrubber tokens (TM13) | 4.2 `powertools.ts`, 4.4 step 8 |
| Lint options: `no-unused-vars` with `args` and `caughtErrors` set to `none` and `ignoreRestSiblings` set to `true`; `require-await` off; `no-misused-promises` with `checksVoidReturn.attributes` set to `false`; `no-console` off in `packages/replay/src/silence.ts`, `test/silence.test.ts` and `test/run-replay.test.ts`; ESLint ignores `darwaza/**` (Darwaza lints itself in its own repo) | 2.4 |
| Test files of `@btm/darwaza-btm` (`apps/darwaza-btm/test/**`) may import `@btm/replay`; its `src` never does | 1.5 |
| `refake` in A-T03c; A-T08 before A-T07; ticket page v0 in B-T08; the pin script in B-T21c, with no option beyond `--stack` | 10.1 rule 7, 10.2 notes, 6.2 rule 3 |
| `add-decimals` uses the digits without `,` and spaces; rows keyed by (`flip`, `casing`, `param`) | 4.5 (A-T16b, A-T19) |
| AnalyzeFn files `format.ts` and `route.ts`; `AnalyzeOptions.zone` | 4.9, 4.5 |
| Canary's read-only `Scan` of BtmTable | 6.1, 7.4 |
| `NBSP_CHARS` and `ZERO_WIDTH_CHARS` written with `\u` escapes | 3.12 |
| Pending-capsule signature `HTTP_<2xx status> @ unknown` when the expectation held | 4.2 `pending.ts` |
| Root `.npmrc` with `ignore-scripts` set to `true`; `.claude/` and `.idea/` git-ignored | 1.2 |
| CI is exactly two jobs, `check` and `guard`, with the settings of REPO-SETUP 3.6; no Playwright CI job; the `check` job's `actions/checkout@v6` step has `submodules: true` (with `persist-credentials: false`), so `npm ci` finds the two Darwaza workspaces | 2.9 |
| The AGENTS R36 carve-out for the dummy replay values in three files | 4.8, 7.4 |
| Merge order: Y-T12 before A-T16a (`apps/darwaza-btm/src/btm-options.ts`, BO1). There is no router merge order: no BTM card edits a router | 1.4 |

Marked **UNVERIFIED** (check on the day; if wrong, tell Yuvraj and follow the fallback):
1. The Nova Micro inference profile id `apac.amazon.nova-micro-v1:0`. Fallback: the id Sachin recorded in plan §9 item 17, else `global.amazon.nova-2-lite-v1:0`.
2. Node type stripping through `node_modules/@btm/*` and `node_modules/@darwaza/*` symlinks (2.5; the `@darwaza/*` ones point into `darwaza/apps/*/src`). Fallback: `tsx`.
3. Whether Lambda's Node runtime routes `console.*` around `process.stdout` (`silenceLogs` patches both, 4.3).
4. Powertools 2.37.0 `LogFormatter` method names and import paths (4.2 `powertools.ts`). Checked against the 2.37.0 type declarations on Dec 8 (`formatAttributes` abstract, `formatError` concrete, so it takes `override`); check again after the install. Fallback: copy the names from `node_modules/@aws-lambda-powertools/logger/lib/esm/formatter/LogFormatter.d.ts`.
5. Settled: Darwaza imports `disposable-email-domains/index.json` with `{ type: 'json' }` (in `darwaza/apps/darwaza-api/src/disposable.ts`). BTM no longer imports this package; it uses `isDisposableDomain` from `@darwaza/api/disposable`.
6. Whether a `sam deploy` resets a function's reserved concurrency (the kill switch re-checks it, PLAN-Y Y-T10b, rule 5 of the "Y-T10a and Y-T10b" card).

**Open (needs Yuvraj):** none. The former item 1 (who scrubs `raw.logs`) is decided above: `fakeCapsule` passes `raw.logs` through unchanged, and Y-T11b owns the scrubbing, so TM13 runs on Y-T11b's branch and does not wait (4.4 step 8).

---

## 11. Glossary

The shared words (capsule, episode, ticket, consent preview, fingerprint, stand-in, flip, shadow probe, expectation, HMAC, traceparent, NFC/NFD, TTL, and the AWS service names) are defined once, in **plan.md, section "Words we use"**. This file does not repeat them.

Words used only in this file:

| Word | Meaning here |
|---|---|
| Ref | The ticket id: equal to the capsule's traceId (3.1). Sent in the `x-btm-ref` header |
| Signature | `<CODE> @ <fn>, <path>:<line>` or `<CODE> @ unknown`; never an error message (3.8) |
| Copy | One place a stand-in appears in a capsule, with its role (`input`, `lookup`, `stored`) and its shape (3.4) |
| Canonical | A value NFC-normalised, then trimmed, then lowercased (section 4, rule G5) |
| Spelling family | Keys that are equal after canonicalising the part after the key prefix; used by FakeTable rule R3 (4.3) |
| Logical table name | `AppTable` or `BtmTable`, the name used in code and capsules. The physical name is `<stack>-app` or `<stack>-btm` (6.1) |
| Visible capsule | A capsule item that rules T1 to T7 let the ticket show (6.3) |
| Pending capsule | A capsule written on success for a `keepRecent` route, hidden after 15 minutes unless reported (4.2, 5.3.12) |
| Pin | Keeping a playground ticket until 2027-06-30 (6.2 rule 3) |
| Checkpoint | The point where the AI stops and the human commits (START-HERE) |
| Slice | One checkpoint's worth of a task, about 100 changed lines (10.4) |
| DECIDED HERE | A choice this file makes that plan.md left open (10.5) |
| UNVERIFIED | A fact to check on the day, with a fallback (10.5) |
| `darwaza/` | The Darwaza demo app as a git submodule, pinned at commit `619c1d8` (tag `pre-event-2026-12-16`). Read-only for every person except Yuvraj and for every AI; an AI may run only `git submodule status` on it |
| `@darwaza/api`, `@darwaza/web` | Darwaza's two npm workspaces (`darwaza/apps/darwaza-api`, `darwaza/apps/darwaza-web`). Their public exports are listed in `darwaza/docs/SEAMS.md` |
| `@btm/darwaza-btm` | `apps/darwaza-btm`, the BTM wiring package (`src/handler.ts`, `src/btm-options.ts`, `src/expectations.ts`) |
| Shell | BTM's `apps/web/src/App.tsx`: `#/ticket/:id` and `#/playground` are BTM pages, and every other hash renders Darwaza's `<App/>` |
