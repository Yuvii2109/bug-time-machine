# Engine implementation plan
> For the AI assistant: read AGENTS.md first, then docs/CONTRACTS.md section 0 and only the sections the task's prompt names. Do one task at a time. Write the tests from the task's table first, run them and see them fail, then implement, then run the Done-when commands and paste their output into the PR description.

> **Schedule note (Yuvraj's decision, Dec 17):** work started at about 16:00 IST on Thu Dec 17, not at 08:00. The clock times in this file now show only the order and size of the work. Do your cards in order. A time-based trigger or fallback ("if X is not merged by HH:MM", "at 09:30 do Y", "post at 09:00") does not fire on the clock: ask Yuvraj in the team chat instead. Event-based steps ("when Y-T01a is merged, do Z") still apply.
>
> **Merging (REPO-SETUP 6.7):** only Yuvraj can merge a PR into `main`. Wherever this file says that you merge a PR, Yuvraj merges it. You still open the PR, ask for the approval and post the link.

**Owner and machine:** Sachin (A, Mac). Branch prefix `a/`. Own dev stack `btm-a`. Sachin also deploys `btm-live` and `btm-fixed` (AGENTS R32). **Since Dec 17 Yuvraj owns the AWS account**: he sends the AWS invites and `TEAM_ACCOUNT_ID`, and does A-T28 (the daily billing check). Wherever a card below says "account owner" or has you read the Billing console (A-T25b step 4, A-T29), Yuvraj does that part and sends you the numbers privately. Teammates: Yuvraj (Y, Mac, `@Yuvii2109`), at his day job on Friday and offline most of that day (he merges PRs in the evening or on a break); Samarth (B, Windows, `@Samarth-254`). Sachin is `@Sachin78278`.

**Goal:** Turn one failed request into a capsule of stand-ins, replay it in memory with the same result every time, and explain the cause with counted replays ("64/64"), served by AnalyzeFn on the live URL.

**What you own:**
- `packages/replay/**`: FakeTable, the replay middleware, `runReplay`, the frozen clock, the fake-value engine (`src/fake/`). Y-T01a creates its `package.json` (with the `typecheck` and `test` scripts), `tsconfig.json`, `README.md` and `test/workspace.test.ts`; you own the package from A-T01a and keep that test file (CONTRACTS 2.8).
- `packages/causes/**`: variants, flips, runner, rules, sentences, Bedrock wording, the checker (from A-T04a).
- `services/analyze/**`: AnalyzeFn (`handler.ts`, `route.ts`, `store.ts`, `format.ts`) and `npm run causes` (`local.ts`) (from A-T06; CONTRACTS 4.9).
- `packages/shared/src/site.ts` (real body, A-T10) and `packages/shared/src/permalink.ts` (A-T12), with their tests in `packages/shared/test/`.
- Saturday: `apps/darwaza-btm/src/expectations.ts` (created in A-T16a, extended in A-T18) and its tests in `apps/darwaza-btm/test/`: `expectations.test.ts`, `pay.test.ts` and `preapprove.test.ts` (your files in `.github/CODEOWNERS`). payDues (bug #2, `darwaza/apps/darwaza-api/src/dues/pay.ts` line 17) and preapproveGuest (bug #3, `darwaza/apps/darwaza-api/src/guests/preapprove.ts` line 21) are already built in Darwaza. You never edit them.
- `fixtures/reports/hero.json` (regenerated in A-T07).
- README sections on Sunday: Known limits, Architecture, Privacy design, How "possible causes" works, Cost, Teardown.
- Non-code jobs: the `btm-live` and `btm-fixed` deploys, the Finch smoke test, the #3 night capture, the Sunday canary run, your video takes and voice lines, the daily billing check.

**What you must not touch:**
- Anything outside the list above, except the planned cross-owner edits of CONTRACTS 1.4, each exactly as listed there:
  - `packages/shared/src/index.ts`: one `export * from './permalink.ts';` line (A-T12);
  - (Deleted: no router edit. Darwaza's router, `darwaza/apps/darwaza-api/src/router.ts`, already maps all six route keys, including `POST /api/app/dues/pay` and `POST /api/app/guests/preapprove`. Neither A-T16a nor A-T18 edits any router file.)
  - `apps/darwaza-btm/src/btm-options.ts`: the `expectations` field and its import line only (A-T16a; A-T18 does not touch it). The import stays `./expectations.ts`, because `expectations.ts` is in the same package (`apps/darwaza-btm/src/expectations.ts`). `keepRecent` belongs to Y-T13 (CONTRACTS 4.9); you never touch it;
  - `apps/darwaza-btm/test/options.test.ts`: only the `expectations` value inside BO1's expected object and the import of its rule (A-T16a, A-T18; CONTRACTS 1.4);
  - nothing in Darwaza, on any branch. `demo/fixed` is a branch of the Darwaza repo (`github.com/Yuvii2109/darwaza`), not of the BTM repo. Yuvraj creates it by hand on Thursday evening (a one-line change to line 10 of `apps/darwaza-api/src/auth/signin.ts`), tags it `demo-fixed-2026-12-17` and never merges it. A-T14b only clones it.
- Every path that the `guard` check protects, as REPO-SETUP 3.7 "Protected paths" lists them (exact and case-sensitive; a path ending in `/` means anything under it):
  - folders, at any depth: `.github/`, `.agents/`, `.agent/` (Antigravity; `.agent/` is the legacy name), `.claude/`, `.vscode/`, `.gemini/`, `.cursor/`;
  - file names, at any depth: `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md`, `GEMINI.md`, `.mcp.json`, `.npmrc`;
  - root files: `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.base.json`, `eslint.config.js`, `.gitignore`, `.gitattributes`, `samconfig.toml`, `replay.env.json`;
  - scripts: `scripts/guard.ts`, `scripts/deploy.ts`, `scripts/kill-switch.ts`, `scripts/canary.ts`, `scripts/seed.ts`;
  - contract code: `packages/shared/src/types.ts`, `packages/shared/src/constants.ts`;
  - everything under `docs/`, except `docs/bug-provenance.md`, `docs/architecture.drawio`, `docs/architecture.png`, `docs/img/`, `docs/DEPLOY.md` and `docs/RECOVERY.md`;
  - any workspace `package.json` that step 4 flags (REPO-SETUP 3.7 step 4: a new install script);
  - Darwaza: `darwaza` (the submodule entry itself), anything under `darwaza/`, and the root file `.gitmodules`;
  - root folders `apps/darwaza-api/` and `apps/darwaza-web/` (they must not exist in this repo; BTM's Darwaza wiring is `apps/darwaza-btm/`).
- the Darwaza submodule: `darwaza/` (anything under it) and the root file `.gitmodules`. They are read-only for you, your AI and every teammate. The AI may run `git submodule status` and no other `git submodule` command. Nobody edits, installs, builds or commits inside `darwaza/`. If `git status`, `git diff` or a `git add` line ever lists `darwaza` or `.gitmodules`, stop and tell Yuvraj.

  A PR of yours that touches a protected path fails `guard`: only Yuvraj's own PRs may change these paths. Stop and ask Yuvraj before you change one.
- `template.yaml` and `scripts/` belong to Yuvraj (Samarth owns the CDN block and two scripts). You run the scripts; you never edit them.

**Depends on** (CONTRACTS 10.3; "lands" means merged into `main`, IST):

| What | Producer | Lands | Needed by |
|---|---|---|---|
| Skeleton: root `package.json` with workspaces, every workspace's `package.json` with its `typecheck` and `test` scripts, `@btm/shared` types and constants, CI | Y-T01a | Thu 09:30 | A-T01a (its tests run from 09:30), every later task |
| `AppError`, `http.ts`, `ids.ts`, `signature.ts`, the `site.ts` stub, fixture samples 8.1 to 8.4, root `tsconfig.json` | Y-T01b | Thu 10:00 | A-T01a (the FT tests that read the sample), A-T01b, every later task |
| `template.yaml` v0, `scripts/deploy.ts`, `replay.env.json`, `samconfig.toml` | Y-T02 | Thu 10:30 | A-T02, A-T13a |
| `docs/DEPLOY.md` | Y-T03 | Thu 11:00 | A-T02, A-T13a |
| `fingerprint`, `fingerprintsMatch` | B-T01a | Thu 11:00 | A-T03b (FK5), A-T04a (as-reported label) |
| `describeShort` | B-T01b | Thu 12:00 | A-T04a (as-reported label) |
| `safeHandler`, `writeLogLine` | Y-T04a | Thu 12:15 | A-T06 |
| `apps/darwaza-btm/src/handler.ts` (the AppFn entry: wraps `app` from `@darwaza/api` with `withTimeMachine`) and `btmOptions` from `apps/darwaza-btm/src/btm-options.ts` | Y-T05a | Thu 15:15 | A-T06, A-T07 |
| `takeDailySlot`, `btmDocumentClient`, `capItemOf` | Y-T06a | Thu 17:00 | A-T09a, A-T09b |
| `ticketFromItems` | B-T06a | Thu 18:30 | A-T09a |
| `fixtures/capsules/hero.json` (real export) | Y-T08 | Thu 21:00 | A-T07 |
| `docs/HANDOFF-FRI.md`, `docs/RECOVERY.md` | Y-T09 | Thu 22:30 | A-T09a, A-T13a, A-T29 |
| CDN block of `template.yaml` | B-T11a | Fri 15:00 | A-T13a |
| `scripts/deploy-web.ts` | B-T11b | Fri 16:00 | A-T13a, A-T14b |
| CLI `npm run btm -- pull` | B-T13 | Fri 17:15 | A-T13b |
| CLI `npm run btm -- replay` | B-T14 | Fri 19:45 | A-T13b |
| ControlFn, alarms and log data protection in `template.yaml` | Y-T10a | Sat 10:00 | A-T14b (the `btm-live` deploy from `main` for Yuvraj's LV1 to LV7) |
| `scripts/canary.ts`, `scripts/kill-switch.ts` | Y-T10b | Sat 10:45 | A-T23, A-T28 |
| Scene facts, `captureCodes` and `valueLists` in `apps/darwaza-btm/src/btm-options.ts` | Y-T12 | Sat 13:30 | A-T15 (end-to-end check), A-T16a (merges after it) |
| Pending capsules, reports route, `keepRecent` | Y-T13 | Sat 15:45 | A-T16b end-to-end, A-T19 S2 check, A-T22 |
| `npm run seed` (BTM `scripts/seed.ts`, which imports `SEED_ITEMS` from `@darwaza/api/seed`) | Y-T14 (shrunk to the seed script) | Sat 17:00 | A-T20 end-to-end |
| Playground route | B-T21a | Sat 16:15 | A-T26 (JP5) |
| Pin script (`npm run pin`) | B-T21c | Sat 21:40 (20:30 if B-T22b is cut) | A-T22 (Samarth pins the night #3 ticket) |

Darwaza itself is pre-built and has been in `darwaza/` since BOOT: `app`, `signIn` with its `throw` on line 14 of `darwaza/apps/darwaza-api/src/auth/signin.ts`, and the other five route functions. Nothing waits for it.
- The disposable-email check (bug #6) is already in Darwaza's signUp (`darwaza/apps/darwaza-api/src/auth/signup.ts` line 17).
- getMe (bug #4) is already in Darwaza (`darwaza/apps/darwaza-api/src/me.ts`, line 23). A-T20 waits only for the seed.
- (Deleted row: `getGuestPass`, Y-T15. getGuestPass (bug #5) is already in Darwaza (`darwaza/apps/darwaza-api/src/guests/pass.ts`, `btoa` on line 24), so A-T21's end-to-end check waits for nothing from Y-T15.)

Others wait for you:
- `FakeTable` (A-T01a, PR by Thu 10:05, merged by 11:10) and `runReplay`, `attachReplay` (A-T01b, PR by Thu 11:15, merged by **12:15** for Yuvraj's Y-T04b `instrumentDynamo`).
- `fakeCapsule` (A-T03b, merged by **Thu 13:30**, Yuvraj's Y-T06b real deps).
- Identity flips (A-T08, Thu 21:15; Fri 11:30 at the latest) and `fixtures/reports/hero.json` (A-T07, Thu 21:45, after A-T08), for Samarth.
- The analyze route (A-T09b, Fri 11:30, Samarth and gate F1); `wordWithBedrock` (A-T11b, Fri 17:00); `permalink` (A-T12, Fri 18:00).
- `btm-live` (A-T13a, deployed by Fri 20:30 so Samarth can run the web build in B-C06; F2 at 22:30), and again from `main` at about Sat 10:00, right after Yuvraj posts "Y-T10a merged" (A-T14b step 1; Yuvraj runs LV1 to LV7 by 10:45).
- `btm-fixed` (A-T14b, Sat 11:00, the video).

**Gates** (plan §8; the fallback happens without debate):
- **T1, Thu 11:00.** `npm run deploy -- --stack btm-a` printed `Deployed btm-a at <sha>` and you posted that line in the team chat. If Samarth's Windows deploy fails for 30 minutes, you deploy `btm-b` from your Mac (A-T02).
- **T2, Thu 22:30.** Your part: `npm run causes -- fixtures/capsules/hero.json` prints the flip table for the real `hero.json` with `Verdict: Reproduced with stand-ins.` (A-T07): 16 rows once A-T08 is merged, else the 8 shape rows. Identity flips (A-T08) may slip to Friday morning.
- **F1, Fri 13:00.** "Find causes" on the ticket page of a real ticket on `btm-a` returns the report, first with `x-btm-cache: miss`, then `hit` (A-T09b). If not: Samarth renders `fixtures/reports/hero.json`, and you work only on AnalyzeFn until it passes.
- **F2, Fri 22:30.** `btm-live` is deployed from a fresh clone (A-T13a); MVP-core (plan §2.1 steps 1 to 7) works on the live CloudFront URL twice, signed out; the Finch smoke test printed `result: "reproduced"` (A-T13b). If not: all three fix MVP-core Sat 09:00–11:00, S1 moves to 13:00, stretch items 4 to 7 are cut.
- **S1, Sat 11:00.** MVP-core and MVP-show (plan §2.1 steps 1 to 12) work on `btm-live`; `btm-fixed` answers the hero sign-in with 200 (A-T14b). If Bedrock still fails, the page shows the template sentence and hides the chip. Nothing marked STRETCH starts before S1.
- **S2, Sat 18:00.** Keep only bugs whose tables are correct. Your check: the #2 rows of A-T16b and the #3 clock finding of A-T19 match their tables exactly on `btm-a`; anything else is removed from the UI by Samarth.

## Global constraints
- No project code before Thu Dec 17 08:00 IST. Before that, only the setup and learning items of "Before Dec 17". Exception: Darwaza (the demo app in `darwaza/`) was built Dec 9–16 by Yuvraj with Claude Code in its own repo (`github.com/Yuvii2109/darwaza`, tag `pre-event-2026-12-16`). It is mounted read-only as a git submodule. All BTM code and every integration line are written Dec 17–20. `demo/fixed` is made at the event.
- Versions are exact: Node 24.12.0 or later 24.x, TypeScript 6.0.3, typescript-eslint 8.74.0, esbuild 0.28.2, fast-check 4.11.x, AWS SDK v3 3.1185.0, SAM CLI 1.174.x, AWS CLI v2 2.32 or later, Finch 1.19 (CONTRACTS 2.1).
- Add no other dependency. Only the packages in CONTRACTS 2.8 (AGENTS R5, R39).
- Tests use `node:test`, `node:assert/strict` and `fast-check` only, copied from this card's tables exactly (R4, R14, R15).
- No `Date.now()` or `Math.random()` in `packages/replay/src` or `packages/causes/src`; only `packages/replay/src/clock.ts` reads the real clock (R8, R18, engine rules E1 to E14).
- Privacy: `@example.com` or `@example.org` addresses and made-up names only; the plan's fictional `Tanvi.Rathod@Outlook.com` only where CONTRACTS already uses it (FK6). Never log or return a raw value (R6, R16, R17).
- Zero rupees: plan §13.6 rules apply word for word (START-HERE 12). Bedrock means Amazon Nova only (R34, R35).
- The AI runs no `aws`, `sam`, `deploy`, `deploy-web`, `canary`, `kill-switch`, `seed` or `pin` command; Sachin runs them (R9, R31). AWS profile `btm` only (R36).
- The AI never runs any of these (AGENTS R28): `git add`, `git commit`, `git push`, `git pull`, `git fetch`, `git switch`, `git checkout`, `git merge`, `git rebase`, `git reset`, `git tag`, `git config`, `git -c`, `git submodule` (any subcommand other than `status`); `gh` (any subcommand); `curl`, `wget`, `Invoke-WebRequest`, `npm install`, `npm ci`, `npm publish`, `npx`, `aws`, `sam`; or any other network, account or AWS command. You run all of those. The AI may run only read-only git (`git status`, `git diff`, `git log`, `git show`, `git grep`, `git ls-files`, `git submodule status`), `npm run <script>` and `npm test` for scripts already in `package.json` (never the AWS scripts of the rule above, and never a script that keeps running, such as `dev`, `mock`, `watch` or `serve`: you run those in a second terminal; the AI never runs them), and read-only `grep`. Every `curl`, `aws` and `sam` command in this file is yours: you run it, not the AI.
- Git: the human commits and pushes; the AI stops at each checkpoint, gives the files, one exact `git add <paths>` line (never `git add .`) and one commit message under about 72 characters, and waits for "committed" (R3, R25 to R28). If a PR the AI waits for merges while it waits at a checkpoint, commit first, do the merge steps, then reply in one message: `committed. Y-T01a merged` (with that card's ID). Never amend, rebase or force-push (R24). PRs merge with "Create a merge commit" only (R29).
- **Checkpoint 1 is tests plus stubs** (R25.1; the same pattern as PLAN-B and PLAN-Y). COMMIT 1 holds the card's test files plus a stub for every new export the tests import, and the matching `index.ts` export lines. A stub has the exact signature from CONTRACTS or the card, with the parameter names from CONTRACTS, and its body is only `throw new Error('not implemented');`. A stub is never `async`, even when it returns a `Promise`: it just throws. A stub declares nothing else: it imports only the types its signature uses (`import type`), and each value import, constant, variable or destructured name is added in the slice whose code reads it (`noUnusedLocals`, CONTRACTS 2.3). Unused stub parameters are fine: the lint never reports unused function parameters (CONTRACTS 2.4), so never rename or remove them and never add `eslint-disable` (R45). Exported constants and class fields of a stub hold empty values (`[]`, `{}`, `''` or `null`). An `Error` subclass stub calls `super('not implemented')` and sets each of its fields to `''`. COMMIT 1's `git add` line names these `src` files. The tests then fail with "not implemented", not with "module not found". When a test imports a test fixture that the next commit adds, every name from that missing module has an error type until COMMIT 2: tsc checks no code that reads it, and type-aware lint also flags each line that uses a value built from it. So give each local that holds a value from that fixture, and each test helper that returns one (such as A-T03b's `rawOf`), its type from CONTRACTS or the card (for example `const M: Capsule = meTestCapsule();` or `const T: ReplayTarget = meTarget;`, with `import type` from `@btm/shared`), and write the code that reads it as if the fixture existed (for example narrow `dbTape[0]` and its `outcome.kind` before reading `item`). Then COMMIT 1 fails typecheck on that import only (TS2307), and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`). Both clear at COMMIT 2. Write both results on the Checked line and fix neither (no casts, no `eslint-disable`, no placeholder fixture).
- **Typecheck and lint at every later checkpoint.** Once Y-T01a has merged (it adds `package-lock.json` and the workspace scripts), the AI runs `npm run typecheck`, `npm run lint` and the card's tests at every checkpoint, and puts each result on the Checked line. Every commit after COMMIT 1 passes `npm run typecheck` and `npm run lint`: its "Checked:" line starts with `npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0`, then the test result. Exception: before Y-T01a merges (Thu 09:30) nothing can run; A-T01a says what to write then. The root `npm run typecheck` and `npm test` also run Darwaza's own workspaces (`@darwaza/api`, `@darwaza/web`). If `npm run typecheck`, `npm run lint` or `npm test` reports a problem in a file under `darwaza/`, the AI never edits, skips or works around it. It stops and posts the exact line to Yuvraj. ESLint must ignore `darwaza/**`.
- **Fakes in tests** are never `async` without an `await` (style): a fake that resolves returns `Promise.resolve(<value>)`, and one that rejects returns `Promise.reject(<error>)`.
- **No `package.json` edits.** Y-T01a gives every workspace its `typecheck` and `test` scripts (CONTRACTS 2.5, 2.8), and no card here adds them again. If `npm test -w <workspace>` or `npm run typecheck -w <workspace>` says a script is missing, stop and post the exact line to Yuvraj.
- One task, one branch `a/<ID>-<slug>`, one PR titled `<ID> <name>` (R23, R29).
- **Fresh installs.** Once Y-T01a has merged (it adds `package-lock.json`), you run `npm ci` at the start of every card, right after creating its branch, and again after every `git merge --no-edit origin/main`. It takes about a minute, and it is the only way new dependencies reach your branch. `npm ci` needs the Darwaza submodule checked out, because the root workspaces list `darwaza/apps/darwaza-api` and `darwaza/apps/darwaza-web`. A clone made with `git clone --recurse-submodules` (REPO-SETUP 3.2) has it. If you cloned without it, you (never the AI) run `git submodule update --init` once, before your first `npm ci`. Check with `git submodule status`: it must print one line that starts with a space, then `619c1d8`, then ` darwaza` (anything after `darwaza` does not matter). A leading `-` means not checked out: run `git submodule update --init`. If it shows a leading `+` or another SHA, stop and tell Yuvraj, and never commit it.
- **PRs open early.** A due time is a merge time (CONTRACTS 10.1 rule 4). Each card's PR step opens the PR at least 20 minutes before the card's due time, for CI and review, and gives that time.
- **Card-directed test change.** A card step marked **Card-directed test change** may edit or delete the test rows it names, and only those (AGENTS R4, R45). The card lists that test file in its Files and in that checkpoint's Changed and `git add` lines.
- **Split cards.** Split a card into lettered parts (A-T01a and A-T01b, and so on) only when it runs over 90 minutes. Each part has its own branch, PR, tests and checkpoints. Cards of 150 to 190 lines that fit in 90 minutes stay whole; their length is checkpoint text. So A-T01a, A-T01b, A-T03a, A-T03b, A-T04a, A-T05, A-T06, A-T10, A-T16b, A-T20 and A-T21 are accepted as they are. A-T03 has a third part, A-T03c (`refake`, Thu 14:15–14:40). No more splits.
- **Stacked parts (AGENTS R23).** Stacked parts are allowed, and only these. The next lettered part of a split card may branch from the previous part's branch while that part's PR is still open. So may a Saturday chain step that this plan names (global rule "Saturday chains"). Example branch: `a/A-T01a-fake-table`, which `a/A-T01b-replay-run` may start from. A card may also branch from one of your own earlier branches (usually your previous card's) when its "Before you start" says **Stack on `<branch>`** (`git switch -c <this card's branch> <branch>`).
  - Its PR still targets `main`.
  - Once the earlier part merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on each open later branch, then push. Never rebase.
  - Every other branch starts from an up-to-date `origin/main`: `git fetch origin`, then `git switch -c <branch> origin/main`.
  - In this plan you open the later PR after that merge and push, so its diff shows only its own files.
- CONTRACTS.md wins over this card. Each card points to the CONTRACTS section it uses. An item marked **Internal choice (Sachin's; not in CONTRACTS)** only adds a name, a label or a sentence inside your own package; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Use it as written and name it in the PR description. If you find a real disagreement with CONTRACTS, stop and ask (R46).
- Friday (REPO-SETUP 6.6): Samarth approves your PRs and you approve his, with REVIEW-CHECKLIST section 9. You review by reading the diff on GitHub and relying on the green CI `check`. You never check out, install or run a teammate's branch anywhere: PR code runs only in CI (REPO-SETUP 6.6). You no longer merge backend PRs: on Friday Yuvraj is at his day job, and every PR opened on Friday waits for him to merge it in the evening or on a break. While your PR waits, stack your next card on your own unmerged branch (global rule "Stacked parts", AGENTS R23) and keep working.
- Friday (REPO-SETUP 8.1 step 6): Yuvraj is the only repo admin and the only person who can merge. If a required check (`check` or `guard`) is broken on every PR, tell Yuvraj in the team chat (phone him if it is urgent); merges wait for him anyway.
- Nothing marked **STRETCH** starts before gate S1. Sat 22:00 is feature freeze: only bug fixes after it.
- **Saturday chains.** The stretch cards build on each other in two chains: `packages/causes`: A-T15 → A-T16b → A-T19 → A-T20 → A-T21; `apps/darwaza-btm` (expectations): A-T16a → A-T18. A-T17 (`packages/replay`) stands alone. Each arrow is a Saturday chain step that global rule "Stacked parts" (AGENTS R23) allows. The slots have no time for waiting on reviews. So if the previous card of the same chain still has an open PR when you start, branch from its branch (`git switch -c <new branch> <previous branch>`). Your PR still targets `main`. Once the previous card merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on your branch, then push, then open your PR. Never rebase.
- Sleep at least 6 hours a night. The #3 night capture (Sun 00:30–00:50) is the only late task.

## Review focus
1. **A real email or name leaks** into a capsule, report or log, because a stand-in came out equal to the real value, a name part kept a real name, or the walker missed a leaf. Covered by A-T03a (CK1–CK20), A-T03b (FK1, FK3, FK8, FK11) and A-T17 (TX1–TX9).
2. **UPPERCASE or edge-space variants come back "inconclusive"** instead of "failed", which destroys the 64/64 and 16/16 numbers. Covered by A-T01a (FT3, FT4), A-T01b (RR3) and A-T08 (CE2, CE3, CE8).
3. **A replay leaves `Date`, `process.env.TZ` or `console` patched** after it ends, so the next real request in the same Lambda container runs with a frozen clock or no logs. Covered by A-T10 (RR6, CLK1–CLK6, SL1–SL3).
4. **Bedrock's sentence states a number or property the replays did not show**, or says "proven" or "whenever". Covered by A-T11a (K1–K13) and A-T11b (BW1–BW5).
5. **"Find causes" clicked twice or by many judges**: a second analysis instead of a cache hit, the daily cap not enforced, or a thrown error leaking a stack. Covered by A-T09a (AZ1–AZ7, ST1–ST3).

## Timeline

| Day | Time (IST) | Task IDs | Gate |
|---|---|---|---|
| Thu Dec 17 | 07:45–08:00 | A-T28 (billing) | |
| | 08:00–08:30 | Kickoff call | |
| | 08:30–08:50 | A-C01 (REPO-SETUP section 5 ruleset tests) | |
| | 08:50–10:05 | A-T01a (V21 and V22 first, 08:50–09:00; tests run from 09:30; PR by 10:05) | |
| | 10:05–10:40 | A-T01b, first part | |
| | 10:40–11:00 | A-T02 | **T1 at 11:00** |
| | 11:00–11:15 | A-T01b, second part (PR by 11:15, merged by 12:15) | |
| | 11:15–12:20 | A-T03a | |
| | 12:20–13:30 | A-T03b (PR at about 13:05; `fakeCapsule` merged by 13:30) | |
| | 14:15–14:40 | A-T03c (`refake`; PR by 14:40, merged by 15:00) | |
| | 14:40–15:45 | A-T04a | |
| | 15:45–16:55 | A-T04b | |
| | 16:55–18:25 | A-T05 | |
| | 18:25–19:25 | A-T06 | |
| | 19:45–21:15 | A-T08 (PR by 20:55, merged by 21:15; may slip to Fri morning) | |
| | 21:15–21:45 | A-T07 (after A-T08 and Y-T08 merge; skipped if Y-T08 is not merged at 22:00) | **T2 at 22:30** |
| Fri Dec 18 | 08:45–09:00 | A-T28 (billing) | |
| | 09:00–09:15 | Standup in chat; read `docs/HANDOFF-FRI.md`; A-T29 all day | |
| | 09:15–10:30 | A-T09a | |
| | 10:30–11:30 | A-T09b | |
| | 11:30–13:00 | A-T10 | **F1 at 13:00** |
| | 14:00–15:30 | A-T11a | |
| | 15:30–17:00 | A-T11b | |
| | 17:00–18:00 | A-T12 | |
| | 19:00–20:30 | A-T13a (`btm-live` deployed by 20:30) | |
| | 20:30–22:30 | A-T13b | **F2 at 22:30** |
| Sat Dec 19 | 08:15–08:30 | A-T28 (billing) | |
| | 08:30–09:00 | Standup; Yuvraj reviews Friday's PRs | |
| | 09:00–09:45 | A-T14a | |
| | 09:45–11:00 | A-T14b (with the `btm-live` deploy from `main` at about 10:00) | **S1 at 11:00** |
| | 11:00–11:45 | A-T15 (STRETCH) | |
| | 11:45–12:40 | A-T16a (STRETCH; merges after Y-T12) | |
| | 12:40–13:30 | A-T16b (STRETCH) | |
| | 14:15–15:45 | A-T17 (STRETCH) | |
| | 15:45–16:45 | A-T18 (STRETCH) | |
| | 16:45–18:00 | A-T19 (STRETCH) | **S2 at 18:00** |
| | 19:00–19:20 | Storyboard call (A-T24a step 1) | |
| | 19:20–20:30 | A-T20 (STRETCH) | |
| | 20:30–22:00 | A-T21 (STRETCH) | **22:00 feature freeze** |
| | 22:00–22:30 | A-T22 part 1 (final `btm-live` deploy) | |
| Sun Dec 20 | 00:30–00:50 | A-T22 part 2 (#3 night capture, STRETCH) | |
| | 08:00–08:15 | A-T28 (billing) | |
| | 08:15–08:30 | A-T22 part 3 (#3 daytime fallback, only if part 2 failed or was skipped) | |
| | 08:30–08:45 | A-T23 (canary) | |
| | 08:45–10:00 | A-T24a (`btm-fixed` check, take 1) | |
| | 10:00–11:30 | A-T24b (takes 2 and 3, voice lines) | |
| | 11:30–13:00 | A-T25a (README: known limits, architecture, privacy) | |
| | 14:00–15:30 | A-T25b (README: cost, how "possible causes" works) | |
| | 16:00–17:00 | A-T26 (judge path in incognito) | Video exported at 16:00 |
| | 17:00–19:30 | A-T27 (README teardown dates) | Submission 19:30–21:00 (Yuvraj) |
| Mon Dec 21 | morning | A-T28 (last daily billing check) | |

Note: A-T16a and A-T18 keep their rows and times. They are shrunk to BTM-only work (expectations and BTM tests in `apps/darwaza-btm`), because Darwaza was built before the event. Time left over in those slots is buffer. No other row moves.

## Before Dec 17
Setup and learning only (plan §9). No project code, no repo, no fixtures. Practice code lives in scratch folders outside any repo and is deleted afterwards (plan §9 item 35). (Darwaza, the demo app, is the one exception: Yuvraj built it Dec 9–16 in its own repo. See Global constraints, first bullet.)

- [ ] **Item 2 (by Dec 8):** register for Winter Hacks; verify student status on AWS Builder Center with the **same email** as the registration. Allow 24–48 h if SheerID asks for documents.
- [ ] **Item 3 (Dec 9):** complete your Builder Center profile (photo, about section).
- [ ] **Item 4 (Dec 9):** join the team with the code Yuvraj shares.
- [ ] **Item 8 (Dec 7):** you are the account owner if you never had an AWS account. Pin the zero-rupee rules (plan §13.6) in the team chat.
- [ ] **Item 9 (Dec 7–10):** "Sign up for AWS (new)", Free plan, Aadhaar through DigiLocker (PAN, Voter ID or driving licence as backup). **If any screen asks for a card or UPI, stop:** the backup owner tries instead. Turn on MFA.
- [ ] **Item 10 (Dec 10):** post a screenshot of the Billing home page showing "Free plan", the $100 credit and the plan end date in the private team chat only. Record the account ID, sign-up path and region privately (never in the repo, R37).
- [ ] **Item 11 (Dec 11):** invite Yuvraj and Samarth; each checks `aws login` or `aws configure sso` with profile `btm`. If an invitee has no CLI access by Dec 12, create an IAM user with an access key and the guardrail deny policy (plan §13.3 item 1).
- [ ] **Item 12 (Dec 11):** account guard on your Mac: profile `btm` only, region pinned, no `[default]` profile, no `AWS_*` variables.
- [ ] **Item 13 (Dec 11):** two Budgets ("credit-burn-gross" at $1, $5, $20; "real-money-net" at $0.01), Cost Anomaly Detection, Free Tier alert emails; calendar reminders for the daily checks Dec 17–21.
- [ ] **Item 14 (Dec 13):** activity credits the console offers (Budgets, a Lambda function URL, a DynamoDB table, the Bedrock playground with a **Nova** model, Amplify on the Basic plan only). Delete what you create. Skip anything that asks for payment.
- [ ] **Item 15 (Dec 12):** the organisers' credits form only if Yuvraj's decision 7b says "submit". The code is never redeemed and never pasted anywhere.
- [ ] **Item 16 (Dec 12):** note the Lambda concurrency quota. Never request an increase.
- [ ] **Item 17 (Dec 12):** Bedrock check from the CLI: `aws bedrock list-inference-profiles --profile btm` in the account's region, and record the Nova Micro profile ID privately (it becomes `BEDROCK_MODEL_ID` in `.env.local`). Make one Converse call to Nova (it should work). **Never call a non-Nova model, not even as a test**: a first call to a third-party model can start a paid Marketplace subscription. Prove the block instead with `aws iam simulate-principal-policy` against a Claude model ARN (expect `explicitDeny`); it makes no real call. Leave invocation logging off.
- [ ] **Item 19 (Dec 13):** practice deploy in a scratch folder: 2-package npm-workspaces hello world, HTTP API, a Lambda, a DynamoDB table, a log group with a data-protection policy; `sam build --build-in-source`, `sam deploy --stack-name hello-sachin`, curl, read logs, `sam delete`, clean up the SAM bucket.
- [ ] **Item 22 (Dec 9):** install Node 24.12+, Git, VS Code, AWS CLI v2 2.32+, SAM CLI 1.174.x. Check `node -v`, `aws --version`, `sam --version`.
- [ ] **Item 23 (Dec 11):** Finch 1.19: `finch vm init`, then make SAM use Finch (quit Docker Desktop, or the plist setting), and run `sam local invoke` on a hello world under `~`. If it fails, use Docker Desktop (free for students).
- [ ] **Item 26 (Dec 9):** GitHub 2FA on, no payment method; "Keep my email addresses private" on; `git config --global user.email` = your GitHub noreply address, `<id>+<login>@users.noreply.github.com` (REPO-SETUP 2.1 steps 2 and 4).
- [ ] **Item 29 (Dec 14):** list your AI tools for the README: GitHub Copilot (Pro, already owned) and Google Antigravity (Pro, already owned). Buy nothing.
- [ ] **Item 31 (Dec 15):** learn AsyncLocalStorage; read the Delta Debugging and DDSET chapters on debuggingbook.org; write a Bedrock Converse hello world against Nova in a scratch folder, then delete it.
- [ ] **Item 33 (Dec 14):** contracts call: Capsule, CauseReport, the `fakeCapsule()` interface, the route list.
- [ ] **Item 34 (Dec 15):** on paper: the flip catalogue and the template sentences (CONTRACTS 3.7.1, 3.7.2). Check every hero number by hand: 3 + 15 × 8 = 123; capital rows 8 × 8 = 64; edge-space rows 2 × 8 = 16; lowercase rows 5 × 8 = 40; Thursday total 3 + 7 × 8 = 59.
- [ ] **Item 36 and START-HERE 6.5 (Dec 16):** 30-minute dry run: show `node -v`, `sam --version`, `aws sts get-caller-identity --profile btm`; read plan §8; check that Copilot and Antigravity load the repo rules (START-HERE 6.5).

## Tasks

### A-C01: Ruleset tests (Thu 08:30–08:50 · ~20 min · no PR)

**Why:** the ruleset on `main` makes sure that only Yuvraj can merge, and only with an approval and green `check` and `guard`. REPO-SETUP section 5 gives you twelve checks: the ten below now, and V21 and V22 as the first step of A-T01a (REPO-SETUP 5). If an expected refusal does not happen, nobody opens a real PR until Yuvraj fixes the rules.

**Before you start:** BOOT is done and the rules are on (REPO-SETUP section 3). You accepted the collaborator invitation, cloned the repo exactly as REPO-SETUP 3.2 says, and your clone is on `main` and pulled. The section 5 commands name the repo (`Yuvii2109/bug-time-machine`) and the ruleset ID (`29792266`) directly, so no shell variables are needed. Samarth and Yuvraj are reachable in the team chat (V12 and V13 need them).

**Files (touch only these):** none in the repo. The tests create and then delete the branches `a/test-pr-flow`, `a/test-guard` and `a/test-secret`, and the test PRs, exactly as REPO-SETUP section 5 says.

**Interfaces:**
- Consumes: REPO-SETUP section 5 (the exact commands of V2, V4, V8, V9, V10, V12, V13, V15, V16 and V17). V21 and V22 are yours too; you run them in A-T01a step 1.
- Produces: one result line in the team chat.

**Behaviour:**
1. Run the commands of REPO-SETUP section 5 exactly as written, in the order of the steps below. You run them, not the AI (AGENTS R28).
2. A test passes only when the exact expected text of REPO-SETUP section 5 appears. Any other output is a failure: copy the exact line.
3. Triage: if one test fails for more than 10 minutes, finish the others, post the failure, and come back to it.
4. Never open the bypass link that V16 prints. Never merge a test PR.

**Checks** (expected results from REPO-SETUP section 5):

| Check | What you run | Exact expected result |
|---|---|---|
| V2 | the V2 `gh api` line | `never` |
| V4 | the V4 block (direct push to `main`) | refused with `GH013` and `Changes must be made through a pull request.` |
| V8 | the V8 block on `a/test-pr-flow` | the PR URL; then `gh pr checks` lists `check` pass and `guard` pass. Note the number as `<N>` |
| V9 | `gh pr review <N> --approve --body "test"` | `GraphQL: Can not approve your own pull request (addPullRequestReview)` |
| V10 | `gh pr merge <N> --merge` | `the base branch policy prohibits the merge` |
| V12 | Samarth approves `<N>`, you push an empty commit, then the V12 `reviewDecision` line and `gh pr merge <N> --merge` | `reviewDecision` prints `REVIEW_REQUIRED` (your push dismissed the approval); the merge is refused with `the base branch policy prohibits the merge`; after Samarth approves again, `reviewDecision` prints `APPROVED`. Do not merge |
| V17 | the V17 line on `<N>`, before you close it | your own login on every line |
| V13 | the V13 block on `a/test-guard` | `check` passes; `guard` fails with `guard: this PR changes protected files: .github/guard-test.md.`; your merge is refused after Samarth approves |
| V15 | your two `gh api` calls of V15 | both fail with HTTP 403 or 404; Yuvraj's two checks print `read` and `false` |
| V16 | the V16 block on `a/test-secret` | refused with `GH013` and `Push cannot contain secrets`. UNVERIFIED on this private repo: if the push goes through, run the V16 clean-up lines and report it; it does not block anything (REPO-SETUP 5, V16) |

**Steps (you):**
- [ ] 1. V2, then V4.
- [ ] 2. V8, V9, V10. Then V12 with Samarth, then V17. Then `gh pr close <N> --delete-branch`.
- [ ] 3. V13 with Samarth. Then `gh pr close <N> --delete-branch` for that PR.
- [ ] 4. V15 (Yuvraj runs his two checks), then V16.
- [ ] 5. `gh pr list --state open` shows none of your test PRs, and `git branch -r` shows no `a/test-` branch.
- [ ] 6. Post `Rules tests (Sachin): V2 V4 V8 V9 V10 V12 V13 V15 V16 V17 OK` in the team chat, or the failing test with its exact output line.

**Done when:** your result line is in the team chat, and every test PR and test branch of yours is closed or deleted.

**Do NOT:** let the AI run any of these commands (AGENTS R28); open the bypass link of V16; merge a test PR; change a ruleset or a repo setting yourself; start A-T01a before your result line is posted.

**If stuck (after 2 failed attempts):** an error says `Repository not found` or that you lack access: accept the collaborator invitation (REPO-SETUP 2.3), then try again. An expected refusal does not happen (V4, V9, V10, V12 or V13): post the exact output to Yuvraj and stop; he fixes the ruleset before anyone opens a real PR (REPO-SETUP section 5). If a test still blocks you after 20 minutes, post what you have and ask Yuvraj in the team chat whether to start A-T01a.

**Prompt for your AI:** none. You run every command yourself (AGENTS R28).

### A-T01a: FakeTable (Thu 08:50–10:05 · ~75 min · PR title "A-T01a fake-table")

**Why:** every replay, in the CLI, in AnalyzeFn and in `sam local invoke`, answers DynamoDB from this in-memory table and never touches the network.

**Before you start:**
- A-C01 posted. `main` holds the four BOOT commits: the docs, the real logins, commit 3 (CODEOWNERS and workflows), and the commit that adds the Darwaza submodule (`.gitmodules` and `darwaza/`, pinned at commit `619c1d8`). Until Y-T01a merges there is no BTM root `package.json` and no `@btm/shared` (CONTRACTS 10.1 rule 5). `darwaza/package.json` belongs to Darwaza, not to BTM's root: never run npm inside `darwaza/`.
- Y-T01a merges by **09:30**: the root `package.json`, every workspace's `package.json` with its `typecheck` and `test` scripts, the shared types and constants, CI. Y-T01b merges by **10:00**: the shared helpers, the fixture samples (`fixtures/capsules/hero.sample.json`) and the root `tsconfig.json`.
- From 08:50 to 09:00 you run V21 and V22 (step 1). The AI does nothing then.
- So from 09:00 to 09:30 the AI writes the test file, the stubs and the first slices **without running them**. Their "Checked:" lines say `checked by reading; runs after Y-T01a merges`. At 09:30 you merge `main` (step 5) and reply in one message `committed. Y-T01a merged` (just `Y-T01a merged` if the AI is not waiting at a checkpoint); from then on every checkpoint runs `npm run typecheck -w @btm/replay`, `npm run lint` and `npm test -w @btm/replay`. The tests that read `S` fail with a missing-file error until 10:00, when you merge `main` again and reply `committed. Y-T01b merged` (step 9). At 09:30 you do not run `npm run check`: follow step 5 (a red `npm run check` is expected while stubs still throw).
- At 09:00, post in the team chat: "A-T01a (FakeTable) PR by 10:05; A-T01b (runReplay, attachReplay) PR by 11:15. Yuvraj: please merge A-T01b by 12:15 for Y-T04b."
- If Yuvraj asks you to approve Y-T01a (about 09:25) or Y-T01b (about 09:55), approve in the browser right after your current checkpoint. These are skeleton PRs (REVIEW-CHECKLIST 9): approve when `check` and `guard` are green and, for Y-T01a only, the PR description lists the two install-script packages (esbuild, fsevents) with their versions; for Y-T01b, green `check` and `guard` are enough.
- Fallback if Y-T01a is not merged at 09:45: keep writing the slices blind, tell Yuvraj in the chat, and open the PR as a draft at 10:05. Do not create any file of Y-T01a or Y-T01b yourself.
- Fallback if Y-T01b is not merged by 10:00, or a test that needs `S` still fails at 10:05: open the PR as a draft at 10:05 with the failing lines under "Notes for the reviewer". Still start A-T01b at 10:05, stacked on this branch (A-T01b step 1). Once Y-T01b is merged, at A-T01b's next "committed": run `git switch a/A-T01a-fake-table`, do step 9 here if you have not, and fix the failures in this card's chat as `fix(replay): A-T01a <what>` checkpoints. Then run `npm run check`, mark the PR ready, and run `git switch a/A-T01b-replay-run`.

**Files (touch only these):**
- `packages/replay/src/errors.ts`
- `packages/replay/src/fake/canonical.ts` (CONTRACTS 1.2: created here because `familyOf` needs `canonical`; A-T03a keeps it)
- `packages/replay/src/fake-table.ts`
- `packages/replay/src/index.ts` (the export lines of these three files only)
- `packages/replay/test/fake-table.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.1 (`Item`, `JsonValue`), 3.5 (`Capsule`, `DbTapeEntry`, `ShadowProbe`), 3.6 (`KeyState`), 3.12 (`KEY_PREFIX_RE`), all from `@btm/shared`, and the `dbTape` and `probes` of 8.1 (the hero seed).
- Produces (CONTRACTS 4.3, 4.4): `ReplayUnknownKeyError`, `ReplayUnsupportedError`, `FakeTable`, `FakeTableSeed`, `PutCondition`, `keyOf`, `familyOf`, `keyLabel`, `canonical`, `splitPrefix`. `src/index.ts` re-exports exactly these names (G1); A-T01b adds its own.
- Packages: `@btm/shared` 0.0.0 only. Add no other dependency.

**Behaviour:**
1. **Errors.** `ReplayUnknownKeyError(table, key)`: `name` `'ReplayUnknownKeyError'`, `message` `'unknown key'`, fields `table` and `key`. `ReplayUnsupportedError(op)`: `name` `'ReplayUnsupportedError'`, `message` `'unsupported operation'`, field `op`. No constructor parameter properties (R12): assign the fields in the body.
2. **`canonical(s)`**: NFC-normalise `s`, then trim it, then lowercase it (G5). **`splitPrefix(s)`**: if `KEY_PREFIX_RE` matches, `{ prefix: <the match>, rest: <the remainder> }`, else `{ prefix: '', rest: s }`. Examples: `splitPrefix('ACCT#a@example.com')` → `{ prefix: 'ACCT#', rest: 'a@example.com' }`; `splitPrefix('ACCOUNT')` → `{ prefix: '', rest: 'ACCOUNT' }`.
3. **Key functions.** `keyOf(key)`: the JSON text of a two-item array, `pk` then `sk`, with `null` for a missing one (FT11 pins it). `familyOf(key)`: the same array, but each string value is replaced by `prefix + canonical(rest)`. `keyLabel(key)`: the `pk` prefix followed by `…` (U+2026), or just `…` with no prefix. Examples: FT11, FT12; `keyLabel({ pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' })` → `'USER#…'`; `keyLabel({ pk: 'abc' })` → `'…'`.
4. **Seeding (SD1–SD6).** Knowledge is stored per logical table and per `keyOf`. Process every `dbTape` entry in order, then every probe in order. The first fact for a key wins; later facts for it are ignored.
   - SD1 `GetItem` with outcome `found` → `row` holding a deep copy of `outcome.item`.
   - SD2 `GetItem` with outcome `not-found` → `absent`.
   - SD3 `PutItem` with outcome `written` and `input.ConditionExpression === 'attribute_not_exists(pk)'` → the key of `input.Item` is `absent`.
   - SD4 `PutItem` with outcome `{ kind: 'error', name: 'ConditionalCheckFailedException' }` and that condition → `row` holding only `pk` and `sk` of `input.Item`.
   - SD5 any other entry (Query, UpdateItem, a `PutItem` without that condition, ...) teaches nothing.
   - SD6 probe with `found: true` → `row` with a deep copy of `probe.item`; `found: false` → `absent`.
   - The key of a `GetItem` entry is `input.Key`; of a probe, `probe.key`.
5. **`state(table, key)`** returns exactly what seeding and writes taught: `'row'`, `'absent'` or `'unknown'`. It never applies R3.
6. **`get(table, key)`:**
   - R1 `row` → a deep copy of the stored item (use `structuredClone`).
   - R2 `absent` → `null`.
   - R3 unknown, and `familyOf(key)` equals the family of any known key (row or absent) of the same table → `null`, and add `<table>: assumed no row for <keyLabel> (another spelling of a key the capture saw)` to `assumptions`, once per key.
   - R4 any other unknown key → create a `ReplayUnknownKeyError` with the table and `keyLabel(key)`, store it in `fatal`, then throw it.
7. **`put(table, item, condition)`:**
   - WR1 condition `'attribute_not_exists(pk)'`: `row` → return `'condition-failed'` and write nothing; `absent` → store the row, return `'written'`; unknown → store the row, add `<table>: assumed no row for <keyLabel> (put-if-absent on a key the capture never saw)` once per key, return `'written'`.
   - WR2 condition `'none'` → store the row, return `'written'`.
   - Every `'written'` put appends `{ table, item: <deep copy> }` to `writes`. A `'condition-failed'` put appends nothing.
8. **`delete(table, key)`** (WR3) makes the key `absent`. It appends nothing to `writes`.

**Tests:** `S` is `fixtures/capsules/hero.sample.json`, read with `readFileSync` from `import.meta.dirname` + `'/../../../fixtures/capsules/hero.sample.json'` and parsed. Read it inside a helper function that each test calls, never at the top of the module, so that before 10:00 only the tests that use `S` fail. The hero seed is `{ dbTape: S.dbTape, probes: S.probes }`. `K(pk)` returns `{ pk, sk: 'ACCOUNT' }`. Name each test by its ID and, for FT13 to FT19, the Test cell (for example `FT13 SD3`); FT1 to FT12 are named `FT1` to `FT12`. Every test builds its own `FakeTable`. Define `K` and the reader of `S` inside `fake-table.test.ts`; add no file under `test/fixtures/`. Import `readFileSync` from `node:fs` (R4 limits test libraries, not Node built-ins). Import the code under test from `../src/index.ts`. The reader gives the parsed value the type `Capsule` (a type-only import from `@btm/shared`) with a type assertion, so the lint `no-unsafe-*` rules pass (CONTRACTS 2.4).

`packages/replay/test/fake-table.test.ts`: FT1 to FT12 exactly as in CONTRACTS 4.3 (FT1 to FT10 use the hero seed), plus:

| Test | Input | Exact expected output |
|---|---|---|
| FT13 SD3 | seed tape `[{ i: 0, op: 'PutItem', table: 'AppTable', input: { Item: { pk: 'ACCT#a@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000001' }, ConditionExpression: 'attribute_not_exists(pk)' }, outcome: { kind: 'written' } }]`, probes `[]`; `state('AppTable', K('ACCT#a@example.com'))` | `'absent'` |
| FT14 SD4 | same entry with outcome `{ kind: 'error', name: 'ConditionalCheckFailedException' }`; `get('AppTable', K('ACCT#a@example.com'))` | `{ pk: 'ACCT#a@example.com', sk: 'ACCOUNT' }` |
| FT15 SD5 | tape `[{ i: 0, op: 'Query', table: 'AppTable', input: {}, outcome: { kind: 'items', items: [] } }]`; `state('AppTable', K('ACCT#a@example.com'))` | `'unknown'` |
| FT16 first fact wins | tape `[{ i: 0, op: 'GetItem', table: 'AppTable', input: { Key: K('ACCT#b@example.com') }, outcome: { kind: 'not-found' } }]`, probes `[{ ofCall: 0, operator: 'lower', table: 'AppTable', key: K('ACCT#b@example.com'), found: true, item: { pk: 'ACCT#b@example.com', sk: 'ACCOUNT', userId: 'u_0000000000000002' } }]`; `state('AppTable', K('ACCT#b@example.com'))` | `'absent'` |
| FT17 SD6 | tape `[]`, probes `[{ ofCall: 0, operator: 'lower', table: 'AppTable', key: K('ACCT#c@example.com'), found: false, item: null }]`; `state('AppTable', K('ACCT#c@example.com'))` | `'absent'` |
| FT18 R3 once | hero seed; `get` of FT3's key twice | `assumptions.length === 1` |
| FT19 WR3 | hero seed; `delete('AppTable', K('ACCT#ashok.bhadra@example.com'))`, then `get` of it | `null`; `state` is `'absent'`; `writes` is `[]` |

From 09:30 ("Y-T01a merged") FT11 to FT17 can run (they do not use `S`). The tests that read `S` (FT1 to FT10, FT18, FT19) wait for "Y-T01b merged" (about 10:00); then all 19 run.

**Steps:**
- [ ] 1. **V21 and V22 (you, 08:50–09:00; you run these, not the AI; REPO-SETUP 5).** Run test V21 (switching a PR's base does not hide a protected file) and test V22 (a new install script needs Yuvraj) exactly as REPO-SETUP section 5 gives them, clean-up lines included. Each passes only when REPO-SETUP section 5's exact expected text appears. Post `Rules tests (Sachin): V21 V22 OK` in the team chat, or the failing test with its exact output line. Both must pass before 10:00 and before any teammate PR merges. If either fails, tell Yuvraj at once: no teammate PR merges until it passes.
- [ ] 2. Branch (you, 09:00): `git fetch origin`, then `git switch -c a/A-T01a-fake-table origin/main`. If Y-T01a is not merged yet: no `npm ci` yet, because `main` has no `package.json` until Y-T01a merges (step 5 runs it). If Y-T01a is already merged: run `npm ci` now, skip step 5, and start your first message to the AI with `Y-T01a merged` (add `Y-T01b merged` if Y-T01b is merged too, and skip step 9). Open a fresh chat with the prompt below.
- [ ] 3. The AI writes `fake-table.test.ts` from the table and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `errors.ts` (both classes), `fake/canonical.ts`, `fake-table.ts` (the key functions, and `FakeTable` with `assumptions` and `writes` set to `[]`, `fatal` set to `null`, and stub methods), and the `index.ts` export lines. Stubs import only the types their signatures use. Nothing runs yet. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T01a: FakeTable tests and stubs
Changed:
- packages/replay/test/fake-table.test.ts: FT1–FT19
- packages/replay/src/errors.ts, fake/canonical.ts, fake-table.ts: stubs with the contract signatures
- packages/replay/src/index.ts: export lines for the three files
Checked: git status --untracked-files=all -> the 5 files under "Untracked files"; checked by reading; runs after Y-T01a merges (09:30)
Please run:
  git add packages/replay/test/fake-table.test.ts packages/replay/src/errors.ts packages/replay/src/fake/canonical.ts packages/replay/src/fake-table.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T01a pin FakeTable seeding, reads and writes"
  git push -u origin a/A-T01a-fake-table
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: `errors.ts`, `fake/canonical.ts`, `keyOf`, `familyOf`, `keyLabel` (rules 1 to 3). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T01a: errors and key functions
Changed:
- packages/replay/src/errors.ts: ReplayUnknownKeyError, ReplayUnsupportedError
- packages/replay/src/fake/canonical.ts: canonical, splitPrefix
- packages/replay/src/fake-table.ts: keyOf, familyOf, keyLabel
Checked: before 09:30: checked by reading against FT11, FT12. From 09:30: npm run typecheck -w @btm/replay -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FT11, FT12 pass
Please run:
  git add packages/replay/src/errors.ts packages/replay/src/fake/canonical.ts packages/replay/src/fake-table.ts
  git status
  git commit -m "feat(replay): A-T01a errors and key functions"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. **At 09:30, when Y-T01a is merged**, wherever you are (finish the current checkpoint first): you run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, then `git submodule update --init` (only if `darwaza/` is empty; you run it, never the AI) and `git submodule status` (it must print one line that starts with a space, then `619c1d8`, then ` darwaza`; no leading `-` or `+`), then `npm ci`, then reply in one message: `committed. Y-T01a merged` (just `Y-T01a merged` if the AI is not waiting at a checkpoint). Do not run `npm run check` now: it is red while stubs still throw. Then the AI runs `npm run typecheck -w @btm/replay` (exit 0, no `error TS`), `npm run lint` and `npm test -w @btm/replay`: the slices done so far pass, the rest fail with "not implemented" or with a missing `hero.sample.json`. A fix is its own checkpoint, message `fix(replay): A-T01a <what>`, adding only the changed files. From now on the AI also runs `npm run lint` at every checkpoint and adds `npm run lint -> exit 0` to the Checked line.
- [ ] 6. Slice 2: seeding SD1 to SD6 and `state` (rules 4, 5). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T01a: FakeTable seeding and state
Changed:
- packages/replay/src/fake-table.ts: constructor seeds from tape then probes; state()
Checked: npm run typecheck -w @btm/replay -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FT11, FT12, FT13, FT15, FT16, FT17 pass (FT14 needs get, slice 3; FT9, FT10 need S, from 10:00)
Please run:
  git add packages/replay/src/fake-table.ts
  git status
  git commit -m "feat(replay): A-T01a FakeTable seeding and state"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. Slice 3: `get` with R1 to R4 (rule 6). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T01a: FakeTable get
Changed:
- packages/replay/src/fake-table.ts: get() with rules R1 to R4 and the R3 assumption
Checked: npm run typecheck -w @btm/replay -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FT14 now passes; FT1–FT6, FT18 need S: before 10:00 checked by reading, after 10:00 they pass
Please run:
  git add packages/replay/src/fake-table.ts
  git status
  git commit -m "feat(replay): A-T01a FakeTable get with rules R1 to R4"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. Slice 4: `put` and `delete` (rules 7, 8). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T01a: FakeTable put and delete
Changed:
- packages/replay/src/fake-table.ts: put() with WR1 and WR2, delete() with WR3, writes list
Checked: npm run typecheck -w @btm/replay -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FT7, FT8, FT19 need S: before 10:00 checked by reading, after 10:00 they pass
Please run:
  git add packages/replay/src/fake-table.ts
  git status
  git commit -m "feat(replay): A-T01a FakeTable put and delete"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 9. **At 10:00, when Y-T01b is merged:** you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Then reply in one message: `committed. Y-T01b merged` (just `Y-T01b merged` if the AI is not waiting at a checkpoint). Then the AI runs `npm run typecheck -w @btm/replay`, `npm run lint` and `npm test -w @btm/replay`: `ℹ fail 0`, FT1 to FT19 pass. Each fix is its own checkpoint, message `fix(replay): A-T01a <what>`.
- [ ] 10. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 6 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T01a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T01a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 11. You run `npm run check` yourself. As soon as it passes, open the PR "A-T01a fake-table" from the template with the real output, aiming for 10:05. Post the link in the team chat. Between 10:00 and 11:00 Yuvraj reviews no PR, so Samarth approves this one (REPO-SETUP 6.5). Once it is approved and `check` and `guard` are green, Yuvraj merges it (only he can merge, REPO-SETUP 6.7), by **11:10** at the latest (A-T03a branches from `main` at 11:15). If it is still open at 10:40, post "A-T01a PR <link>: please approve" and ask Samarth. At 10:05 you start A-T01b, stacked on this branch, whatever this card's state (AGENTS R23). If something still fails at 10:05, use the Y-T01b fallback in "Before you start".

**Done when:**
- `npm test -w @btm/replay` prints `ℹ tests 21`, `ℹ pass 21` and `ℹ fail 0` (FT1 to FT19, plus WS1 and WS2 of Y-T01a's `test/workspace.test.ts`).
- `npm run typecheck -w @btm/replay` runs `tsc` and exits 0.
- `npm run check` exits 0 with no `error TS` line.
- `git grep -n "Date.now\|Math.random" packages/replay/src` prints nothing (exit code 1 means no match: that is the pass).

**Do NOT:**
- print a full key or stand-in in an assumption or error (`keyLabel` only);
- use R3 inside `state()`;
- read `S` at the top of the test module;
- edit any `package.json` or `tsconfig.json`, or create any file of Y-T01a or Y-T01b;
- import anything not in CONTRACTS 2.8.

**If stuck (after 2 failed attempts):**
- `npm ci` names a missing `darwaza/apps/...` path, or says `package.json` and `package-lock.json` are not in sync: run `git submodule status`. A leading `-` means run `git submodule update --init`, then `npm ci` again. Post to Yuvraj only if that does not fix it.
- At 09:30 `npm ci` fails, or `npm test -w @btm/replay` says the workspace or the script is missing: Y-T01a is not complete. Post the exact line to Yuvraj and keep writing blind.
- FT3 or FT4 throws `ReplayUnknownKeyError` instead of returning `null`: print `familyOf` of the asked key and of every known key; R3 compares families inside the same logical table.
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T01a (fake-table). Card: docs/PLAN-A-engine.md, section "A-T01a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (Item, JsonValue), 3.5 (Capsule, DbTapeEntry, DbOutcome, ShadowProbe), 3.6 (KeyState), 3.12 (KEY_PREFIX_RE), 4.3 (errors.ts and fake-table.ts), 4.4 (the canonical.ts lines), 8.1 (its dbTape and probes) and the A-T01a part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/shared/src/types.ts and constants.ts (from Y-T01a, 09:30).
Touch only the files in the card's "Files" list (AGENTS R1).
Write the test file from the card's table first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Until I write 'Y-T01a merged', run no npm command. The editor will show errors such as 'Cannot find module'; ignore them. Never create package.json, tsconfig, types.ts, constants.ts, a fixture, a local copy of a type or constant, or a @ts-ignore.
Until then, check the code by reading, and say so on the Checked line.
After 'Y-T01a merged', run npm run typecheck -w @btm/replay, npm run lint and npm test -w @btm/replay at every checkpoint, and put each result on the Checked line.
The tests that read S (FT1 to FT10, FT18, FT19) wait for 'Y-T01b merged'. Until I write that, they fail with a missing hero.sample.json; that is expected.
Stop at every CHECKPOINT in the card's order, post the R27 block, and wait for "committed" (R3).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T01b: Replay middleware and runReplay (Thu 10:05–10:40 and 11:00–11:15 · ~50 min · PR title "A-T01b replay-run")

**Why:** every replay goes through this middleware, so DynamoDB calls are answered by FakeTable and never reach the network; `runReplay` turns one run of the app into an outcome the engine can count.

**Before you start:**
- **Stack on `a/A-T01a-fake-table`.** At 10:05 you start this card on a branch from A-T01a's, whatever A-T01a's state: PR open, draft, or still failing (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`. Once A-T01a merges (due 11:10), you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then push, then open this PR (step 8). Never rebase.
- Y-T01b is merged (10:00): `AppError`, `jsonResult`, `signatureOfError` and the samples exist. If it merges after you branch, run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push` on this branch right after the next checkpoint commit, then reply in one message `committed. Y-T01b merged`.
- Between 10:00 and 11:00 Yuvraj reviews no PR (REPO-SETUP 6.5): you approve Samarth's B-T01a (PR at about 10:20) and B-T01b (PR by 10:45) with REVIEW-CHECKLIST 9, right after your current checkpoint.
- At 10:40 you stop for A-T02 (gate T1 at 11:00). Stop at a checkpoint: commit the slice you are on if it is green. If a slice is half done at 10:40, run `git stash push -u -m "A-T01b wip"` before A-T02, and `git stash pop` when you are back on this branch at 11:00.
- The PR is due at 11:15. Yuvraj merges it by 12:15; his Y-T04b (`instrumentDynamo`) needs it.
- Fallback if CHECKPOINT 4 (the last slice) is not committed at 11:15: finish it, open the PR by 11:30 at the latest, tell Yuvraj in the chat, and start A-T03a at 11:30 (its first slice shrinks by the same minutes). The 12:15 merge does not move.

**Files (touch only these):**
- `packages/replay/src/replay-middleware.ts`, `event.ts`, `run-replay.ts`
- `packages/replay/src/index.ts` (the export lines of these three files only)
- `packages/replay/test/fixtures/hero-app.ts`
- `packages/replay/test/replay-middleware.test.ts`, `event.test.ts`, `run-replay.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.1 (`HttpApiEvent`, `HttpResult`), 3.5 (`Capsule`, `Instant`), 3.6 (`ReplayBlock`, `ReplayOutcome`), 3.10 (`ReplayTarget`, `ExpectationContext`), 4.1 (`AppError`, `appErrorResult`, `crashResult`, `jsonResult`, `signatureOfError`, `formatSignature`), all from `@btm/shared`; `FakeTable`, `ReplayUnknownKeyError`, `ReplayUnsupportedError`, `keyLabel` (A-T01a); `ConditionalCheckFailedException` and the `DynamoDBClient` type from `@aws-sdk/client-dynamodb` 3.1185.0; and the 8.5 hero replay event (EV1, EV2).
- Produces (CONTRACTS 4.3): `attachReplay`, `withFakeTable`, `activeFakeTable`, `replayMiddleware`, `MiddlewareArgs`, `MiddlewareNext`, `RunReplayOptions`, `runReplay`, `formatReplayLine`, `eventFromCapsule`, `replayBlockOf`. `src/index.ts` re-exports these names too (G1).
- Packages: `@btm/shared` 0.0.0 and `@aws-sdk/client-dynamodb` 3.1185.0 only. Add no other dependency.

**Behaviour** (the numbers continue from A-T01a, so other cards can say "A-T01b rule 9"):
9. **Middleware.** `replayMiddleware(tables)` returns `(next, context) => (args) => Promise`:
   - No active table (`activeFakeTable()` is `null`) → return `next(args)` unchanged.
   - Active table → never call `next`. The logical table is the key of `tables` whose value equals `args.input.TableName`. None → create a `ReplayUnsupportedError` with op `'unknown table'`, store it in the active table's `fatal`, then throw it.
   - `GetItemCommand` → `{ output: { $metadata: {}, Item } }`; leave out the `Item` key when `get` returns `null`.
   - `PutItemCommand`: no `ConditionExpression` → `'none'`; exactly `'attribute_not_exists(pk)'` → that condition; anything else → unsupported `'PutItem condition'`. `'condition-failed'` → throw the SDK's `ConditionalCheckFailedException` with message `'The conditional request failed'` and empty `$metadata`. Otherwise `{ output: { $metadata: {} } }`.
   - `DeleteItemCommand` with no `ConditionExpression` → `delete`, then `{ output: { $metadata: {} } }`.
   - Any other command → the op is `context.commandName` with the trailing `Command` removed (`QueryCommand` → `Query`); store a new `ReplayUnsupportedError` with that op in the active table's `fatal`, then throw it.
   - `attachReplay(client, tables)` adds `replayMiddleware(tables)` with `{ step: 'initialize', name: 'btmReplay', priority: 'high' }`. Cast to the type `middlewareStack.add` expects (CONTRACTS 4.3); do not import `@smithy/types`.
   - `withFakeTable(table, fn)` runs `fn` inside one module-level `AsyncLocalStorage` (from `node:async_hooks`) holding `table`; `activeFakeTable()` returns the store or `null`.
10. **`eventFromCapsule(c)`**: `version: '2.0'`, `routeKey`, `rawPath`, `rawQueryString: ''`, `headers` (copy of `c.request.headers`), `pathParameters`, `body` (`JSON.stringify(c.request.body)`, or no `body` key when it is `null`), `isBase64Encoded: false`, `requestContext` (`{ routeKey, requestId: 'replay-' + c.spanId, timeEpoch: c.instant.timeEpoch, http: { method: c.request.method, path: c.request.rawPath } }`). No `__btm`. **`replayBlockOf(c)`** returns `{ v: 1, ref, signature, gitSha, instant, dbTape, probes, expectation }` copied from `c`, in that key order.
11. **`runReplay(target, event, block, options)`** (no clock yet; A-T10 adds it):
    1. If `process.env.BTM_REPLAY_ALLOWED` is not exactly `'true'`, throw an `AppError` with code `REPLAY_NOT_ALLOWED` and status 403.
    2. Make a new `FakeTable` seeded with the block's `dbTape` and `probes`.
    3. Note the start time with `performance.now()`. Copy the event with `structuredClone` and set the copy's `requestContext.timeEpoch` to `block.instant.timeEpoch` (never change the caller's object). Run `target.app` on the copy inside `withFakeTable` with the new table. Catch everything.
    4. Outcome, first match wins: `table.fatal` is `ReplayUnknownKeyError` → `{ kind: 'unknown-key', table, key, ms }`; is `ReplayUnsupportedError` → `{ kind: 'unsupported', op, ms }`; threw an AppError-shaped value (structural check, `isAppError(err)`) → `failure`, `signatureOfError(err).signature`, `statusCode: err.status`, `response: appErrorResult(err)`; threw anything else → `failure`, `signatureOfError(err).signature`, `statusCode: 500`, `response: crashResult(null)`; returned `statusCode >= 500` → `failure`, `formatSignature('HTTP_' + statusCode, null)`; the route has an expectation (`target.btmOptions.expectations?.[copy.routeKey]`) and `holds(ctx)` is `false` → `failure`, `formatSignature('EXPECTATION_FAILED/' + rule.id, null)`, the returned status; otherwise `pass` with the returned status.
       The structural check: import `isAppError` from `'@btm/shared'` (Y-T01b exports it from `packages/shared/src/errors.ts`). If `'@btm/shared'` has no `isAppError` export, declare this non-exported helper in `packages/replay/src/run-replay.ts` instead (`AppError` is the type from `@btm/shared`, which the file already imports as a value for `REPLAY_NOT_ALLOWED`):
       ```ts
       function isAppError(err: unknown): err is AppError {
         if (typeof err !== 'object' || err === null) return false;
         const e = err as { name?: unknown; code?: unknown; status?: unknown; message?: unknown };
         return e.name === 'AppError' && typeof e.code === 'string' && typeof e.status === 'number' && typeof e.message === 'string';
       }
       ```
       Never write `err instanceof AppError`. In the real app the error comes from Darwaza's own `AppError` class (`@darwaza/api`, `darwaza/apps/darwaza-api/src/errors.ts`), which is a different class from `@btm/shared`'s. `instanceof` would return `false`, and the hero `NO_SUCH_ID` would be counted as a 500 crash.
    5. The expectation's `ctx` is `{ body, response, writes: table.writes, timeEpoch: block.instant.timeEpoch, env: { SOCIETY_TZ: process.env.SOCIETY_TZ } }`. Its `body` is the parsed JSON of the copy's body when that is a non-empty string, else `null` (also `null` when parsing throws). `run-replay.ts` reads `BTM_REPLAY_ALLOWED`, `TZ` and `SOCIETY_TZ` (CONTRACTS 7.2 note 4).
    6. `failure` and `pass` carry `assumptions`, a copy of the table's list; every outcome carries `ms`: the milliseconds since the start, rounded with `Math.round`.
12. **`formatReplayLine(outcome, recorded)`**: L1 to L5 of CONTRACTS 4.3, character for character.
13. **`test/fixtures/hero-app.ts`** exports `heroApp` and `HERO_OPTIONS` and behaves exactly like CONTRACTS 9.1 steps 1 to 6. It imports `activeFakeTable` from `../../src/index.ts`. Line 14 of the file is exactly `throw new AppError('NO_SUCH_ID', 404);`; use comment lines above it to make that true. `HERO_OPTIONS` is `{ app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'AppTable' } }`.

**Tests:** Define a `readS()` helper inside each of the three test files (in `replay-middleware.test.ts`, the `table` of CONTRACTS 4.3 is seeded from `readS()`'s `dbTape` and `probes`), and `K(pk)` (it returns `{ pk, sk: 'ACCOUNT' }`) only in `replay-middleware.test.ts`, the one file that uses it (MW8): tsc's `noUnusedLocals` fails on an unused helper (CONTRACTS 2.4). `readS` reads `fixtures/capsules/hero.sample.json` with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../fixtures/capsules/hero.sample.json'`) and gives the parsed value a type assertion to `Capsule` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call `readS()` inside each test that needs `S`, never at module top level. Add no helper under `test/fixtures/` except `hero-app.ts`. Import the code under test from `../src/index.ts`, and other packages by their root only (R11). Every test file here sets `process.env.BTM_REPLAY_ALLOWED` to `'true'` in a `before` hook, after saving the old value, and puts the old value back in `after` (deleting the variable when the old value was `undefined`).

`packages/replay/test/replay-middleware.test.ts`: MW1 to MW6 exactly as in CONTRACTS 4.3, plus:

| Test | Input | Exact expected output |
|---|---|---|
| MW7 | inside `withFakeTable`: `PutItemCommand`, input `{ TableName: 'btm-a-app', Item: { pk: 'ACCT#d@example.com', sk: 'ACCOUNT' }, ConditionExpression: 'attribute_exists(pk)' }` | rejects with `ReplayUnsupportedError`, `op: 'PutItem condition'` |
| MW8 | inside `withFakeTable`: `DeleteItemCommand`, input `{ TableName: 'btm-a-app', Key: K('ACCT#ashok.bhadra@example.com') }` | resolves `{ output: { $metadata: {} } }`; then `table.state('AppTable', K('ACCT#ashok.bhadra@example.com'))` is `'absent'`; `next` not called |

`packages/replay/test/event.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| EV1 | `eventFromCapsule(S)` | deep-equals the object of CONTRACTS 8.5 without its `__btm` key |
| EV2 | `replayBlockOf(S)` | deep-equals the `__btm` object of CONTRACTS 8.5 |
| EV3 | `S` with `request.body` set to `null` | `'body' in event` is `false` |
| EV4 | `eventFromCapsule(S)` | `'__btm' in event` is `false` |

`packages/replay/test/run-replay.test.ts`: the target is `{ app: heroApp, btmOptions: HERO_OPTIONS }`, and `SIG` is `'NO_SUCH_ID @ unknown'` (A-T10 changes it). RR1 to RR5 and L1 to L5 exactly as in CONTRACTS 4.3, with these L inputs, plus RX1 to RX5. RR1 to RR3 assert each field the table lists. RR4's expected value has no `ms`: check that `outcome.ms` is a number, then deep-equal the outcome without its `ms` key to the table value. `formatReplayLine` reads only `kind`, `signature`, `statusCode`, `table`, `key` and `op`, so the other fields of L1 to L3 are fixed placeholders. RR5 needs the variable unset while the `before` hook has set it: inside RR5, save `process.env.BTM_REPLAY_ALLOWED`, delete it, run the assertion, and put the saved value back in a `finally` block. An app in RX1 to RX5 that "returns" a result returns `Promise.resolve(<result>)`, and one that throws returns `Promise.reject(<error>)` (global rule "Fakes in tests").

| Test | Input | Exact expected output |
|---|---|---|
| L1 | `{ kind: 'failure', signature: 'NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14', statusCode: 404, response: { statusCode: 404, body: '{}' }, assumptions: [], ms: 1 }`, recorded the same | `'Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)'` |
| L2 | `{ kind: 'failure', signature: 'BAD_EMAIL @ unknown', statusCode: 400, response: { statusCode: 400, body: '{}' }, assumptions: [], ms: 1 }`, recorded the hero signature | `'Not reproduced: different failure (BAD_EMAIL @ unknown; recorded NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)'` |
| L3 | `{ kind: 'pass', statusCode: 200, response: { statusCode: 200, body: '{}' }, assumptions: [], ms: 1 }`, recorded the hero signature | `'Not reproduced: the request passed with status 200 (recorded NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)'` |
| L4 | `{ kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…', ms: 1 }` | `'Inconclusive: the app read a key the capture never saw (AppTable ACCT#…)'` |
| L5 | `{ kind: 'unsupported', op: 'Query', ms: 1 }` | `'Inconclusive: the app used Query, which the replay does not support'` |
| RX1 | target whose app returns `jsonResult(200, { ok: true })` and whose `btmOptions` is `HERO_OPTIONS` plus `expectations: { 'POST /api/app/signin': { id: 'test-rule', text: 'Test rule', holds: () => false } }`; event and block of `S` | `kind: 'failure'`, `signature: 'EXPECTATION_FAILED/test-rule @ unknown'`, `statusCode: 200` |
| RX2 | as RX1, but `holds` records its `ctx` and returns `true` | `kind: 'pass'`; recorded `ctx.timeEpoch === 1797517800000`; `ctx.body` deep-equals `{ email: 'Ashok.Bhadra@Example.com' }`; `ctx.writes` deep-equals `[]` |
| RX3 | app returns `jsonResult(502, { message: 'x' })`, `btmOptions` `HERO_OPTIONS` (no expectations) | `kind: 'failure'`, `signature: 'HTTP_502 @ unknown'`, `statusCode: 502` |
| RX4 | app rejects with `new Error('x')`, `btmOptions` `HERO_OPTIONS` | `kind: 'failure'`, `statusCode: 500`, `response.body === '{"message":"Something went wrong"}'`, and `signature.startsWith('Error @ ')` is `true` |
| RX5 | app rejects with `Object.assign(new Error('No account with this email'), { name: 'AppError', code: 'NO_SUCH_ID', status: 404 })` (an AppError-shaped error that is not `@btm/shared`'s class, like Darwaza's), `btmOptions` `HERO_OPTIONS`; event and block of `S` | `kind: 'failure'`, `statusCode: 404`, `response.body === '{"code":"NO_SUCH_ID","message":"No account with this email"}'`, and `signature.startsWith('NO_SUCH_ID @ ')` is `true` |

If RX5 fails only because the signature starts with `AppError/NO_SUCH_ID`, Y-T01b's `codeOfError` uses `instanceof`. Stop and tell Yuvraj. Never change RX5.

RX4 checks only the start of the signature, on purpose. Today the `site.ts` stub makes it `'Error @ unknown'`. After A-T10 the real `siteFromStack` names this test file and a line number, and RX4 must still pass without a change.

**Steps:**
- [ ] 1. Branch (you, 10:05; **Stack on `a/A-T01a-fake-table`** whatever its state, AGENTS R23): A-T01a's last checkpoint is committed and pushed, and `git status` is clean. Then `git switch -c a/A-T01b-replay-run a/A-T01a-fake-table`, then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the three test files from the tables, `test/fixtures/hero-app.ts` (rule 13), and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `replay-middleware.ts`, `event.ts`, `run-replay.ts`, and their `index.ts` export lines. Stubs import only the types their signatures use. The fixture is in this commit so that `run-replay.test.ts` loads from the start. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T01b: middleware, event and replay tests
Changed:
- packages/replay/test/replay-middleware.test.ts: MW1–MW8
- packages/replay/test/event.test.ts: EV1–EV4
- packages/replay/test/run-replay.test.ts: RR1–RR5, L1–L5, RX1–RX5
- packages/replay/test/fixtures/hero-app.ts: heroApp and HERO_OPTIONS, throw on line 14
- packages/replay/src/replay-middleware.ts, event.ts, run-replay.ts: stubs with the contract signatures
- packages/replay/src/index.ts: export lines for the three files
Checked: npm test -w @btm/replay -> MW, EV, RR, L and RX tests fail with "not implemented"; the FT tests of A-T01a pass, or fail only where A-T01a is still unfinished; line 14 of hero-app.ts is the throw (checked by reading)
Please run:
  git add packages/replay/test/replay-middleware.test.ts packages/replay/test/event.test.ts packages/replay/test/run-replay.test.ts packages/replay/test/fixtures/hero-app.ts packages/replay/src/replay-middleware.ts packages/replay/src/event.ts packages/replay/src/run-replay.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T01b pin middleware, events and replay outcomes"
  git push -u origin a/A-T01b-replay-run
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: middleware, `withFakeTable`, `activeFakeTable`, `attachReplay` (rule 9). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T01b: replay middleware
Changed:
- packages/replay/src/replay-middleware.ts: AsyncLocalStorage table, middleware, attachReplay
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> MW1–MW8 pass, ℹ fail only in event and run-replay tests
Please run:
  git add packages/replay/src/replay-middleware.ts
  git status
  git commit -m "feat(replay): A-T01b replay middleware never calls the network"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. At 10:40: A-T02 (see "Before you start" for a half-done slice). Back on `a/A-T01b-replay-run` at 11:00.
- [ ] 5. Slice 2: `event.ts` (rule 10). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T01b: replay event and block
Changed:
- packages/replay/src/event.ts: eventFromCapsule, replayBlockOf
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> EV1–EV4 pass
Please run:
  git add packages/replay/src/event.ts
  git status
  git commit -m "feat(replay): A-T01b replay event and block from a capsule"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 3: `run-replay.ts` (rules 11, 12). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T01b: runReplay and replay lines
Changed:
- packages/replay/src/run-replay.ts: runReplay without clock, formatReplayLine
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add packages/replay/src/run-replay.ts
  git status
  git commit -m "feat(replay): A-T01b runReplay outcomes and replay lines"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T01b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T01b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. You run `npm run check` yourself, then open the PR "A-T01b replay-run" from the template with the real output, by 11:15. You branched from `a/A-T01a-fake-table` (step 1), so A-T01a must be merged first (due 11:10, A-T01a step 11): then run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, push, and open the PR against `main`. If A-T01a is still open at 11:15, ask Samarth in the chat to approve it and Yuvraj to merge it, then do the same; open this PR by 11:30 at the latest. Post the link in the team chat; Yuvraj (free from 11:00) reviews and merges by 12:15.

**Done when:**
- `npm test -w @btm/replay` prints `ℹ tests 48`, `ℹ pass 48` and `ℹ fail 0` (FT 19 + MW 8 + EV 4 + RR 5 + L 5 + RX 5 = 46, plus WS1 and WS2 of Y-T01a's `test/workspace.test.ts`).
- `npm run typecheck -w @btm/replay` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "Date.now\|Math.random" packages/replay/src` prints nothing (exit code 1 means no match: that is the pass).

**Do NOT:**
- call `next()` while a table is active, or create a real `DynamoDBClient` in any test;
- mutate the caller's event or block in `runReplay`;
- assert the whole signature in RX4 (only its start);
- import `@smithy/types`, or anything not in CONTRACTS 2.8;
- edit any `package.json`, or any file of A-T01a except the `index.ts` lines of this card.

**If stuck (after 2 failed attempts):**
- MW tests fail with "not a function" on `ConditionalCheckFailedException`: import it as a value (not `import type`) from `@aws-sdk/client-dynamodb`.
- RR3 gives `unknown-key` instead of `failure`: print `familyOf` of the asked key and of every known key; R3 compares families inside the same logical table.
- RR5 passes in one run and fails in the next: the variable was not restored; put it back in a `finally` block.
- Middleware order doubts: CONTRACTS 4.3 "If stuck" (record middleware names in call order).
- `index.ts` shows conflict markers after a merge of `main`: keep both sides' export lines.
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T01b (replay-run). Card: docs/PLAN-A-engine.md, section "A-T01b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (HttpApiEvent, HttpResult, AppHandler), 3.5, 3.6, 3.10, 3.12 (ERROR_MESSAGES), 4.1 (errors.ts, http.ts and signature.ts), 4.3 (replay-middleware.ts, run-replay.ts and event.ts), 7.2 note 4, 8.1, 8.5, 9.1 and the A-T01b part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on A-T01a's packages/replay/src/fake-table.ts, errors.ts and index.ts.
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's tables first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
The fixture test/fixtures/hero-app.ts belongs to CHECKPOINT 1. Run npm test -w @btm/replay, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Run npm run typecheck, npm run lint and npm test -w @btm/replay before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T02: SAM, Finch and the first deploy of btm-a (Thu 10:40–11:00 · ~20 min · no PR)

**Why:** gate T1 proves you can deploy from your Mac before any of your code depends on AWS.

**Before you start:** Y-T01a, Y-T01b and Y-T02 merged (Y-T02 by 10:30: `template.yaml`, `scripts/deploy.ts`, `replay.env.json`); `docs/DEPLOY.md` from Y-T03 (if it is not merged yet, read it on its PR; if Y-T03 has no PR yet, the steps below are enough). If Y-T02 is not merged at 10:40, stay on A-T01b, tell Yuvraj in the chat, and start these steps the moment it merges. If it is still not merged at 11:00, post `T1 blocked: Y-T02 not merged` in the team chat, carry on with A-T01b and then A-T03a (they need no AWS), and run these steps at your first A-T03a checkpoint after Y-T02 merges. Your A-T01b work is committed and pushed, or stashed (A-T01b "Before you start"). `git status` must be clean.

**Steps (you, not the AI; R31):**
- [ ] `sam --version` shows `SAM CLI, version 1.174.` followed by a patch number; `finch --version` shows `1.19.`; `aws --version` shows `aws-cli/2.32` or later.
- [ ] `finch vm status` shows `Running` (else `finch vm start`). Docker Desktop is closed, so SAM uses Finch (plan §9 item 23).
- [ ] `aws sts get-caller-identity --profile btm --query Account --output text` prints the team account id. `env | grep ^AWS_` prints nothing.
- [ ] `.env.local` at the repo root, the three required keys of CONTRACTS 7.4 (`BTM_API_URL` comes later, after the first deploy): `TEAM_ACCOUNT_ID=<the 12 digits>`, `BTM_STACK=btm-a`, `BEDROCK_MODEL_ID=<the Nova Micro profile id you recorded in plan §9 item 17>`. One `KEY=value` per line, no quotes. Never paste it anywhere (R37).
- [ ] `git fetch origin`, `git switch --detach origin/main`, `npm ci`, `git status` (must be clean: `deploy.ts` refuses a dirty tree).
- [ ] `npm run deploy -- --stack btm-a`. Expect the last line `Deployed btm-a at <40-hex sha>`.
- [ ] `aws cloudformation describe-stacks --profile btm --stack-name btm-a --query "Stacks[0].Outputs"`; copy `ApiUrl` into `.env.local` as `BTM_API_URL=<ApiUrl>`.
- [ ] `curl -s -X POST <ApiUrl>/api/app/signin` prints `{"code":"BAD_EMAIL","message":"Enter a valid email address"}` (status 400). Since Y-T02, AppFn runs Darwaza's own handler from `@darwaza/api/lambda`; with no body, signIn answers `BAD_EMAIL`.
- [ ] Finch check: `sam local generate-event apigateway http-api-proxy > /tmp/btm-hello.json`, then `sam local invoke AppFn -e /tmp/btm-hello.json --env-vars replay.env.json`. Expect a JSON result with `"statusCode": 404`. Then `rm /tmp/btm-hello.json`.
- [ ] **T1:** post `Deployed btm-a at <sha>` in the team chat.
- [ ] `git switch a/A-T01b-replay-run` (then `git stash pop` if you stashed), then `npm ci`, and finish A-T01b by 11:15.
- [ ] At 11:30, if Samarth has posted no `Deployed btm-b` line: at an A-T03a checkpoint (tree clean), run `git fetch origin`, `git switch --detach origin/main`, `npm ci`, `npm run deploy -- --stack btm-b`, post `Deployed btm-b at <sha>`, then `git switch a/A-T03a-fake-shapes` and `npm ci`.

**Done when:** your `Deployed btm-a at <sha>` line is in the team chat before 11:00, and the `sam local invoke` above returned status 404.

**Do NOT:** run `sam deploy` directly (R32); create a `[default]` AWS profile or export `AWS_*` variables (R36); open CloudWatch Live Tail; paste `.env.local` or the account id into a chat or PR.

**If stuck (after 2 failed attempts):** a `deploy:` error line names the failed step (CONTRACTS 7.4): fix that step only (profile, clean tree, account id). If `sam local invoke` cannot find a container runtime, start Finch again or use Docker Desktop. If the deploy itself fails, post the `deploy:` line and the last 20 lines of SAM output to Yuvraj; carry on with A-T01b and A-T03a (they need no AWS).

**Prompt for your AI:** none. You run every step yourself (R31). If an error appears, paste only the error lines (never `.env.local`, keys or the account id) and ask:
```text
Explain this error in 3 lines and name the step of docs/DEPLOY.md that fits. Run no command.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
```

### A-T03a: Paths, leaf roles, copy shapes, names and domains (Thu 11:15–12:20 · ~65 min · PR title "A-T03a fake-shapes")

**Why:** a capsule may only ever hold stand-ins, and the stand-ins must still break the same way (same length, same capitals, same link between typed and stored copies). This part builds the pieces: which leaves get faked, how each copy keeps its shape, and the name and domain pools. A-T03b puts them together in `fakeCapsule`.

**Before you start:**
- A-T01b's PR is open (11:15). This part needs only `canonical` and `splitPrefix` from A-T01a (`src/fake/canonical.ts`).
- Branch from an up-to-date `origin/main` (step 1). A-T03a is a different card from A-T01a, so it never branches from `a/A-T01a-fake-table` (global rule "Stacked parts", AGENTS R23). A-T01a is due merged at 11:10. If it is not merged at 11:15, ask Samarth or Yuvraj in the chat to approve it and Yuvraj to merge it, and do not wait: **Stack on `a/A-T01b-replay-run`**, which holds A-T01a (step 1). Then open this PR only after A-T01a and A-T01b have merged and you have merged `origin/main` in (step 7).
- At 11:15, post in the team chat: "A-T03a (fake shapes) PR by 12:20; A-T03b (fakeCapsule) PR at about 13:05. Yuvraj: please merge A-T03b by 13:30 for Y-T06b."

**Files (touch only these):**
- `packages/replay/src/fake/paths.ts`, `classify.ts`, `shape.ts`, `names.ts`, `domains.ts`
- `packages/replay/src/index.ts` (the export lines of these five files only)
- `packages/replay/test/classify.test.ts`, `shape.test.ts`, `names.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.4 (`ValueKind`, `CopyShape`, `SegmentCase`, `CopyRole`), 3.5.1 (path grammar), 3.12 (`EMAIL_RE`, `SECRET_FIELD_RE`, `ID_VALUE_RES`), all from `@btm/shared`; `canonical` and `splitPrefix` (A-T01a).
- Produces (CONTRACTS 4.4): `getAtPath`, `setAtPath` (`paths.ts`), `LeafRole`, `leafRoleOf`, `classifyLeaf` (`classify.ts`), `copyShapeOf`, `applyShape` (`shape.ts`), `NAME_PARTS` (`names.ts`), `standInDomain` (`domains.ts`). `src/index.ts` re-exports all of them (G1); A-T04a and A-T16b import `getAtPath` and `setAtPath` from the package.
- Packages: `@btm/shared` 0.0.0 only. Add no other dependency (no faker, no name library).

**Behaviour:**
1. **Paths** (CONTRACTS 3.5.1, 4.4 `paths.ts`): property names joined by `.`, array indexes as `[n]`, other names as `["name"]` (a JSON string). `getAtPath(S, 'dbTape[0].input.Key.pk')` → `'ACCT#Ashok.Bhadra@Example.com'`; a missing step → `undefined`. `setAtPath(root, path, value)` returns a `structuredClone` of `root` with that leaf replaced and never changes `root`.
2. **`leafRoleOf(path)`**: the regexes of CONTRACTS 4.4, copied exactly (in that table `\|` stands for `|`). The first matching regex wins:
   - `input`: `/^request\.body($|\.|\[)/`, `/^request\.pathParameters(?:\.[^.[]+|\["[^"]+"\])$/`. A whole body that is one string (`request.body`) is input, so it gets faked.
   - `lookup`: `/^dbTape\[\d+\]\.input\.(?:Key|ExpressionAttributeValues)(?:\.[^.[]+|\["[^"]+"\])$/`, `/^probes\[\d+\]\.key(?:\.[^.[]+|\["[^"]+"\])$/`.
   - `stored`: `/^dbTape\[\d+\]\.input\.Item($|\.|\[)/`, `/^dbTape\[\d+\]\.outcome\.item($|\.|\[)/`, `/^dbTape\[\d+\]\.outcome\.items\[\d+\]($|\.|\[)/`, `/^probes\[\d+\]\.item(?:\.[^.[]+|\["[^"]+"\])$/`.
   - everything else: `structural`.
3. **`classifyLeaf(fieldName, value, valueKinds)`**, first match wins: `SECRET_FIELD_RE.test(fieldName)` → `'secret'`; `valueKinds?.[fieldName]` → that kind; `splitPrefix(value).rest` matches any `ID_VALUE_RES` entry or is `''` → `'id'`; `EMAIL_RE.test(rest.normalize('NFC').trim())` → `'email'`; else `'text'`. `fieldName` is the last property name on the path (for `request.body.tags[0]` it is `tags`; for `probes[0].item["first name"]` it is `first name`).
4. **`copyShapeOf(value, kind)`**: `prefix`/`rest` from `splitPrefix`; `lead` and `trail` are the leading and trailing runs of spaces of `rest` (a space matches `/\s/u` and is not U+FEFF); `core` is the rest between them; `form` is `'NFD'` only when `core === core.normalize('NFD') && core !== core.normalize('NFC')`, else `'NFC'`; `parts`: email → split `core` at the **last** `@`, then each side into segments on `.` `_` `+` `-` and space; text → one list of segments. Segment case: no cased letters or all lower → `{ c: 'lower' }`; all upper with at least 2 cased letters → `{ c: 'upper' }`; first cased letter upper and the rest lower → `{ c: 'title' }`; else `{ c: 'mask', mask }` with one `U` or `l` per cased letter. A cased letter is `\p{Lu}`, `\p{Lt}` or `\p{Ll}`.
5. **`applyShape(canonicalValue, shape, kind)`**: split `canonicalValue` the same way (keep the separators); segment `i` of part `p` gets `shape.parts[p][i]` or `lower` when missing; extra shape entries are ignored. `lower` = `toLowerCase()`, `upper` = `toUpperCase()`, `title` = lowercase then uppercase the first `\p{Ll}`, `mask` = the k-th cased letter is upper when `mask[k] === 'U'`, letters beyond the mask lower. Then `normalize(shape.form)`, then return `prefix + lead + core + trail`. Worked examples: SH6 to SH13.
6. **`NAME_PARTS`** (`names.ts`), exactly these 40 entries in this order: `anu`, `dev`, `ira`, `jai`, `raj`, `ram`, `uma`, `ajay`, `amit`, `arun`, `neha`, `puja`, `ravi`, `sita`, `ashok`, `kiran`, `meera`, `priya`, `rohit`, `sunil`, `vikas`, `anjali`, `bhadra`, `kavita`, `mahesh`, `rajesh`, `suresh`, `vikram`, `krishna`, `lakshmi`, `pradeep`, `prakash`, `sandeep`, `sunitha`, `abhishek`, `harshita`, `jayanthi`, `ramakant`, `shailesh`, `srinivas`. (7 each of lengths 3 to 6, 6 each of lengths 7 and 8; checked with Node. CONTRACTS 4.4 asks for at least 6 per length.)
7. **`standInDomain(length, seed)`** (CONTRACTS 4.4; `seed` is 32 bytes):
   - `length === 11` → `['example.com', 'example.org', 'example.net'][seed[30] % 3]`;
   - `length === 9` → `['mail.test', 'post.test'][seed[30] % 2]`;
   - `length < 6` → `'a.test'`;
   - otherwise → `length - 5` letters + `'.test'`; letter k is `'abcdefghijklmnopqrstuvwxyz'[seed[(24 + k) % 32] % 26]`.
   - It does not know the original domain. A-T03b's claims (rule 8.5) draw again until the domain differs from the original.

**Tests:** `S` = `fixtures/capsules/hero.sample.json`. Define a `readS()` helper in `classify.test.ts` that reads it with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../fixtures/capsules/hero.sample.json'`) and gives the parsed value a type assertion to `Capsule` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call `readS()` inside each test that needs `S` (PA1 to PA3), never at module top level. Import the code under test from `../src/index.ts`, and other packages by their root only (R11).

`packages/replay/test/classify.test.ts`: CK1 to CK20 exactly as in CONTRACTS 10.4 (the `classify.test.ts` table of A-T03a and A-T03b), plus:

| Test | Input | Exact expected output |
|---|---|---|
| LR1 | `leafRoleOf('request.body')` | `'input'` |
| LR2 | `leafRoleOf('dbTape[1].outcome.items[2].name')` | `'stored'` |
| LR3 | `leafRoleOf('dbTape[0].input.Item.vehicles[0].slot')` | `'stored'` |
| LR4 | `leafRoleOf('dbTape[0].op')` | `'structural'` |
| PA1 | `getAtPath(S, 'dbTape[0].input.Key.pk')` | `'ACCT#Ashok.Bhadra@Example.com'` |
| PA2 | `setAtPath(S, 'request.body.email', 'x@example.com')`, then `getAtPath` of the result and of `S` | `'x@example.com'` and `'Ashok.Bhadra@Example.com'` |
| PA3 | `getAtPath(S, 'request.body.missing')` | `undefined` |
| PA4 | `getAtPath({ item: { 'first name': 'Kiran' } }, 'item["first name"]')` | `'Kiran'` |

`packages/replay/test/shape.test.ts`: SH1 to SH13 exactly as in CONTRACTS 4.4.

`packages/replay/test/names.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| ND1 | every `NAME_PARTS` entry | matches `/^[a-z]{3,8}$/` |
| ND2 | `new Set(NAME_PARTS).size` | `40` and `NAME_PARTS.length === 40` |
| ND3 | count per length 3, 4, 5, 6, 7, 8 | `7, 7, 7, 7, 6, 6` |
| ND4 | includes `'ashok'` and `'bhadra'`; includes none of `'tanvi'`, `'rathod'`, `'outlook'` | `true`, `false` |
| DM1 | `standInDomain(11, new Uint8Array(32))` | `'example.com'` |
| DM2 | `standInDomain(9, new Uint8Array(32))` | `'mail.test'` |
| DM3 | `standInDomain(4, new Uint8Array(32))` | `'a.test'` |
| DM4 | `standInDomain(10, new Uint8Array(32))` | `'aaaaa.test'` |
| DM5 | `standInDomain(11, s)` where `s` is 32 zero bytes except that `s[30]` is `1` | `'example.org'` |
| DM6 | for each L from 6 to 40, `standInDomain(L, new Uint8Array(32).fill(200))` | length in code points `=== L`; ends with `.test` or equals an `example.*` domain |

**Steps:**
- [ ] 1. Branch (you, 11:15). If A-T01a is merged: `git fetch origin`, then `git switch -c a/A-T03a-fake-shapes origin/main`. If it is not ("Before you start"): `git switch -c a/A-T03a-fake-shapes a/A-T01b-replay-run`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the three test files from the tables, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `paths.ts`, `classify.ts`, `shape.ts`, `names.ts` (`NAME_PARTS` holds `[]`), `domains.ts`, and their `index.ts` export lines. Stubs import only the types their signatures use. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T03a: leaf role, shape, name and domain tests
Changed:
- packages/replay/test/classify.test.ts: CK1–CK20, LR1–LR4, PA1–PA4
- packages/replay/test/shape.test.ts: SH1–SH13
- packages/replay/test/names.test.ts: ND1–ND4, DM1–DM6
- packages/replay/src/fake/paths.ts, classify.ts, shape.ts, names.ts, domains.ts: stubs with the contract signatures
- packages/replay/src/index.ts: export lines for the five files
Checked: npm test -w @btm/replay -> the new tests fail with "not implemented", ND2 to ND4 fail on the empty NAME_PARTS (ND1 passes on an empty list); the earlier replay tests pass
Please run:
  git add packages/replay/test/classify.test.ts packages/replay/test/shape.test.ts packages/replay/test/names.test.ts packages/replay/src/fake/paths.ts packages/replay/src/fake/classify.ts packages/replay/src/fake/shape.ts packages/replay/src/fake/names.ts packages/replay/src/fake/domains.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T03a pin leaf roles, shapes, names and domains"
  git push -u origin a/A-T03a-fake-shapes
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `paths.ts`, `classify.ts` (rules 1 to 3; 3 small rules, the same as CONTRACTS 10.4 slice 1, so not a conflict with R25). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T03a: paths and classification
Changed:
- packages/replay/src/fake/paths.ts: getAtPath, setAtPath
- packages/replay/src/fake/classify.ts: leafRoleOf, classifyLeaf
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> CK1–CK20, LR1–LR4, PA1–PA4 pass
Please run:
  git add packages/replay/src/fake/paths.ts packages/replay/src/fake/classify.ts
  git status
  git commit -m "feat(replay): A-T03a leaf roles, value kinds and paths"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `shape.ts` (rules 4, 5). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T03a: copy shapes
Changed:
- packages/replay/src/fake/shape.ts: copyShapeOf, applyShape
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> SH1–SH13 pass
Please run:
  git add packages/replay/src/fake/shape.ts
  git status
  git commit -m "feat(replay): A-T03a copy shapes keep case, spaces and form"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 3: `names.ts`, `domains.ts` (rules 6, 7). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T03a: name parts and reserved domains
Changed:
- packages/replay/src/fake/names.ts: the 40 curated NAME_PARTS
- packages/replay/src/fake/domains.ts: standInDomain
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ND1–ND4, DM1–DM6 pass, ℹ fail 0
Please run:
  git add packages/replay/src/fake/names.ts packages/replay/src/fake/domains.ts
  git status
  git commit -m "feat(replay): A-T03a name parts and same-length reserved domains"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T03a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T03a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check` yourself, then open the PR "A-T03a fake-shapes" from the template with the real output, by 12:20. If you stacked on `a/A-T01b-replay-run`, first wait for A-T01b's merge (due 12:15), then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 12:45 at the latest: A-T03b builds on it, and Yuvraj's Y-T06b waits for A-T03b.

**Done when:**
- `npm test -w @btm/replay` prints `ℹ fail 0`.
- `npm run typecheck -w @btm/replay` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "Math.random" packages/replay/src` prints nothing (exit code 1 with no output means no match: that is the pass).
- `git grep -n -i -E "tanvi|rathod|outlook" packages/replay/src` prints nothing (exit code 1 with no output means no match: that is the pass).

**Do NOT:**
- change a regex of rule 2 or write your own; copy each one from this card exactly;
- add, remove or reorder a `NAME_PARTS` entry;
- use `Math.random`, faker or any name library;
- edit `src/fake/canonical.ts` (A-T01a's file) or any `package.json`.

**If stuck (after 2 failed attempts):**
- CK18 or CK19 fails: the `["name"]` form is missing from the regex; copy the regex from rule 2 again.
- CK20 gives `'lookup'`: the lookup regex lost its final `$`.
- SH4 or SH12 fails: print the cased letters of the segment; a mask has one letter per cased letter, not per character.
- `index.ts` shows conflict markers after a merge of `main`: keep both sides' export lines.
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T03a (fake-shapes). Card: docs/PLAN-A-engine.md, section "A-T03a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.4, 3.5, 3.5.1, 3.12, 4.4 (up to standInDomain), 8.1 and the A-T03a and A-T03b part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/replay/src/fake/canonical.ts and src/index.ts (A-T01a).
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's tables first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Copy the regexes of rule 2 exactly as the card writes them.
Run npm test -w @btm/replay, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Never use Math.random or a name library (R8, R5).
Run npm run typecheck, npm run lint and npm test -w @btm/replay before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T03b: fakeCapsule (Thu 12:20–13:30 · ~70 min · PR title "A-T03b fake-capsule")

**Why:** Yuvraj's capture writes only what `fakeCapsule` returns, so no real email reaches DynamoDB. `refake`, which gives the causes engine its 8 stand-in names, is the next card (A-T03c, after lunch).

**Before you start:**
- A-T03a is due merged at 12:45. If it is merged when you start at 12:20, branch from `origin/main` (step 1). If not, **Stack on `a/A-T03a-fake-shapes`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`. Once A-T03a merges, run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, push, then open this PR (step 8). Never rebase. If A-T03a is still not merged at 12:45, ask Yuvraj or Samarth in the chat to approve it and Yuvraj to merge it now.
- B-T01a merged (`fingerprint`, `fingerprintsMatch`, Thu 11:00). If it is not merged at 12:20, tell Samarth and Yuvraj in the chat, and again at 12:40; at 12:40 ask Yuvraj to get it merged first, because `fakeCapsule` cannot merge without it. Until it lands, `fake.test.ts` (it imports both) cannot load, and from slice 2 (rule 8.7) neither can any replay test that goes through `../src/index.ts`: Node reports `SyntaxError: The requested module '@btm/shared' does not provide an export named 'fingerprint'`. Write the slices anyway, and put on each Checked line: `blocked on B-T01a: typecheck fails on the fingerprint imports and lint on the lines that use them; the replay tests that import them cannot load`. As soon as it lands, let the AI reach its next checkpoint and commit it with that checkpoint's `git add` line and message, then run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci`, and reply in one message: `committed. B-T01a merged`.
- **`fakeCapsule` must be merged by 13:30**: Yuvraj's Y-T06b imports it. Open the PR at about 13:05 (step 8), so CI and his review fit before 13:30.
- `refake` and `rebuildCopies` (FK7) are not in this card: they are A-T03c (Thu 14:15–14:40), after lunch.

**Files (touch only these):**
- `packages/replay/src/fake/fake-capsule.ts`
- `packages/replay/src/index.ts` (the export lines of this file only)
- `packages/replay/test/fake.test.ts`
- `packages/replay/test/fixtures/hero-raw.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.2 (`Fingerprint`), 3.4 (`ValueKind`, `StandIn`, `StandInCopy`), 3.5 (`Capsule`, `RawCapture`), 3.12 (`STAND_IN_KEPT`, `STAND_IN_NOT_KEPT`, `DROPPED`), 4.1 `fingerprint` and `fingerprintsMatch`, all from `@btm/shared`; `canonical`, `splitPrefix` (A-T01a); `getAtPath`, `setAtPath`, `leafRoleOf`, `classifyLeaf`, `copyShapeOf`, `applyShape`, `NAME_PARTS`, `standInDomain` (A-T03a); `createHmac` from `node:crypto`.
- Produces (CONTRACTS 4.4): `FakeOptions`, `fakeCapsule`. `src/index.ts` re-exports both (G1).
- **Internal choice (Sachin's; not in CONTRACTS)**: it only adds a name inside `@btm/replay`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. `fake-capsule.ts` also exports `emailStandIn` (rule 8.4), so that A-T03c's `refake` can reuse rule 8.4 from `./fake-capsule.ts`. `src/index.ts` does not re-export it (G1 lists the package's names exactly):
```ts
export function emailStandIn(canonicalEmail: string, seed: Uint8Array): string;   // rule 8.4 with the anti-match; seed is 32 bytes; no claims (rule 8.5)
```
- Packages: `@btm/shared` 0.0.0, `node:crypto`, and in tests `fast-check` (a root dev dependency, CONTRACTS 2.8). Add no other dependency.

**Behaviour** (the numbers continue from A-T03a, so other cards can say "A-T03b rule 8.4"):
8. **`fakeCapsule(raw, options)`**, in order:
   1. **Walk** `request.pathParameters`, `request.body`, then each `dbTape[i]` (`input` before `outcome`), then each `probes[i]` (`key` before `item`). Object keys in insertion order, arrays by index. Collect string leaves whose `leafRoleOf` is not `structural`. Numbers, booleans and `null` are never touched.
   2. **Classify** each leaf with `options.valueKinds`. `id` and `amount` leaves stay as they are.
   3. **Group.** Email leaves by `canonical(splitPrefix(value).rest)`. Secret leaves by their exact value. Until A-T17, `text` leaves are dropped like secrets: they join a secret group by their exact value (stand-in kind `'secret'`, value `[DROPPED]`). Their leaf kind from step 2 stays `text`, so rule 8.7 still gives them a fingerprint. Ids `v1`, `v2`, ... in order of first appearance.
   4. **Email stand-in.** `emailStandIn(c, seed)` turns a group's canonical `c` into its stand-in canonical. `fakeCapsule` passes as `seed` the HMAC-SHA256 digest of `'email|' + c` under `options.key` (`createHmac` from `node:crypto`). `emailStandIn` works like this:
      - split `c` at the last `@`;
      - in the local part, each maximal run of letters (`\p{L}`) j (0-based) of length 3 to 8 becomes the `NAME_PARTS` entry of the same length at index `(seed[2j] * 256 + seed[2j + 1]) % <number of entries of that length>` (call it `i`); a run of another length becomes letters: its k-th letter is `'abcdefghijklmnopqrstuvwxyz'[seed[(2j + k) % 32] % 26]` (CONTRACTS 4.4 step 4);
      - **anti-match** (CONTRACTS 4.4 step 4): when the picked entry equals the run itself (`c` is already lower case, so compare as they are), take index `(i + 1) % <number of entries of that length>` instead. Example: run `kiran`, picked index 1 in the length-5 list (`ashok`, `kiran`, `meera`, `priya`, `rohit`, `sunil`, `vikas`) → index 2, `meera`. So a real name part that happens to be in `NAME_PARTS` never survives (FK11);
      - each digit k (0-based, `[0-9]`) becomes `String(seed[(20 + k) % 32] % 10)`; other characters stay;
      - the domain becomes `standInDomain(<code points of the domain>, seed)`.
   5. **Claims** (CONTRACTS 4.4 step 5). While the result equals `c`, or its domain equals `c`'s domain, or it equals another group's stand-in, draw again: call `emailStandIn(c, ...)` with the HMAC-SHA256 digest of `'email|' + c + '|' + attempt` under the same key, for attempt = 1, 2, ... up to 20. After 20 failed attempts the group becomes a secret (`[DROPPED]`).
   6. **Copies.** Every grouped leaf gets a copy, in walk order, and its value is written at the leaf path with `setAtPath`. For an email leaf, the shape is `copyShapeOf(rawValue, 'email')` and the value is `applyShape` of the group's stand-in with that shape and kind `'email'`. For a secret leaf (and, until A-T17, a text leaf): `shape: null`, value `'[DROPPED]'`, and the stand-in's canonical is `'[DROPPED]'`; `'[DROPPED]'` replaces the raw value at its path (FK8). `kept` and `notKept` come from `STAND_IN_KEPT[kind]` and `STAND_IN_NOT_KEPT[kind]`.
   7. **Fingerprints** for each string leaf under `request.body`, by the kind step 2 gave the leaf (not the stand-in's kind): email → `fingerprint(rawValue, 'email')`; text → `fingerprint(rawValue, 'text')` (also while its stand-in is a `[DROPPED]` secret); amount → `fingerprint(rawValue, 'number-like')`. The key is the leaf path. Secret and id leaves get none.
   8. **Output**: every other field copied, keys in the order of the `Capsule` interface (CONTRACTS 3.5), `standIns` after `labels`, then `fingerprints`. No `raw` key. `logs` is `raw.logs`, passed through unchanged; it is `[]` until Y-T11b merges (CONTRACTS 4.4 step 8). `fakeCapsule` never renders stand-ins inside log lines: Yuvraj's Y-T11b (BtmFormatter) owns that, and his TM13 pins it.

Rules 9 and 10 (`refake`, `rebuildCopies`) are in A-T03c.

**Tests:**

`packages/replay/test/fixtures/hero-raw.ts` exports `heroRaw(): RawCapture`: the 8.1 capsule with RAW values and `raw: true`, without `standIns` and `fingerprints`: body email `Tanvi.Rathod@Outlook.com`; `dbTape[0].input.Key.pk` `ACCT#Tanvi.Rathod@Outlook.com`; probe key and item `pk` `ACCT#tanvi.rathod@outlook.com`. Everything else as 8.1, in the same key order.

`packages/replay/test/fake.test.ts` (fast-check; the arbitraries are pinned so FK5 can hold). `KEY` is a 32-byte `Uint8Array` with every byte 7. `S` is `fixtures/capsules/hero.sample.json`: define a `readS()` helper in `fake.test.ts` that reads it with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../fixtures/capsules/hero.sample.json'`) and gives the parsed value a type assertion to `Capsule` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call it inside FK10, never at module top level. Import the code under test from `../src/index.ts`, `heroRaw` from `./fixtures/hero-raw.ts`, and other packages by their root only (R11). Every property (FK1 to FK5, FK11) runs with `{ numRuns: 100 }`.
- `segArb`: `fc.stringMatching(/^[a-z]{3,8}$/)`. Local part: 1 or 2 `segArb` joined by `.`, each cased by `fc.constantFrom('lower', 'upper', 'title')`.
- Domain: `fc.stringMatching(/^[a-z]{5,10}$/)` + `.` + `fc.constantFrom('com', 'org')`, each cased by `fc.constantFrom('lower', 'title')` only (upper on a domain segment changes the capital count when the stand-in segment has another length).
- `rawOf(e)`: `heroRaw()` with body email `e`, `dbTape[0].input.Key.pk` set to `'ACCT#' + e`, and probe key and item `pk` set to `'ACCT#' + canonical(e)`.
- `rawOf2(a, b)`: `heroRaw()` with `request.body` set to `{ email: a, email2: b }`, `dbTape` to `[]` and `probes` to `[]`.

| Test | Property or input | Exact expected output |
|---|---|---|
| FK1 | any `e`: `JSON.stringify(fakeCapsule(rawOf(e), { key: KEY })).toLowerCase()` | does not contain `canonical(e)` |
| FK2 | any `e`: each copy of stand-in `v1` | `canonical(splitPrefix(copy.value).rest) === standIns[0].canonical` |
| FK3 | any `a`, `b` (with a 50% chance, `b` is `a.toUpperCase()`): `fakeCapsule(rawOf2(a, b), { key: KEY })` | `canonical(a) === canonical(b)` exactly when the copies at `request.body.email` and `request.body.email2` belong to the same stand-in |
| FK4 | any `e`: every copy | `getAtPath(capsule, copy.path) === copy.value` |
| FK5 | any `e`: the input copy | `fingerprintsMatch(fingerprint(copy.value, 'email'), fingerprint(e, 'email')) === true` |
| FK6 | `fakeCapsule(heroRaw(), { key: KEY })` | 4 copies with paths and roles `request.body.email` input, `dbTape[0].input.Key.pk` lookup, `probes[0].key.pk` lookup, `probes[0].item.pk` stored; the input copy matches the FK6 pattern under this table |
| FK8 | `heroRaw()` with one more `dbTape` entry: `{ i: 1, op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' } }, outcome: { kind: 'found', item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE', userId: 'u_7c1e4a9b2d5f8036', name: 'Kiran Rao' } } }`; the faked item is `capsule.dbTape[1].outcome.item` | the faked item has exactly the keys `pk`, `sk`, `userId`, `name`; `name` is `'[DROPPED]'`; no value is `null` or `''` |
| FK9 | `fakeCapsule(heroRaw(), { key: KEY })` twice | deep-equal |
| FK10 | FK6's capsule | `'raw' in capsule === false`; `request.headers` deep-equals 8.1's; `logs` deep-equals `[]` (`heroRaw().logs`, passed through); `Object.keys(capsule)` deep-equals `Object.keys(S)`; `Object.keys(capsule.fingerprints)` deep-equals `['request.body.email']` |
| FK11 | any 32-byte key (`fc.uint8Array({ minLength: 32, maxLength: 32 })`): `fakeCapsule(rawOf('kiran.rao@example.com'), { key })` | the local part of `standIns[0].canonical` (before the last `@`), split on `.`, contains neither `'kiran'` nor `'rao'` |

FK6 pattern (kept out of the table because it contains a pipe): `/^[A-Z][a-z]{4}\.[A-Z][a-z]{5}@[A-Z][a-z]{6}\.(?:com|org|net)$/`

FK11 checks the anti-match of rule 8.4: `kiran` is in `NAME_PARTS`, so without the rule about 1 key in 7 would keep it. `rao` is not in `NAME_PARTS`, so it can never come back.

**Steps:**
- [ ] 1. Branch (you, 12:20). If A-T03a is merged: `git fetch origin`, then `git switch -c a/A-T03b-fake-capsule origin/main`. If it is not ("Before you start"): `git switch -c a/A-T03b-fake-capsule a/A-T03a-fake-shapes`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes `fake.test.ts` from the table, and the stub (global rule "Checkpoint 1 is tests plus stubs"): `fake-capsule.ts` (`FakeOptions` and a `fakeCapsule` stub that imports only the types its signature uses) and its `index.ts` export lines. `fake.test.ts` imports `test/fixtures/hero-raw.ts`, which COMMIT 2 adds, so typecheck may fail on that import only, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T03b: fakeCapsule tests
Changed:
- packages/replay/test/fake.test.ts: FK1–FK6 and FK8–FK11 with the card's arbitraries, numRuns 100
- packages/replay/src/fake/fake-capsule.ts: FakeOptions and the fakeCapsule stub with the contract signature
- packages/replay/src/index.ts: export lines for fake-capsule.ts
Checked: npm run typecheck -> only error TS2307 on the hero-raw.ts import; npm run lint -> only errors on the lines of fake.test.ts that use heroRaw; npm test -w @btm/replay -> fake.test.ts fails to load (ERR_MODULE_NOT_FOUND: test/fixtures/hero-raw.ts) until COMMIT 2; the earlier tests pass
Please run:
  git add packages/replay/test/fake.test.ts packages/replay/src/fake/fake-capsule.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T03b pin fakeCapsule properties"
  git push -u origin a/A-T03b-fake-capsule
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. The AI writes `test/fixtures/hero-raw.ts`. **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T03b: hero raw capture fixture
Changed:
- packages/replay/test/fixtures/hero-raw.ts: heroRaw() with the fictional raw hero values
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FK1–FK6 and FK8–FK11 fail with "not implemented"; the earlier tests pass
Please run:
  git add packages/replay/test/fixtures/hero-raw.ts
  git status
  git commit -m "test(replay): A-T03b add the hero raw capture fixture"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1a: `emailStandIn` in `fake-capsule.ts` (rule 8.4 with the anti-match; the internal choice under "Interfaces"). No FK row passes yet: each one calls `fakeCapsule`, which is slice 1b. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T03b: email stand-in with the anti-match
Changed:
- packages/replay/src/fake/fake-capsule.ts: emailStandIn (name parts, anti-match, digits, domain)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FK1–FK6 and FK8–FK11 still fail with "not implemented" (fakeCapsule is slice 1b); the earlier tests pass
Please run:
  git add packages/replay/src/fake/fake-capsule.ts
  git status
  git commit -m "feat(replay): A-T03b email stand-in with the anti-match"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 1b: `fakeCapsule` walk, classify, group, claims and copies (rules 8.1 to 8.3, 8.5 and 8.6: five short rules, about 60 lines; no FK row passes with fewer, so this is not a conflict with R25). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T03b: fakeCapsule walk, claims and copies
Changed:
- packages/replay/src/fake/fake-capsule.ts: walk, classify, group, claims, copies, [DROPPED] secrets
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FK1–FK6, FK8, FK9, FK11 pass; FK10 may still fail (slice 2)
Please run:
  git add packages/replay/src/fake/fake-capsule.ts
  git status
  git commit -m "feat(replay): A-T03b fakeCapsule walk, claims and copies"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 2: fingerprints and the output (rules 8.7, 8.8). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T03b: fingerprints and output shape
Changed:
- packages/replay/src/fake/fake-capsule.ts: fingerprints, key order, logs passed through, no raw key
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FK10 passes, ℹ fail 0
Please run:
  git add packages/replay/src/fake/fake-capsule.ts
  git status
  git commit -m "feat(replay): A-T03b fingerprints and capsule output shape"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 6 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T03b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T03b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. You run `npm run check` yourself, then open the PR "A-T03b fake-capsule" from the template with the real output, at about 13:05. If you stacked on `a/A-T03a-fake-shapes`, A-T03a must merge first (due 12:45): then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`, and open the PR against `main`. Post the link; Yuvraj reviews it first and merges it by 13:30 (his Y-T06b waits for it).

**Done when:**
- `npm test -w @btm/replay` prints `ℹ fail 0`.
- `grep -i -c -E "tanvi|rathod|outlook" fixtures/capsules/hero.sample.json` prints `0` (the canary on the sample, CF9; grep exits 1 when it prints `0`: that is the pass).
- `npm run typecheck -w @btm/replay` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "Math.random" packages/replay/src` prints nothing (exit code 1 with no output means no match: that is the pass).

**Do NOT:**
- store, log or return the HMAC key, or put it in a test file other than as the fixed `KEY` (every byte 7);
- fake `request.headers`, or add, fill or null an attribute (absent stays absent);
- use `Math.random`, faker or any name library;
- loosen an arbitrary, a regex or a `numRuns` value to make FK5 or FK11 pass; report it instead;
- edit any file of A-T03a except the `index.ts` lines of this card;
- add `refake.ts` or FK7 (they are A-T03c), or export `emailStandIn` from `src/index.ts`.

**If stuck (after 2 failed attempts):**
- FK5 fails: print both fingerprints and compare field by field; the first differing field names the rule (usually a segment length or a capital count).
- FK11 fails: print the run and the picked entry; the anti-match of rule 8.4 is missing, or it compares before the canonical is lower case.
- FK10 fails on `Object.keys`: build the output object in the key order of the 8.1 sample, not by copying `raw` and adding keys at the end.
- A value fits no rule: classify it as `text` (dropped until A-T17) and tell Yuvraj in the PR (CONTRACTS 4.4 "If stuck").
- Time: if slice 2 is not committed at 13:05, tell Yuvraj in the chat when you expect the PR, and open it the moment slice 2 is committed (his Y-T06b waits for the 13:30 merge).
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T03b (fake-capsule). Card: docs/PLAN-A-engine.md, section "A-T03b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.8, 3.2, 3.4, 3.5, 3.12, 4.1 (fingerprint.ts), 4.4 (the declarations block at its top, then from fakeCapsule to the end; refake, rebuildCopies and FK7 are not this card's), 8.1 and the A-T03b part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/replay/src/fake/canonical.ts, paths.ts, classify.ts, shape.ts, names.ts, domains.ts and src/index.ts (A-T01a, A-T03a).
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's table first, with the exact arbitraries, names, values and numRuns,
plus stubs that throw new Error('not implemented') (R4, R15, R25).
Stop at CHECKPOINT 1 and wait for "committed" (R3, R27). Then the fixture, then one slice per checkpoint in the card's order.
Rule 8.4's anti-match step is CONTRACTS 4.4 step 4: follow it exactly.
Never use Math.random or a name library (R8, R5).
Run npm run typecheck, npm run lint and npm test -w @btm/replay before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T03c: refake (Thu 14:15–14:40 · ~25 min · PR title "A-T03c refake")

**Why:** the causes engine replays every flip under 8 stand-in names (`NAMES_PER_FLIP`), so it needs `refake`: the same capsule with every email stand-in renamed and every linked copy rebuilt. Identity flips (A-T08) use `rebuildCopies` to change one stand-in and keep all its copies linked.

**Before you start:**
- A-T03b (`fakeCapsule`, `emailStandIn`) is due merged at 13:30. If it is merged, branch from `origin/main` (step 1). If it is not merged at 14:15, ask Yuvraj in the chat to merge it now, and do not wait: **Stack on `a/A-T03b-fake-capsule`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`; open it only after A-T03b merges and you have merged `origin/main` in (step 5). Never rebase.
- **Due merged by 15:00**: A-T04a (14:40) builds on it. Open the PR by 14:40.

**Files (touch only these):**
- `packages/replay/src/fake/refake.ts`
- `packages/replay/src/index.ts` (the export lines of `refake.ts` only)
- `packages/replay/test/fake.test.ts` (add the FK7 row only)

**Interfaces:**
- Consumes: CONTRACTS 3.4 (`StandIn`, `StandInCopy`, `CopyShape`), 3.5 (`Capsule`), 4.1 `fingerprint` and `fingerprintsMatch` (FK7 only), all from `@btm/shared`; `applyShape`, `getAtPath`, `setAtPath` (A-T03a); `fakeCapsule` and `emailStandIn` (A-T03b). `refake.ts` imports `emailStandIn` from `./fake-capsule.ts`: that file exports it, and `src/index.ts` does not (an internal choice of A-T03b, inside `@btm/replay` only); `createHash` from `node:crypto`.
- Produces (CONTRACTS 4.4): `refake`, `rebuildCopies` (`refake.ts`). `src/index.ts` re-exports both (G1). A-T04a, A-T08, A-T16b and A-T17 use them.
- Packages: `@btm/shared` 0.0.0, `node:crypto`, and in tests `fast-check` (already in `fake.test.ts`). Add no other dependency.

**Behaviour** (numbered after A-T03b's rule 8, so other cards can say "A-T03c rule 9"):
9. **`refake(capsule, n)`** (CONTRACTS 4.4):
   - `n === 0` → a `structuredClone` of `capsule`.
   - `n >= 1`: for each `email` stand-in in id order (`v1`, `v2`, ...), the seed is the SHA-256 digest of `'refake|' + n + '|' + id + '|' + canonical` (`createHash` from `node:crypto`), where `canonical` is the stand-in's current canonical. The new canonical is `emailStandIn(canonical, seed)`, so rule 8.4 and its anti-match apply exactly as in `fakeCapsule`.
   - Claims (CONTRACTS 4.4 step 5, which `refake` uses too): while the new canonical equals the current canonical, or its domain equals the current canonical's domain, or it equals another stand-in's new canonical, draw again: call `emailStandIn` with the SHA-256 digest of the seed text followed by `'|' + attempt`, for attempt = 1, 2, ... up to 20. After 20 failed attempts the stand-in becomes a secret (`[DROPPED]`), exactly as in step 5.
   - Then apply `rebuildCopies` with the new canonical. Secret stand-ins are left alone. No key is needed: the same `capsule` and `n` always give the same result.
10. **`rebuildCopies(capsule, id, newCanonical)`** returns a new capsule and never changes `capsule`. The stand-in with that `id` gets `newCanonical` as its `canonical`. Each of its copies gets the value `applyShape(newCanonical, copy.shape, kind)`, written both as `copy.value` and at `copy.path` (with `setAtPath`), so the two stay equal. A secret stand-in (shape `null`) is left alone.

**Tests:** `packages/replay/test/fake.test.ts` (written by A-T03b) gains one row. It already defines `KEY` (32 bytes, every byte 7) and imports `heroRaw` from `./fixtures/hero-raw.ts` and the code under test from `../src/index.ts`; add `refake` to that import. Change no other row.

| Test | Input | Exact expected output |
|---|---|---|
| FK7 | `c` is `fakeCapsule(heroRaw(), { key: KEY })`; `refake(c, 3)` twice | deep-equal results; `standIns[0].canonical` differs from `c`'s; for every copy of the result, `getAtPath(result, copy.path) === copy.value`; for its input copy, `fingerprintsMatch(fingerprint(copy.value, 'email'), fingerprint(<the body email of heroRaw()>, 'email')) === true` |

**Steps:**
- [ ] 1. Branch (you, 14:15). If A-T03b is merged: `git fetch origin`, then `git switch -c a/A-T03c-refake origin/main`. If it is not ("Before you start"): `git switch -c a/A-T03c-refake a/A-T03b-fake-capsule`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI adds FK7 to `fake.test.ts`, the stubs (global rule "Checkpoint 1 is tests plus stubs"): `refake.ts` (`refake` and `rebuildCopies`; they import only the types their signatures use), and their `index.ts` export lines. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T03c: refake test
Changed:
- packages/replay/test/fake.test.ts: FK7 added; no other row changed
- packages/replay/src/fake/refake.ts: refake and rebuildCopies stubs with the contract signatures
- packages/replay/src/index.ts: export lines for refake.ts
Checked: npm test -w @btm/replay -> FK7 fails with "not implemented"; every other test passes
Please run:
  git add packages/replay/test/fake.test.ts packages/replay/src/fake/refake.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T03c pin refake"
  git push -u origin a/A-T03c-refake
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `refake.ts` (rules 9, 10). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T03c: refake and rebuildCopies
Changed:
- packages/replay/src/fake/refake.ts: refake, rebuildCopies
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> FK7 passes, ℹ fail 0
Please run:
  git add packages/replay/src/fake/refake.ts
  git status
  git commit -m "feat(replay): A-T03c refake and linked copy rebuild"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 3 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T03c: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T03c lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. You run `npm run check` yourself, then open the PR "A-T03c refake" from the template with the real output, by 14:40. If you stacked on `a/A-T03b-fake-capsule`, A-T03b must merge first: then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 15:00 (A-T04a builds on it).

**Done when:**
- `npm test -w @btm/replay` prints `ℹ fail 0`.
- `npm run typecheck -w @btm/replay` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "Math.random" packages/replay/src` prints nothing (exit code 1 with no output means no match: that is the pass).

**Do NOT:**
- change, loosen or delete any row of `fake.test.ts` other than adding FK7;
- edit `fake-capsule.ts` or any other file of A-T03a or A-T03b, except the `index.ts` lines of this card and the new FK7 row in `fake.test.ts`;
- copy rule 8.4 into `refake.ts`: call `emailStandIn`;
- use a key, `Math.random`, faker or any name library.

**If stuck (after 2 failed attempts):**
- FK7 gives the same canonical as `c`: the claims step is missing, or it compares against the wrong canonical.
- FK7's `getAtPath` check fails: a copy was written at `copy.path` but `copy.value` was not updated, or the other way round.
- `emailStandIn` is not exported from `fake-capsule.ts`: stop and post the exact error in the chat; do not edit `fake-capsule.ts` and do not copy rule 8.4.
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T03c (refake). Card: docs/PLAN-A-engine.md, section "A-T03c". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.4, 3.5, 4.1 (fingerprint.ts), 4.4 (the declarations block at its top, refake, rebuildCopies and the FK rows) and the A-T03c part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/replay/src/fake/fake-capsule.ts (fakeCapsule, emailStandIn), shape.ts, paths.ts, src/index.ts and test/fake.test.ts (A-T03a, A-T03b).
Touch only the files in the card's "Files" list (AGENTS R1).
Add the FK7 row to test/fake.test.ts first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25). Change no other row.
Run npm test -w @btm/replay, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then the slice of CHECKPOINT 2. Never use Math.random or a name library (R8, R5).
Run npm run typecheck, npm run lint and npm test -w @btm/replay before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T04a: Runner, properties, shape flips and variants (Thu 14:40–15:45 · ~65 min · PR title "A-T04a causes-variants")

**Why:** the engine re-runs the capsule once per stand-in name for every applicable shape flip. This part builds the runner, the value properties and the list of variants; A-T04b runs them, counts what happened and builds the report.

**Before you start:**
- A-T01b and A-T03b merged (`runReplay`, `eventFromCapsule`, `replayBlockOf`, `activeFakeTable`, `getAtPath`, `setAtPath`); B-T01a merged (`fingerprint`).
- B-T01b merged (`describeShort`, due 12:00). If it is not merged at 14:40, tell Samarth in the chat. COMMIT 1, the fixture and slice 1 do not need it. Slice 2 does: `variants.ts` imports `describeShort`, and a missing export stops every test file that loads `src/index.ts`. If it is still not merged at 15:15, ask Yuvraj to get it merged before your slice 2.
- A-T03c (`refake`) opens its PR at 14:40 and is due merged at 15:00. If it is already merged, branch from `origin/main`. If not, **Stack on `a/A-T03c-refake`** (step 1; global rule "Stacked parts", AGENTS R23), so `refake` is on your branch from the start. Once A-T03c merges, run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch and push. If it is not merged at 15:00, ask Yuvraj or Samarth in the chat to approve it and Yuvraj to merge it now.
- Y-T01a created `packages/causes/package.json` with its `typecheck` and `test` scripts; you own the package from this card (CONTRACTS 1.2). `src/index.ts` is yours: create it if it does not exist yet, else add your export lines.

**Files (touch only these):**
- `packages/causes/src/runner.ts`, `properties.ts` (CONTRACTS 1.2: `propertiesOf` and `rowOutcome` live here from this card, because row aggregation needs them), `flips/email-shape.ts`, `variants.ts`
- `packages/causes/src/index.ts` (the export lines of these four files only)
- `packages/causes/test/fixtures/hero-handler.ts`
- `packages/causes/test/runner.test.ts`, `properties.test.ts`, `flips.test.ts`, `variants.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.6 (`ReplayOutcome`), 3.7 (`CauseRow`, `Outcome`, `FlipId`, `FlipGroup`, `PropertyId`), 3.10 (`ReplayTarget`, `WithTimeMachineOptions`), 3.12 (`NAMES_PER_FLIP`, `SIGNATURE_RE`), `describeShort`, `fingerprint`, `AppError` and `jsonResult` from `@btm/shared`; `runReplay`, `eventFromCapsule`, `replayBlockOf`, `refake`, `getAtPath`, `setAtPath`, `activeFakeTable` from `@btm/replay`.
- Produces (CONTRACTS 4.5): `Variant`, `buildVariants`, `ShapeFlip`, `EMAIL_SHAPE_FLIPS`, `runVariant`, `classify`, `propertiesOf`, `rowOutcome`. Test fixture names of CONTRACTS 9.1.
- Packages: `@btm/shared`, `@btm/replay` (0.0.0). Never import `@darwaza/api`, `@darwaza/web` or `@btm/darwaza-btm`, nor any path under `darwaza/` (CONTRACTS 1.5 rule 2; the package `@btm/darwaza-api` no longer exists). Add no other dependency.

**Behaviour:**
1. **Hero test fixture** (`test/fixtures/hero-handler.ts`): exactly CONTRACTS 9.1. Its `throw new AppError('NO_SUCH_ID', 404);` is on line 14. It reads the sample with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures), path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'` (the file sits in `packages/causes/test/fixtures/`, four folders below the repo root), and gives the parsed value a type assertion to `Capsule` (a type-only import from `@btm/shared`; CONTRACTS 2.4). This one read happens when the module loads, as CONTRACTS 9.1 says; the test files never read the sample themselves. At load it saves `process.env.BTM_REPLAY_ALLOWED`, sets it to `'true'`, runs `runReplay(heroTarget, eventFromCapsule(sample), replayBlockOf(sample))` once (top-level `await`), then restores the variable. `heroTestCapsule()` returns a fresh `structuredClone` each call, with `signature` set to that outcome's signature and `site` built from the `SIGNATURE_RE` groups (`{ fn, path, line: Number(line) }`), or `null` for `@ unknown`.
2. **`runVariant(target, capsule)`** returns `runReplay(target, eventFromCapsule(capsule), replayBlockOf(capsule), { silence: true })`. **`classify(outcome, recorded)`**: failure with the same signature → `'same-failure'`; failure with another → `'different-failure'`; pass → `'pass'`; unknown-key or unsupported → `'inconclusive'`.
3. **`propertiesOf(value)`**, in this order: `'capital'` if `/\p{Lu}/u` matches; `'edge-space'` if the value starts or ends with a space (`/\s/u`, not U+FEFF); `'nfd'` if `fingerprint(value, 'text').normalization` is `'NFD'` or `'neither'`.
4. **`rowOutcome(row)`**, first match wins: `runs === 0` → `'n/a'`; `failed === runs` → `'fails'`; `passed === runs` → `'passes'`; `differentFailure === runs` → `'fails-differently'`; `inconclusive === runs` → `'inconclusive'`; else `'mixed'`.
5. **`EMAIL_SHAPE_FLIPS`**, in this order, with the exact labels of CONTRACTS 3.7.1: `lower`, `upper`, `first-capital-only`, `domain-capitals-only`, `lower-trailing-space`, `lower-leading-space`, `trim`, `to-nfd`, `to-nfc`. `showWhenNa` is `true` only for `to-nfd`; its `naNote` is `'no accents in this value'`; every other `naNote` is `''`. Transformations: exactly the column of 3.7.1 (`first-capital-only`: lowercase all, then uppercase the first `\p{L}`; `domain-capitals-only`: lowercase all, then uppercase the first letter after the last `@`).
6. **`buildVariants(capsule, field)`** (shape flips only in this task):
   - `v0` below is the string `getAtPath(capsule, field)`.
   - **As reported:** for n = 1 to `NAMES_PER_FLIP`, one `Variant` built from `refake(capsule, n)` (call it `c`), with `flip: 'as-reported'`, `group: 'as-reported'`, `casing: null`, `param: null`, `name: n`, `applicable: true`, `capsule: c`, `properties: propertiesOf(getAtPath(c, field))`. Label: `As reported (<detail>)`, where detail is the text after the first ` · ` of `describeShort(capsule.fingerprints[field])` (`email: 24 chars · 3 capitals` → `3 capitals`). With no fingerprint at `field`, the label is `As reported`; Saturday bugs use it. **Internal choice (Sachin's; not in CONTRACTS)**: the `As reported` label. An internal choice only adds a name, a label or a sentence inside your own package; no type in CONTRACTS section 3 changes.
   - **Each shape flip** in order: if `flip.apply(v0) === v0` it is n/a: when `showWhenNa`, add one `Variant` with `applicable: false`, `name: 0`, `capsule` unchanged, `properties: []`; else add nothing. Otherwise, for n = 1 to 8, start from `refake(capsule, n)` (call it `c`) and apply the flip to `getAtPath(c, field)` (call the result `w`). The variant capsule is `c` with `w` written at `field` (`setAtPath`) and also set as the `value` of the stand-in copy whose `path === field`; `properties: propertiesOf(w)`.
   - Worked count for the hero: 8 (as reported) + 6 applicable flips × 8 + 1 n/a (`to-nfd`) = **57** variants. `trim` and `to-nfc` are n/a and hidden.
   - `field === ''` (no analysable input): only the 8 as-reported variants, label `As reported`, `properties: []`. No flip runs (Saturday tasks add their own groups for this case).

**Tests** (`T` is `heroTarget` and `C` is `heroTestCapsule()`, both imported from `./fixtures/hero-handler.ts`; `F` is the string `'request.body.email'`, a constant in the test file, since the fixture does not export it. Declare each only in the files that use it: `T` and `C` in `runner.test.ts`, `C` and `F` in `variants.test.ts`; tsc's `noUnusedLocals` fails on an unused one. Import the code under test from `../src/index.ts`, and other packages by their root only, R11). `runner.test.ts` and `variants.test.ts` each set `BTM_REPLAY_ALLOWED` around their tests: a `before` hook saves the old value of `process.env.BTM_REPLAY_ALLOWED` and sets it to `'true'`; an `after` hook puts the old value back, or deletes the variable when the old value was `undefined`. The fixture sets it only while it loads.

`packages/causes/test/properties.test.ts`: PP1 to PP5 and RO1 to RO6 exactly as in CONTRACTS 10.4. PP4's input is an `e` followed by U+0301 (COMBINING ACUTE ACCENT). Write it in the test file as `'Jose\u{0301}@example.com'`, with the escape `\u{0301}` typed as plain ASCII characters, so no editor composes it into `é`.

`packages/causes/test/flips.test.ts`: X1 to X7 exactly as in CONTRACTS 4.5.

`packages/causes/test/runner.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| OC1 | `classify({ kind: 'failure', signature: 'NO_SUCH_ID @ unknown', statusCode: 404, response: R, assumptions: [], ms: 1 }, 'NO_SUCH_ID @ unknown')` (`R` is `{ statusCode: 404, body: '{}' }`) | `'same-failure'` |
| OC2 | the same outcome with signature `'BAD_EMAIL @ unknown'` | `'different-failure'` |
| OC3 | `{ kind: 'pass', statusCode: 200, response: R, assumptions: [], ms: 1 }` | `'pass'` |
| OC4 | `{ kind: 'unknown-key', table: 'AppTable', key: 'ACCT#…', ms: 1 }` | `'inconclusive'` |
| OC5 | `{ kind: 'unsupported', op: 'Query', ms: 1 }` | `'inconclusive'` |
| OC6 | `runVariant(T, C)` | `kind: 'failure'`, `signature === C.signature`, `statusCode: 404` |

`packages/causes/test/variants.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| BV1 | `buildVariants(C, F).length` | `57` |
| BV2 | distinct `flip` values in order of first appearance | `['as-reported', 'lower', 'upper', 'first-capital-only', 'domain-capitals-only', 'lower-trailing-space', 'lower-leading-space', 'to-nfd']` |
| BV3 | the `to-nfd` variant | `applicable: false`, `name: 0`, `properties: []` |
| BV4 | labels of the 8 `as-reported` variants | all `'As reported (3 capitals)'` |
| BV5 | the `lower` variant with `name: 1` | `getAtPath(v.capsule, F) === getAtPath(refake(C, 1), F).toLowerCase()`; `getAtPath(v.capsule, 'dbTape[0].input.Key.pk') === getAtPath(refake(C, 1), 'dbTape[0].input.Key.pk')` |
| BV6 | `name` values of the `upper` variants | `[1, 2, 3, 4, 5, 6, 7, 8]` |

**Steps:**
- [ ] 1. Branch (you, 14:40). If A-T03c is merged: `git fetch origin`, then `git switch -c a/A-T04a-causes-variants origin/main`. If it is not ("Before you start"): `git switch -c a/A-T04a-causes-variants a/A-T03c-refake`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the four test files from the tables, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `runner.ts`, `properties.ts`, `flips/email-shape.ts` (`EMAIL_SHAPE_FLIPS` holds `[]`), `variants.ts`, and their `index.ts` export lines. Stubs import only the types their signatures use. `runner.test.ts` and `variants.test.ts` import `test/fixtures/hero-handler.ts`, which COMMIT 2 adds, so typecheck may fail on that import only, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T04a: runner, properties, flips and variants tests
Changed:
- packages/causes/test/properties.test.ts: PP1–PP5, RO1–RO6
- packages/causes/test/flips.test.ts: X1–X7
- packages/causes/test/runner.test.ts: OC1–OC6
- packages/causes/test/variants.test.ts: BV1–BV6
- packages/causes/src/runner.ts, properties.ts, flips/email-shape.ts, variants.ts: stubs with the contract signatures
- packages/causes/src/index.ts: export lines for the four files
Checked: npm run typecheck -> only error TS2307 on the hero-handler.ts imports; npm run lint -> only errors on the lines of runner.test.ts and variants.test.ts that use names from hero-handler.ts; npm test -w @btm/causes -> PP, RO and X tests fail with "not implemented" or on the empty list; runner.test.ts and variants.test.ts fail to load (ERR_MODULE_NOT_FOUND: test/fixtures/hero-handler.ts) until COMMIT 2
Please run:
  git add packages/causes/test/properties.test.ts packages/causes/test/flips.test.ts packages/causes/test/runner.test.ts packages/causes/test/variants.test.ts packages/causes/src/runner.ts packages/causes/src/properties.ts packages/causes/src/flips/email-shape.ts packages/causes/src/variants.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T04a pin runner, properties, flips and variants"
  git push -u origin a/A-T04a-causes-variants
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. The AI writes `test/fixtures/hero-handler.ts` (rule 1). **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T04a: hero handler test fixture
Changed:
- packages/causes/test/fixtures/hero-handler.ts: heroApp, heroTarget, heroTestCapsule, throw on line 14
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> runner and variants tests load and fail with "not implemented"; line 14 is the throw (checked by reading)
Please run:
  git add packages/causes/test/fixtures/hero-handler.ts
  git status
  git commit -m "test(causes): A-T04a add the test-only hero handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: `runner.ts`, `properties.ts` (rules 2 to 4: 3 small rules; matches the CONTRACTS 10.4 slice; not a conflict with R25). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T04a: runner and row properties
Changed:
- packages/causes/src/runner.ts: runVariant, classify
- packages/causes/src/properties.ts: propertiesOf, rowOutcome
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> OC1–OC6, PP1–PP5, RO1–RO6 pass
Please run:
  git add packages/causes/src/runner.ts packages/causes/src/properties.ts
  git status
  git commit -m "feat(causes): A-T04a run variants and classify outcomes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: `flips/email-shape.ts` and `variants.ts` (rules 5, 6). B-T01b must be merged first ("Before you start"); `refake` is on this branch already (stacked) or in `origin/main`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T04a: shape flips and variants
Changed:
- packages/causes/src/flips/email-shape.ts: EMAIL_SHAPE_FLIPS in catalogue order
- packages/causes/src/variants.ts: buildVariants for as-reported and shape flips
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> X1–X7, BV1–BV6 pass, ℹ fail 0
Please run:
  git add packages/causes/src/flips/email-shape.ts packages/causes/src/variants.ts
  git status
  git commit -m "feat(causes): A-T04a shape flips times 8 stand-in names"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T04a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T04a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check` yourself, then open the PR "A-T04a causes-variants" from the template with the real output, by 15:45. If you stacked on `a/A-T03c-refake`, A-T03c must merge first (due 15:00): then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 16:35 at the latest, so A-T04b's PR (16:55) can open after it.

**Done when:**
- `npm test -w @btm/causes` prints `ℹ fail 0` (OC 6, PP 5, RO 6, X 7, BV 6, plus WS1 and WS2 of Y-T01a).
- `npm run typecheck -w @btm/causes` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "@darwaza/\|darwaza-btm\|darwaza-api\|Date.now\|Math.random" packages/causes/src` prints nothing (exit code 1 with no output means no match: that is the pass).

**Do NOT:**
- import `@darwaza/api`, `@darwaza/web` or `@btm/darwaza-btm` in `packages/causes`, or import the fixture from `src/`;
- move the fixture's `throw` off line 14;
- type PP4's accent as a raw character (use the `\u{0301}` escape);
- edit any `package.json` (global rule "No package.json edits").

**If stuck (after 2 failed attempts):**
- The fixture fails with `ENOENT` on `hero.sample.json`: the path must climb four folders (`/../../../../`).
- OC6 throws `hero-handler runs only inside a replay`: `runVariant` must go through `runReplay`, which sets the active table.
- BV1 is not 57: print `[flip, name, applicable]` for every variant and compare with rule 6.
- PP4 gives `['capital']` without `'nfd'`: the input was composed to `é`; write the escape again.
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T04a (causes-variants). Card: docs/PLAN-A-engine.md, section "A-T04a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1, 3.5, 3.6, 3.7, 3.7.1, 3.10, 3.12, 4.1 (errors.ts, http.ts, fingerprint.ts and describe.ts), 4.3, 4.4 (refake, getAtPath, setAtPath), 4.5 (variants.ts, flips, runner.ts, properties.ts), 8.1, 9.1 and the A-T04a part of 10.4 (PP1 to PP5, RO1 to RO6). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/replay/src/index.ts (runReplay, eventFromCapsule, replayBlockOf, activeFakeTable, refake, getAtPath, setAtPath) and on packages/causes/src/index.ts if it exists.
Touch only the files in the card's "Files" list (AGENTS R1). Never import @darwaza/api, @darwaza/web or @btm/darwaza-btm here.
Write the tests from the card's tables first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
PP4 is written 'Jose\u{0301}@example.com' with the \u{0301} escape in plain ASCII, never a raw accent.
Stop at CHECKPOINT 1 and wait for "committed" (R3, R27). Then the fixture, then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T04b: Control runs, verdicts and rows (Thu 15:45–16:55 · ~70 min · PR title "A-T04b causes-analyze")

**Why:** the engine re-runs the capsule 3 times as a control, decides the verdict, then runs every variant of A-T04a and counts what happened, one row per flip.

**Before you start:**
- A-T04a opens its PR at 15:45 and is due merged by 16:35. If it is already merged, branch from `origin/main`. If not, **Stack on `a/A-T04a-causes-variants`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`. Once A-T04a merges, run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, push, then open this PR (step 6). Never rebase. If A-T04a is not merged at 16:35, ask Yuvraj or Samarth in the chat to approve it and Yuvraj to merge it now.
- **Due merged by 17:40**: A-T05's last slice needs `analyze`. Open the PR by 16:55.

**Files (touch only these):**
- `packages/causes/src/analyze.ts`
- `packages/causes/src/index.ts` (the export lines of `analyze.ts` only)
- `packages/causes/test/causes.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.7 (`CauseReport`, `CauseRow`, `Verdict`), 3.12 (`NAMES_PER_FLIP`, `CONTROL_RUNS`, `ENGINE_BUDGET_MS`, `VERDICT_TEXT`), `jsonResult` from `@btm/shared`; `runVariant`, `classify`, `buildVariants`, `rowOutcome`, `EMAIL_SHAPE_FLIPS` and the 9.1 fixture (A-T04a).
- Produces (CONTRACTS 4.5): `AnalyzeOptions` with all four fields (`analyzerSha`, `nowIso`, `budgetMs?`, `zone?`; `zone` stays unused until A-T19), `analyze`, `pickField`.
- Packages: `@btm/shared`, `@btm/replay` (0.0.0). Add no other dependency.

**Behaviour** (the numbers continue from A-T04a, so other cards can say "A-T04b rule 8.6"):
7. **`pickField(capsule)`**: the `path` of the `input` copy of the first `email` stand-in; else `''`. (A-T16b adds the number-like step.)
8. **`analyze(capsule, target, options)`**:
   1. The field is `pickField(capsule)`. Take the start time from `performance.now()`. The budget is `options.budgetMs`, or `ENGINE_BUDGET_MS` when that is undefined.
   2. **Control:** `runVariant(target, capsule)` `CONTROL_RUNS` times, one after another. The report's `control` is `{ runs: 3, sameFailure: <count of 'same-failure'>, signature: capsule.signature }`.
   3. **Verdict**, first match wins: V1 3 of 3 `same-failure` → `reproduced`; V2 `capsule.gitSha !== options.analyzerSha` → `code-changed`; V3 any control outcome `unsupported` → `unsupported-db-op`; V4 any `unknown-key` → `inconclusive-unknown-key`; V5 the three outcomes differ in `kind`, `signature` or `statusCode` → `flaky`; V6 otherwise → `needs-real-value`.
   4. V2 to V5: `rows: []`, `rules: []`, `headline: []`, `sentence: ''`, `notTested: []`, `totalReplays: 3`; `linkDiff` and `probeLine` are `null` in this task (A-T05 computes them).
   5. V1 and V6: run every applicable variant in order. Before starting each run, if `performance.now() - start > budget`, stop; each row with no executed run goes to `notTested` as `<label>: not run (time budget)` and is left out of `rows`. A run whose promise rejects counts as `inconclusive`.
   6. **Rows** (CONTRACTS 4.5 step 6): one `CauseRow` per (`flip`, `casing`, `param`) in order of first appearance. Two variants belong to the same row only when all three are equal (`null` equals `null`). The hero has `param: null` everywhere, so its rows are the same as with (`flip`, `casing`); A-T19 and A-T20 need `param`. `runs` is the number of executed runs; `failed`, `passed`, `differentFailure` and `inconclusive` are the counts of `same-failure`, `pass`, `different-failure` and `inconclusive`; `outcome` is `rowOutcome(row)`; `properties` are the first variant's; `label`, `group`, `casing` and `param` come from the variant. `note`: for an n/a row, the `naNote` of the `EMAIL_SHAPE_FLIPS` entry whose `id` equals the row's `flip` (import `EMAIL_SHAPE_FLIPS` from `./flips/email-shape.ts`; `Variant` has no `naNote`); else `''` (A-T05 fills notes).
   7. **Report**, keys in the `CauseReport` order of CONTRACTS 3.7: `v: 1`, `traceId` and `spanId` from the capsule, `field`, `verdict`, `verdictText: VERDICT_TEXT[verdict]`, `createdAt`, `sha: { capsule: capsule.gitSha, analyzer: options.analyzerSha, same: capsule.gitSha === options.analyzerSha }`, `control`, `namesPerFlip: NAMES_PER_FLIP`, `totalReplays: 3 + <executed variant runs>`, `rows`, `rules: []`, `headline: []`, `sentence: ''`, `linkDiff: null`, `probeLine: null`, `notTested` (the budget lines of step 5, else `[]`), `clock: null`, `honest: null`, `wording: null`, and `ms`: the milliseconds since the start time, rounded to a whole number. `createdAt` is `options.nowIso()`, called once, after the last replay.

**Tests** (`T` is `heroTarget` and `C` is `heroTestCapsule()`, imported with `HERO_OPTIONS` from `./fixtures/hero-handler.ts`; `causes.test.ts` declares no `F`: AN1 compares with the literal `'request.body.email'`; import the code under test from `../src/index.ts`, and other packages by their root only, R11). `causes.test.ts` replays, so it sets `BTM_REPLAY_ALLOWED` around its tests: a `before` hook saves the old value of `process.env.BTM_REPLAY_ALLOWED` and sets it to `'true'`; an `after` hook puts the old value back, or deletes the variable when the old value was `undefined`.

`packages/causes/test/causes.test.ts`: CE1, CE9, CE10 exactly as in CONTRACTS 4.5, with `options` set to `{ analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 }`. The large budget keeps a slow CI runner from cutting runs (the default `ENGINE_BUDGET_MS` is 3000 ms); every later causes card uses the same `options`. For CE9 and CE10 the target is `{ app: () => Promise.resolve(jsonResult(200, { ok: true })), btmOptions: HERO_OPTIONS }` (global rule "Fakes in tests"); CE9 uses `C` with `gitSha` set to 40 `a` characters. Plus:

| Test | Input | Exact expected output |
|---|---|---|
| AN1 | `pickField(C)` | `'request.body.email'` |
| AN2 | `pickField({ ...C, standIns: [] })` | `''` |
| AN3 | `analyze(C, T, options)` | `rows.length === 8`, `totalReplays === 59`, `createdAt === '2026-12-17T14:31:05.000Z'`, `rows[7]` has `flip: 'to-nfd'`, `outcome: 'n/a'`, `note: 'no accents in this value'` |

**Steps:**
- [ ] 1. Branch (you, 15:45). If A-T04a is merged: `git fetch origin`, then `git switch -c a/A-T04b-causes-analyze origin/main`. If it is not ("Before you start"): `git switch -c a/A-T04b-causes-analyze a/A-T04a-causes-variants`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes `causes.test.ts` from the table, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `analyze.ts` with `AnalyzeOptions` and stubs of `analyze` (not `async`; it just throws) and `pickField`, and its `index.ts` export lines. Stubs import only the types their signatures use. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T04b: control, verdict and row tests
Changed:
- packages/causes/test/causes.test.ts: CE1, CE9, CE10, AN1–AN3
- packages/causes/src/analyze.ts: AnalyzeOptions, stubs of analyze and pickField
- packages/causes/src/index.ts: export lines for analyze.ts
Checked: npm test -w @btm/causes -> CE and AN tests fail with "not implemented"; A-T04a's tests pass
Please run:
  git add packages/causes/test/causes.test.ts packages/causes/src/analyze.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T04b pin control runs, verdicts and rows"
  git push -u origin a/A-T04b-causes-analyze
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `pickField`, the control runs and the verdict (rules 7, 8.1 to 8.4: short rules; matches the CONTRACTS 10.4 slice; not a conflict with R25). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T04b: control runs and verdict
Changed:
- packages/causes/src/analyze.ts: pickField, 3 control runs, verdicts V1 to V6
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> CE1, CE9, CE10, AN1, AN2 pass
Please run:
  git add packages/causes/src/analyze.ts
  git status
  git commit -m "feat(causes): A-T04b control runs and verdicts"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: run the variants, budget, row aggregation, report fields (rules 8.5 to 8.7: 3 small rules; matches the CONTRACTS 10.4 slice; not a conflict with R25). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T04b: variant runs and row aggregation
Changed:
- packages/causes/src/analyze.ts: runs variants within the budget, builds CauseRows keyed by flip, casing and param, and the report
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> AN3 passes, ℹ fail 0
Please run:
  git add packages/causes/src/analyze.ts
  git status
  git commit -m "feat(causes): A-T04b aggregate one row per flip, casing and param"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T04b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T04b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check` yourself, then open the PR "A-T04b causes-analyze" from the template with the real output, by 16:55. If you stacked on `a/A-T04a-causes-variants`, A-T04a must merge first (due 16:35): then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`, and open the PR against `main`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 17:40.

**Done when:**
- `npm test -w @btm/causes` prints `ℹ fail 0` (OC 6, PP 5, RO 6, X 7, BV 6, CE 3, AN 3, plus WS1 and WS2).
- `npm run typecheck -w @btm/causes` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "@darwaza/\|darwaza-btm\|darwaza-api\|Date.now\|Math.random" packages/causes/src` prints nothing (exit code 1 with no output means no match: that is the pass).

**Do NOT:**
- import `@darwaza/api`, `@darwaza/web` or `@btm/darwaza-btm` in `packages/causes`, or call Bedrock from `analyze`;
- compare error messages (signatures only);
- run variants in parallel (`Promise.all`): runs share `Date`, `TZ` and the console, so they must be sequential;
- call `options.nowIso()` before the last replay;
- use `options.zone` (A-T19 does), or change A-T04a's files.

**If stuck (after 2 failed attempts):**
- CE1 is not `reproduced`: run `runVariant(T, C)` once and print `outcome.signature` next to `C.signature`; they must be identical strings.
- AN3 has fewer than 8 rows or `totalReplays` below 59: print `notTested`; if it lists `not run (time budget)`, the test is missing `budgetMs: 60_000`.
- A count is off: CONTRACTS 4.5 "If stuck" (print each row's `failed/runs`, compare with 8.3 row by row).
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T04b (causes-analyze). Card: docs/PLAN-A-engine.md, section "A-T04b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.5, 3.6, 3.7, 3.10, 3.12, 4.1 (http.ts), 4.5 (analyze.ts, the flips and the causes.test.ts table CE1 to CE10), 8.3, 9.1 and the A-T04b part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/runner.ts, properties.ts, flips/email-shape.ts, variants.ts, src/index.ts and test/fixtures/hero-handler.ts (A-T04a).
Touch only the files in the card's "Files" list (AGENTS R1). Never import @darwaza/api, @darwaza/web or @btm/darwaza-btm here.
Write the tests from the card's table first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Runs are sequential, never Promise.all.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T05: Rules, headline, link diff and probe line (Thu 16:55–18:25 · ~90 min · PR title "A-T05 causes-rules")

**Why:** the counts become the sentences the ticket page shows; the template sentence is the source of truth that Bedrock may only reword.

**Before you start:**
- A-T04a merged (due 16:35). A-T04b opens its PR at 16:55 and is due merged by 17:40. If A-T04b is already merged, branch from `origin/main`. If not, **Stack on `a/A-T04b-causes-analyze`** (step 1; global rule "Stacked parts", AGENTS R23), so `analyze.ts` and `causes.test.ts` are on your branch from the start. This PR still targets `main`. Once A-T04b merges, run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, push, then open this PR (step 8). Never rebase. If A-T04b is not merged at 17:40, ask Samarth in the chat to approve it and ask Yuvraj to merge it now (only Yuvraj can merge into `main`).
- **Due merged by 18:25**: A-T07 and Samarth's B-T09a use the sentences. Open the PR by 18:05.

**Files (touch only these):**
- `packages/causes/src/rules.ts`, `sentences.ts`, `analyze.ts`
- `packages/causes/src/index.ts` (the export lines of `rules.ts` and `sentences.ts` only)
- `packages/causes/test/rules.test.ts`, `sentences.test.ts`, `causes.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.5 (`Capsule`), 3.7 (`PropertyRule`, `CauseRow`, `CauseReport`), 3.7.2 (all templates), 3.12 (`NAMES_PER_FLIP`) from `@btm/shared`; `splitPrefix`, `getAtPath` from `@btm/replay`; `analyze.ts` and `causes.test.ts` (A-T04b).
- Produces (CONTRACTS 4.5): `computeRules`, `rowNote`, `headline`, `linkDiff`, `probeLine`, `notTested` (`honestCard` comes in A-T15).
- Packages: as A-T04a. Add no other dependency.

**Behaviour:**
1. **Property list for `computeRules`:** `capital`, `edge-space`, `nfd`, `length`, `domain`, `plus-tag`, `digits`, then any other property found in `rows`, in order of first appearance (Saturday). One `PropertyRule` per property, labels from the 3.7.2 table (`capitals`, `edge spaces`, `accent form`, `length`, `domain`, `+tag`, `digits`). Keep labels and phrases in one module-level map `PROPERTY_PHRASES` in `sentences.ts` (`{ label, present, adjective, withPhrase }` per property) so Saturday tasks add one entry each. **Internal choice (Sachin's; not in CONTRACTS)**: `PROPERTY_PHRASES`, exported from `sentences.ts` so `rules.ts` can read the labels, and not re-exported from `src/index.ts`. An internal choice only adds a name, a label or a sentence inside your own package; no type in CONTRACTS section 3 changes. A property with no entry uses its id as the label and has no phrases.
2. **Counts:** per row only `failed + passed` count as runs. `presentRuns`/`presentFails` sum over rows whose `properties` include the property; `absentRuns`/`absentPasses` over all other rows. An n/a row adds 0.
3. **Kinds.** "Always fails when present" (AFWP) = `presentRuns >= 2 && presentFails === presentRuns`.
   - Shape-type properties (`capital`, `edge-space`, `nfd`): AFWP and present in the `as-reported` row → `primary`; AFWP and absent there → `also-fails`; `presentRuns === 0` → `not-tested`; else `mixed`.
   - Every other property (Saturday ones such as `group-separator`) follows the shape-type rule.
   - Identity-type properties (`length`, `domain`, `plus-tag`, `digits`): no executed row with `group: 'identity'` has it → `not-tested`; each identity row with it has the same `outcome` as its baseline row (casing `recorded` → the `as-reported` row; casing `lower` → the `lower` row) → `no-effect`; else `mixed`.
4. **`rowNote(row, rules, rows)`**, first match wins: n/a row → its own `note`, unchanged (A-T04b already set it from the flip's `naNote`: `no accents in this value` for `to-nfd`); a `shape` row with outcome `passes` while the `as-reported` row's outcome is `fails` → `fixes it`; outcome `fails` with an `also-fails` property and no `primary` property → `also breaks it`; an `identity` row with a property whose kind is `no-effect` → `no effect`; else `''`.
5. **`headline(rules, rows, fieldWord, names)`** (CONTRACTS 3.7.2 rule 4; `×` is U+00D7):
   - "Headline properties" = the AFWP properties whose kind is `primary` or `also-fails`, in rule order. (For the hero these are exactly the AFWP ones; Saturday's A-T20 needs the difference.)
   - First headline property: `Every replay with <present phrase> failed (<k> kinds of change × <names> names = <f>/<f>).` where k is the number of rows that have the property and `failed + passed > 0`, and f is `presentFails`. (Rows whose runs all failed differently do not count, as in CONTRACTS 3.7.2 "over runs whose outcome is same-failure or pass only".)
   - Each further headline property: `Every replay with <present phrase> failed (<f>/<f>).`
   - p is the sum of `failed + passed` over executed rows that have none of the headline properties. If p > 0 and all p passed: `Every <adjectives> replay <with-phrases> passed (<p>/<p>).` Adjectives (joined by a space) and with-phrases (joined by ` and `) come from the headline properties; leave out an empty part and its space.
   - `no-effect` labels: `<Labels> made no difference.` joined as `A`, `A and B`, `A, B and C`; first letter uppercased.
   - No headline property at all: the first sentence is `No single change we tried explains every failure.`
   - Phrases: `capital` present `a capital letter in the <fieldWord>`, adjective `all-lowercase`; `edge-space` present `a space at either end`, with-phrase `with no edge spaces`; `nfd` present `decomposed accents (NFD)`, with-phrase `with composed accents`.
6. **`linkDiff(capsule, field)`**: take the stand-in whose copy has `path === field`. Call `stored` its first copy with role `stored`, and `input` its copy at `field`. Either missing, or `splitPrefix(stored.value).rest === splitPrefix(input.value).rest` → `null`. Else `<storedBy> stored the <fieldWord> <casing of stored rest>; <capsule.labels.route> looked it up <casing of input rest>.`, where `<storedBy>` is `capsule.labels.storedBy[stored.shape.prefix]`, or `the database` when that is undefined. Casing words: no `\p{Lu}` → `in lowercase`; at least one `\p{Lu}` and no `\p{Ll}` → `in uppercase`; else `with 1 capital` / `with N capitals` (N is the count of `\p{Lu}`).
7. **`probeLine(capsule)`**: no probes → `null`. Else `At crash time we checked <1 + p> spellings: as typed (<s0>), <label 1> (<s1>)[, <label 2> (<s2>) ...].` `s0` is `found` when `dbTape[probes[0].ofCall].outcome.kind === 'found'`, else `not found`; each probe's status from its `found`. Labels: `lower` → `lowercase`, `trim` → `trimmed`, `nfc` → `NFC`, `canonical` → `lowercase and trimmed`.
8. **`notTested(rows, notRun)`**: each shown n/a row as `<label>: <note>`, then each `notRun` line in order, then always `Combinations of two changes, except lowercase plus a space at one end.` Internal choice (Sachin's; not in CONTRACTS): the place of the `notRun` lines, which CONTRACTS 3.7.2 rule 8 does not give.
9. **Wire into `analyze`**: after the rows, the report's `rules` come from `computeRules(rows)`; each row's `note` comes from `rowNote(row, rules, rows)`; `headline` comes from `headline(rules, rows, <last segment of field>, NAMES_PER_FLIP)`; `sentence` is the headline strings joined with one space; `linkDiff`, `probeLine` and `notTested` come from `linkDiff(capsule, field)`, `probeLine(capsule)` and `notTested(rows, notRun)`, where `notRun` is the list of `not run (time budget)` lines that `analyze` already collects. For V2 to V5, compute `linkDiff` and `probeLine` too (CONTRACTS 4.5 step 4).

**Tests** (`H` is `fixtures/reports/hero.sample.json` and `S` is `fixtures/capsules/hero.sample.json`; the test files sit in `packages/causes/test/`, three folders below the repo root). Define `readH()` in each test file that uses `H` (`rules.test.ts`, `sentences.test.ts`, `causes.test.ts`) and `readS()` only in `sentences.test.ts` (tsc's `noUnusedLocals` fails on an unused helper); each reads its file with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../fixtures/reports/hero.sample.json'` or `'/../../../fixtures/capsules/hero.sample.json'`) and gives the parsed value a type assertion to `CauseReport` (`H`) or `Capsule` (`S`), with type-only imports from `@btm/shared` (CONTRACTS 2.4). Call them inside each test that needs `H` or `S`, never at module top level. Import the code under test from `../src/index.ts`, and other packages by their root only (R11).

`packages/causes/test/rules.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| RU1 | `computeRules(H.rows)` | deep-equals `H.rules` |
| RU2 | `H.rows.map(r => rowNote(r, H.rules, H.rows))` | deep-equals `H.rows.map(r => r.note)` |
| RU3 | `headline(H.rules, H.rows, 'email', 8)` | deep-equals `H.headline` (4 strings) |
| RU4 | `rows` holds one row `{ flip: 'as-reported', label: 'As reported (3 capitals)', group: 'as-reported', casing: null, param: null, runs: 8, failed: 4, passed: 4, differentFailure: 0, inconclusive: 0, outcome: 'mixed', note: '', properties: ['capital'] }`; `headline(computeRules(rows), rows, 'email', 8)` | `['No single change we tried explains every failure.']` |

`packages/causes/test/sentences.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| SE1 | `linkDiff(S, 'request.body.email')` | `'sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.'` |
| SE2 | `probeLine(S)` | `'At crash time we checked 2 spellings: as typed (not found), lowercase (found).'` |
| SE3 | `notTested(H.rows, [])` | deep-equals `H.notTested` |
| SE4 | `notTested(H.rows, ['ALL UPPERCASE: not run (time budget)'])` | `['Decomposed accents (NFD): no accents in this value', 'ALL UPPERCASE: not run (time budget)', 'Combinations of two changes, except lowercase plus a space at one end.']` |
| SE5 | `S` whose input copy value is `'ashok.bhadra@example.com'` | `linkDiff(...) === null` |
| SE6 | `S` with `probes: []` | `probeLine(...) === null` |

`packages/causes/test/causes.test.ts`: add TH1 to TH5 exactly as in CONTRACTS 10.4 (Thursday values, using `heroTarget`, `heroTestCapsule()` and the `options` that `causes.test.ts` already defines, with `budgetMs: 60_000`). A-T08 replaces them with CE2 to CE8.

**Steps:**
- [ ] 1. Branch (you, 16:55). If A-T04b is merged: `git fetch origin`, then `git switch -c a/A-T05-causes-rules origin/main`. If it is not ("Before you start"): `git switch -c a/A-T05-causes-rules a/A-T04b-causes-analyze`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the tests from the tables, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `rules.ts` (`computeRules`), `sentences.ts` (`rowNote`, `headline`, `linkDiff`, `probeLine`, `notTested`; `PROPERTY_PHRASES` comes in slice 1, with the code that reads it), and their `index.ts` export lines. Stubs import only the types their signatures use. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T05: rules and sentence tests
Changed:
- packages/causes/test/rules.test.ts: RU1–RU4 against the 8.3 sample report
- packages/causes/test/sentences.test.ts: SE1–SE6
- packages/causes/test/causes.test.ts: TH1–TH5 Thursday values
- packages/causes/src/rules.ts, sentences.ts: stubs with the contract signatures
- packages/causes/src/index.ts: export lines for the two files
Checked: npm test -w @btm/causes -> RU, SE, TH1–TH3 and TH5 fail with "not implemented" or on empty values; TH4 already passes (A-T04b counts the 59 replays); earlier tests pass
Please run:
  git add packages/causes/test/rules.test.ts packages/causes/test/sentences.test.ts packages/causes/test/causes.test.ts packages/causes/src/rules.ts packages/causes/src/sentences.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T05 pin rules, headline and sentences"
  git push -u origin a/A-T05-causes-rules
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `rules.ts` (rules 1 to 3) and the `PROPERTY_PHRASES` entries in `sentences.ts` (labels and phrases only; 3 small rules; matches the CONTRACTS 10.4 slice; not a conflict with R25). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T05: property rules
Changed:
- packages/causes/src/rules.ts: computeRules with shape and identity kinds
- packages/causes/src/sentences.ts: PROPERTY_PHRASES entries for the 7 properties
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> RU1 passes; TH1–TH3 and TH5 still fail until slice 4 wires `analyze.ts` (CONTRACTS 10.4 names the TH test each function feeds, not when it passes)
Please run:
  git add packages/causes/src/rules.ts packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T05 property rules from counted runs"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `rowNote` and `headline` in `sentences.ts` (rules 4, 5). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T05: row notes and headline
Changed:
- packages/causes/src/sentences.ts: rowNote, headline with the 3.7.2 phrases
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> RU2, RU3, RU4 pass; TH1–TH3 and TH5 still fail until slice 4 wires `analyze.ts` (CONTRACTS 10.4 names the TH test each function feeds, not when it passes)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T05 row notes and template headline"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 3: `linkDiff`, `probeLine`, `notTested` (rules 6 to 8: 3 small rules; matches the CONTRACTS 10.4 slice; not a conflict with R25). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T05: link diff, probe line, not tested
Changed:
- packages/causes/src/sentences.ts: linkDiff, probeLine, notTested
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SE1–SE6 pass; TH1–TH3 and TH5 still fail until slice 4 wires `analyze.ts` (CONTRACTS 10.4 names the TH test each function feeds, not when it passes)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T05 link diff, probe line and not-tested list"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 4: wire into `analyze.ts` (rule 9). `analyze.ts` is on this branch already (stacked on A-T04b, or from `origin/main`). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T05: analyze fills rules and sentences
Changed:
- packages/causes/src/analyze.ts: rules, notes, headline, sentence, linkDiff, probeLine, notTested
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0 (TH1–TH5 pass)
Please run:
  git add packages/causes/src/analyze.ts
  git status
  git commit -m "feat(causes): A-T05 report carries rules and the template sentence"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 6 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T05: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T05 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. You run `npm run check` yourself, then open the PR "A-T05 causes-rules" from the template with the real output, by 18:05. If you stacked on `a/A-T04b-causes-analyze`, A-T04b must merge first (due 17:40): then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 18:25 (only Yuvraj can merge into `main`).

**Done when:**
- `npm test -w @btm/causes` prints `ℹ fail 0`, including RU1 (the 8.3 rules, 64/64, 16/16, 40/40) and TH2 (the three Thursday headline strings with 32/32, 16/16 and 8/8).
- `npm run typecheck -w @btm/causes` exits 0, and `npm run check` exits 0 with no `error TS` line.

**Do NOT:** type a sentence by hand that 3.7.2 builds from parts; use `x` instead of `×`; count `differentFailure` or `inconclusive` runs in rules; edit RU or TH expected values; edit A-T04a's files.

**If stuck (after 2 failed attempts):**
- RU1 differs: print the computed and expected rule side by side for the first differing property, and recount by hand from the 16 rows of 8.3 (RF3 to RF5 give the totals).
- TH2 differs: print `k` and `f` for `capital`; on Thursday k must be 4 (as reported, upper, first capital, domain capital).
- `H` or `S` fails with `ENOENT`: the path must climb three folders (`/../../../`).
- Still stuck: post the R44 summary in the chat and ask Yuvraj; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T05 (causes-rules). Card: docs/PLAN-A-engine.md, section "A-T05". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.5, 3.7, 3.7.1, 3.7.2, 3.12, 4.4 (canonical.ts and paths.ts), 4.5, 8.1, 8.3, 9.1 and the A-T05 part of 10.4 (TH1 to TH5). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/analyze.ts, src/index.ts, test/causes.test.ts and test/fixtures/hero-handler.ts (A-T04a, A-T04b).
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's tables first; copy every sentence character for character (R15, R19).
Add stubs that throw new Error('not implemented') (R25).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T06: AnalyzeFn shell and `npm run causes` (Thu 18:25–19:25 · ~60 min · PR title "A-T06 analyze-shell")

**Why:** anyone can run the whole engine on a capsule file from a laptop, and AnalyzeFn stays a safe 404 until A-T09b wires the real route (written in A-T09a).

**Before you start:**
- A-T04b merged (`analyze`, due 17:40). This card does not use A-T05's code, so it does not stack on `a/A-T05-causes-rules`: branch from an up-to-date `origin/main` (step 1). If A-T04b is not merged at 18:25, ask Samarth in the chat to approve it and ask Yuvraj to merge it now; slices 1 and 2 do not need it, and slice 3 (`local.ts`) does.
- Y-T04a merged (Thu 12:15: `safeHandler`, `writeLogLine`) and Y-T05a merged (Thu 15:15: the BTM wiring package `apps/darwaza-btm` = `@btm/darwaza-btm`, with `src/handler.ts` and `src/btm-options.ts`). Darwaza's own `app` comes from the read-only submodule `darwaza/` (package `@darwaza/api`), which Yuvraj mounted at BOOT; you never edit it.
- You (not the AI) run `npm ls @btm/darwaza-btm -w @btm/analyze`; it must list `@btm/darwaza-btm@0.0.0` (CONTRACTS 2.8). If it does not, post the output in the chat: Yuvraj adds it (the lock file is guard-protected).
- Y-T01a added the root script `causes` (CONTRACTS 2.7); you check it is there (`npm run` with no arguments lists it); if not, stop and tell Yuvraj. This card edits no `package.json`.
- Fallback if Y-T05a is late: do slices 1 and 2 first (they need only the sample report) and `local.ts` last.
- **Due merged by 19:25**: A-T07 runs `npm run causes` from `origin/main`. Open the PR by 19:05.

**Files (touch only these):**
- `services/analyze/src/handler.ts` (replaces Y-T02's placeholder)
- `services/analyze/src/format.ts` (CONTRACTS 4.9: two pure helpers, so the table can be tested without Darwaza)
- `services/analyze/src/local.ts`
- `services/analyze/test/format.test.ts`, `handler.test.ts`

**Interfaces:**
- Consumes: `safeHandler` (`@btm/node`), `AppError`, `VERDICT_TEXT` (`@btm/shared`), `analyze` (`@btm/causes`), `app` and `btmOptions` (`@btm/darwaza-btm`, only in `local.ts`). Never import them from `@darwaza/api`: only loading `@btm/darwaza-btm` attaches BTM's replay middleware to Darwaza's `ddb`.
- Produces (CONTRACTS 4.9): `handler: LambdaHandler`; `formatCausesTable` and `parseCausesArgs` in `format.ts`; the `npm run causes` output of 4.9 `local.ts`.
- Packages: the CONTRACTS 2.8 list of `@btm/analyze` only. Add no other dependency.

**Behaviour:**
1. **`handler.ts`**: the exported `handler` is `safeHandler('AnalyzeFn', inner)`, where `inner` throws `new AppError('NOT_FOUND', 404)` for every event. It imports nothing from Darwaza yet.
2. **`parseCausesArgs(argv)`**: exactly one argument that does not start with `-` → `{ file, json: false }`; exactly two, the first not starting with `-` and the second exactly `--json` → `{ file, json: true }`; anything else → `null`.
3. **`formatCausesTable(report)`**, lines in this order:
   - `Verdict: <verdictText> Control <control.sameFailure>/<control.runs>: <control.signature>`
   - one line per row: `label.padEnd(40)` + `cell.padEnd(5)` + two spaces + `note`, where `cell` is `n/a` when `runs === 0`, else `<failed>/<runs>`. Never trim: a row with an empty note ends in 4 spaces.
   - each `headline` string as its own line;
   - last: `<totalReplays> replays in <ms> ms`.
   - Hero: 1 + 16 + 4 + 1 = 22 lines.
4. **`local.ts`**, in order:
   1. Parse the arguments with `parseCausesArgs(process.argv.slice(2))`. `null` → stderr `causes: usage: npm run causes -- <capsule.json> [--json]`, exit code 2.
   2. Read the file (path relative to the current folder; `npm run` starts in the repo root) and `JSON.parse` it, with a type assertion to `Capsule` (a type-only import from `@btm/shared`, so the lint `no-unsafe-*` rules pass; CONTRACTS 2.4). Any throw → stderr `causes: cannot read <file>`, exit code 2.
   3. Set, inside this process only: `BTM_REPLAY_ALLOWED=true`, `AWS_ENDPOINT_URL_DYNAMODB=http://127.0.0.1:9`, `AWS_REGION=ap-southeast-2`, `AWS_ACCESS_KEY_ID=replay`, `AWS_SECRET_ACCESS_KEY=replay` (CONTRACTS 4.8, 7.4).
   4. Only then load `app` and `btmOptions` with an awaited dynamic `import('@btm/darwaza-btm')`. Never use a static `import` at the top: it would run before step 3, because Darwaza creates its `DynamoDBClient` as soon as `@darwaza/api/db` loads (`darwaza/apps/darwaza-api/src/db.ts` line 5). Never import `app` from `@darwaza/api` instead. Only `@btm/darwaza-btm` attaches BTM's replay middleware to that client; without it every replay call goes to http://127.0.0.1:9 and fails.
   5. Await `analyze(capsule, { app, btmOptions }, { analyzerSha: capsule.gitSha, nowIso: () => new Date().toISOString() })`; call the result `report`.
   6. With `json`: write only `JSON.stringify(report, null, 2)` and a newline. Else write `formatCausesTable(report).join('\n')` and a newline. Exit code 0.
   7. Set `process.exitCode`; never call `process.exit()` (it can cut off the output).
5. **What you will see on Thursday:**
   - Before Y-T08, `fixtures/capsules/hero.json` is Y-T01b's copy of the sample. Its signature names `signin.ts:14`, but the `site.ts` stub gives `@ unknown`, so the first line is `Verdict: Not reproduced with stand-ins. This bug likely needs the real value, which we never stored. Control 0/3: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14`. That is correct for now.
   - After Y-T08 (a real capture made with the stub): `Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ unknown`, then the rows.

**Tests** (`H` is `fixtures/reports/hero.sample.json`; the test files sit in `services/analyze/test/`, three folders below the repo root). In `format.test.ts`, define a helper `readH()` that reads it with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../fixtures/reports/hero.sample.json'`) and gives the parsed value a type assertion to `CauseReport` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call it inside each test that needs `H`, never at module top level. Import the code under test from `../src/format.ts` and `../src/handler.ts`: this package has no `src/index.ts`, so add none. Import other packages by their root only (R11).

`services/analyze/test/format.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| LT1 | `formatCausesTable(H).length` | `22` |
| LT2 | line 0 | `'Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14'` |
| LT3 | line 1 | `'As reported (3 capitals)' + ' '.repeat(16) + '8/8    '` (47 characters) |
| LT4 | line 2 | `'All lowercase' + ' '.repeat(27) + '0/8    fixes it'` |
| LT5 | line 8 | `'Decomposed accents (NFD)' + ' '.repeat(16) + 'n/a    no accents in this value'` |
| LT6 | line 9 | `'Shorter local part, recorded casing' + ' '.repeat(5) + '8/8    no effect'` |
| LT7 | lines 17 and 20 | `H.headline[0]` and `H.headline[3]` |
| LT8 | line 21 | `'123 replays in 412 ms'` |
| LT9 | `{ ...H, verdict: 'code-changed', verdictText: VERDICT_TEXT['code-changed'], control: { runs: 3, sameFailure: 0, signature: 'NO_SUCH_ID @ unknown' }, rows: [], headline: [], totalReplays: 3, ms: 5 }` | `['Verdict: Not analysed: the code changed since this was captured. Control 0/3: NO_SUCH_ID @ unknown', '3 replays in 5 ms']` |
| LA1 | `parseCausesArgs(['fixtures/capsules/hero.json'])` | `{ file: 'fixtures/capsules/hero.json', json: false }` |
| LA2 | `parseCausesArgs(['x.json', '--json'])` | `{ file: 'x.json', json: true }` |
| LA3 | `parseCausesArgs([])` | `null` |
| LA4 | `parseCausesArgs(['x.json', '--yaml'])` | `null` |
| LA5 | `parseCausesArgs(['--json'])` | `null` |

`services/analyze/test/handler.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| HS1 | `handler(E, { awsRequestId: 'test-1', functionName: 'AnalyzeFn' })`, where `E` is `{ version: '2.0', routeKey: 'POST /api/btm/tickets/{id}/analyze', rawPath: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze', rawQueryString: '', headers: {}, pathParameters: { id: '4bf92f3577b34da6a3ce929d0e0e4736' }, isBase64Encoded: false, requestContext: { routeKey: 'POST /api/btm/tickets/{id}/analyze', requestId: 'test-1', timeEpoch: 1797517900000, http: { method: 'POST', path: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze' } } }` | `{ statusCode: 404, headers: { 'content-type': 'application/json; charset=utf-8' }, body: '{"code":"NOT_FOUND","message":"No such route"}' }` |

**Steps:**
- [ ] 1. Branch (you, 18:25): `git fetch origin`, then `git switch -c a/A-T06-analyze-shell origin/main`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the two test files from the tables, and the stub `format.ts` (`formatCausesTable` and `parseCausesArgs` stubs that import only the types their signatures use; global rule "Checkpoint 1 is tests plus stubs"). `handler.ts` already exists (Y-T02's placeholder), and HS1 already passes on the placeholder (the same 404 body); slice 2 must keep it passing through `safeHandler`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T06: causes table and shell tests
Changed:
- services/analyze/test/format.test.ts: LT1–LT9, LA1–LA5
- services/analyze/test/handler.test.ts: HS1
- services/analyze/src/format.ts: stubs with the contract signatures
Checked: npm test -w @btm/analyze -> LT and LA fail with "not implemented"; HS1 passes on the placeholder
Please run:
  git add services/analyze/test/format.test.ts services/analyze/test/handler.test.ts services/analyze/src/format.ts
  git status
  git commit -m "test(analyze): A-T06 pin the causes table and the 404 shell"
  git push -u origin a/A-T06-analyze-shell
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `format.ts` (rules 2, 3). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T06: table formatter
Changed:
- services/analyze/src/format.ts: formatCausesTable, parseCausesArgs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> LT1–LT9, LA1–LA5 pass
Please run:
  git add services/analyze/src/format.ts
  git status
  git commit -m "feat(analyze): A-T06 format the causes table"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `handler.ts` (rule 1). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T06: AnalyzeFn shell
Changed:
- services/analyze/src/handler.ts: safeHandler that answers 404 NOT_FOUND
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> HS1 still passes
Please run:
  git add services/analyze/src/handler.ts
  git status
  git commit -m "feat(analyze): A-T06 AnalyzeFn shell answers 404"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 3: `local.ts` (rule 4). The AI asks you to run `npm run causes -- fixtures/capsules/hero.json`, then `node services/analyze/src/local.ts` and `echo $?` (prints `2`). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T06: npm run causes
Changed:
- services/analyze/src/local.ts: env first, then the Darwaza import, analyze, table or --json
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0; npm run causes -- fixtures/capsules/hero.json -> starts "Verdict: ", ends "<n> replays in <ms> ms" (run by Sachin)
Please run:
  git add services/analyze/src/local.ts
  git status
  git commit -m "feat(analyze): A-T06 npm run causes on a capsule file"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T06: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(analyze): A-T06 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check` yourself, then open the PR "A-T06 analyze-shell" from the template with the real output, by 19:05. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 19:25.

**Done when:**
- `npm test -w @btm/analyze` prints `ℹ fail 0` (LT 9, LA 5, HS 1).
- (You run this, not the AI.) `npm run causes -- fixtures/capsules/hero.json` prints a first line starting `Verdict: `, one line per row, and ends with `<n> replays in <ms> ms` (rule 5 says which verdict to expect).
- (You run this, not the AI.) `node services/analyze/src/local.ts` prints the usage line on stderr, and `echo $?` prints `2`.
- (You run this, not the AI.) `npm run --silent causes -- fixtures/capsules/hero.json --json | head -c 1` prints `{`.
- `npm run check` exits 0.

**Do NOT:** import `@btm/darwaza-btm` statically in `local.ts`, or at all in `handler.ts` in this task; import any `@darwaza/*` package anywhere in `services/analyze`; write any file from `local.ts` (the shell redirect does that in A-T07); read `.env.local`; trim the table lines.

**If stuck (after 2 failed attempts):**
- `local.ts` hangs or prints a connection error. Either Darwaza's DynamoDB client was created before step 3, or the replay middleware is missing. Check that no file in `services/analyze/src` imports `@btm/darwaza-btm` or `@darwaza/api` at the top. Then check that `local.ts` gets `app` from `await import('@btm/darwaza-btm')` and never from `@darwaza/api`.
- Every row shows `0/8` with verdict "Not reproduced": that is rule 5 (stub signature), not a bug.
- Still stuck: post the R44 summary and ask Samarth; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T06 (analyze-shell). Card: docs/PLAN-A-engine.md, section "A-T06". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.7 (the causes script), 2.8 (the @btm/analyze list), 3.1, 3.5, 3.7, 3.12, 4.1 (errors.ts), 4.2 (safe-handler.ts), 4.5 (analyze and AnalyzeOptions), 4.8 (its env lines), 4.9 AnalyzeFn, 7.4 and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on services/analyze/src/handler.ts (Y-T02's placeholder) and the package roots @btm/causes, @btm/node and @btm/shared.
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's tables first, exact values with their trailing spaces (R4, R15).
Run npm test -w @btm/analyze, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. In local.ts, set the env vars before a dynamic import.
Run npm run typecheck, npm run lint and npm test -w @btm/analyze before each later checkpoint, and put each result on the Checked line.
You never run npm ls or npm run causes: ask me to run them and paste the output.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T07: The real hero report fixture (Thu 21:15–21:45 · ~30 min · PR title "A-T07 hero-report")

**Why:** Samarth builds the causes table (B-T09a, B-T09b) from `fixtures/reports/hero.json`, so it must be the engine's real output for the real capsule, not a hand-made file.

**Before you start:**
- A-T05 merged (18:25: `rowNote`, rules and headline), A-T06 merged (19:25: `npm run causes`), A-T08 merged (21:15: identity flips) and Y-T08 merged (`fixtures/capsules/hero.json` is the real export). You branch from `origin/main` after they merge (step 1), so the report is generated once, with 16 rows.
- Y-T08 is Yuvraj's (19:45–21:00). If it is not merged at 21:15, ask him in the chat when it will be, and wait. If it is still not merged at 22:00, skip this task tonight and tell Samarth to keep using `fixtures/reports/hero.sample.json`; run it on Friday once Y-T08 merges.
- If A-T08 slips to Friday morning, run this task right after A-T08 merges on Friday. On Friday Yuvraj is at his day job and merges PRs in the evening or on a break, so A-T08 merges only then.
- **Due merged by 21:45.** Open the PR by 21:25; Samarth reviews it (he consumes the file).

**Files (touch only these):** `fixtures/reports/hero.json` (CONTRACTS 1.4 lets you replace it).

**Interfaces:**
- Consumes: `fixtures/capsules/hero.json` (Y-T08), `npm run causes -- <file> --json` (A-T06).
- Produces: `fixtures/reports/hero.json` = exactly that output, used by B-T09a and B-T09b.

**Behaviour:**
1. The file is the unedited stdout of `npm run --silent causes -- fixtures/capsules/hero.json --json`. `--silent` stops npm from printing its own `> causes` header lines into the file.
2. Never edit the file by hand. If it looks wrong, fix the engine and run the command again.
3. It has 16 rows: as reported, 6 shape flips, the NFD n/a row, and the 8 identity rows of A-T08 (4 flips × 2 casings).

**Checks** (you run them; there are no new test files):

| Check | Command | Exact expected output |
|---|---|---|
| RP1 | `grep -c '"verdict": "reproduced"' fixtures/reports/hero.json` | `1` |
| RP2 | `grep -c '"flip": ' fixtures/reports/hero.json` | `16` |
| RP3 | `grep -i -c "test.user" fixtures/reports/hero.json` | `0` (no typed value in the report) |
| RP4 | `npm run --silent causes -- fixtures/capsules/hero.json`, its first line | `Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ unknown` |
| RP5 | the same command, lines 2 to 17 | the 16 rows of CONTRACTS 8.3 in order, cell and note: `8/8`, `0/8 fixes it`, `8/8`, `8/8`, `8/8`, `8/8 also breaks it`, `8/8 also breaks it`, `n/a no accents in this value`, then for Shorter local part, Other domain, +tag and Digits each `8/8 no effect` (recorded casing) and `0/8 no effect` (lowercase). The as-reported label shows the capture's own detail |
| RP6 | `git status --short` | only ` M fixtures/reports/hero.json` |

**Steps (you; no AI needed):**
- [ ] 1. At 21:15, once A-T08 and Y-T08 are merged: `git fetch origin`, then `git switch -c a/A-T07-hero-report origin/main`. Then `npm ci`.
- [ ] 2. `npm run --silent causes -- fixtures/capsules/hero.json --json > fixtures/reports/hero.json`.
- [ ] 3. Run RP1 to RP6. All must match.
- [ ] 4. **COMMIT 1** (a fixture, so its own commit):
```text
CHECKPOINT 1 of A-T07: real hero report
Changed:
- fixtures/reports/hero.json: npm run causes --json output for the real hero capsule
Checked: RP1–RP6 match the card
Please run:
  git add fixtures/reports/hero.json
  git status
  git commit -m "test(fixtures): A-T07 regenerate the hero report from the real capsule"
  git push -u origin a/A-T07-hero-report
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Open PR "A-T07 hero-report" by 21:25; ask Samarth to review (he consumes it). Yuvraj merges it by 21:45 (only Yuvraj can merge into `main`).
- [ ] 6. **T2 (22:30):** post the output of `npm run causes -- fixtures/capsules/hero.json` in the team chat.

**Done when:** RP1 to RP6 match; the PR is merged; your T2 post shows `Verdict: Reproduced with stand-ins.`

**Do NOT:** hand-edit the JSON; run the command without `--silent`; commit `fixtures/capsules/hero.json` (Yuvraj's file).

**If stuck (after 2 failed attempts):** the verdict is not `reproduced`: compare the output of `grep -o '"signature": "[^"]*"' fixtures/capsules/hero.json` with the signature in the `Control` line. If the capsule's signature names a file and line, it was captured after a `site.ts` change: tell Yuvraj and keep the sample report. If the file has npm header lines at the top, you forgot `--silent`.

**Prompt for your AI:** none. The file is generated by one command and never edited by hand.

### A-T08: Identity flips (Thu 19:45–21:15 · ~90 min · PR title "A-T08 identity-flips")

**Why:** identity flips show that length, domain, +tag and digits make no difference, which turns "capitals fail" into the full 64/64, 16/16, 40/40 story with 123 replays.

**Before you start:**
- A-T05 merged (due 18:25). If it is merged, branch from an up-to-date `origin/main` (step 1). If it is not merged at 19:45, ask Samarth in the chat to approve it and ask Yuvraj to merge it now, and do not wait: **Stack on `a/A-T05-causes-rules`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`; open it only after A-T05 merges and you have merged `origin/main` in (step 6).
- A-T03c merged (`refake`, `rebuildCopies`; FK7 passes).
- **Due merged by 21:15**: A-T07 generates the hero report after this merges. Open the PR by 20:55.
- May slip to Friday: if it is not merged at 22:00, stop and sleep; finish it Fri 08:00–08:45 and open its PR. On Friday Yuvraj is at his day job and merges PRs in the evening or on a break, so this PR waits for him. A-T09a does not depend on it.

**Files (touch only these):**
- `packages/causes/src/flips/email-identity.ts`, `variants.ts`
- `packages/causes/src/index.ts` (the export lines of `email-identity.ts` only)
- `packages/causes/test/flips.test.ts`, `variants.test.ts`, `causes.test.ts`

**Interfaces:**
- Consumes: `refake`, `rebuildCopies`, `getAtPath`, `setAtPath` (`@btm/replay`); `propertiesOf` (A-T04a).
- Produces (CONTRACTS 4.5): `IdentityFlip`, `EMAIL_IDENTITY_FLIPS`; identity rows in `buildVariants`.

**Behaviour:**
1. **`EMAIL_IDENTITY_FLIPS`**, in this order, with `label` (the base) and `property`: `shorter-local` (`Shorter local part`, `length`), `other-domain` (`Other domain`, `domain`), `plus-tag` (`+tag`, `plus-tag`), `digits` (`Digits`, `digits`).
2. **`apply(canonicalEmail)`**: split at the last `@` into `local` and `domain`, change one part, return `<local>@<domain>`, or `null` for n/a.
   - `shorter-local`: segments of `local` are split by `.`, `_`, `+`, `-` and space. With 2 or more segments, remove the last segment and the separator before it (`ashok.bhadra` → `ashok`; `a.b.c` → `a.b`). With 1 segment, drop the last 2 code points but keep at least 1 (`ashok` → `ash`; `ab` → `a`). If the result equals `local` (`a`), return `null`.
   - `other-domain`: `domain` becomes `mail.test`, or `post.test` when it already is `mail.test`.
   - `plus-tag`: `null` when `local` contains `+`; else `local + '+news'`.
   - `digits`: `local + '42'`.
3. **Identity rows in `buildVariants`**, after the shape flips:
   - Call `s0` the stand-in that has a copy with `path === field`. Applicability is decided on `s0.canonical` (name 0): `apply` returns `null` → n/a, add nothing (identity flips are never shown when n/a).
   - Else, for `casing` in `['recorded', 'lower']`, then for n = 1 to 8: start from `refake(capsule, n)` (call it `c`); take the stand-in of `c` with `id === s0.id` (call it `s`); apply the flip to `s.canonical` (call the result `w`). If `w` is `null` here, throw an `Error` with the message `identity flip n/a for name <n>` (it cannot happen: refake keeps the plus-tag, `STAND_IN_KEPT`). The variant capsule `c2` is `rebuildCopies(c, s.id, w)`.
   - Casing `lower` only: lowercase the input copy: write `getAtPath(c2, field).toLowerCase()` at `field` and into that copy's `value`. Every other copy keeps its recorded shape.
   - `Variant`: `flip` is the flip's id, `group: 'identity'`, `label: '<base>, recorded casing'` or `'<base>, lowercase'`, `casing`, `param: null`, `name: n`, `applicable: true`, `capsule: c2`, `properties: [...propertiesOf(getAtPath(c2, field)), flip.property]`.
   - Order: per flip, the 8 `recorded` variants, then the 8 `lower` variants (the row order of CONTRACTS 8.3).
4. Rows, rules, notes and headline need no change: `analyze` already groups rows by (`flip`, `casing`, `param`) (CONTRACTS 4.5 step 6), so the `recorded` and `lower` variants of one flip become two rows, and `computeRules` already handles identity properties.
5. **Hero count:** 57 + 4 flips × 2 casings × 8 names = **121** variants, 16 rows, 3 + 15 × 8 = **123** replays.

**Tests** (`C` is `heroTestCapsule()` and `T` is `heroTarget`, imported from `./fixtures/hero-handler.ts` where a file already uses them; `F` is the existing `'request.body.email'` constant in `variants.test.ts` (A-T04a), since the fixture does not export it. Add no new `C`, `T` or `F` to a file that does not use it (noUnusedLocals, CONTRACTS 2.3). Import the code under test from `../src/index.ts`, and other packages by their root only, R11):

`packages/causes/test/flips.test.ts`: add X8 to X12 exactly as in CONTRACTS 4.5, plus:

| Test | Input | Exact expected output |
|---|---|---|
| X13 | `shorter-local` on `'ashok@example.com'` | `'ash@example.com'` |
| X14 | `shorter-local` on `'a@example.com'` | `null` |
| X15 | `other-domain` on `'ashok@mail.test'` | `'ashok@post.test'` |

`packages/causes/test/variants.test.ts`: **Card-directed test change** (AGENTS R4, R45): change BV1 and BV2 as below, and no other existing row; add BV7 to BV9:

| Test | Input | Exact expected output |
|---|---|---|
| BV1 | `buildVariants(C, F).length` | `121` |
| BV2 | distinct `flip` values in order | `['as-reported', 'lower', 'upper', 'first-capital-only', 'domain-capitals-only', 'lower-trailing-space', 'lower-leading-space', 'to-nfd', 'shorter-local', 'other-domain', 'plus-tag', 'digits']` |
| BV7 | labels of the 16 `shorter-local` variants, in order | 8 × `'Shorter local part, recorded casing'`, then 8 × `'Shorter local part, lowercase'` |
| BV8 | the `other-domain` variant with `casing: 'lower'`, `name: 1` | with `x` the value of `getAtPath(v.capsule, F)`: `x === x.toLowerCase()`, `x.endsWith('@mail.test')`, and `getAtPath(v.capsule, 'probes[0].key.pk') === 'ACCT#' + x` |
| BV9 | `properties` of the `plus-tag` variant with `casing: 'recorded'`, `name: 1` | `['capital', 'plus-tag']` |

`packages/causes/test/causes.test.ts`: **Card-directed test change** (AGENTS R4, R45): delete TH1 to TH5 and add CE2 to CE8 exactly as in CONTRACTS 4.5 (CE2 to CE8 replace TH1 to TH5). Change AN3 to: `rows.length === 16`, `totalReplays === 123`, `rows[7]` still the `to-nfd` n/a row.

**Steps:**
- [ ] 1. Branch (you, 19:45). If A-T05 is merged: `git fetch origin`, then `git switch -c a/A-T08-identity-flips origin/main`. If it is not ("Before you start"): `git switch -c a/A-T08-identity-flips a/A-T05-causes-rules`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI changes and adds the tests from the tables (a **Card-directed test change** for BV1, BV2, TH1 to TH5 and AN3, and only those rows), and writes the stub `flips/email-identity.ts` (`IdentityFlip`, and `EMAIL_IDENTITY_FLIPS` holding `[]`) with its `index.ts` export lines (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T08: identity flip tests
Changed:
- packages/causes/test/flips.test.ts: X8–X15
- packages/causes/test/variants.test.ts: BV1, BV2 updated (card-directed test change); BV7–BV9 added
- packages/causes/test/causes.test.ts: TH1–TH5 deleted and replaced by CE2–CE8; AN3 updated (card-directed test change)
- packages/causes/src/flips/email-identity.ts: IdentityFlip, EMAIL_IDENTITY_FLIPS holding [] (stub)
- packages/causes/src/index.ts: export line for email-identity.ts
Checked: npm test -w @btm/causes -> X8–X15, BV1, BV2, BV7–BV9, CE2–CE4, CE8 and AN3 fail on the empty list; CE5–CE7 already pass (A-T05); the rest pass
Please run:
  git add packages/causes/test/flips.test.ts packages/causes/test/variants.test.ts packages/causes/test/causes.test.ts packages/causes/src/flips/email-identity.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T08 pin identity flips and the 123-replay report"
  git push -u origin a/A-T08-identity-flips
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `flips/email-identity.ts` (rules 1, 2). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T08: identity flip catalogue
Changed:
- packages/causes/src/flips/email-identity.ts: EMAIL_IDENTITY_FLIPS
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> X8–X15 pass
Please run:
  git add packages/causes/src/flips/email-identity.ts
  git status
  git commit -m "feat(causes): A-T08 identity flips for the email"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: identity rows in `variants.ts` (rule 3). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T08: identity variants
Changed:
- packages/causes/src/variants.ts: identity variants, recorded and lowercase casing, rebuildCopies
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0 (BV1 121, CE2–CE8 pass)
Please run:
  git add packages/causes/src/variants.ts
  git status
  git commit -m "feat(causes): A-T08 identity rows with both casings"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T08: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T08 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check` yourself, then open the PR "A-T08 identity-flips" from the template with the real output, by 20:55. If you stacked on `a/A-T05-causes-rules`, A-T05 must merge first: then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`. Post the link; Yuvraj or Samarth approves, and Yuvraj merges it by 21:15. Tell Samarth that A-T07 (21:15) regenerates `fixtures/reports/hero.json` with the grouped identity rows (B-T09a).

**Done when:**
- `npm test -w @btm/causes` prints `ℹ fail 0`, including CE1 to CE10 and AN3 (16 rows, 123 replays).
- (You run this, not the AI, and only when `fixtures/capsules/hero.json` on this branch is Y-T08's real capture.) `npm run causes -- fixtures/capsules/hero.json` ends with 4 headline lines and `123 replays in <ms> ms` (for a capture typed with capitals, no accents and no `+`). Before Y-T08 merges, that file is the sample copy: its recorded signature names `signin.ts:14` while today's replays give `@ unknown`, so it prints `Not reproduced` and one headline line. That is expected; skip this line then (the real report is generated and checked after this PR merges).
- `npm run check` exits 0.

**Do NOT:** change the casing of any copy except the input copy; add identity flips to the n/a list; edit the CE expected values; change any test row the card does not name; regenerate or edit `fixtures/reports/hero.json` (A-T07 generates it after this PR merges).

**If stuck (after 2 failed attempts):**
- CE2 has `inconclusive` instead of `failed` in a "recorded casing" row: print `familyOf` of the asked key and of the probe key; rebuildCopies must have rebuilt the probe key too.
- A lowercase identity row fails instead of passing: print `getAtPath(v.capsule, F)` and `getAtPath(v.capsule, 'probes[0].key.pk')`; they must differ only by `ACCT#`.
- Still stuck: CONTRACTS 4.5 "If stuck" (row by row against 8.3), then R44.

**Prompt for your AI (paste as is):**
```text
Task A-T08 (identity-flips). Card: docs/PLAN-A-engine.md, section "A-T08". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.4, 3.5, 3.7, 3.7.1, 3.12, 4.4 (the declarations block, refake, rebuildCopies, getAtPath, setAtPath), 4.5, 8.3 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/variants.ts, properties.ts, flips/email-shape.ts, src/index.ts, test/flips.test.ts, test/variants.test.ts, test/causes.test.ts and test/fixtures/hero-handler.ts (A-T04a to A-T05).
Touch only the files in the card's "Files" list (AGENTS R1).
Write and change the tests exactly as the card's tables say, first (R4, R15). The changes to BV1, BV2, TH1 to TH5 and AN3 are a card-directed test change: change those rows and no others.
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Only the input copy is lowercased.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T09a: The analyze route logic and the store (Fri 09:15–10:30 · ~75 min · PR title "A-T09a analyze-store-route")

**Why:** "Find causes" calls this route. The second click, and every judge after that, must get the stored report (a cache hit), and the daily cap protects the free credits. This part builds the route with its side effects passed in, so it is tested without AWS; A-T09b wires it to the real services and deploys it.

**Before you start:**
- A-T06 merged. Y-T06a (Thu 17:00: `takeDailySlot`, `btmDocumentClient`, `capItemOf`) and B-T06a (Thu 18:30: `ticketFromItems`) merged on Thursday.
- Read `docs/HANDOFF-FRI.md` (Y-T09). Samarth reviews today by reading the diff (REVIEW-CHECKLIST section 9; REPO-SETUP 6.6).
- **F1 fallback:** if "Find causes" does not work on `btm-a` at 13:00, Samarth renders `fixtures/reports/hero.json` and you work only on this route until it does; A-T10 moves after it.
- Branch from an up-to-date `origin/main` (step 1). **PR by 10:30** (CONTRACTS 10.3). A-T09b (10:30) stacks on this branch and can open its own PR (by 11:10) only after this one merges, so ask Samarth to approve it at once. Only Yuvraj merges, and on Friday he is at his day job: he merges Friday PRs in the evening or on a break. Until then, keep working: A-T09b stacks on this branch (AGENTS R23).

**Files (touch only these):**
- `services/analyze/src/route.ts`, `store.ts` (CONTRACTS 4.9)
- `services/analyze/test/route.test.ts`, `store.test.ts`

**Interfaces:**
- Consumes: `ticketFromItems`, `isTraceId`, `AppError` (`@btm/shared`); `safeHandler`, `btmDocumentClient`, `capItemOf` (`@btm/node`); `QueryCommand`, `PutCommand` and the `QueryCommandInput` type (`@aws-sdk/lib-dynamodb`).
- Produces (CONTRACTS 4.9): `AnalyzeDeps`, `createAnalyzeHandler` (`route.ts`); `loadTraceItems`, `putAnalysis`, `traceQueryInput`, `analysisItemOf` (`store.ts`). The route of CONTRACTS 5.3.10.
- Packages: the CONTRACTS 2.8 list of `@btm/analyze` only. Add no other dependency.

**Behaviour:**
1. **`createAnalyzeHandler(deps)`** returns an `AppHandler` that does, in order (CONTRACTS 4.9):
   1. A route key (`event.routeKey`) other than `POST /api/btm/tickets/{id}/analyze` → throw an `AppError` with code `NOT_FOUND` and status 404.
   2. The path parameter `id` (`event.pathParameters?.id`) must pass `isTraceId`, else throw an `AppError` with code `BAD_ID` and status 400.
   3. Read the current time once with `deps.nowEpochMs()`; call it `now`.
   4. Load the items with `deps.loadTraceItems(id)` and build the ticket with `ticketFromItems(items, Math.floor(now / 1000))`. `null` → throw an `AppError` with code `NO_SUCH_TICKET` and status 404.
   5. The ticket's `analysis` is not `null` → 200 with it and `x-btm-cache: hit` (rule 2). Nothing else is called.
   6. `deps.takeDailySlot('analyses', now)` resolves `false` → throw an `AppError` with code `DEMO_QUOTA` and status 429.
   7. Run `deps.runAnalysis(ticket.capsule)` and await it; call the result `report`.
   8. Implement now. It is a no-op while `deps.word` is `null`; A-T11b's AZ8 and AZ9 test it, and A-T11b never edits `route.ts`. When `deps.word` is not `null` and the report's verdict is `reproduced`, the report from here on is a copy whose `wording` is the awaited result of `deps.word(report)`.
   9. Await `deps.putAnalysis(report, ticket.capsule.expiresAt, now)`, then 200 with `x-btm-cache: miss`.
   The request body is ignored.
2. **The 200 result** is built directly: `{ statusCode: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'x-btm-cache': 'hit' }, body: JSON.stringify(report) }` (or `'miss'`). These are the headers `jsonResult` gives; building it directly avoids a type cast of `CauseReport` to `JsonValue`.
3. **`store.ts`:**
   - `traceQueryInput(table, id, startKey)` returns `{ TableName: table, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'TRACE#' + id }, ConsistentRead: true }`, plus `ExclusiveStartKey: startKey` only when `startKey` is given (AP11).
   - `loadTraceItems(id)`: the table name comes from the env var `BTM_TABLE` (unset → throw an `Error` with the message `BTM_TABLE is not set`). Page through `QueryCommand(traceQueryInput(table, id, startKey))`, sent with `btmDocumentClient()`, collecting each page's `Items` and passing its `LastEvaluatedKey` as the next `startKey`, until a page has no `LastEvaluatedKey`.
   - `analysisItemOf(report, expiresAt, now)` returns `{ pk: 'TRACE#' + report.traceId, sk: 'ANALYSIS#' + report.spanId, type: 'ANALYSIS', createdAt: <now as an ISO string>, verdict: report.verdict, bytes: <UTF-8 bytes of json, counted with TextEncoder>, json: JSON.stringify(report), expiresAt }` (BT3).
   - `putAnalysis`: one `PutCommand` with `TableName` from the env var `BTM_TABLE` and `Item` from `analysisItemOf(...)`, no condition. Two clicks at once write the same key twice, which is harmless.

**Tests** (`now` = `1797517900000`; `ref` = `'4bf92f3577b34da6a3ce929d0e0e4736'`):
- Import the code under test from `../src/route.ts` and `../src/store.ts` (this package has no `src/index.ts`), and other packages by their root only (R11).
- `C8` is `fixtures/capsules/hero.sample.json` and `H` is `fixtures/reports/hero.sample.json`. Define two helpers that read them with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures; path `import.meta.dirname` + `'/../../../fixtures/capsules/hero.sample.json'` or `'/../../../fixtures/reports/hero.sample.json'`) and give the parsed value a type assertion to `Capsule` or `CauseReport` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call them inside each test that needs them, never at module top level.
- `CAP` = `capItemOf(C8)` and `AN` = `analysisItemOf(H, 1798122600, 1797517900000)`, each computed inside the test that uses it (`AN` only in AZ3: at module top level it would call the `analysisItemOf` stub at import and crash the whole file).
- `E(id)` is the HS1 event of `services/analyze/test/handler.test.ts`, copied inline into `route.test.ts` with `id` in place of the ref: `{ version: '2.0', routeKey: 'POST /api/btm/tickets/{id}/analyze', rawPath: '/api/btm/tickets/' + id + '/analyze', rawQueryString: '', headers: {}, pathParameters: { id }, isBase64Encoded: false, requestContext: { routeKey: 'POST /api/btm/tickets/{id}/analyze', requestId: 'test-1', timeEpoch: 1797517900000, http: { method: 'POST', path: '/api/btm/tickets/' + id + '/analyze' } } }`.
- Fake deps are plain functions that push their arguments into arrays and return `Promise.resolve(<value>)` or `Promise.reject(<error>)`; they are never `async` (global rule "Fakes in tests"). Unless a row says otherwise, `word` is `null` and `nowEpochMs` returns `1797517900000`.

`services/analyze/test/route.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| AZ1 | `E('XYZ')` | rejects with `code: 'BAD_ID'`, `status: 400`; `loadTraceItems` called 0 times |
| AZ2 | `E(ref)`, `loadTraceItems` resolves `[]` | rejects with `code: 'NO_SUCH_TICKET'`, `status: 404` |
| AZ3 | `E(ref)`, items `[CAP, AN]` | `statusCode: 200`; `headers['x-btm-cache'] === 'hit'`; `JSON.parse(body)` deep-equals `H`; `takeDailySlot`, `runAnalysis`, `putAnalysis` called 0 times |
| AZ4 | items `[CAP]`, `takeDailySlot` resolves `false` | rejects with `code: 'DEMO_QUOTA'`, `status: 429`; `runAnalysis` called 0 times |
| AZ5 | items `[CAP]`, slot `true`, `runAnalysis` resolves `H` | `statusCode: 200`; `'miss'`; body deep-equals `H`; `takeDailySlot` args `['analyses', 1797517900000]`; `runAnalysis` arg deep-equals `C8`; `putAnalysis` args `[H, 1798122600, 1797517900000]` |
| AZ6 | `E(ref)` with `routeKey: 'GET /api/btm/playground'` | rejects with `code: 'NOT_FOUND'`, `status: 404` |
| AZ7 | `safeHandler('AnalyzeFn', createAnalyzeHandler(deps))` where `loadTraceItems` rejects `new Error('boom')`, called with `(E(ref), { awsRequestId: 'test-1', functionName: 'AnalyzeFn' })` | `{ statusCode: 500, headers: { 'content-type': 'application/json; charset=utf-8' }, body: '{"message":"Something went wrong"}' }` |

`services/analyze/test/store.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| ST1 | `traceQueryInput('btm-a-btm', ref)` | `{ TableName: 'btm-a-btm', KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736' }, ConsistentRead: true }` (no `ExclusiveStartKey` key) |
| ST2 | `traceQueryInput('btm-a-btm', ref, { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'CAP#00f067aa0ba902b7' })` | ST1's object plus `ExclusiveStartKey: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'CAP#00f067aa0ba902b7' }` |
| ST3 | `analysisItemOf(H, 1798122600, 1797517900000)` | `{ pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'ANALYSIS#00f067aa0ba902b7', type: 'ANALYSIS', createdAt: '2026-12-17T14:31:40.000Z', verdict: 'reproduced', bytes: 8153, json: JSON.stringify(H), expiresAt: 1798122600 }` |

**Steps:**
- [ ] 1. Branch (you, 09:15): `git fetch origin`, then `git switch -c a/A-T09a-analyze-store-route origin/main`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the two test files from the tables, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `store.ts` (four stubs) and `route.ts` (`AnalyzeDeps` and a `createAnalyzeHandler` stub). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T09a: analyze route and store tests
Changed:
- services/analyze/test/route.test.ts: AZ1–AZ7
- services/analyze/test/store.test.ts: ST1–ST3
- services/analyze/src/store.ts, route.ts: stubs with the contract signatures
Checked: npm test -w @btm/analyze -> AZ and ST tests fail with "not implemented"; LT, LA and HS1 pass
Please run:
  git add services/analyze/test/route.test.ts services/analyze/test/store.test.ts services/analyze/src/store.ts services/analyze/src/route.ts
  git status
  git commit -m "test(analyze): A-T09a pin the analyze route, cache and cap"
  git push -u origin a/A-T09a-analyze-store-route
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `store.ts` (rule 3). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T09a: trace query and analysis item
Changed:
- services/analyze/src/store.ts: traceQueryInput, analysisItemOf, loadTraceItems, putAnalysis
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ST1–ST3 pass; AZ1–AZ7 still fail on the route stub
Please run:
  git add services/analyze/src/store.ts
  git status
  git commit -m "feat(analyze): A-T09a read the trace and store the analysis"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `route.ts` (rules 1, 2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T09a: route logic
Changed:
- services/analyze/src/route.ts: createAnalyzeHandler with cache hit, daily cap and miss
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> AZ1–AZ7 pass, ℹ fail 0
Please run:
  git add services/analyze/src/route.ts
  git status
  git commit -m "feat(analyze): A-T09a analyze route with cache and daily cap"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T09a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(analyze): A-T09a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check` yourself, then open the PR "A-T09a analyze-store-route" from the template with the real output, by 10:30. Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday). A-T09b's PR waits for that merge; A-T09b's work does not.

**Done when:**
- `npm test -w @btm/analyze` prints `ℹ fail 0` (AZ 7, ST 3, LT 9, LA 5, HS 1, plus WS1 and WS2 of Y-T01a's `test/workspace.test.ts`).
- `route.ts` calls `deps.word` when it is not `null` and the verdict is `reproduced` (rule 1.8).
- `npm run typecheck -w @btm/analyze` exits 0, and `npm run check` exits 0 with no `error TS` line.

**Do NOT:**
- call AWS in a test; use `async` fakes;
- analyse when a stored analysis exists, or take a daily slot on a cache hit;
- return the engine's error text to the client (safeHandler only);
- use `Scan`; build the 200 result with a cast;
- touch `handler.ts` (A-T09b).

**If stuck (after 2 failed attempts):**
- AZ3 returns a miss: print `ticketFromItems([CAP, AN], 1797517900).analysis`; `AN.sk` must be `ANALYSIS#` + the capsule's `spanId`.
- ST3's `bytes` is not 8153: count the UTF-8 bytes of `JSON.stringify(H)` with `new TextEncoder().encode(...).length`, not `.length` of the string.
- Still stuck: post the R44 summary in the chat and ask Samarth; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T09a (analyze-store-route). Card: docs/PLAN-A-engine.md, section "A-T09a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.8 (the @btm/analyze list), 3.1 (HttpApiEvent, HttpResult, AppHandler, TraceId, Item), 3.5 (Capsule), 3.7 (CauseReport, BedrockWording), 3.9 (Ticket), 4.1 (errors.ts, http.ts, ids.ts and ticket.ts), 4.2 (safe-handler.ts, counters.ts and capsule-writer.ts), 4.9 AnalyzeFn, 5.3.10, 5.4, 6.2 (BT3), 6.3, 6.4 (AP9, AP11, AP14), 8.1 and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on services/analyze/src/handler.ts and services/analyze/test/handler.test.ts (its HS1 event is the shape of the card's E) and the package roots @btm/shared and @btm/node.
Touch only the files in the card's "Files" list (AGENTS R1). Tests never call AWS: use fake deps that return Promise.resolve or Promise.reject.
Write the tests from the card's tables first, exact names and values, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Run npm test -w @btm/analyze, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Rule 1.8 (the word step) is written now, in route.ts.
Run npm run typecheck, npm run lint and npm test -w @btm/analyze before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T09b: Wire AnalyzeFn and check F1 on btm-a (Fri 10:30–11:30 · ~60 min · PR title "A-T09b analyze-wiring")

**Why:** the route of A-T09a only runs on AWS once `handler.ts` passes it the real store, the daily cap and the engine. Gate F1 at 13:00 checks it on `btm-a`.

**Before you start:**
- A-T09a's PR is open (PR by 10:30). On Friday Yuvraj merges PRs only in the evening or on a break, so it is usually not merged yet. If it is not merged when you start, **Stack on `a/A-T09a-analyze-store-route`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`; open it only after A-T09a merges and you have run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then pushed (step 5). Never rebase. If A-T09a merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T09a merged`.
- Y-T06a (Thu 17:00: `takeDailySlot`) and Y-T05a (Thu 15:15: `apps/darwaza-btm` = `@btm/darwaza-btm`, which gives `app` and `btmOptions`) are merged.
- **Due merged by 11:30** (CONTRACTS 10.3: Samarth's B-T09a, B-T09b and B-T10 use the route; gate F1 is at 13:00). Open the PR by 11:10. On Friday it merges when Yuvraj merges it, in the evening or on a break. If it is not merged by 11:30, start A-T10 at 11:30 anyway, and run step 6 (the `btm-a` deploy and the F1 curls) as soon as it merges: right after you commit an A-T10 checkpoint (a clean tree) and before you reply "committed", run step 6 from `main`, then `git switch a/A-T10-clock-site` and `npm ci`, then reply.

**Files (touch only these):**
- `services/analyze/src/handler.ts`
- `services/analyze/test/handler.test.ts` (HS1 only: a **Card-directed test change**, rule 5)

**Interfaces:**
- Consumes: `safeHandler`, `takeDailySlot` (`@btm/node`); `analyze` (`@btm/causes`); `app`, `btmOptions` (`@btm/darwaza-btm`); `createAnalyzeHandler`, `loadTraceItems`, `putAnalysis` (A-T09a).
- Produces (CONTRACTS 4.9): `handler`, wired to the real dependencies.
- Packages: the CONTRACTS 2.8 list of `@btm/analyze` only. Add no other dependency.

**Behaviour** (the numbers continue from A-T09a):
4. **`handler.ts`:** A static import of `app` and `btmOptions` from `@btm/darwaza-btm` is fine here. AnalyzeFn has `BTM_REPLAY_ALLOWED=true`, and loading `@btm/darwaza-btm` attaches BTM's replay middleware to Darwaza's `ddb` (`@darwaza/api/db`), so every Darwaza `doc.get`/`doc.put` goes to `FakeTable` (CONTRACTS 7.2 note 2). Never import `app` from `@darwaza/api` here: that copy has no replay middleware, and its calls would go to real DynamoDB. AnalyzeFn sets no `APP_TABLE`. Darwaza's `tableName('AppTable')` and `btmOptions.tables` both fall back to `'AppTable'`. The real deps, one `AnalyzeDeps` object:
   - `loadTraceItems` and `putAnalysis` from `./store.ts`; `takeDailySlot` from `@btm/node` (called with the kind and the time only);
   - `runAnalysis` runs `analyze` on the capsule with the target `{ app, btmOptions }` and the options `analyzerSha` (the env var `GIT_SHA`, or `'unknown'` when it is unset) and `nowIso` (the wall clock as an ISO string);
   - `word` is `null` (A-T11b sets it);
   - `nowEpochMs` reads the wall clock (`Date.now()`).
   `handler.ts` is the one place in AnalyzeFn that reads the wall clock. Engine rule E1 is about replayed code (`packages/replay/src`, `packages/causes/src`), so this is not a conflict. The exported `handler` is `safeHandler('AnalyzeFn', createAnalyzeHandler(deps))`.
5. **HS1 changes** (a **Card-directed test change**, AGENTS R4 and R45: HS1 only, no other row): the analyze route now calls AWS, so HS1 uses `routeKey: 'GET /api/btm/playground'` and still expects 404 `NOT_FOUND`.

**Tests:** `services/analyze/test/handler.test.ts`: HS1 as it is in that file on `main`, with `routeKey: 'GET /api/btm/playground'` (and the same in `requestContext.routeKey`). Expected output unchanged. HS1 also passes on the current 404 shell; it guards the wiring against a crash at import time.

**Steps:**
- [ ] 1. Branch (you, 10:30). If A-T09a is merged: `git fetch origin`, then `git switch -c a/A-T09b-analyze-wiring origin/main`. If it is not ("Before you start"): `git switch -c a/A-T09b-analyze-wiring a/A-T09a-analyze-store-route`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI changes HS1 (rule 5: a **Card-directed test change** of HS1 only). No new export, so no stub. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T09b: HS1 on a route AnalyzeFn does not serve
Changed:
- services/analyze/test/handler.test.ts: HS1 uses the playground route key (card-directed test change)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> HS1 passes on the shell (it guards the wiring)
Please run:
  git add services/analyze/test/handler.test.ts
  git status
  git commit -m "test(analyze): A-T09b HS1 uses the playground route key"
  git push -u origin a/A-T09b-analyze-wiring
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `handler.ts` wiring (rule 4). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T09b: AnalyzeFn wiring
Changed:
- services/analyze/src/handler.ts: real deps, Darwaza target, safeHandler
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add services/analyze/src/handler.ts
  git status
  git commit -m "feat(analyze): A-T09b wire AnalyzeFn to the engine"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 3 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T09b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(analyze): A-T09b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. You run `npm run check` yourself, then open the PR "A-T09b analyze-wiring" by 11:10. If you branched from `a/A-T09a-analyze-store-route`, A-T09a must merge first (Samarth approves): then run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push` on this branch, and open the PR against `main`. Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday).
- [ ] 6. **F1 check on `btm-a`** (you run these, not the AI; from `main` after the merge; `<ApiUrl>` from your `.env.local`):
  - [ ] `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`.
  - [ ] `curl -s -X POST "<ApiUrl>/api/app/signup" -H "content-type: application/json" -d '{"email":"test.user@example.com","name":"Test User"}'` → 201, or 409 `ALREADY_REGISTERED` if you did it in the last 24 h (both fine).
  - [ ] `curl -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" -d '{"email":"Test.User@Example.com"}'` → 404 with a header `x-btm-ref: <ref>`. Copy `<ref>`.
  - [ ] `curl -s -i -X POST "<ApiUrl>/api/btm/tickets/<ref>/analyze"` → 200, `x-btm-cache: miss`, body contains `"verdict":"reproduced"`.
  - [ ] The same command again → `x-btm-cache: hit`.
  - [ ] `curl -s -i -X POST "<ApiUrl>/api/btm/tickets/00000000000000000000000000000001/analyze"` → 404 `NO_SUCH_TICKET`.
  - [ ] With `BTM_API_URL=<ApiUrl>` in your own `.env.local`, run `npm run dev` (you run this in a second terminal; the AI never runs it), open `http://localhost:5173/#/ticket/<new ref>` (capture a new one; the old one is cached), click "Find causes": the table appears. Post "F1 green" and the two `x-btm-cache` lines in the team chat.

**Done when:**
- `npm test -w @btm/analyze` prints `ℹ fail 0` (AZ 7, ST 3, LT 9, LA 5, HS 1, plus WS1 and WS2 of Y-T01a's `test/workspace.test.ts`).
- `npm run typecheck -w @btm/analyze` exits 0, and `npm run check` exits 0 with no `error TS` line.
- (You run this, not the AI.) On `btm-a`: miss, then hit, for the same ref; 404 for an unknown ref. "F1 green" is posted.

**Do NOT:**
- call AWS in a test, or change A-T09a's files;
- import `@btm/darwaza-btm` anywhere except `services/analyze/src/handler.ts` and `services/analyze/src/local.ts`; import any `@darwaza/*` package anywhere in `services/analyze`;
- read `.env.local` or any AWS profile in code.

**If stuck (after 2 failed attempts):**
- On `btm-a` the route answers 500: `aws logs tail /aws/lambda/btm-a-AnalyzeFn --profile btm --since 10m` (you run this, not the AI) and read the `BTM_ERROR` line (signature only). An `AccessDeniedException` on `Query` or `PutItem` means the template's IAM lines: post it to Samarth and keep the F1 fallback.
- The route answers 404 `NOT_FOUND`: the template does not send this route to AnalyzeFn. Check `docs/HANDOFF-FRI.md`; Yuvraj fixes the template on Saturday.
- Still stuck at 13:00: the F1 fallback of A-T09a applies.

**Prompt for your AI (paste as is):**
```text
Task A-T09b (analyze-wiring). Card: docs/PLAN-A-engine.md, section "A-T09b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.8 (the @btm/analyze list), 3.10 (ReplayTarget), 4.2 (safe-handler.ts and counters.ts), 4.5 (analyze and AnalyzeOptions), 4.9 AnalyzeFn and 7.2. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on services/analyze/src/handler.ts, route.ts and store.ts, and services/analyze/test/handler.test.ts.
Touch only the files in the card's "Files" list (AGENTS R1). Tests never call AWS.
Change HS1 as the card says (a card-directed test change of HS1 only), stop at CHECKPOINT 1, wait for "committed" (R3, R27). Then the wiring slice.
Run npm run typecheck, npm run lint and npm test -w @btm/analyze before each checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
print the card's step 6 commands for me to run, and draft the PR description (R29).
```

### A-T10: Frozen clock, silenced logs and the source-mapped line (Fri 11:30–13:00 · ~90 min · PR title "A-T10 clock-site")

**Why:** a replay must run at the recorded instant and time zone, leave nothing patched, and the signature must name the real file and line (`signin.ts:14`) instead of `@ unknown`.

**Before you start:**
- A-T01b merged (`run-replay.ts`). This card does not use A-T09b's code, so it does not stack on it: branch from an up-to-date `origin/main` (step 1). If A-T09b is merged but its F1 check (A-T09b step 6) fails, F1 comes first (the F1 fallback: you work only on AnalyzeFn until F1 passes, and this card moves after it). If A-T09b is only waiting for review or merge, start this card at 11:30 anyway and run A-T09b's step 6 as its "Before you start" says. Samarth reviews today by reading the diff (REPO-SETUP 6.6).
- **Due merged by 13:00** (CONTRACTS 10.3). Open the PR by 12:40. If CHECKPOINT 4 is not committed by 12:40, finish it, open the PR as soon as it is, and use the 13:00–14:00 gap; nothing before A-T12 (17:00) needs this card.

**Files (touch only these):**
- `packages/shared/src/site.ts` (real body; CONTRACTS 1.2 and 4.1), `packages/shared/test/site.test.ts`. `site.ts` imports `STACK_FRAME_RE` and `APP_SKIP_PREFIXES` from `./constants.ts`, never from `@btm/shared` (a package never imports its own root).
- `packages/replay/src/clock.ts`, `silence.ts`, `run-replay.ts`
- `packages/replay/src/index.ts` (the export lines of `clock.ts` and `silence.ts` only)
- `packages/replay/test/clock.test.ts`, `silence.test.ts`, `run-replay.test.ts` (in `run-replay.test.ts`, `SIG` is a **Card-directed test change**, rule 5; RR6 to RR8 are new)
- `packages/causes/test/causes.test.ts` (CE0 only)

**Interfaces:**
- Consumes: `STACK_FRAME_RE`, `APP_SKIP_PREFIXES` (CONTRACTS 3.12; in `site.ts` from `./constants.ts`).
- Produces: `siteFromStack` real body (CONTRACTS 4.1); `freezeClock`, `silenceLogs` (CONTRACTS 4.3); steps 3 and 5 of `runReplay` (CONTRACTS 4.3).
- Packages: none new. Add no dependency.

**Behaviour:**
1. **`siteFromStack`**: rules 1 to 7 of CONTRACTS 4.1, in that order. The repo-path regex `/(?:^|\/)((?:apps|packages|services|tools)\/[^/]+\/(?:src|test|mock)\/.+)$/` is a module-level constant in `site.ts`, not exported. No `node:*`, no `Buffer` (it is `@btm/shared`).
2. **`freezeClock(t)`**: saves the real `Date` and replaces `globalThis.Date` with a subclass whose no-argument constructor and `Date.now()` give `t`; every other use (`new Date(0)`, `Date.UTC`, `Date.parse`) behaves like the real one. TypeScript needs a cast when the subclass is put on `globalThis.Date`: `as unknown as DateConstructor`. Returns a function that puts the saved `Date` back. This is the only file that may read `Date.now` (lint exception, CONTRACTS 2.4).
3. **`silenceLogs()`**: saves and replaces `console.log`, `info`, `warn`, `error`, `debug`, `trace`, `process.stdout.write` and `process.stderr.write` with no-ops; the returned function puts all 8 back. `silence.ts`, `silence.test.ts` and `run-replay.test.ts` have `no-console` off in CONTRACTS 2.4, so reading, replacing and comparing console methods there is not a conflict with engine rule E8 or AGENTS R6 and R16. Never add `eslint-disable` (R45).
4. **`runReplay`** (CONTRACTS 4.3 steps 3 and 5): before the app runs, freeze the clock at `block.instant.timeEpoch` with `freezeClock`, save `process.env.TZ` and set it to `block.instant.tz`, and silence the logs with `silenceLogs()` unless `options?.silence` is `false`. In `finally`, in this order: restore the logs, then TZ (delete `process.env.TZ` if it was unset before), then the clock.
5. **Signatures change** (a **Card-directed test change**, AGENTS R4 and R45: the `SIG` constant that RR1 checks in `run-replay.test.ts`, and no other existing row). After this PR, `RR1`'s `SIG` is `'NO_SUCH_ID @ signIn, packages/replay/test/fixtures/hero-app.ts:14'`, and `heroTestCapsule().signature` is `HERO_TEST_SIGNATURE` (CE0). RX4 needs no change: it checks only that the signature starts with `'Error @ '`, and now names `run-replay.test.ts` and a line.
6. **Side effects you will see:**
   - `npm run causes -- fixtures/capsules/hero.sample.json` now reproduces: its signature names `signin.ts:14`.
   - The real `fixtures/capsules/hero.json` (captured with the stub, `@ unknown`) now shows "Not reproduced". That is expected. `fixtures/reports/hero.json` stays as it is. Tell Samarth.
   - Test output: while a replay runs silenced, `node:test` loses some of its own result lines, so the spec list and the `ℹ pass` count get shorter. Checked on Node 24.22: a failing test still makes its file fail, `ℹ fail` stays correct and the exit code is 1. From now on trust `ℹ fail 0` and the exit code, not the pass count.

**Tests:**

`packages/shared/test/site.test.ts`: SF1 to SF12 exactly as in CONTRACTS 4.1 (each stack is the lines shown, joined with `\n`, four spaces before each `at`, first line `AppError: x`). SF4's Windows path has single backslashes in the stack. Write that line with `String.raw` (``String.raw`    at getMe (C:\code\btm\apps\darwaza-api\src\me.ts:31:29)` ``) or with every backslash doubled in a normal string. A plain `'C:\code\...'` string loses the backslashes (`\c` becomes `c`), and SF4 then tests nothing.

`packages/replay/test/clock.test.ts` (each test calls the restore function in `finally`):

| Test | Input | Exact expected output |
|---|---|---|
| CLK1 | `restore = freezeClock(1797517800000)`; `Date.now()` | `1797517800000` |
| CLK2 | frozen; `new Date().toISOString()` | `'2026-12-17T14:30:00.000Z'` |
| CLK3 | frozen; `new Date(0).getTime()` and `Date.UTC(2026, 11, 17)` | `0` and `1797465600000` |
| CLK4 | frozen; `new Date() instanceof Date` | `true` |
| CLK5 | frozen; `Date.parse('2026-12-17T00:00:00.000Z')` | `1797465600000` |
| CLK6 | `saved = Date`; `freezeClock(1797517800000)()`; `Date === saved` | `true` |

`packages/replay/test/silence.test.ts` (each test is synchronous: silence, check, restore, with no `await` in between):

| Test | Input | Exact expected output |
|---|---|---|
| SL1 | `saved = console.log`; `restore = silenceLogs()`; compare; `restore()`; compare | `console.log !== saved` while silenced; `console.log === saved` after |
| SL2 | the same for `process.stdout.write` and `process.stderr.write` | each identical to its saved value after `restore()` |
| SL3 | the same for `console.info`, `warn`, `error`, `debug`, `trace` | each identical to its saved value after `restore()` |

`packages/replay/test/run-replay.test.ts`: change `SIG` (rule 5; card-directed test change) and add:

| Test | Input | Exact expected output |
|---|---|---|
| RR6 | `savedDate = Date`; `delete process.env.TZ`; run RR1; then set `process.env.TZ = 'Asia/Kolkata'`; run RR1 again; restore the machine's TZ in `finally` | after run 1: `'TZ' in process.env === false` and `Date === savedDate`; after run 2: `process.env.TZ === 'Asia/Kolkata'` |
| RR7 | a target whose app returns `jsonResult(200, { now: Date.now(), tz: process.env.TZ ?? null })` (`btmOptions: HERO_OPTIONS`), RR1's event and block | `kind: 'pass'`; `JSON.parse(response.body)` deep-equals `{ now: 1797517800000, tz: ':UTC' }` |
| RR8 | a target whose app calls `console.log('noise')`, then throws `new Error('x')` | `kind: 'failure'`, `statusCode: 500`; afterwards `console.log === savedLog` |

`packages/causes/test/causes.test.ts`: add CE0 (`heroTestCapsule().signature === HERO_TEST_SIGNATURE`).

**Steps:**
- [ ] 1. Branch (you, 11:30): `git fetch origin`, then `git switch -c a/A-T10-clock-site origin/main`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the tests from the tables (with the card-directed `SIG` change of rule 5), and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `clock.ts` (`freezeClock`), `silence.ts` (`silenceLogs`) and their `index.ts` export lines. `site.ts` keeps Y-T01b's stub for now. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T10: clock, silence and site tests
Changed:
- packages/shared/test/site.test.ts: SF1–SF12 (SF4 with String.raw)
- packages/replay/test/clock.test.ts: CLK1–CLK6
- packages/replay/test/silence.test.ts: SL1–SL3
- packages/replay/test/run-replay.test.ts: SIG updated (card-directed test change); RR6–RR8 added
- packages/causes/test/causes.test.ts: CE0
- packages/replay/src/clock.ts, silence.ts: stubs with the contract signatures
- packages/replay/src/index.ts: export lines for the two files
Checked: npm test -> fails as expected: SF1–SF7 and SF10 (the site.ts stub returns null), RR1 and CE0 (no site yet), RR7 (no frozen clock yet), CLK and SL ("not implemented"); SF8, SF9, SF11, SF12, RR6 and RR8 already pass
Please run:
  git add packages/shared/test/site.test.ts packages/replay/test/clock.test.ts packages/replay/test/silence.test.ts packages/replay/test/run-replay.test.ts packages/causes/test/causes.test.ts packages/replay/src/clock.ts packages/replay/src/silence.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T10 pin the frozen clock, silence and the source line"
  git push -u origin a/A-T10-clock-site
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `site.ts` (rule 1). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T10: real siteFromStack
Changed:
- packages/shared/src/site.ts: real body, repo-path regex as a module constant
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> SF1–SF12 pass; npm test -w @btm/replay -> RR1 (new SIG) and RX4 pass, CLK, SL and RR7 still fail; npm test -w @btm/causes -> CE0 passes
Please run:
  git add packages/shared/src/site.ts
  git status
  git commit -m "feat(shared): A-T10 find the app's own file and line in a stack"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `clock.ts` and `silence.ts` (rules 2, 3). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T10: frozen clock and silenced logs
Changed:
- packages/replay/src/clock.ts: freezeClock
- packages/replay/src/silence.ts: silenceLogs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> CLK1–CLK6, SL1–SL3 pass; RR7 still fails
Please run:
  git add packages/replay/src/clock.ts packages/replay/src/silence.ts
  git status
  git commit -m "feat(replay): A-T10 freeze Date and silence logs, both restorable"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 3: `run-replay.ts` (rule 4). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T10: replay at the recorded instant
Changed:
- packages/replay/src/run-replay.ts: clock, TZ and silence around the app; restored in finally
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 in every workspace (RR1 with the new SIG, RR6–RR8 pass)
Please run:
  git add packages/replay/src/run-replay.ts
  git status
  git commit -m "feat(replay): A-T10 run each replay at the recorded instant and TZ"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T10: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 in every workspace
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T10 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check`; open PR "A-T10 clock-site" by 12:40; Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday).
- [ ] 8. **Deploy check** (you run this, not the AI): `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`. Capture a new ticket (A-T09b step 6: sign-in with capitals, copy `<ref>`). Then `curl -s "<ApiUrl>/api/btm/tickets/<ref>" | grep -o '"signature":"[^"]*"' | head -n 1` prints `"signature":"NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14"`. Analyze it: the verdict is `reproduced`.

**Done when:**
- `npm test` prints `ℹ fail 0` for every workspace and exits 0.
- `npm run causes -- fixtures/capsules/hero.sample.json` prints first `Verdict: Reproduced with stand-ins. Control 3/3: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14` and last `123 replays in <ms> ms` (59 if A-T08 is not merged yet; both are correct).
- (You run this, not the AI.) The deploy check of step 8 prints the `signin.ts:14` signature.
- `npm run check` exits 0.

**Do NOT:** use `Date.now` anywhere in `packages/replay/src` except `clock.ts`; `await` inside a silence test; move the `throw` in either hero fixture; put the repo-path regex in `constants.ts`; restore in any order other than logs, TZ, clock.

**If stuck (after 2 failed attempts):**
- SF4 fails: print the stack line from the test; if it shows `C:codebtm...` without backslashes, the test string lost them (use `String.raw`).
- SF5 fails: decode `%20` only when the text has `%` followed by two hex digits, and keep the original text if `decodeURIComponent` throws.
- The deployed signature is still `@ unknown`: Lambda frames point at the bundle. Check that the template has `NODE_OPTIONS=--enable-source-maps` and `Sourcemap: true` (CONTRACTS 2.6, 7.2); post it for Yuvraj (Saturday). The fallback is "Where it failed: unknown" (CONTRACTS 9.3); the engine works unchanged.
- Fewer test lines than before: rule 6, not a bug.

**Prompt for your AI (paste as is):**
```text
Task A-T10 (clock-site). Card: docs/PLAN-A-engine.md, section "A-T10". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (SourceSite), 3.6, 3.8, 3.12 (STACK_FRAME_RE, APP_SKIP_PREFIXES), 4.1 (site.ts and its SF table), 4.3 (run-replay.ts with RR1 to RR6, clock.ts and silence.ts), 4.5 (the CE0 row) and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md, .github/instructions/engine.instructions.md and, for packages/shared/src/site.ts, .github/instructions/browser-web.instructions.md. The code builds on packages/shared/src/site.ts (the stub), packages/shared/src/constants.ts, packages/replay/src/run-replay.ts and src/index.ts, packages/replay/test/run-replay.test.ts and test/fixtures/hero-app.ts, and packages/causes/test/causes.test.ts and test/fixtures/hero-handler.ts.
Touch only the files in the card's "Files" list (AGENTS R1). The SIG change in run-replay.test.ts is a card-directed test change: change SIG and no other existing row.
Write the tests from the card's tables first, exact names and values; silence tests never await (R4, R15).
Run npm test, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. Restore logs, then TZ, then the clock.
Run npm run typecheck, npm run lint and npm test before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T11a: The wording checker and the Bedrock input (Fri 14:00–15:30 · ~90 min · PR title "A-T11a checker")

**Why:** Nova Micro rewrites the template sentence in plain words, and the checker throws away any reply that adds a number, a property or a banned word, so the page never says more than the replays showed. This part needs no AWS SDK: the checker, the system prompt and the input built from the report. A-T11b makes the call.

**Before you start:**
- A-T05 merged (Thursday). This card does not use A-T10's code: branch from an up-to-date `origin/main` (step 1). Samarth reviews today by reading the diff (REPO-SETUP 6.6).
- **PR by 15:30** (CONTRACTS 10.3). A-T11b (15:30) stacks on this branch and opens its own PR by 16:40, only after this one merges, so ask Samarth to approve it at once. Only Yuvraj merges, and on Friday he merges in the evening or on a break. Until then, keep working: A-T11b stacks on this branch (AGENTS R23).

**Files (touch only these):**
- `packages/causes/src/checker.ts`, `bedrock.ts` (only `BEDROCK_SYSTEM_PROMPT` and `bedrockInputOf` in this part; no SDK import)
- `packages/causes/src/index.ts` (the export lines of these two files only)
- `packages/causes/test/checker.test.ts`, `bedrock-input.test.ts`

**Interfaces:**
- Consumes: `WORDING_MAX_CHARS` (`@btm/shared`); CONTRACTS 3.7 (`BedrockInput`, `CauseReport`).
- Produces (CONTRACTS 4.6): `BEDROCK_SYSTEM_PROMPT`, `bedrockInputOf`, `checkWording`.
- Packages: `@btm/shared` only. Add no dependency.

**Behaviour:**
1. **`BEDROCK_SYSTEM_PROMPT`**: the exact text of CONTRACTS 4.6, copied character for character.
2. **`bedrockInputOf(report)`**: `{ field: <last segment of report.field>, verdict, rows: <rows with runs > 0, in order, as { change: label, failed, runs, note }>, headline, linkDiff }`. Nothing else: no values, stand-ins or fingerprints.
3. **`checkWording(reply, input)`**: checks 1 to 6 of CONTRACTS 4.6, in that order, with the exact word lists and messages. "Whole word" means a match of `\b<word>\b`, case-insensitive (`root cause` and `buggy line` include their space).

**Tests** (import the code under test from `../src/checker.ts` and `../src/bedrock.ts`):
- `H` is `fixtures/reports/hero.sample.json`. Define a helper that reads it with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures; path `import.meta.dirname` + `'/../../../fixtures/reports/hero.sample.json'`) and gives the parsed value a type assertion to `CauseReport` (a type-only import from `@btm/shared`; CONTRACTS 2.4). Call it inside each test that needs `H`, never at module top level.
- `I` is `H.wording.input`, read after `assert.ok(H.wording !== null)`, which narrows `H.wording` to `BedrockWording`.

`packages/causes/test/checker.test.ts`: K1 to K12 exactly as in CONTRACTS 4.6 (`input` = `I`), plus K13: `checkWording(null, I)` → `{ accepted: false, rejectedBecause: 'empty reply' }`.

`packages/causes/test/bedrock-input.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| BP1 | `BEDROCK_SYSTEM_PROMPT` | the exact string of CONTRACTS 4.6 |
| BI1 | `bedrockInputOf(H)` | deep-equals `I` |
| BI2 | `JSON.stringify(bedrockInputOf(H))` | contains no `@`, and no `ashok` in any case |

**Steps:**
- [ ] 1. Branch (you, 14:00): `git fetch origin`, then `git switch -c a/A-T11a-checker origin/main`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the two test files from the tables, and the stubs (global rule "Checkpoint 1 is tests plus stubs"): `checker.ts` (`checkWording`), `bedrock.ts` (`BEDROCK_SYSTEM_PROMPT` holding `''`, and a `bedrockInputOf` stub), and their `index.ts` export lines. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T11a: checker and Bedrock input tests
Changed:
- packages/causes/test/checker.test.ts: K1–K13
- packages/causes/test/bedrock-input.test.ts: BP1, BI1, BI2
- packages/causes/src/checker.ts, bedrock.ts: stubs with the contract signatures
- packages/causes/src/index.ts: export lines for the two files
Checked: npm test -w @btm/causes -> K, BP and BI tests fail with "not implemented" or on the empty prompt
Please run:
  git add packages/causes/test/checker.test.ts packages/causes/test/bedrock-input.test.ts packages/causes/src/checker.ts packages/causes/src/bedrock.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T11a pin the checker and the Bedrock input"
  git push -u origin a/A-T11a-checker
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `checker.ts` (rule 3). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T11a: wording checker
Changed:
- packages/causes/src/checker.ts: checkWording, checks 1 to 6 in order
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> K1–K13 pass; BP1, BI1, BI2 still fail
Please run:
  git add packages/causes/src/checker.ts
  git status
  git commit -m "feat(causes): A-T11a reject wording that adds facts"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `BEDROCK_SYSTEM_PROMPT` and `bedrockInputOf` in `bedrock.ts` (rules 1, 2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T11a: Bedrock input
Changed:
- packages/causes/src/bedrock.ts: BEDROCK_SYSTEM_PROMPT, bedrockInputOf
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> BP1, BI1, BI2 pass, ℹ fail 0
Please run:
  git add packages/causes/src/bedrock.ts
  git status
  git commit -m "feat(causes): A-T11a labels-and-counts input for Bedrock"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T11a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T11a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check`; open PR "A-T11a checker" by 15:30; Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday). A-T11b's PR waits for that merge; A-T11b's work does not.

**Done when:**
- `npm test -w @btm/causes` prints `ℹ fail 0` (K 13, BP 1, BI 2 added).
- `npm run typecheck -w @btm/causes` exits 0, and `npm run check` exits 0 with no `error TS` line.
- `git grep -n "client-bedrock-runtime" packages/causes/src` prints nothing (the SDK comes in A-T11b).

**Do NOT:**
- send or include values, stand-ins or fingerprints in `bedrockInputOf`;
- import `@aws-sdk/client-bedrock-runtime` in this part;
- change a word list, a message or the prompt text of CONTRACTS 4.6.

**If stuck (after 2 failed attempts):**
- K11 or K12 is rejected: print the lowercased table text; a property word may match with a trailing `s` added or removed (CONTRACTS 4.6 check 5).
- BP1 fails: compare the two strings character by character; the prompt has straight double quotes around "in every replay" and "always".
- Still stuck: post the R44 summary in the chat and ask Samarth; keep the branch.

**Prompt for your AI (paste as is):**
```text
Task A-T11a (checker). Card: docs/PLAN-A-engine.md, section "A-T11a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.7 (CauseReport, BedrockInput, BedrockWording), 3.12 (WORDING_MAX_CHARS), 4.6 and 8.3 (wording). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/index.ts.
Touch only the files in the card's "Files" list (AGENTS R1). No AWS SDK import in this part.
Write the tests from the card's tables first; copy the prompt and word lists exactly, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T11b: The Converse call and AnalyzeFn wording (Fri 15:30–17:00 · ~90 min · PR title "A-T11b bedrock-call")

**Why:** the reproduced report gets Nova's plain-words sentence when it passes the checker, and the template sentence otherwise. The call never throws and never waits longer than the timeout.

**Before you start:**
- A-T11a's PR is open (PR by 15:30). On Friday Yuvraj merges PRs only in the evening or on a break, so it is usually not merged yet. If it is not merged when you start, **Stack on `a/A-T11a-checker`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`; open it only after A-T11a merges and you have run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then pushed (step 6). Never rebase. If A-T11a merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T11a merged`.
- A-T09b merged (`handler.ts` with the real deps).
- You (not the AI) run `npm ls @aws-sdk/client-bedrock-runtime -w @btm/causes -w @btm/analyze`; it lists `@aws-sdk/client-bedrock-runtime@3.1185.0` under both workspaces (one may end in `deduped`). If it does not, the lock file needs Yuvraj (guard path; he is offline): this part waits for Saturday. Post `BLOCKED: client-bedrock-runtime missing from the lock` in the chat and start A-T12; the page shows the template sentence meanwhile (S1 fallback). A-T11a is not blocked.
- **Due merged by 17:00** (CONTRACTS 10.3: Samarth's B-T16 uses the wording on Saturday morning). Open the PR by 16:40. If it is not merged by 17:00, start A-T12 at 17:00 anyway. Yuvraj merges it once Samarth approves and Yuvraj is online (Friday: evening or a break); run step 7 after that merge.

**Files (touch only these):**
- `packages/causes/src/bedrock.ts` (adds `WordingDeps` and `wordWithBedrock`)
- `packages/causes/src/index.ts` (the export lines of the new names only)
- `packages/causes/test/bedrock.test.ts`
- `services/analyze/src/handler.ts` (the `word` dependency), `services/analyze/test/route.test.ts` (AZ8, AZ9)

**Interfaces:**
- Consumes: `BEDROCK_TIMEOUT_MS`, `BEDROCK_MAX_TOKENS`, `BEDROCK_TEMPERATURE` (`@btm/shared`); `BedrockRuntimeClient`, `ConverseCommand` and the `ConverseCommandOutput` type (`@aws-sdk/client-bedrock-runtime` 3.1185.0); `BEDROCK_SYSTEM_PROMPT`, `bedrockInputOf`, `checkWording` (CONTRACTS 4.6; already in `bedrock.ts` and `checker.ts` on `main`).
- Produces (CONTRACTS 4.6): `WordingDeps`, `wordWithBedrock`; AnalyzeFn step 6 of CONTRACTS 4.9.
- Packages: `@aws-sdk/client-bedrock-runtime` 3.1185.0 (already in CONTRACTS 2.8 for `@btm/causes` and `@btm/analyze`). Add no other dependency.

**Behaviour** (the numbers continue from A-T11a):
4. **`wordWithBedrock(report, deps)`** never throws:
   1. The input is `bedrockInputOf(report)`. The start time is `performance.now()`. The timeout is `deps.timeoutMs`, or `BEDROCK_TIMEOUT_MS` when that is unset.
   2. It makes an `AbortController` and a timer that calls the controller's `abort()` after the timeout.
   3. It races `deps.client.send` of one `ConverseCommand`, with `{ abortSignal: <the controller's signal> }` as the second argument of `send`, against a promise that rejects when the signal fires `abort`. (A request that never answers might ignore the signal; the race makes the timeout certain.) The command input is exactly CONTRACTS 4.6: `modelId: deps.modelId`, `system: [{ text: BEDROCK_SYSTEM_PROMPT }]`, `messages: [{ role: 'user', content: [{ text: JSON.stringify(input) }] }]`, `inferenceConfig: { maxTokens: BEDROCK_MAX_TOKENS, temperature: BEDROCK_TEMPERATURE }`.
   4. On success, `reply` is the `text` of the first content block of `output.message.content` that has a string `text`, or `null` when no block has one. `accepted` and `rejectedBecause` are the result of `checkWording(reply, input)`.
   5. On error, `reply` is `null` and `accepted` is `false`. `rejectedBecause` is `timeout after <timeout> ms` when the signal is aborted, else `error <err.name>` (`error NonError` when the thrown value is not an `Error`). At the default timeout (4000) the text is exactly CONTRACTS 4.6's `'timeout after 4000 ms'`; BW3 uses 50. Never write the number 4000 in the code.
   6. In `finally`, it clears the timer.
   7. It returns the `BedrockWording` (CONTRACTS 3.7): `modelId` is `deps.modelId`; `input`, `reply`, `accepted` and `rejectedBecause` as above; `shown` is the reply when it is accepted and not `null`, else `report.sentence`; `ms` is the elapsed `performance.now()` time, rounded with `Math.round`.
5. **AnalyzeFn** (`handler.ts`): one module-level `BedrockRuntimeClient`, created with `{ maxAttempts: 1 }` so the SDK never retries, because the template sentence is the fallback. **Internal choice (Sachin's; not in CONTRACTS)**: `maxAttempts: 1`, within the CONTRACTS 4.6 rule "never retry more than once". It only sets a client option inside `services/analyze`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description. The `word` dependency calls `wordWithBedrock` with the report and `{ client, modelId }`, where `modelId` is the env var `BEDROCK_MODEL_ID` (CONTRACTS 7.2), or `''` when it is unset. Keep that `''` fallback: with the variable missing, the call fails, rule 4.5 catches it, and the template sentence is shown. `route.ts` already calls `word` only for `reproduced` reports, and AZ8 and AZ9 pin that.
6. **The fake client in tests** (the same middleware trick as `replay-middleware.ts`, CONTRACTS 4.3): a real `BedrockRuntimeClient` created with `{ region: 'ap-southeast-2', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } }`. Those two `'test'` strings are dummy offline values, not a secret and not `AWS_*` variables: the fake answers before any signing or network call, so this is not a conflict with AGENTS R36 or R37. A middleware `fake` is added with `client.middlewareStack.add`, at step `initialize`, priority `high`, name `fakeConverse`; cast it to the type `middlewareStack.add` expects, as `attachReplay` does (`@smithy/types` is not a dependency). `fake` records `args.input` and `context.commandName` and returns `Promise.resolve({ output: OUT, response: {} })` without calling `next` (global rule "Fakes in tests"). `OUT` is a `ConverseCommandOutput`: `{ $metadata: {}, output: { message: { role: 'assistant', content: [{ text: REPLY }] } }, stopReason: 'end_turn', usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 }, metrics: { latencyMs: 1 } }`. No network, no AWS.

**Tests** (import the code under test from `../src/bedrock.ts`; `route.test.ts` already imports the route):
- `H` is `fixtures/reports/hero.sample.json`. In `bedrock.test.ts`, define a helper that reads it with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures; path `import.meta.dirname` + `'/../../../fixtures/reports/hero.sample.json'`) and gives the parsed value a type assertion to `CauseReport` (a type-only import from `@btm/shared`; CONTRACTS 2.4). In `route.test.ts`, use the helper already in that file. Call it inside each test that needs `H`, never at module top level.
- `W` is `H.wording`; each test that uses `W` first runs `assert.ok(W !== null)`, which narrows its type to `BedrockWording`. `I` is `W.input`. `REPLY` in BW1 and BW5 is `W.reply`, after `assert.ok(typeof W.reply === 'string')`.
- Each BW test builds its own fake client (rule 6) inside the test. BW5 never reads what an earlier test left behind.
- A response body in `route.test.ts` is parsed with a type assertion: `as { wording: BedrockWording | null }` (CONTRACTS 2.4).

`packages/causes/test/bedrock.test.ts`:

| Test | Input | Exact expected output |
|---|---|---|
| BW1 | a fake that answers `REPLY` (`W.reply`); `wordWithBedrock(H, { client, modelId: 'test-model' })` | `modelId: 'test-model'`, `input` deep-equals `I`, `reply === REPLY`, `accepted: true`, `rejectedBecause: null`, `shown === REPLY`, `typeof ms === 'number'` |
| BW2 | a fake that answers `REPLY`, which here is `'This proves that capitals break sign-in.'` | `reply === REPLY`, `accepted: false`, `rejectedBecause: "word 'proves' is not allowed"`, `shown === H.sentence` |
| BW3 | the fake returns a `Promise` that never settles; `timeoutMs: 50` | `reply: null`, `accepted: false`, `rejectedBecause: 'timeout after 50 ms'`, `shown === H.sentence` |
| BW4 | the fake returns `Promise.reject(Object.assign(new Error('denied'), { name: 'AccessDeniedException' }))` | `reply: null`, `accepted: false`, `rejectedBecause: 'error AccessDeniedException'`, `shown === H.sentence` |
| BW5 | its own fresh fake client answering `REPLY`; `wordWithBedrock(H, { client, modelId: 'test-model' })`; then what that fake recorded | `commandName === 'ConverseCommand'`; input deep-equals `{ modelId: 'test-model', system: [{ text: BEDROCK_SYSTEM_PROMPT }], messages: [{ role: 'user', content: [{ text: JSON.stringify(I) }] }], inferenceConfig: { maxTokens: 200, temperature: 0 } }` |

`services/analyze/test/route.test.ts` (the fakes already in that file, which return `Promise.resolve(<value>)`):

| Test | Input | Exact expected output |
|---|---|---|
| AZ8 | AZ5's deps, `runAnalysis` returns `Promise.resolve({ ...H, wording: null })`, `word` returns `Promise.resolve(W)` | `word` called once; the parsed body's `wording` deep-equals `W`; the report given to `putAnalysis` has that `wording` |
| AZ9 | `runAnalysis` returns `Promise.resolve({ ...H, verdict: 'needs-real-value', wording: null })`, `word` as AZ8 | `word` called 0 times; the parsed body's `wording` is `null` |

**Steps:**
- [ ] 1. Branch (you, 15:30). If A-T11a is merged: `git fetch origin`, then `git switch -c a/A-T11b-bedrock-call origin/main`. If it is not ("Before you start"): `git switch -c a/A-T11b-bedrock-call a/A-T11a-checker`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes `bedrock.test.ts` and adds AZ8, AZ9, plus the stubs (global rule "Checkpoint 1 is tests plus stubs"): `WordingDeps` and a `wordWithBedrock` stub (not `async`; it just throws) in `bedrock.ts`, and their `index.ts` export lines. AZ8 and AZ9 already pass on the merged `route.ts` (it calls `word` only when `word` is set and the verdict is `reproduced`); they pin that before `handler.ts` sets `word`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T11b: Converse call and wording step tests
Changed:
- packages/causes/test/bedrock.test.ts: BW1–BW5 with the fake middleware client
- services/analyze/test/route.test.ts: AZ8, AZ9
- packages/causes/src/bedrock.ts: WordingDeps, wordWithBedrock stub
- packages/causes/src/index.ts: export lines for the two names
Checked: npm test -w @btm/causes -> BW tests fail with "not implemented"; npm test -w @btm/analyze -> AZ8, AZ9 pass
Please run:
  git add packages/causes/test/bedrock.test.ts services/analyze/test/route.test.ts packages/causes/src/bedrock.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T11b pin the Converse call and the wording step"
  git push -u origin a/A-T11b-bedrock-call
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `wordWithBedrock` (rule 4). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T11b: Converse call with timeout
Changed:
- packages/causes/src/bedrock.ts: wordWithBedrock, abort race, never throws
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> BW1–BW5 pass
Please run:
  git add packages/causes/src/bedrock.ts
  git status
  git commit -m "feat(causes): A-T11b Nova wording with a timeout abort"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: AnalyzeFn `word` (rule 5). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T11b: AnalyzeFn wording step
Changed:
- services/analyze/src/handler.ts: Bedrock client with maxAttempts 1, word dependency
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add services/analyze/src/handler.ts
  git status
  git commit -m "feat(analyze): A-T11b add Bedrock wording to reproduced reports"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T11b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0; npm test -w @btm/analyze -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T11b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check`; open PR "A-T11b bedrock-call" by 16:40 (if you branched from `a/A-T11a-checker`, only after A-T11a merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday).
- [ ] 7. **One real call on `btm-a`** (you run this, not the AI): `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`; capture a new ticket (A-T09b step 6); then `curl -s -X POST "<ApiUrl>/api/btm/tickets/<ref>/analyze" | grep -o '"accepted":[a-z]*\|"rejectedBecause":[^,]*'`. Expect `"accepted":true` and `"rejectedBecause":null`, or `"accepted":false` with a reason (then the page shows the template sentence, which is fine). Post the two lines in the chat; Samarth uses this ticket for B-T16.

**Done when:**
- `npm test` prints `ℹ fail 0` in every workspace (BW 5 and AZ 9 included).
- `npm run typecheck` exits 0, and `npm run check` exits 0 with no `error TS` line.
- (You run this, not the AI.) One real call on `btm-a` returned accepted wording, or a rejection with the template sentence shown.

**Do NOT:**
- send values, stand-ins or fingerprints to Bedrock (only `bedrockInputOf`);
- call any model but Nova (`BEDROCK_MODEL_ID` only, R34), or retry;
- call Bedrock from `analyze` or from a test; turn on model invocation logging;
- write `4000` in the code (use `timeoutMs`).

**If stuck (after 2 failed attempts):**
- `AccessDeniedException` on `btm-a`: check `BEDROCK_MODEL_ID` in `.env.local` against the id you recorded in plan §9 item 17, then redeploy. If the Nova Micro id fails, try `global.amazon.nova-2-lite-v1:0` (CONTRACTS 10.5, UNVERIFIED item 1). The page still works with the template sentence.
- BW3 hangs: the race promise must reject on the signal's `abort` event; the timer must call `controller.abort()`.
- TypeScript rejects the fake middleware's return value: type `OUT` as `ConverseCommandOutput` (`import type` from the SDK) with every field of rule 6.
- AZ8 fails typecheck on `W`: the `assert.ok(W !== null)` line is missing before the fake uses it.

**Prompt for your AI (paste as is):**
```text
Task A-T11b (bedrock-call). Card: docs/PLAN-A-engine.md, section "A-T11b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.8 (the @btm/causes and @btm/analyze lists), 3.7 (CauseReport, BedrockInput, BedrockWording), 3.12 (BEDROCK_TIMEOUT_MS, BEDROCK_MAX_TOKENS, BEDROCK_TEMPERATURE), 4.3 (replay-middleware.ts, for the middleware pattern), 4.6, 4.9 AnalyzeFn, 7.2 (BEDROCK_MODEL_ID) and 8.3 (wording). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/bedrock.ts, checker.ts and index.ts, services/analyze/src/handler.ts and route.ts, and services/analyze/test/route.test.ts (its fakes and the helper that reads H).
Touch only the files in the card's "Files" list (AGENTS R1). Tests use the fake middleware, never AWS.
Write the tests from the card's tables first, plus stubs that throw new Error('not implemented') (R4, R15, R25).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order. wordWithBedrock never throws.
Run npm run typecheck, npm run lint, npm test -w @btm/causes and npm test -w @btm/analyze before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
print the step 7 commands for me to run, and draft the PR description (R29).
```

### A-T12: Permalink to the line at the deployed sha (Fri 17:00–18:00 · ~60 min · PR title "A-T12 permalink")

**Why:** "Where it failed" on the ticket page and the GitHub issue link open the exact line at the exact commit that was deployed.

**Before you start:**
- A-T10 merged (real `site`). This card does not use A-T11b's code: branch from an up-to-date `origin/main` (step 1). `GITHUB_REPO` was set by Y-T01a (CONTRACTS 3.12) to `'Yuvii2109/darwaza'`, the Darwaza repo, not the BTM repo. Permalinks open Darwaza's own source at the Darwaza commit. P1 to P5 need no change.
- **Due merged by 18:00** (CONTRACTS 10.3: Samarth's B-T12 uses `permalink` at 19:45). Open the PR by 17:40. If it is not merged by 18:00, ask Yuvraj in the chat to merge it on his evening break; if it is still open at 19:45, tell Samarth (he swaps B-T12 with B-T15).

**Files (touch only these):**
- `packages/shared/src/permalink.ts`, `packages/shared/test/permalink.test.ts`
- `packages/shared/src/index.ts`: exactly one line, `export * from './permalink.ts';` (CONTRACTS 1.4)

**Interfaces:**
- Consumes: `GITHUB_REPO` (CONTRACTS 3.12) and the `SourceSite` type (CONTRACTS 3.1). `permalink.ts` imports `GITHUB_REPO` from `./constants.ts` and `SourceSite` (type-only) from `./types.ts`, never from `@btm/shared` (a package never imports its own root). The stub imports only the `SourceSite` type; `GITHUB_REPO` comes in with the slice that reads it.
- Produces: `permalink(site, sha, repo?)` (CONTRACTS 4.1), used by B-T12 (the Failure and control commit links, and the issue body).

**Behaviour:**
1. `site === null` → `null`. `sha` not matching `/^[0-9a-f]{40}$/` (for example `'unknown'`, or uppercase) → `null`.
2. Otherwise the result is `https://github.com/`, then the repo (the `repo` argument, or `GITHUB_REPO` when it is not given), then `/blob/`, the sha, `/`, `site.path`, `#L` and `site.line` (CONTRACTS 4.1).
3. Pure: no `node:*`, no `process`, no `Buffer`.

**Tests** (`packages/shared/test/permalink.test.ts`; it imports `permalink` from `../src/permalink.ts` and `GITHUB_REPO` from `../src/constants.ts`; `SITE` is `{ fn: 'signIn', path: 'apps/darwaza-api/src/auth/signin.ts', line: 14 }` (the site of CONTRACTS SF1); `SHA` is `'3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b'`):

| Test | Input | Exact expected output |
|---|---|---|
| P1 | `permalink(SITE, SHA, 'ORG/REPO')` | `'https://github.com/ORG/REPO/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/apps/darwaza-api/src/auth/signin.ts#L14'` |
| P2 | `permalink(SITE, 'unknown')` | `null` |
| P3 | `permalink(null, SHA)` | `null` |
| P4 | `permalink(SITE, SHA)` | equals `'https://github.com/' + GITHUB_REPO + '/blob/' + SHA + '/apps/darwaza-api/src/auth/signin.ts#L14'` |
| P5 | `permalink(SITE, SHA.toUpperCase())` | `null` |

**Steps:**
- [ ] 1. Branch (you, 17:00): `git fetch origin`, then `git switch -c a/A-T12-permalink origin/main`. Then `npm ci`. Open a fresh chat with the prompt below.
- [ ] 2. The AI writes the test file from the table, the stub `permalink.ts` (global rule "Checkpoint 1 is tests plus stubs") and the one `index.ts` line. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T12: permalink tests
Changed:
- packages/shared/test/permalink.test.ts: P1–P5
- packages/shared/src/permalink.ts: stub with the contract signature
- packages/shared/src/index.ts: one export line
Checked: npm test -w @btm/shared -> P1–P5 fail with "not implemented"
Please run:
  git add packages/shared/test/permalink.test.ts packages/shared/src/permalink.ts packages/shared/src/index.ts
  git status
  git commit -m "test(shared): A-T12 pin the GitHub permalink"
  git push -u origin a/A-T12-permalink
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. `permalink.ts` (rules 1 to 3). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T12: permalink
Changed:
- packages/shared/src/permalink.ts: permalink
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> P1–P5 pass
Please run:
  git add packages/shared/src/permalink.ts
  git status
  git commit -m "feat(shared): A-T12 permalink to the line at the deployed sha"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 3 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T12: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(shared): A-T12 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. You run `npm run check`; open PR "A-T12 permalink" by 17:40; Samarth approves by reading the diff; Yuvraj merges it (merge commit) in the evening or on a break (Friday).
- [ ] 6. **Link check** (you): take a ticket captured on `btm-a` after A-T10 (A-T10 step 8). Its capsule's `gitSha` is the Darwaza submodule commit (`git -C darwaza rev-parse HEAD`), not a BTM commit. That is the pinned commit `619c1d80cf2df67ee763d3699155ec40bcad1699`, which is already on GitHub in the Darwaza repo, so you push nothing. `git submodule status` prints one line that starts with a space, then `619c1d8` (the same full sha), then ` darwaza`. Open `https://github.com/Yuvii2109/darwaza/blob/<gitSha>/apps/darwaza-api/src/auth/signin.ts#L14` in the browser: line 14 is `    throw new AppError('NO_SUCH_ID', 404);`. When B-T12 shows the link, click it on the ticket page too.

**Done when:** P1 to P5 pass; the link of step 6 opens line 14 at the deployed sha (you check this, not the AI); `npm run check` exits 0.

**Do NOT:** add a second line to `packages/shared/src/index.ts`; accept short or uppercase shas; build links in UI code (B calls `permalink`).

**If stuck (after 2 failed attempts):** GitHub shows 404 for the link: the `gitSha` is not a Darwaza commit. Run `git submodule status`. It must print one line that starts with a space (not `+` or `-`), then `619c1d8`, then ` darwaza`. Compare that sha with the capsule's `gitSha`. If the capsule's `gitSha` is a BTM commit, `scripts/deploy.ts` still passes `git rev-parse HEAD` as `GitSha` instead of `git -C darwaza rev-parse HEAD`: post that for Yuvraj. If `GITHUB_REPO` in `packages/shared/src/constants.ts` is not `'Yuvii2109/darwaza'`, post that for Yuvraj too. The Darwaza repo is public, so being signed out does not matter.

**Prompt for your AI (paste as is):**
```text
Task A-T12 (permalink). Card: docs/PLAN-A-engine.md, section "A-T12". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4 (the packages/shared/src/index.ts row), 2.4, 3.1 (SourceSite), 3.12 (GITHUB_REPO) and 4.1 (permalink.ts, and the SF1 row of site.ts). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/browser-web.instructions.md. The code builds on packages/shared/src/index.ts, constants.ts and types.ts.
Touch only the files in the card's "Files" list; index.ts gets exactly one line (AGENTS R1).
Write the tests from the card's table first, exact values (R4, R15).
Run npm test -w @btm/shared, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then the implementation at CHECKPOINT 2. No node:*, process or Buffer in packages/shared.
Run npm run typecheck, npm run lint and npm test -w @btm/shared before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" test command and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T13a: Deploy btm-live from a fresh clone (Fri 19:00–20:30 · ~90 min · no PR)

**Why:** this is the recovery rehearsal. If `DEPLOY.md` and `RECOVERY.md` alone can rebuild the live stack on Friday night, they can rebuild it during judging. Samarth's web build (B-C06) waits for this deploy.

**Before you start:**
- A-T09b to A-T12 merged (or the F1 fallback is in place). Yuvraj merges Friday's PRs in the evening; if they are not merged yet, ask him in the team chat and wait for his "merged" post.
- Merged: B-T11a (CDN block of `template.yaml`, Fri 15:00), B-T11b (`scripts/deploy-web.ts`, Fri 16:00), Y-T02 and Y-T03 (`npm run deploy`, `docs/DEPLOY.md`), Y-T09 (`docs/RECOVERY.md`). If one of them is not merged at 19:00, post its ID in the team chat for its owner and start anyway with what is merged. If B-T11a or B-T11b is not merged, still deploy at step 3, but post `Deployed btm-live at <sha> (no CDN yet)`, so Samarth does not start B-C06. When it merges, run `git switch main`, `git pull`, `npm ci` and step 3 again in `~/btm-live-clone`, then post the plain `Deployed btm-live at <sha>` line; B-C06 starts from that one. If it is still not merged at 20:30, post that in the chat for Samarth.
- Samarth is online: his B-C06 starts when you post `Deployed btm-live at <sha>`, by 20:30.

**Files (touch only these):** none in the repo. Your local `.env.local` in the fresh clone (never committed). Doc problems you find go into a scratch note outside the repo; A-T13b turns them into a PR.

**Interfaces:**
- Consumes: `npm run deploy` (Y-T02), `npm run deploy-web` (B-T11b, only as the fallback of step 5), `replay.env.json` (Y-T02), the stack outputs of CONTRACTS 7.3.
- Produces: the `btm-live` stack (everyone uses it from Saturday), its `ApiUrl` and `WebUrl` (README, judges).

**Behaviour (rules you follow):**
1. Follow only `DEPLOY.md` and `RECOVERY.md`. Do not use your memory or your normal clone. Every time a step is wrong, missing or unclear, write down the step number and the exact fix in a scratch note outside the repo.
2. `btm-live` is deployed only from a clean, pushed `main` (plan §8 rules). The fresh clone `~/btm-live-clone` is used for every `btm-live` deploy from now on: always run `git switch main`, `git pull`, `git submodule update --init` and `npm ci` there first. The submodule step puts `darwaza/` back on the commit `main` records. Without it, `scripts/deploy.ts` refuses with the dirty-tree message (` M darwaza`).
3. The alarm emails in `.env.local` are the three teammates' own addresses, which each of them agreed to. They are never committed, pasted or shown on screen.
4. You never edit `template.yaml` or `scripts/` (R21, R33). A problem there is posted for Samarth (CDN block, `deploy-web.ts`) or Yuvraj (Saturday).

**Steps (you run these, not the AI; the AI only helps read an error):**
- [ ] 1. `cd ~` and `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git btm-live-clone`. This is the BTM repo. Never clone `<GITHUB_REPO>`: it is now `Yuvii2109/darwaza`. Then `cd btm-live-clone` and `git submodule status`: it must print one line that starts with a space (not `-` or `+`), then `619c1d8`, then ` darwaza`. Do not clone inside your normal clone.
- [ ] 2. Follow `DEPLOY.md` from its first step: `npm ci`, then `.env.local` with `TEAM_ACCOUNT_ID`, `BTM_STACK=btm-live`, `BEDROCK_MODEL_ID`, `ALARM_EMAIL_1`, `ALARM_EMAIL_2`, `ALARM_EMAIL_3` (CONTRACTS 7.4). `git status` must print nothing (the file is git-ignored).
- [ ] 3. `npm run deploy -- --stack btm-live`. Expect `Deployed btm-live at <sha>`. Post that exact line in the team chat at once: Samarth's B-C06 starts from it. If B-T11a or B-T11b is not merged yet, post `Deployed btm-live at <sha> (no CDN yet)` instead ("Before you start"). If the template already has the SNS topic, each teammate clicks "Confirm subscription" in the email AWS sends.
- [ ] 4. `aws cloudformation describe-stacks --profile btm --stack-name btm-live --query "Stacks[0].Outputs"`. Note `ApiUrl` and `WebUrl`. Put `BTM_API_URL=<ApiUrl>` in this clone's `.env.local`.
- [ ] 5. Web build: Samarth runs `npm run deploy-web -- --stack btm-live` in B-C06 after you post `Deployed btm-live`. You run the same command from this clone only if Samarth's run fails for 30 minutes. Expect `Web deployed: https://<id>.cloudfront.net`.

**Done when:** `Deployed btm-live at <sha>` is in the chat by 20:30, from a clean `main` in `~/btm-live-clone`; `ApiUrl` and `WebUrl` are noted; the scratch note lists every doc problem (or says "none").

**Do NOT:** deploy `btm-live` from a dirty tree or a feature branch; run `sam deploy` directly (R32); show `.env.local`, the account id or alarm emails on screen; edit `template.yaml` or `scripts/`.

**If stuck (after 2 failed attempts):**
- `npm ci` fails with an error naming `darwaza/apps/darwaza-api` or `darwaza/apps/darwaza-web`: the clone has an empty `darwaza/` folder because it was cloned without `--recurse-submodules`. Run `git submodule update --init` in the clone, check `git submodule status` as in step 1, then run `npm ci` again. Never edit, commit or check out anything else inside `darwaza/`.
- The deploy fails: follow `RECOVERY.md`. Post the `deploy:` line and the last 20 lines of SAM output for Samarth. If it still fails at 22:00, F2 fails: all three fix MVP-core Sat 09:00–11:00, S1 moves to 13:00, stretch items 4 to 7 are cut (plan §8).
- `deploy-web` says the stack has no web bucket: the CDN block is missing from the deployed template (B-T11a); post it to Samarth.

**Prompt for your AI:** none. You run every command yourself (AGENTS R28).

### A-T13b: Smoke tests on btm-live, doc fixes and F2 (Fri 20:30–22:30 · ~120 min · PR title "A-T13b live-rehearsal", only if docs need fixes)

**Why:** MVP-core must work on the live URL twice, signed out, and the laptop replay under Finch must reproduce a real ticket (MVP step 6). Any doc step that was wrong last hour is fixed tonight.

**Before you start:**
- A-T13a done (`btm-live` deployed, posted). Samarth's B-C06 web build is running or done.
- Merged: B-T13 (`npm run btm -- pull`, Fri 17:15) and B-T14 (`npm run btm -- replay`, Fri 19:45). Your `~/btm-live-clone` was made at 19:00, before B-T14 may have merged, so step 7 starts with `git pull` and `npm ci` there. If B-T14 is still not merged at 21:30, skip step 7 and post `BLOCKED: B-T14 not merged` in the chat. Finch running (`finch vm status`).
- **Due 22:30** (F2, CONTRACTS 10.3). If step 8 has doc fixes, open its PR by 22:10.
- The step numbers continue from A-T13a (steps 1 to 5), so this card's steps start at 6. "A-T13b step 6" and "A-T13b step 7" in PLAN-B point here.

**Files (touch only these):** `docs/DEPLOY.md` and `docs/RECOVERY.md`, only for the fixes in A-T13a's scratch note (Yuvraj owns them; this card lists them; Samarth approves today).

**Interfaces:**
- Consumes: `btm-live` and `~/btm-live-clone` (A-T13a), `npm run btm -- pull` (B-T13), `npm run btm -- replay` (B-T14), `replay.env.json` (Y-T02).
- Produces: gate F2, and the doc fixes.

**Behaviour (rules you follow):** rules 1 to 4 of A-T13a. If the web build is not up at 20:45, do step 7 first, with a ref from a sign-in with capitals against `btm-live`'s `ApiUrl` (the two `curl` lines of A-T09b step 6).

**Steps (you; the AI only writes the doc fixes of step 8):**
- [ ] 6. **Smoke test, MVP-core (plan §2.1 steps 1 to 7), with Samarth, in a signed-out incognito window on `WebUrl`:** sign up `test.user@example.com`; sign in `Test.User@Example.com` → "No account with this email"; the consent preview shows no real email; **Send to developers**; the ticket page shows the steps, fingerprint, stand-ins, tape, probe and `signin.ts:14`; **Find causes** fills the table; **Delete now** removes it. Do it twice. Copy the ref of a third, undeleted ticket for step 7.
- [ ] 7. **Finch smoke test** (this clone; you run this, not the AI): first, in `~/btm-live-clone`, run `git switch main`, `git pull`, `git submodule update --init` and `npm ci` (B-T14 merged after your 19:00 clone; A-T13a rule 2), and check that `npm run btm -- help` lists `pull` and `replay`. If B-T14 is not merged yet, do step 6 or step 8 meanwhile and come back; if it is still not merged at 21:30, skip step 7 and post `BLOCKED: B-T14 not merged` in the chat. Then `npm run btm -- pull <ref>` prints `Wrote events/<ref>.json: 1 DB call, 1 probe, ...`. Then `sam build --build-in-source && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json`. Expect one log line with `"tag":"BTM_REPLAY"` and `"result":"reproduced"`, and the 404 body `{"code":"NO_SUCH_ID","message":"No account with this email"}`. Then `npm run btm -- replay <ref>` ends with `Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)`. Time the Finch run (for A-T14b).
- [ ] 8. **Doc fixes** (only if A-T13a's scratch note is not empty). In your normal clone: `git fetch origin`, then `git switch -c a/A-T13b-live-rehearsal origin/main`. Then `npm ci`. The AI edits only the noted steps in `docs/DEPLOY.md` and `docs/RECOVERY.md`. This is a docs-only change, so there is no test commit. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T13b: deploy doc fixes from the btm-live rehearsal
Changed:
- docs/DEPLOY.md: <each fixed step, one line each>
- docs/RECOVERY.md: <each fixed step, or "no change">
Checked: every changed step was run tonight in ~/btm-live-clone and worked as written
Please run:
  git add docs/DEPLOY.md docs/RECOVERY.md
  git status
  git commit -m "docs(docs): A-T13b fix deploy steps found in the btm-live rehearsal"
  git push -u origin a/A-T13b-live-rehearsal
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
  Open PR "A-T13b live-rehearsal" by 22:10; Samarth approves by reading the diff; Yuvraj merges it (merge commit) by 22:30. Mark it "Yuvraj please re-check: DEPLOY.md" (REVIEW-CHECKLIST 9 item 8).
- [ ] 9. **F2 (22:30):** post in the team chat: `Deployed btm-live at <sha>`, `WebUrl` (it goes in the README anyway), "MVP-core twice: OK", and the `BTM_REPLAY` line from step 7.

**Done when:** MVP-core worked twice, signed out, on `WebUrl`; the `BTM_REPLAY` line shows `"result":"reproduced"`; any doc fixes are merged; your F2 post is in the chat.

**Do NOT:** deploy anything in this card (A-T13a did); show `.env.local`, the account id or alarm emails on screen; open CloudWatch Live Tail; edit `template.yaml` or `scripts/`; let the AI edit any doc step you did not note.

**If stuck (after 2 failed attempts):**
- `sam local invoke` cannot find a container runtime: `finch vm start`, then try again; if Finch still fails, use Docker Desktop (free for students, plan §13.4) and note it in the README.
- The `BTM_REPLAY` line says `not-reproduced`: run `npm run btm -- replay <ref>` and compare its last line with the ticket's signature. A different line number means this clone's Darwaza code differs from the deployed code. Run `git submodule status`: it must print one line that starts with a space, then `619c1d8`, then ` darwaza`. If it starts with `+` or `-`, run `git submodule update --init`, then `sam build --build-in-source` again. Never edit files under `darwaza/`.
- MVP-core fails on `WebUrl` at 22:00: F2 fails: all three fix MVP-core Sat 09:00–11:00, S1 moves to 13:00, stretch items 4 to 7 are cut (plan §8).

**Prompt for your AI (paste as is; only for step 8, the doc fixes):**
```text
Task A-T13b (live-rehearsal), step 8 only. Card: docs/PLAN-A-engine.md, section "A-T13b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0 and sections 2.4, 2.7, 7.3 and 7.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers docs/). The edits build on docs/DEPLOY.md and docs/RECOVERY.md as they are on main.
Edit only docs/DEPLOY.md and docs/RECOVERY.md, only the steps I list from my notes. Change nothing else.
Each fix must say exactly what I ran tonight. No account id, no stack URL, no email address (R37).
Stop at CHECKPOINT 1 with the AGENTS R27 block and wait for "committed".
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run npm run check, show the output, and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T14a: MVP gaps (Sat 09:00–09:45 · ~45 min · one fix PR per gap)

**Why:** S1 at 11:00 needs MVP-core and MVP-show to work on `btm-live`. Gaps found at F2 or in Yuvraj's morning review are fixed first, each with a test.

**Before you start:** F2 result known. Yuvraj reviews Friday's merges at 08:30; his fix requests come first.

**Files (touch only these):** for each MVP gap in your own files: the file with the gap and its test file, on one branch per gap, `a/A-T14a-fix-<slug>`. Never a file under `darwaza/`. That is the read-only Darwaza submodule, frozen during the event.

**Interfaces:**
- Consumes: the F2 notes (A-T13b) and Yuvraj's review comments.
- Produces: one fix PR per gap.

**Behaviour:**
1. **MVP gaps.** Take only gaps in your files from the F2 notes and Yuvraj's review. Each gets a test that fails first (`test(<scope>): A-T14a ...`), then `fix(<scope>): A-T14a ...`, one PR each, Yuvraj reviews.
2. A gap in someone else's file is posted to its owner with the exact failing step; you do not fix it. Nobody fixes a gap inside Darwaza's own code (`darwaza/**`) during the event. Post the failing step to Yuvraj. Any workaround goes in BTM code (for example `apps/darwaza-btm/src/btm-options.ts`, owned by Yuvraj), never in `darwaza/`.
3. At 09:45, stop: an unfinished gap stays on its branch, and you post it in the chat; A-T14b's 10:00 deploy does not wait for it.

**Steps (you, with the AI for each fix):**
- [ ] 1. List the gaps in your files in the chat, one line each.
- [ ] 2. One gap at a time, about 20 minutes each, so at most two fit before 09:45; write the rest in your scratch note and park them (rule 3). For each gap: `git fetch origin`, then `git switch -c a/A-T14a-fix-<slug> origin/main`. Then `npm ci`. Open a fresh chat with the prompt below, with the gap filled in. The AI writes one test that fails because of the gap (plus a stub only if the test needs a new export). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T14a fix-<slug>: failing test for <the gap>
Changed:
- <test file>: <new row ID>, fails because of the gap
- <src file>: stub for <new export> (only if the test needs a new export)
Checked: npm test -w <workspace> -> <new row ID> fails: <the failure line>
Please run:
  git add <test file> <src file, only if a stub was added>
  git status
  git commit -m "test(<scope>): A-T14a pin <the gap>"
  git push -u origin a/A-T14a-fix-<slug>
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. The AI makes the smallest fix in the file with the gap. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T14a fix-<slug>: <the gap> fixed
Changed:
- <src file>: <the fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w <workspace> -> <new row ID> passes, ℹ fail 0
Please run:
  git add <src file>
  git status
  git commit -m "fix(<scope>): A-T14a <what>"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. You run `npm run check`; open PR "A-T14a fix-<slug>" right after COMMIT 2 (the first one by 09:25); Yuvraj reviews by reading the diff and merges it (merge commit) by 09:45. A fix not merged by 09:45 stays open and is posted as parked (rule 3).

**Done when:** every gap in your files has a merged fix PR or is posted as parked at 09:45.

**Do NOT:** fix a gap without a failing test first; touch another owner's file; edit any file, commit, or run any git command other than `git submodule status` inside `darwaza/`; touch Darwaza's `demo/fixed` branch.

**If stuck (after 2 failed attempts):** park the gap at 09:45 (rule 3) and ask Yuvraj in the chat which fallback of plan §8 applies.

**Prompt for your AI (paste as is; one gap per chat):**
```text
Task A-T14a fix: <one line naming the gap>. Card: docs/PLAN-A-engine.md, section "A-T14a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, section 2.4, and section <the CONTRACTS section that specifies the file with the gap>. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/<engine or browser-web>.instructions.md (engine for packages/replay, packages/causes and services/analyze; browser-web for packages/shared). The code builds on <the file with the gap> and <its test file>.
Branch a/A-T14a-fix-<slug>. Touch only the file with the gap and its test file (R1).
First write one test that fails because of the gap; run it; stop at CHECKPOINT 1 and wait for "committed".
Then the smallest fix that makes it pass; run npm run typecheck, npm run lint and the workspace's npm test, and put each result on the Checked line;
message fix(<scope>): A-T14a <what>; stop at CHECKPOINT 2.
Never edit any file under darwaza/ (the read-only Darwaza submodule) and never run a git command there except git submodule status.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run npm run check, show the output, and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T14b: The btm-live redeploy, the btm-fixed stack and the Finch take (Sat 09:45–11:00 · ~75 min · no PR for `demo/fixed`)

**Why:** Yuvraj's alarms and ControlFn (Y-T10a) reach `btm-live` only through your deploy from `main`. The video's payoff is Tanvi signing in with capitals on a stack built from the one-line fix (MVP step 11), and the Finch take (404 → fix → `sam build` → 200, MVP step 12) must work the first time on Sunday.

**Before you start:**
- A-T14a done or parked. `~/btm-live-clone` from A-T13a, with `ALARM_EMAIL_1..3` already in its `.env.local`.
- Y-T10a's PR is open (Yuvraj asks you to approve it; it merges by 10:00). Y-T10a needs your `btm-live` deploy from `main` for its LV1 to LV7 checks (PLAN-Y Y-T10a).
- **09:45, Y-T10a review (REPO-SETUP 6.6).** Read Y-T10a's diff in the GitHub "Files changed" tab and wait for green CI. Approve, or request changes with the exact line. Never check the branch out or run it. Then wait for Yuvraj's "Y-T10a merged" post: step 1 starts right after it.
- Darwaza's fix already exists. Yuvraj created branch `demo/fixed` and tag `demo-fixed-2026-12-17` in the Darwaza repo on Thursday evening. Open `https://github.com/Yuvii2109/darwaza/compare/619c1d80cf2df67ee763d3699155ec40bcad1699...demo-fixed-2026-12-17`: it must show 1 changed file, `apps/darwaza-api/src/auth/signin.ts`, with 1 addition and 1 deletion on line 10. If the page is a 404, ask Yuvraj in the chat before step 2. You never edit `signin.ts` or anything under `darwaza/`.

**Files (touch only these):** none that you write. On the BTM branch `demo/fixed` (never merged), the only change is the submodule pointer `darwaza`, moved to tag `demo-fixed-2026-12-17` (step 2). `darwaza/apps/darwaza-api/src/auth/signin.ts` is Darwaza's file. Yuvraj already fixed it on Darwaza's own `demo/fixed` branch; never edit it.

**Interfaces:**
- Consumes: `btm-live` and `~/btm-live-clone` (A-T13a), Y-T10a on `main`, `npm run deploy`, `npm run deploy-web -- --stack <name>` (CONTRACTS 7.4), `npm run btm -- pull`.
- Produces: `btm-live` with Y-T10a's ControlFn and alarms; the `btm-fixed` stack and its `WebUrl` (video); a rehearsed command list for the Finch take (Yuvraj records it on Sunday).

**Behaviour:**
1. **`btm-live` redeploy (about 10:00) is step 1.** Start it right after Yuvraj posts "Y-T10a merged" in the chat. Only from a clean, pulled `main` in `~/btm-live-clone`. Post `Deployed btm-live at <sha>`; Yuvraj then runs LV1 to LV7 by 10:45, before S1 at 11:00. Each teammate clicks "Confirm subscription" in the SNS email. If Y-T10a is not merged at 10:15, do steps 2 to 6 first and deploy `btm-live` by 10:40 at the latest. In that case do steps 2 to 6 in a second clone, `~/btm-fixed-clone` (step 2), so `~/btm-live-clone` stays on a clean `main` for the `btm-live` deploy and no branch switch happens under a deploy.
2. **The fix on `demo/fixed`:** Yuvraj made it in the Darwaza repo. On tag `demo-fixed-2026-12-17`, line 10 of `apps/darwaza-api/src/auth/signin.ts` reads `  const key = { pk: 'ACCT#' + email.trim().toLowerCase(), sk: 'ACCOUNT' };`, the same normalisation as Darwaza's `signUp` (`signup.ts` line 15). No line was added, so the `throw` stays on line 14. You change no Darwaza file. Your BTM branch `demo/fixed` only points the `darwaza` submodule at that tag (step 2).
3. Both `demo/fixed` branches are pushed so their commits exist on GitHub: Darwaza's (made by Yuvraj) and BTM's (made by you in step 2). Neither is ever opened as a PR or merged. No CI runs on them. BTM's CI triggers are in CONTRACTS 2.9. Darwaza's `.github/workflows/ci.yml` runs only on `pull_request` and on `push` to `main`. On Darwaza's `demo/fixed`, Darwaza's own tests DZ8 and DZ10b fail by design; nobody runs them.
4. `btm-fixed` gets its web build from `demo/fixed` with `npm run deploy-web -- --stack btm-fixed` (CONTRACTS 7.4). Never change `BTM_STACK` in `.env.local` for this.
5. **Accounts expire after 1 day** (AT1 TTL). Sign up again on `btm-fixed` on Sunday before recording.
6. Both deploy scripts refuse a dirty tree (CONTRACTS 7.4). Run every deploy right after `git status` shows a clean tree. A submodule checked out at a different commit from the one the branch records also makes the tree dirty (` M darwaza`). Run `git submodule update` after every `git switch` between `main` and `demo/fixed`.

**Checks:**

| Check | Command or action | Exact expected result |
|---|---|---|
| FX1 | `git diff main demo/fixed --stat` (after COMMIT 1, step 4) | one entry, ` darwaza \| 2 +-` (the table shows `\|` for the pipe character), and `1 file changed, 1 insertion(+), 1 deletion(-)`. Only the submodule pointer changes. The Darwaza-side diff (1 line of `apps/darwaza-api/src/auth/signin.ts`) is the compare page in Before you start |
| FX2 | `curl -s -X POST "<btm-fixed ApiUrl>/api/app/signup" -H "content-type: application/json" -d '{"email":"test.user@example.com","name":"Test User"}'` | 201 body, or 409 `ALREADY_REGISTERED` |
| FX3 | the same sign-in with `{"email":"Test.User@Example.com"}` | 200 `{"userId":"u_...","name":"Test User","flat":"D-..."}` |
| FX4 | `WebUrl` of `btm-fixed`, incognito, sign in with capitals | Home's title reads `Welcome, Test` (Darwaza shows only the first word of the name: `welcomeText` in `darwaza/apps/darwaza-web/src/copy.ts`) |
| FX5 | Finch take rehearsal (step 6) | 404 before the fix, 200 after, each `sam local invoke` under 60 s |

**Steps (you run these, not the AI):**
- [ ] 1. **About 10:00, `btm-live` redeploy (rule 1).** Right after Yuvraj posts "Y-T10a merged" in the chat: in `~/btm-live-clone`, run `git switch main`, `git pull`, `git submodule update --init`, `npm ci`, `git status` (clean), `npm run deploy -- --stack btm-live` → `Deployed btm-live at <sha>`. Post exactly that line in the team chat; Yuvraj runs LV1 to LV7 by 10:45. Confirm the SNS subscription email. If Y-T10a is not merged at 10:15, do steps 2 to 6 first and come back here; deploy `btm-live` by 10:40.
- [ ] 2. Work in `~/btm-live-clone`, or, in the fallback of rule 1, in a second clone: `cd ~`, `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git btm-fixed-clone` (the BTM repo, never `<GITHUB_REPO>`), `cd btm-fixed-clone`, `cp ~/btm-live-clone/.env.local .env.local` (the file is git-ignored and never committed). Then run `git switch main`, `git pull`, `git submodule update --init`, `npm ci`, `git switch -c demo/fixed`. Then point the submodule at Yuvraj's fix: `git -C darwaza fetch --tags origin`, then `git -C darwaza checkout demo-fixed-2026-12-17`. Check that `sed -n 10p darwaza/apps/darwaza-api/src/auth/signin.ts` prints `  const key = { pk: 'ACCT#' + email.trim().toLowerCase(), sk: 'ACCOUNT' };`. Run `git diff --stat` → ` darwaza | 2 +-` and `1 file changed, 1 insertion(+), 1 deletion(-)`. Edit no file. You run these by hand; no AI runs them.
- [ ] 3. **COMMIT 1** (on `demo/fixed`):
```text
CHECKPOINT 1 of A-T14b: point darwaza at the one-line fix, demo/fixed only
Changed:
- darwaza (submodule pointer): pre-event-2026-12-16 -> demo-fixed-2026-12-17
Checked: git diff --stat -> 1 file changed, 1 insertion(+), 1 deletion(-)
Please run:
  git add darwaza
  git status
  git commit -m "chore(repo): A-T14b point darwaza at demo-fixed (demo/fixed only)"
  git push -u origin demo/fixed
git status must list only `modified: darwaza (new commits)` under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Run FX1 now that COMMIT 1 exists. Then run `git switch demo/fixed`, `git submodule update`, `git status` (clean). Then `git submodule status` must print a line that starts with a space and the `demo-fixed-2026-12-17` commit: not `619c1d80cf2df67ee763d3699155ec40bcad1699`, and no `+` in front. Then `npm run deploy -- --stack btm-fixed` → `Deployed btm-fixed at <sha>`. Then `npm run deploy-web -- --stack btm-fixed` → `Web deployed: https://<id>.cloudfront.net`.
- [ ] 5. FX2 to FX4.
- [ ] 6. **Finch take rehearsal** (FX5), in this clone, timed:
  1. `git switch main`, then `git submodule update`. `git submodule status` must print one line that starts with a space, then `619c1d8`, then ` darwaza`.
  2. `npm run btm -- pull <a btm-live hero ref>`.
  3. `sam build --build-in-source && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json` → 404 and `"result":"reproduced"`.
  4. `git switch demo/fixed`, then `git submodule update` (darwaza is now at `demo-fixed-2026-12-17`).
  5. `npm run btm -- pull <the same ref>`, then `sam build --build-in-source && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json` → `"statusCode": 200`. The `BTM_REPLAY` line now says the request passed.
  6. At the end: `git switch main`, then `git submodule update`.
  Write the exact command list, including every `git submodule update` line, into the team chat for Yuvraj's Sunday recording.
- [ ] 7. **S1 (11:00):** post `btm-fixed: sign-in with capitals -> 200` and the FX5 timings.

**Done when:** `Deployed btm-live at <sha>` for Y-T10a's merge is in the chat; FX1 to FX5 hold; `btm-fixed` answers the hero sign-in with 200; the command list is in the chat.

**Do NOT:** open a PR from either `demo/fixed` (BTM's or Darwaza's) or merge it; commit a `darwaza` submodule pointer change on any branch except BTM's `demo/fixed`; edit any file under `darwaza/`; deploy `btm-live` from `demo/fixed` or from any branch but a pulled `main`; check out or run Y-T10a's branch (REPO-SETUP 6.6); change `BTM_STACK` in `.env.local`; record anything on screen that shows `.env.local`.

**If stuck (after 2 failed attempts):** `deploy: the working tree is not clean` → run `git status`. If it lists ` M darwaza` or `modified: darwaza (new commits)`, run `git submodule update`. On BTM's `demo/fixed`, only the `darwaza` pointer may differ from `main`. FX3 still returns 404: on `demo/fixed`, `sed -n 10p darwaza/apps/darwaza-api/src/auth/signin.ts` must print the `.trim().toLowerCase()` line, and `git submodule status` must not start with `+`. Then deploy again from `demo/fixed`. `sam local invoke` after the fix still returns 404: you forgot `git submodule update` or `sam build` after `git switch`. The `btm-live` deploy fails twice: phone Yuvraj and do steps 2 to 7 meanwhile.

**Prompt for your AI:** none. Every step deploys or uses your AWS profile, and the AI never runs `aws`, `sam` or a deploy (AGENTS R28). For an MVP gap, use A-T14a's prompt.

### A-T15: The honest card for bug #6 (Sat 11:00–11:45 · ~45 min · PR title "A-T15 honest-card")

**STRETCH: start only after gate S1.**

**Why:** when the stand-ins cannot reproduce a bug, BTM must say so and name what it would need (the real domain), instead of guessing (plan §6.3 #6).

**Before you start:**
- S1 passed. A-T05 merged. A-T15 is the first card of the `packages/causes` chain (global rule "Saturday chains"), so it branches from an up-to-date `origin/main` (step 1). A-T16b stacks on this branch if this PR is still open at 12:40.
- Y-T12 (scene facts, the `DISPOSABLE_EMAIL` capture code and the `disposable-domains` value list in `apps/darwaza-btm/src/btm-options.ts`; the disposable check itself is already in Darwaza, `darwaza/apps/darwaza-api/src/auth/signup.ts` lines 17–18, live since the first deploy) lands at 13:30; you need it only for the end-to-end check (step 8). If it is late, the unit tests are enough to merge.
- **Due merged by 11:45** (CONTRACTS 10.3: Samarth's B-T17 shows the honest card). Open the PR by 11:25. If CHECKPOINT 4 is not committed by 11:45, open the PR as a draft, post it in the chat, and finish it in the 13:30–14:15 gap; A-T16a does not depend on this card, and A-T16b, stacked on this branch, merges right after it (A-T16b "Before you start").

**Files (touch only these):**
- `packages/causes/src/sentences.ts` (`honestCard`), `analyze.ts` (V6 path)
- `packages/causes/src/index.ts`: only if its `sentences.ts` line is not `export * from './sentences.ts';`; then add `honestCard` to that line and change nothing else
- `packages/causes/test/fixtures/disposable-handler.ts` (new, test-only, same pattern as CONTRACTS 9.1)
- `packages/causes/test/honest.test.ts`

**Interfaces:**
- Consumes: `HonestCard`, `SceneFacts` (CONTRACTS 3.5, 3.7), rule 9 of CONTRACTS 3.7.2; `analyze` and `AnalyzeOptions` (CONTRACTS 4.5; already in `analyze.ts`); `NAMES_PER_FLIP` (CONTRACTS 3.12); in the fixture, `AppError` and `jsonResult` (CONTRACTS 4.1).
- Produces: `honestCard(capsule, field, rows, namesPerFlip)` (CONTRACTS 4.5); `report.honest` for verdict `needs-real-value`, used by B-T17.

**Packages:** none new. Add no other dependency.

**Behaviour:**
1. The field word (`<fieldWord>` in rule 3) is the last segment of `field` (CONTRACTS 4.5: `email`), or `value` when `field` is `''`. **Internal choice (Sachin's; not in CONTRACTS)**: the word `value`. It only adds a word inside `packages/causes`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description.
2. `title` is `Not reproduced with stand-ins (0/<namesPerFlip>).`, plus ` No flip changes anything.` when every row with `runs > 0` has `failed === 0`.
3. `lines[0]` is `A value-based rule is likely. Checking it needs the real <fieldWord> domain, which we never stored.` when `capsule.sceneFacts[field]?.matchedAppValueList === true`; otherwise `A value-based rule is likely. Checking it needs the real <fieldWord>, which we never stored.` (CONTRACTS 3.7.2 rule 9; `matchedAppValueList` is the only domain signal a capsule stores.)
4. `lines[1]` is `Kept: length, capitals, dots, script. Not kept: the actual domain.`
5. `facts`, in this order, each only when its boolean in `capsule.sceneFacts[field]` is defined: `{ label: 'public webmail', value }` from `domainIsPublicWebmail`, `{ label: 'reserved/test domain', value }` from `domainIsReservedOrTest`, `{ label: 'matched a value list the app registered', value }` from `matchedAppValueList`; `value` is `'yes'` or `'no'`.
6. `kept: ['length', 'capitals', 'dots', 'script']`, `notKept: ['the actual domain']`, `nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).'`
7. For V6 (verdict `needs-real-value`) only, `analyze` sets `honest` to `honestCard(capsule, field, rows, NAMES_PER_FLIP)`; every other verdict keeps `honest: null`.
8. **Fixture** `disposable-handler.ts` (test-only, the same pattern as CONTRACTS 9.1): exports `DISPOSABLE_TEST_SIGNATURE` (the string `'DISPOSABLE_EMAIL @ signUp, packages/causes/test/fixtures/disposable-handler.ts:14'`), `disposableTarget` and `disposableTestCapsule()`.
   - The app parses the event's body as JSON (a missing body counts as `null`), with a type assertion to `JsonValue` (CONTRACTS 2.4). If the body has no string `email`, it throws `BAD_EMAIL` (400). Otherwise it returns the result of `signUp` with that email; `signUp` is a module-level async function named exactly `signUp`.
   - In `signUp`, the domain is the text after the last `@` of the trimmed, lowercased email. When the domain is in a one-entry list holding `mailinator.com`, it throws `AppError` with code `DISPOSABLE_EMAIL` and status 400, and that `throw` is on line 14 of the file (pad with comment lines if needed). Otherwise it returns `jsonResult` with status 201 and the body `{ ok: true }`. No table access.
   - `disposableTarget` is the `ReplayTarget` (CONTRACTS 3.10) of this app, with `btmOptions` `{ app: 'darwaza', captureCodes: ['DISPOSABLE_EMAIL'], tables: { AppTable: 'AppTable' } }`.
   - `disposableTestCapsule()` reads `fixtures/capsules/hero.sample.json` inside the function on every call, with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures; path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'`) and a type assertion to `Capsule` (CONTRACTS 2.4). It returns that fresh copy with `signature: DISPOSABLE_TEST_SIGNATURE`, `site: { fn: 'signUp', path: 'packages/causes/test/fixtures/disposable-handler.ts', line: 14 }`, `response: { statusCode: 400, code: 'DISPOSABLE_EMAIL' }`, `sceneFacts: { 'request.body.email': { domainIsPublicWebmail: false, domainIsReservedOrTest: false, matchedAppValueList: true } }`.
   - Why it works: stand-in domains are reserved (`example.com`, `.test`), so the stand-ins never hit the list, every replay passes, and the verdict is V6. That is bug #6 exactly.

**Tests** (`packages/causes/test/honest.test.ts`; it imports `analyze` and `honestCard` from `../src/index.ts`, `disposableTarget` and `disposableTestCapsule` from `./fixtures/disposable-handler.ts`, and `heroTarget` and `heroTestCapsule` from `./fixtures/hero-handler.ts`). Inside each test that needs them:
- `D` is `disposableTestCapsule()`.
- `options` is `{ analyzerSha: C.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 }`, where `C` is `heroTestCapsule()`.
- "HC1's rows" is `(await analyze(D, disposableTarget, options)).rows`.

| Test | Input | Exact expected output |
|---|---|---|
| HC1 | `await analyze(D, disposableTarget, options)` | `verdict: 'needs-real-value'`; `control.sameFailure === 0`; every row has `failed === 0` |
| HC2 | `.honest` of the HC1 report, made again inside this test | `{ title: 'Not reproduced with stand-ins (0/8). No flip changes anything.', lines: ['A value-based rule is likely. Checking it needs the real email domain, which we never stored.', 'Kept: length, capitals, dots, script. Not kept: the actual domain.'], facts: [{ label: 'public webmail', value: 'no' }, { label: 'reserved/test domain', value: 'no' }, { label: 'matched a value list the app registered', value: 'yes' }], kept: ['length', 'capitals', 'dots', 'script'], notKept: ['the actual domain'], nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).' }` |
| HC3 | `honestCard({ ...D, sceneFacts: {} }, 'request.body.email', HC1's rows, 8)` | `facts: []`; `lines[0] === 'A value-based rule is likely. Checking it needs the real email, which we never stored.'` |
| HC4 | `r` is HC1's `rows[0]`, after `assert.ok(r !== undefined)`; `honestCard(D, 'request.body.email', [{ ...r, failed: 3, passed: 5 }], 8).title` | `'Not reproduced with stand-ins (0/8).'` |
| HC5 | `(await analyze(heroTestCapsule(), heroTarget, options)).honest` | `null` |

**Steps:**
- [ ] 1. Branch (you, 11:00): `git fetch origin`, then `git switch -c a/A-T15-honest-card origin/main`. Then `npm ci`. Fresh chat, prompt below.
- [ ] 2. The AI writes the test file from the table and the stub `honestCard` in `sentences.ts` (global rule "Checkpoint 1 is tests plus stubs"). If `index.ts` needs the `honestCard` change (Files list), it goes in this commit too, and its path joins the `git add` line. `npm test -w @btm/causes` fails. Typecheck may fail only on the `./fixtures/disposable-handler.ts` import, which COMMIT 2 adds, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T15: honest card tests
Changed:
- packages/causes/test/honest.test.ts: HC1–HC5
- packages/causes/src/sentences.ts: stub honestCard with the contract signature
Checked: npm run typecheck -> only error TS2307 on the ./fixtures/disposable-handler.ts import; npm run lint -> only errors on the lines of honest.test.ts that use names from that fixture; npm test -w @btm/causes -> honest.test.ts fails: cannot find ./fixtures/disposable-handler.ts (COMMIT 2 adds it)
Please run:
  git add packages/causes/test/honest.test.ts packages/causes/src/sentences.ts
  git status
  git commit -m "test(causes): A-T15 pin the honest card"
  git push -u origin a/A-T15-honest-card
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Fixture (rule 8). **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T15: disposable test fixture
Changed:
- packages/causes/test/fixtures/disposable-handler.ts: test-only app, throw on line 14, capsule with scene facts
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> HC1, HC5 pass; HC2 fails (honest is null); HC3, HC4 fail with "not implemented"
Please run:
  git add packages/causes/test/fixtures/disposable-handler.ts
  git status
  git commit -m "test(causes): A-T15 add the test-only disposable handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: `honestCard` in `sentences.ts` (rules 1 to 6). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T15: honest card
Changed:
- packages/causes/src/sentences.ts: honestCard
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> HC1, HC3, HC4, HC5 pass; HC2 still fails (honest is null)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T15 honest card when stand-ins cannot reproduce"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: the V6 path in `analyze.ts` (rule 7). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T15: honest card for verdict needs-real-value
Changed:
- packages/causes/src/analyze.ts: honest for verdict needs-real-value
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0 (HC1–HC5 pass)
Please run:
  git add packages/causes/src/analyze.ts
  git status
  git commit -m "feat(causes): A-T15 fill honest for verdict needs-real-value"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T15: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T15 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check`; open PR "A-T15 honest-card" by 11:25 (or as a draft at 11:45, "Before you start"); once it is approved, Yuvraj merges it (merge commit) by 11:45 (only Yuvraj can merge into `main`).
- [ ] 8. **End-to-end check** (you run this, not the AI), in the 13:30–14:15 gap, after Y-T12 merges: `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`. Then `curl -s -i -X POST "<ApiUrl>/api/app/signup" -H "content-type: application/json" -d '{"email":"someone@mailinator.com","name":"Test User"}'` → 400 `DISPOSABLE_EMAIL` with `x-btm-ref: <ref>`; analyze `<ref>` → `"verdict":"needs-real-value"` and the HC2 title. Tell Samarth (B-T17). If Y-T12 is not merged by 14:15, post that in the chat and do this check in the 18:00–19:00 gap after S2.

**Done when:** HC1 to HC5 pass; `npm run check` exits 0; (after Y-T12; you check this, not the AI) the real #6 ticket on `btm-a` shows the honest card.

**Do NOT:** use a real company domain anywhere (plan §10 recording rules). The one exception is `mailinator.com`, the disposable domain that plan §6.3 #6 (playground) and CONTRACTS 5.3.11 and 9.2 already use; use it only in the fixture's list and in step 8, and never on camera (plan §6.3 #6 "Video"). Do not compute a fact that `sceneFacts` does not hold; do not fill `honest` for any verdict except `needs-real-value`.

**If stuck (after 2 failed attempts):** HC1 gives `reproduced`: a stand-in hit the list; print the input copy value of name 1; its domain must be `example.*` or `.test` (`standInDomain`, CONTRACTS 4.4). HC1 gives fewer rows than expected or `not run (time budget)`: the test is missing `budgetMs: 60_000`.

**Prompt for your AI (paste as is):**
```text
Task A-T15 (honest-card). Card: docs/PLAN-A-engine.md, section "A-T15". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (AppHandler, HttpApiEvent, JsonValue), 3.5 (Capsule, SceneFacts), 3.7 (HonestCard), 3.7.2 rule 9, 3.10 (ReplayTarget), 3.12 (NAMES_PER_FLIP), 4.1 (errors.ts and http.ts), 4.5, 8.1 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/sentences.ts, analyze.ts and index.ts, and packages/causes/test/fixtures/hero-handler.ts.
Touch only the files in the card's "Files" list (AGENTS R1).
Write the tests from the card's table first, plus the honestCard stub; copy every sentence exactly (R4, R15).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then the fixture, then honestCard, then the V6 path, one checkpoint each.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Fakes are never async: return Promise.resolve or Promise.reject.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T16a: Bug #2, the lakh-rupee payment saved as ₹1 (Sat 11:45–12:40 · ~55 min · PR title "A-T16a bug2-dues")

**STRETCH: start only after gate S1.**

**Why:** a silent bug with no error: `parseFloat('1,00,000')` is 1. The expectation turns it into a failure that BTM captures (plan §6.3 #2). A-T16b adds the number flips that explain it.

**Before you start:**
- S1 passed. Y-T05a's wiring package `apps/darwaza-btm` (`src/handler.ts`, `src/btm-options.ts`, BO1 in `test/options.test.ts`) is on `main`. Darwaza's `payDues` and its route are already built in the read-only submodule (`darwaza/apps/darwaza-api/src/dues/pay.ts`, `darwaza/apps/darwaza-api/src/router.ts`); this card writes no route. Keep the slot (Sat 11:45–12:40) and every due time; the freed time is buffer. A-T16a is the first card of the Darwaza chain (global rule "Saturday chains"), so it branches from an up-to-date `origin/main` (step 1).
- Y-T12 (Sat 13:00–13:30) also edits `btm-options.ts` and BO1. Merge order: Y-T12 first (rule 5).
- **Due merged after Y-T12 merges, or by 13:45 at the latest** (CONTRACTS 10.3). Open the PR by 12:40. Y-T13 (pending capsules and the reports route, Sat 15:45) needs this card merged by 13:45 for its deployed check (CONTRACTS 10.3). This card does not wait for Y-T13; A-T16b's end-to-end check does.

**Files (touch only these):**
- `apps/darwaza-btm/src/expectations.ts` (new)
- `apps/darwaza-btm/src/btm-options.ts`: the `expectations` field and its import from `./expectations.ts` only (CONTRACTS 1.4, 4.9). `keepRecent` belongs to Y-T13; never touch it.
- `apps/darwaza-btm/test/pay.test.ts`, `apps/darwaza-btm/test/expectations.test.ts` (new)
- `apps/darwaza-btm/test/options.test.ts`: only the `expectations` value inside BO1's expected object and the import of its rule (a **Card-directed test change**, rule 4; header, "What you must not touch")
- No `dues/pay.ts` and no `router.ts`: both already exist in Darwaza, and `darwaza/**` is read-only.

**Interfaces:**
- Consumes: `ExpectationRule`, `ExpectationContext` (CONTRACTS 3.10); `RouteKey` (CONTRACTS 3.1); `PAY_ID_RE` (`@btm/shared`, used in DU1 only); `app` and `btmOptions` exported by `apps/darwaza-btm/src/handler.ts` (tests only); `runReplay` from `@btm/replay`, in `apps/darwaza-btm/test/pay.test.ts` only (CONTRACTS 1.5 rule 6's test-only permission now applies to `apps/darwaza-btm/test/**`; npm workspaces link `@btm/replay`, so no `package.json` change).
- Produces: `apps/darwaza-btm/src/expectations.ts` with the three exports in the code block below (CONTRACTS 1.1 tree, the 4.9 `expectations` row and 5.3.5; the export names are this card's):

```ts
export const storedAmountEqualsScreen: ExpectationRule;          // A-T16a
export const validOnMatchesSocietyDate: ExpectationRule;         // A-T18
export const expectations: Record<RouteKey, ExpectationRule>;    // route key → rule
```

**Packages:** none new. Add no other dependency.

**Behaviour:**
1. (Deleted: `payDues` is Darwaza's, already built and read-only at `darwaza/apps/darwaza-api/src/dues/pay.ts`. It checks NO_SESSION, BAD_JSON/TOO_LARGE, BAD_HEAD, BAD_AMOUNT in that order, has the bug line 17 `const amountPaise = Math.round(parseFloat(amount) * 100);`, writes `{ pk: 'USER#' + userId, sk: 'PAY#' + payId, payId, userId, head, amountPaise, createdAt, expiresAt }` and returns 201 `{ payId, head, amountPaise, createdAt }`.)
2. **`storedAmountEqualsScreen`**: `id: 'stored-amount-equals-screen'`, `text: 'The stored amount equals the amount on screen'`. Its `holds(ctx)`:
   - looks at the first entry of `ctx.writes` with `table === 'AppTable'` and an `item.sk` that is a string starting with `PAY#`. None → `true`.
   - `ctx.body` is a `JsonValue | null`. When it is not a plain object, or its `amount` is not a string → `true`.
   - Otherwise it returns whether that write's `item.amountPaise` equals `Math.round(Number(amount.replace(/[, ]/g, '')) * 100)` (CONTRACTS 5.3.5). Example: `'1,00,000'` → 10000000 expected; the bug stored 100 → `false`.
3. `expectations` is `{ 'POST /api/app/dues/pay': storedAmountEqualsScreen }`. In `btm-options.ts`, import `expectations` from `./expectations.ts` and use it as the `expectations` field. Change no other field.
4. **BO1** (`options.test.ts`; a **Card-directed test change**, AGENTS R4 and R45: BO1's `expectations` value and one import line, nothing else): only the `expectations` value of BO1's expected object changes, to `{ 'POST /api/app/dues/pay': storedAmountEqualsScreen }`, with `storedAmountEqualsScreen` imported from `../src/expectations.ts`. Every other field stays exactly as BO1 on `main` when you branch.
5. **Merge order.** Y-T12 merges first (it also edits `btm-options.ts` and BO1). When Y-T12 shows "Merged", switch to this branch and merge: `git switch a/A-T16a-bug2-dues`, `git fetch origin`, `git merge --no-edit origin/main`. If git reports a conflict, keep both sides' fields in `btm-options.ts` and in BO1, then `git add apps/darwaza-btm/src/btm-options.ts apps/darwaza-btm/test/options.test.ts` and `git commit --no-edit`. Then `npm ci`, `npm test -w @btm/darwaza-btm` (BO1 passes), `git push`, and ask Yuvraj to approve (he is the code owner of apps/darwaza-btm/src/btm-options.ts). You are on A-T16b by then: do this right after you commit an A-T16b checkpoint (a clean tree), then `git switch a/A-T16b-number-flips` and `npm ci` before you reply "committed". If Y-T12 is not merged by 13:45, ask Yuvraj to merge A-T16a first and post `A-T16a merged before Y-T12: merge main into your branch and keep the expectations field` for Yuvraj.

**Tests:**

`apps/darwaza-btm/test/pay.test.ts` (`runReplay({ app, btmOptions }, E(body), B)`, with `app` and `btmOptions` imported from `../src/handler.ts`). Never import `app` straight from `@darwaza/api` in this test: loading `../src/handler.ts` is what attaches BTM's replay middleware to Darwaza's `ddb`. Rows DU1–DU7, `E(body)` and `B` stay exactly as written; they now run against Darwaza's real `payDues`. DU3–DU7 also prove that `runReplay` recognises Darwaza's `AppError` structurally. If DU3–DU7 come back with `statusCode: 500`, stop and report it (R43, R44): the fix belongs in `packages/replay` (a structural `isAppError` check), never in this card and never under `darwaza/`.
- Each test sets the env var `BTM_REPLAY_ALLOWED` to `'true'` first, and restores the old value in a `finally` block (deleting the variable when it was unset).
- Each test narrows the outcome `r` with `assert.ok(r.kind === 'pass' || r.kind === 'failure')` before it reads `r.statusCode` or `r.response.body`. It parses the body with a type assertion (CONTRACTS 2.4): `as { payId: string; head: string; amountPaise: number; createdAt: string }` in DU1 and DU2, `as { code: string }` in DU3 to DU7.
- `E(body)` = `{ version: '2.0', routeKey: 'POST /api/app/dues/pay', rawPath: '/api/app/dues/pay', rawQueryString: '', headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' }, isBase64Encoded: false, requestContext: { routeKey: 'POST /api/app/dues/pay', requestId: 'test-request-1', timeEpoch: 1797517800000, http: { method: 'POST', path: '/api/app/dues/pay' } }, body: JSON.stringify(body) }` (1797517800000 is 2026-12-17T14:30:00.000Z).
- `B` = `{ v: 1, ref: '4bf92f3577b34da6a3ce929d0e0e4736', signature: 'TEST @ unknown', gitSha: 'unknown', instant: { timeEpoch: 1797517800000, tz: ':UTC' }, dbTape: [], probes: [], expectation: null }`.

| Test | Body | Exact expected output |
|---|---|---|
| DU1 | `{ head: 'corpus', amount: '100000' }` | `kind: 'pass'`, `statusCode: 201`; body has `head: 'corpus'`, `amountPaise: 10000000`, `createdAt: '2026-12-17T14:30:00.000Z'`, `payId` matching `PAY_ID_RE` |
| DU2 | `{ head: 'corpus', amount: '1,00,000' }` | `kind: 'failure'`, `signature: 'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown'`, `statusCode: 201`; body `amountPaise: 100` |
| DU3 | DU1's body; `E(body)` with the `x-darwaza-user` header removed | `statusCode: 401`; body `code: 'NO_SESSION'` |
| DU4 | `{ head: 'rent', amount: '100' }` | `statusCode: 400`; `code: 'BAD_HEAD'` |
| DU5 | `{ head: 'corpus', amount: '₹1,00,000' }` | `statusCode: 400`; `code: 'BAD_AMOUNT'` |
| DU6 | `{ head: 'corpus', amount: '0' }` | `statusCode: 400`; `code: 'BAD_AMOUNT'` |
| DU7 | `{ head: 'corpus', amount: '1'.repeat(21) }` | `statusCode: 400`; `code: 'BAD_AMOUNT'` |

`apps/darwaza-btm/test/expectations.test.ts` (`R` = `{ statusCode: 201, body: '{}' }`):

| Test | `storedAmountEqualsScreen.holds(...)` | Expected |
|---|---|---|
| EX1 | `{ body: { head: 'corpus', amount: '1,00,000' }, response: R, writes: [{ table: 'AppTable', item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PAY#pay_0123456789abcdef', amountPaise: 100 } }], timeEpoch: 1797517800000, env: {} }` | `false` |
| EX2 | EX1 with `amountPaise: 10000000` | `true` |
| EX3 | EX1 with `writes: []` | `true` |

`apps/darwaza-btm/test/options.test.ts`: BO1 as in rule 4.

**Steps:**
- [ ] 1. Branch (you, 11:45): `git fetch origin`, then `git switch -c a/A-T16a-bug2-dues origin/main`. Then `npm ci`. Fresh chat, prompt below.
- [ ] 2. The AI writes the tests, the BO1 change (rule 4: a **Card-directed test change** of BO1's `expectations` value and its import) and one stub: `apps/darwaza-btm/src/expectations.ts` with `storedAmountEqualsScreen` whose `holds` throws `not implemented`, `validOnMatchesSocietyDate` left out, and `expectations` holding `{}`. No `payDues` stub: Darwaza's `payDues` is already built. `npm test -w @btm/darwaza-btm` fails. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T16a: bug #2 tests
Changed:
- apps/darwaza-btm/test/pay.test.ts: DU1–DU7
- apps/darwaza-btm/test/expectations.test.ts: EX1–EX3
- apps/darwaza-btm/test/options.test.ts: BO1 expectations value and its import only (card-directed test change)
- apps/darwaza-btm/src/expectations.ts: stub storedAmountEqualsScreen, empty expectations
Checked: npm test -w @btm/darwaza-btm -> DU1, DU3–DU7 pass (Darwaza's payDues is already built); DU2 fails (kind 'pass': no expectation wired yet); EX1–EX3 fail with "not implemented"; BO1 fails
Please run:
  git add apps/darwaza-btm/test/pay.test.ts apps/darwaza-btm/test/expectations.test.ts apps/darwaza-btm/test/options.test.ts apps/darwaza-btm/src/expectations.ts
  git status
  git commit -m "test(darwaza-btm): A-T16a pin the stored-amount expectation"
  git push -u origin a/A-T16a-bug2-dues
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `storedAmountEqualsScreen` in `expectations.ts` (rule 2). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T16a: the stored-amount expectation
Changed:
- apps/darwaza-btm/src/expectations.ts: storedAmountEqualsScreen
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> EX1–EX3 pass; DU2 and BO1 still fail
Please run:
  git add apps/darwaza-btm/src/expectations.ts
  git status
  git commit -m "feat(darwaza-btm): A-T16a stored-amount expectation"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: the `expectations` map in `apps/darwaza-btm/src/expectations.ts` and the `expectations` field in `apps/darwaza-btm/src/btm-options.ts` (rule 3). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T16a: the stored-amount expectation, wired
Changed:
- apps/darwaza-btm/src/expectations.ts: expectations map
- apps/darwaza-btm/src/btm-options.ts: the expectations field and its import
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> ℹ fail 0 (DU1–DU7, EX1–EX3, BO1 pass)
Please run:
  git add apps/darwaza-btm/src/expectations.ts apps/darwaza-btm/src/btm-options.ts
  git status
  git commit -m "feat(darwaza-btm): A-T16a wire the stored-amount expectation"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 4 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T16a: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(darwaza-btm): A-T16a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. You run `npm run check`; open PR "A-T16a bug2-dues" by 12:40; name the BO1 edit in the description (header, "What you must not touch"). Yuvraj reviews (he owns `apps/darwaza-btm/src/btm-options.ts` and `apps/darwaza-btm/test/options.test.ts`) and merges it (merge commit) after Y-T12 (rule 5), by 13:45 at the latest.

**Done when:** DU1 to DU7, EX1 to EX3 and BO1 pass; `npm run check` exits 0; the PR is open by 12:40 and merged after Y-T12, or by 13:45 with the post of rule 5.

**Do NOT:** edit any file under `darwaza/` (read-only submodule; the `parseFloat` bug line is `darwaza/apps/darwaza-api/src/dues/pay.ts` line 17, never fix it); create `apps/darwaza-api/` at the repo root; log or store the amount anywhere else; edit any line of `apps/darwaza-btm/src/btm-options.ts` other than the `expectations` field and its import; touch `keepRecent`; change any BO1 field except `expectations`.

**If stuck (after 2 failed attempts):** DU2 passes instead of failing: the expectation is not wired; print `Object.keys(btmOptions.expectations ?? {})`, which must be `['POST /api/app/dues/pay']`. DU1 to DU7 all fail with `REPLAY_NOT_ALLOWED`: `BTM_REPLAY_ALLOWED` is not set to `'true'` inside the test. BO1 fails after merging `main`: compare BO1's expected object with `btmOptions` field by field; only `expectations` is yours.

**Prompt for your AI (paste as is):**
```text
Task A-T16a (bug2-dues). Card: docs/PLAN-A-engine.md, section "A-T16a". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4 (the btm-options.ts and options.test.ts rows), 1.5 (rule 6), 2.4, 3.1 (RouteKey, HttpApiEvent, HttpResult, JsonValue), 3.6 (ReplayBlock, ReplayOutcome), 3.10 (ExpectationRule, ExpectationContext), 3.12 (PAY_ID_RE), 4.3 (run-replay.ts), 4.9 (AppFn: btmOptions), 5.3.5 and 6.2 (AT3). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers apps/darwaza-btm). The code builds on apps/darwaza-btm/src/btm-options.ts and handler.ts, and apps/darwaza-btm/test/options.test.ts. You may read darwaza/apps/darwaza-api/src/dues/pay.ts; never edit anything under darwaza/.
Touch only the files in the card's "Files" list; btm-options.ts gets only the expectations field and its import,
and options.test.ts only BO1's expectations value and its import, a card-directed test change (AGENTS R1).
Write the tests from the card's tables first, exact names and values, plus the stub (R4, R15).
Run npm test -w @btm/darwaza-btm, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/darwaza-btm before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T16b: Number flips for bug #2 (Sat 12:40–13:30 · ~50 min · PR title "A-T16b number-flips")

**STRETCH: start only after gate S1.**

**Why:** number flips show that every group separator breaks the amount and nothing else does (plan §6.3 #2): grouped 8/8 wrong, no separators 0/8, `.00` 0/8, `₹` fails differently 8/8.

**Before you start:**
- S1 passed. A-T15 merged; if its PR is still open at 12:40, **Stack on `a/A-T15-honest-card`** (causes chain; global rules "Saturday chains" and "Stacked parts", AGENTS R23; both cards edit `analyze.ts` and `sentences.ts`). Your PR still targets `main`. Once A-T15 merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `npm test -w @btm/causes` on your branch, then push, then open your PR. Never rebase. If A-T15 merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T15 merged`.
- A-T16a is not needed: the test fixture copies its rule (rule 7), because `@btm/causes` never imports `@btm/darwaza-btm` (where the rule lives, `apps/darwaza-btm/src/expectations.ts`) or `@darwaza/api` with any subpath (CONTRACTS 1.5 rule 2: the app is passed in as a `ReplayTarget`).
- Y-T13 (lands 15:45) and A-T16a merged are needed only for the end-to-end check (step 9).
- **Due merged by 13:30** (CONTRACTS 10.3). Open the PR by 13:10. If you stacked on `a/A-T15-honest-card` and A-T15 is still not merged at 13:10 (its draft fallback), push this branch, post `A-T16b waits for A-T15` in the chat, and in the 13:30–14:15 gap ask Yuvraj to merge A-T15 first, then run the stacked steps above, open this PR and ask Yuvraj to merge it by 14:15.
- **Fallback:** if A-T16b is not green by 13:30, stop and keep the branch. Post `A-T16b parked; A-T20 cut`. A-T19 then branches from `main`. You finish A-T16b at 19:20, in A-T20's slot: first `git fetch origin`, `git merge --no-edit origin/main` and `npm ci`.

**Files (touch only these):**
- `packages/causes/src/flips/number.ts` (new); `variants.ts`; `analyze.ts` (`pickField` only); `sentences.ts` (`PROPERTY_PHRASES`, `rowNote`)
- `packages/causes/src/index.ts`: one export line for `flips/number.ts`
- `packages/causes/test/fixtures/pay-handler.ts` (new, test-only), `packages/causes/test/number.test.ts` (new)

**Interfaces:**
- Consumes: `refake`, `getAtPath` and `setAtPath` (`@btm/replay`, CONTRACTS 4.4); `activeFakeTable` (`@btm/replay`, CONTRACTS 4.3); `fingerprint`, `AppError` and `jsonResult` (`@btm/shared`, CONTRACTS 4.1); `NAMES_PER_FLIP` (CONTRACTS 3.12); `buildVariants` (`variants.ts`), `pickField` and `analyze` (`analyze.ts`), `PROPERTY_PHRASES` and `rowNote` (`sentences.ts`), all CONTRACTS 4.5; the Saturday flip catalogue (CONTRACTS 4.5).
- Produces, as an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds names inside `@btm/causes`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description. In `packages/causes/src/flips/number.ts` (the flip ids, labels and properties are CONTRACTS 4.5's):

```ts
export interface NumberFlip { id: FlipId; label: string; apply: (value: string) => string }   // unchanged result = n/a
export const NUMBER_FLIPS: readonly NumberFlip[];
export function numberPropertiesOf(value: string): PropertyId[];
```

**Packages:** none new. Add no other dependency.

**Behaviour:**
1. **`NUMBER_FLIPS`**, catalogue order and exact labels (CONTRACTS 4.5 Saturday catalogue). Below, "the digits" means `value` with every `,` and space removed.
   - `strip-commas` `Without commas`: `value` with every `,` removed.
   - `western-grouping` `Western grouping`: when the digits match `/^\d+$/`, the digits with `,` every 3 digits from the right (`100000` → `100,000`); else `value` unchanged.
   - `indian-grouping` `Indian grouping`: when the digits match `/^\d+$/`, the last 3 digits, then groups of 2 (`721794` → `7,21,794`); else `value` unchanged.
   - `space-separators` `Spaces as separators`: Western groups joined by a space (`100 000`); same condition.
   - `rupee-prefix` `₹ prefix`: `value` unchanged if it starts with `₹`, else `₹` followed by `value`.
   - `add-decimals` `With .00`: `value` unchanged if it contains `.` (n/a), else the digits followed by `.00` (CONTRACTS 4.5: `1,00,000` → `100000.00`).
2. **`numberPropertiesOf(value)`**, in order: `group-separator` if `/\d[, ]\d/` matches; `rupee-prefix` if `value.trimStart()` starts with `₹`; `decimals` if `/\.\d/` matches.
3. **`pickField`** (in `analyze.ts`, CONTRACTS 4.5): after the email step, the first `capsule.fingerprints` key whose fingerprint has `kind: 'number-like'`.
4. **`buildVariants` for a number field** (in `variants.ts`, CONTRACTS 4.5; the field's fingerprint kind is `number-like`): the as-reported variants as before, but their `properties` are `numberPropertiesOf(value)`. Then, for each `NUMBER_FLIPS` entry: when the flip leaves the name-0 value unchanged, it is n/a and adds nothing (never shown). Otherwise, for n = 1 to 8 (`NAMES_PER_FLIP`), it takes `refake(capsule, n)`, reads the field's value there with `getAtPath`, writes the flipped value back at `field` with `setAtPath`, and adds a variant with `group: 'number'`, `casing: null`, `param: null` and `properties: numberPropertiesOf(<the flipped value>)`. No email flips for a number field. Amounts are kept real, so the 8 names differ only in other stand-ins. Rows are keyed by (`flip`, `casing`, `param`) (CONTRACTS 4.5 step 6).
5. **`PROPERTY_PHRASES`** entries, in the shape of the existing entries in `sentences.ts`. Internal choice (Sachin's; not in CONTRACTS): `group-separator` label `group separators`, present `a group separator in the <fieldWord>`, with-phrase `with no group separators`; `rupee-prefix` label `₹ prefix`, present `a ₹ prefix`, with-phrase `with no ₹ prefix`; `decimals` label `decimals`, present `decimals in the <fieldWord>`, with-phrase `with no decimals`. None of the three has an adjective (NR4's second line has none).
6. **`rowNote`**: a `number` row is treated like a `shape` row (`fixes it` when it passes and as reported fails).
7. **Test fixture** `pay-handler.ts` (test-only, the same pattern as CONTRACTS 9.1; exports `payApp`, `PAY_OPTIONS`, `payTestCapsule`):
   - `PAY_OPTIONS` is `{ app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' }, expectations: { 'POST /api/app/dues/pay': <the rule below> } }`.
   - The rule is an `ExpectationRule` (CONTRACTS 3.10) written in this file, a copy of the CONTRACTS 5.3.5 expectation: `id: 'stored-amount-equals-screen'`, `text: 'The stored amount equals the amount on screen'`. Its `holds(ctx)` looks at the first entry of `ctx.writes` with `table === 'AppTable'` and an `item.sk` that is a string starting with `PAY#`; none → `true`. When `ctx.body` is not a plain object, or its `amount` is not a string → `true`. Otherwise it returns whether that write's `item.amountPaise` equals `Math.round(Number(amount.replace(/[, ]/g, '')) * 100)`.
   - `payApp(event)`, in order:
     - the user is the `x-darwaza-user` header; when it is missing, it throws `AppError` with code `NO_SESSION` and status 401;
     - it parses `event.body` as JSON (a missing body counts as `null`), with a type assertion to `JsonValue` (CONTRACTS 2.4); when the result is not a plain object, or its `amount` is not a string, it throws `AppError` with code `BAD_AMOUNT` and status 400;
     - the number is `parseFloat` of that `amount`; when it is not greater than 0 (`NaN` included), it throws `AppError` with code `BAD_AMOUNT` and status 400;
     - it takes the active table with `activeFakeTable()`; when there is none, it throws a plain `Error` with the message `pay-handler runs only inside a replay`;
     - it calls the table's `put` on `AppTable` with the item `{ pk: 'USER#' + <the user>, sk: 'PAY#pay_0123456789abcdef', amountPaise: <Math.round of the number × 100> }` and the condition `'none'` (CONTRACTS 4.3);
     - it returns `jsonResult` with status 201 and the body `{ amountPaise: <the same value> }`.
   - `payTestCapsule()` reads `fixtures/capsules/hero.sample.json` inside the function on every call, with `readFileSync` from `node:fs` (AGENTS R4 allows it for fixtures; path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'`) and a type assertion to `Capsule` (CONTRACTS 2.4). It returns that fresh copy with `request` = `{ method: 'POST', routeKey: 'POST /api/app/dues/pay', rawPath: '/api/app/dues/pay', pathParameters: {}, headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' }, body: { head: 'corpus', amount: '1,00,000' } }`, `response: { statusCode: 201, code: null }`, `trigger: { kind: 'pending' }`, `status: 'pending'`, `standIns: []`, `fingerprints: { 'request.body.amount': fingerprint('1,00,000', 'number-like') }`, `dbTape: []`, `probes: []`, `expectation: { id: 'stored-amount-equals-screen', text: 'The stored amount equals the amount on screen', held: false }`, `signature: 'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown'` and `site: null`. An expectation failure has no stack, so its signature always ends in `@ unknown` (CONTRACTS 3.8, case 6); no replay at load is needed.

**Tests** (`packages/causes/test/number.test.ts`; it imports `NUMBER_FLIPS`, `numberPropertiesOf`, `pickField` and `analyze` from `../src/index.ts`, and `payApp`, `PAY_OPTIONS` and `payTestCapsule` from `./fixtures/pay-handler.ts`). Inside each test that needs them:
- `P` is `payTestCapsule()`, and `T` is `{ app: payApp, btmOptions: PAY_OPTIONS }`.
- `options` is `{ analyzerSha: P.gitSha, nowIso: () => '2026-12-17T14:31:05.000Z', budgetMs: 60_000 }`.
- In NR2 to NR4, `report` is `await analyze(P, T, options)`, made inside each of those tests.
- "`<id>` on `x`" means: take the `NUMBER_FLIPS` entry whose `id` is `<id>`, assert that it exists, and call its `apply` with `x`.

| Test | Input | Exact expected output |
|---|---|---|
| NF1 | `strip-commas` on `'1,00,000'` | `'100000'` |
| NF2 | `western-grouping` on `'1,00,000'` | `'100,000'` |
| NF3 | `indian-grouping` on `'1,00,000'` | `'1,00,000'` (unchanged, so n/a) |
| NF4 | `space-separators` on `'1,00,000'` | `'100 000'` |
| NF5 | `rupee-prefix` on `'1,00,000'` | `'₹1,00,000'` |
| NF6 | `add-decimals` on `'1,00,000'` | `'100000.00'` |
| NF7 | `add-decimals` on `'100.50'` | `'100.50'` (n/a) |
| NF8 | `western-grouping` and `indian-grouping` on `'721794'` | `'721,794'` and `'7,21,794'` |
| NF9 | `numberPropertiesOf('1,00,000')`, `numberPropertiesOf('100000.00')` | `['group-separator']`, `['decimals']` |
| NF10 | `numberPropertiesOf('₹1,00,000')` | `['group-separator', 'rupee-prefix']` |
| NR1 | `pickField(P)` | `'request.body.amount'` |
| NR2 | `report.rows.map(r => [r.flip, r.failed, r.differentFailure, r.passed, r.runs, r.note])` | `[['as-reported', 8, 0, 0, 8, ''], ['strip-commas', 0, 0, 8, 8, 'fixes it'], ['western-grouping', 8, 0, 0, 8, ''], ['space-separators', 8, 0, 0, 8, ''], ['rupee-prefix', 0, 8, 0, 8, ''], ['add-decimals', 0, 0, 8, 8, 'fixes it']]` |
| NR3 | `report.verdict`, `report.totalReplays` | `'reproduced'`, `51` (3 + 6 × 8) |
| NR4 | `report.headline` | `['Every replay with a group separator in the amount failed (3 kinds of change × 8 names = 24/24).', 'Every replay with no group separators passed (16/16).']` |

**Steps:**
- [ ] 1. Branch (you, 12:40). If A-T15 is merged: `git fetch origin`, then `git switch -c a/A-T16b-number-flips origin/main`. If it is not ("Before you start"): `git switch -c a/A-T16b-number-flips a/A-T15-honest-card`. Then `npm ci` (Y-T11a changed the lock file this morning). Fresh chat, prompt below.
- [ ] 2. The AI writes `number.test.ts` from the table, the stub `flips/number.ts` (`NUMBER_FLIPS` holding `[]`; `numberPropertiesOf` throws `not implemented`) and its one `index.ts` export line (global rule "Checkpoint 1 is tests plus stubs"). Typecheck may fail only on the `./fixtures/pay-handler.ts` import, which COMMIT 2 adds, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T16b: number flip tests
Changed:
- packages/causes/test/number.test.ts: NF1–NF10, NR1–NR4
- packages/causes/src/flips/number.ts: stub NUMBER_FLIPS and numberPropertiesOf
- packages/causes/src/index.ts: one export line for flips/number.ts
Checked: npm run typecheck -> only error TS2307 on the ./fixtures/pay-handler.ts import; npm run lint -> only errors on the lines of number.test.ts that use names from that fixture; npm test -w @btm/causes -> number.test.ts fails: cannot find ./fixtures/pay-handler.ts (COMMIT 2 adds it)
Please run:
  git add packages/causes/test/number.test.ts packages/causes/src/flips/number.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T16b pin number flips and number rows"
  git push -u origin a/A-T16b-number-flips
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Test fixture `pay-handler.ts` (rule 7). **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T16b: pay test fixture
Changed:
- packages/causes/test/fixtures/pay-handler.ts: payApp, PAY_OPTIONS, payTestCapsule
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> NF1–NF10 and NR1–NR4 fail; every other causes test passes
Please run:
  git add packages/causes/test/fixtures/pay-handler.ts
  git status
  git commit -m "test(causes): A-T16b add the test-only pay handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: `flips/number.ts` (rules 1, 2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T16b: number flips
Changed:
- packages/causes/src/flips/number.ts: NUMBER_FLIPS, numberPropertiesOf
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> NF1–NF10 pass; NR1–NR4 still fail
Please run:
  git add packages/causes/src/flips/number.ts
  git status
  git commit -m "feat(causes): A-T16b number flips for grouped amounts"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: `pickField` and the number variants (rules 3, 4). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T16b: number variants
Changed:
- packages/causes/src/analyze.ts: pickField number-like step
- packages/causes/src/variants.ts: number variants
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> NR1, NR3 pass; NR2, NR4 still fail
Please run:
  git add packages/causes/src/analyze.ts packages/causes/src/variants.ts
  git status
  git commit -m "feat(causes): A-T16b number variants for an amount field"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 3: the phrases and the row note (rules 5, 6). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T16b: number rows in the report
Changed:
- packages/causes/src/sentences.ts: PROPERTY_PHRASES entries, number rows in rowNote
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0 (NR1–NR4 pass)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T16b number rows and their headline"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 6 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T16b: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T16b lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. You run `npm run check`; open PR "A-T16b number-flips" by 13:10 (if you branched from `a/A-T15-honest-card`, only after A-T15 merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); post the link for review; Yuvraj merges it (merge commit) by 13:30.
- [ ] 9. **End to end on `btm-a`** (you run this, not the AI): after 15:45, once A-T16a and Y-T13 are merged, and before S2 (18:00). Do it right after you commit a checkpoint of your current card (a clean tree), before you reply "committed": `git fetch origin`, `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`; sign up and copy `userId`; make ids with `node -e "console.log(crypto.randomBytes(16).toString('hex'), crypto.randomBytes(8).toString('hex'))"`; `curl -s -X POST "<ApiUrl>/api/app/dues/pay" -H "content-type: application/json" -H "x-darwaza-user: <userId>" -H "traceparent: 00-<32 hex>-<16 hex>-01" -d '{"head":"corpus","amount":"1,00,000"}'` → 201 with `"amountPaise":100`; `curl -s -X POST "<ApiUrl>/api/btm/reports" -H "content-type: application/json" -d '{"traceId":"<32 hex>"}'` → 201; `curl -s -X POST "<ApiUrl>/api/btm/tickets/<32 hex>/analyze"` → the NR2 rows. Run the reports `curl` within 15 minutes of the pay `curl`: a pending capsule is visible for `PENDING_VISIBLE_SECONDS` (900 s, CONTRACTS 3.12). Then switch back to your current card's branch and run `npm ci`. If Y-T13 is not merged by 17:30, post that in the chat; Samarth hides #2 at S2.

**Done when:** NF1 to NF10 and NR1 to NR4 pass; `npm run check` exits 0; **S2 (18:00; you check this, not the AI):** the #2 rows on `btm-a` equal NR2 exactly, or Samarth hides #2 from the UI.

**Do NOT:** import `@btm/darwaza-btm` or `@darwaza/api` (any subpath) from `packages/causes` (the fixture copies the rule); add email flips for a number field; change `NUMBER_FLIPS` labels or order (CONTRACTS 4.5); touch `apps/darwaza-btm` or anything under `darwaza/`.

**If stuck (after 2 failed attempts):** NR2's `western-grouping` row passes: print `ctx.body.amount` inside the fixture's rule; the expectation must read the variant's body, not the recorded one. NR2 has an `indian-grouping` row: the n/a check must compare the flipped value with the name-0 value (rule 4). NR2 has fewer runs than 8 per row: the test is missing `budgetMs: 60_000`.

**Prompt for your AI (paste as is):**
```text
Task A-T16b (number-flips). Card: docs/PLAN-A-engine.md, section "A-T16b". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (AppHandler, HttpApiEvent, JsonValue), 3.2 (Fingerprint), 3.5 (Capsule), 3.6, 3.7 (CauseRow), 3.8, 3.10 (ExpectationRule, WithTimeMachineOptions, ReplayTarget), 3.12 (NAMES_PER_FLIP), 4.1 (errors.ts, http.ts and fingerprint.ts), 4.3 (fake-table.ts and replay-middleware.ts), 4.4 (refake, getAtPath, setAtPath), 4.5 (with the Saturday catalogue), 5.3.5, 8.1 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/variants.ts, analyze.ts, sentences.ts and index.ts, and packages/causes/test/fixtures/hero-handler.ts.
Touch only the files in the card's "Files" list; index.ts gets exactly one line (AGENTS R1).
Write the tests from the card's table first, exact names and values, plus the stubs (R4, R15).
Run npm test -w @btm/causes, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then the fixture, then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never import @btm/darwaza-btm or @darwaza/api (any subpath) from packages/causes. Fakes are never async: return Promise.resolve or Promise.reject.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T17: Text stand-ins that keep the script (Sat 14:15–15:45 · ~90 min · PR title "A-T17 text-kind")

**STRETCH: start only after gate S1.**

**Why:** bugs #4 and #5 depend on the script of a name (Devanagari breaks `btoa`). A Latin-only faker erases them, and `[DROPPED]` hides them. Text stand-ins keep length, script, capitals, spaces, marks and NFC/NFD form, and change every letter (plan §4.2, `STAND_IN_KEPT.text`).

**Before you start:**
- S1 passed; A-T03a, A-T03b and A-T03c merged (A-T03c holds `refake` and `rebuildCopies`). A-T17 stands alone (global rule "Saturday chains"), so it branches from `origin/main` (step 1).
- Yuvraj's Y-T14 capture, the #4/#5 end-to-end checks (A-T20 step 11, A-T21 step 11) and A-T21 need this, so post `A-T17 merged` in the chat when it merges.
- **Due merged by 15:45** (CONTRACTS 10.3). Open the PR by 15:25.
- **Fallback:** if A-T17 is not merged at 15:45, start A-T18 anyway. If its PR is open and green, ask Yuvraj to merge it as soon as it is approved; nothing is cut. If it is not green at 15:45, stop and keep the branch, and post `A-T17 parked; A-T21 cut`: names stay `[DROPPED]` in Yuvraj's captures, and bugs #4 and #5 still show their crash. You finish A-T17 at 20:30, in A-T21's slot: first `git fetch origin`, `git merge --no-edit origin/main` and `npm ci`.

**Files (touch only these):**
- `packages/replay/src/fake/text.ts` (new), `packages/replay/src/fake/fake-capsule.ts`, `packages/replay/src/fake/refake.ts`
- `packages/replay/src/index.ts`: one export line for `fake/text.ts`
- `packages/replay/test/text.test.ts` (new); `packages/replay/test/fake.test.ts`: FK8's expected `name` only (**Card-directed test change**, step 2)

**Interfaces:**
- Consumes: `canonical` (`fake/canonical.ts`), `copyShapeOf` and `applyShape` (`fake/shape.ts`), `fakeCapsule` and its claims (`fake/fake-capsule.ts`; CONTRACTS 4.4 steps 3 to 6), `refake` and `rebuildCopies` (`fake/refake.ts`; CONTRACTS 4.4; `refake.ts` imports `emailStandIn`, the email stand-in rule, from `./fake-capsule.ts`, which exports it; `src/index.ts` does not re-export it, and this card keeps both as they are), `heroRaw()` (the test fixture `packages/replay/test/fixtures/hero-raw.ts`), `fingerprint` and `fingerprintsMatch` (`@btm/shared`, CONTRACTS 4.1), `createHmac` and `createHash` (`node:crypto`).
- Produces: `text` stand-ins in every capsule (CONTRACTS 4.4 step 3, "text kind A-T17"). The function name `textStandIn` is an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds a name inside `@btm/replay`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description. Its signature:

```ts
// packages/replay/src/fake/text.ts
export function textStandIn(canonicalValue: string, bytes: Uint8Array): string | null;   // null = cannot fake, value stays [DROPPED]
```

**Behaviour:**
1. **Pools** (module constants in `text.ts`, pinned; COMMIT 2 adds them, never the stub):
   - ASCII letters: `abcdefghijklmnopqrstuvwxyz` (26).
   - Latin-1 decomposable letters: `àáâãäåçèéêëìíîïñòóôõöùúûüý` (26); Latin-1 other letters: `æðøþ` (4).
   - `ß` and `ÿ` are in no pool. Their capitals are `SS` and U+0178, so a stand-in holding one would change its length, or leave Latin-1, when a shape puts the capitals back. A value that holds either gets `null` from rule 2 and stays `[DROPPED]`.
   - Devanagari consonants: U+0915 to U+0939 except U+0929, U+0931, U+0934 (34); Devanagari independent vowels: U+0905 to U+0914 (16).
   - Tamil consonants (23): U+0B95, 0B99, 0B9A, 0B9C, 0B9E, 0B9F, 0BA3, 0BA4, 0BA8, 0BA9, 0BAA, 0BAE, 0BAF, 0BB0, 0BB1, 0BB2, 0BB3, 0BB4, 0BB5, 0BB6, 0BB7, 0BB8, 0BB9. Tamil vowels (11): U+0B85 to U+0B8A, U+0B8E, U+0B8F, U+0B90, U+0B92, U+0B93.
2. **`textStandIn(c, bytes)`**: walk the code points of `c` (already lowercase, trimmed, NFC); code point `k` uses `bytes[k]`:
   - a code point that is in a pool → `pool[bytes[k] % pool.length]` from the same pool;
   - a digit: `0` is kept; when `c` starts with `+91`, the `9` and `1` of the prefix and the first digit after it (after an optional space) are kept; any other digit → `String(1 + (bytes[k] % 9))`;
   - `\p{M}` (marks, virama, matras), spaces and punctuation → kept;
   - any other `\p{L}` (for example `ł`, Bengali, Han) → return `null`.
   The result has the same number of code points as `c`; Devanagari conjuncts keep their shape because marks are kept.
3. **Bytes and claims in `fakeCapsule`:** the bytes for a `text` group with canonical `c` are the `HMAC-SHA256` digests (`createHmac`, key `options.key`) of `'text|' + c + '|' + attempt + '|' + b`, for the blocks `b` = 0, 1, 2, …, joined until there are as many bytes as code points. `attempt` starts at 0. Claims (as CONTRACTS 4.4 step 5): if the result equals `c` or another group's stand-in, draw again with attempt 1, 2, … up to 20; after 20 failed attempts the group becomes `[DROPPED]`.
4. **`fakeCapsule` copies:** `text` leaves group by `canonical(value)` (CONTRACTS 4.4 step 3), and each group gets its stand-in from rules 2 and 3. Each copy's shape is `copyShapeOf` of the raw value with kind `'text'`, and its value is `applyShape` of the stand-in with that shape and kind `'text'`; this puts back capitals, edge spaces and NFD form. When `textStandIn` returns `null`, the group stays a `secret`-style `[DROPPED]` stand-in, as before.
5. **`refake`** also renames `text` stand-ins, after the `email` ones, each in id order. Their bytes are the `SHA-256` digests (`createHash`) of `'refake|' + n + '|' + id + '|' + canonical + '|' + attempt + '|' + b`, joined the same way, where `canonical` is the stand-in's current canonical; the new canonical is `textStandIn` of the current canonical with those bytes (never `null` here, because every letter of a stand-in comes from a pool; treat `null` as a failed claim). Claims: while the new canonical equals the current canonical or another stand-in's new canonical, draw again with attempt 1, 2, … up to 20; after 20 failed attempts the stand-in keeps its current canonical. Then apply `rebuildCopies` with the new canonical; it passes the stand-in's own `kind` to `applyShape` (change it if it always passes `'email'`). Not a conflict: CONTRACTS 4.4 gives the `refake` seed of an `email` stand-in, one 32-byte digest; a `text` stand-in needs one byte per code point, so it uses this rule's blocks.

**Tests** (`packages/replay/test/text.test.ts`). It imports `textStandIn`, `fakeCapsule`, `refake` and `getAtPath` from `../src/index.ts`, `heroRaw` from `./fixtures/hero-raw.ts`, `fingerprint` and `fingerprintsMatch` from `@btm/shared`, and `fast-check`, besides `node:test` and `node:assert/strict`.
- `KEY` is a 32-byte `Uint8Array` with every byte 7.
- "Fake a body field" means: call `fakeCapsule` on `heroRaw()` with that field added to `request.body`, with the options `{ key: KEY }` and no `valueKinds` (`name` and `phone` are classed `text` by `classifyLeaf` rule 5, CONTRACTS 4.4). "The copy" is that field's value in the faked capsule's `request.body`.
- Write every non-ASCII input with escapes, exactly as below; never paste the characters. `V` is the string `'\u{0930}\u{093e}\u{0939}\u{0941}\u{0932} \u{0936}\u{0930}\u{094d}\u{092e}\u{093e}'`, a made-up Devanagari name of 11 code points.

| Test | Input | Exact expected output |
|---|---|---|
| TX1 | fake a body field `name: V` | the copy has 11 code points, matches `/^[\u{0900}-\u{097F} ]+$/u`, and is not `V` |
| TX2 | the TX1 copy | `fingerprintsMatch(fingerprint(copy, 'text'), fingerprint(V, 'text')) === true` |
| TX3 | fake `name: 'Kiran Rao'` | matches `/^[A-Z][a-z]{4} [A-Z][a-z]{2}$/` and is not `'Kiran Rao'` |
| TX4 | fake `phone: '+91 98765 43210'` (the one test number of CONTRACTS section 0) | matches `/^\+91 9[1-9]{4} [1-9]{4}0$/` |
| TX5 | fake `name: 'Jose\u{0301}'` (NFD: `e` plus U+0301, 5 code points) | for the copy `v`: `v === v.normalize('NFD')` and `v !== v.normalize('NFC')`; `fingerprintsMatch(fingerprint(v, 'text'), fingerprint('Jose\u{0301}', 'text')) === true` |
| TX6 | `textStandIn('\u{0142}ukasz', new Uint8Array(6))`; and fake `name: '\u{0141}ukasz'` | `null`; the copy is `'[DROPPED]'` |
| TX7 | fake `name: '\u{0b95}\u{0bae}\u{0bb2}\u{0bbe}'` (4 code points) | 4 code points; every code point in U+0B80 to U+0BFF; not equal to the input |
| TX8 | fast-check, `{ numRuns: 100 }`: fake `name` set to a first part from `fc.stringMatching(/^[a-z]{1,5}$/)` and a second part from `fc.stringMatching(/^[a-z]{1,6}$/)`, joined by one space (3 to 12 characters) | the copy differs from the input ignoring case, and has the same code point count |
| TX9 | `c` is TX1's faked capsule; `refake(c, 3)` twice | deep-equal results; the `text` stand-in's `canonical` differs from its `canonical` in `c`; the value at `request.body.name` has 11 code points and matches `/^[\u{0900}-\u{097F} ]+$/u` |

`packages/replay/test/fake.test.ts`, **Card-directed test change** (FK8 only, step 2): in FK8, the expected `name` changes from `'[DROPPED]'` to "matches `/^[A-Z][a-z]{4} [A-Z][a-z]{2}$/`". Change no other row.

**Steps:**
- [ ] 1. Branch (you, 14:15): `git fetch origin`, then `git switch -c a/A-T17-text-kind origin/main`. Then `npm ci` (Y-T11a and Y-T12 changed the lock file today). Fresh chat, prompt below.
- [ ] 2. The AI writes `text.test.ts` from the table, the FK8 change (**Card-directed test change**: FK8's expected `name` only), the stub `fake/text.ts` and its one `index.ts` export line (global rule "Checkpoint 1 is tests plus stubs"). The stub holds only `textStandIn` with the signature above, which throws `not implemented`; it declares no pool (COMMIT 2 adds them, rule 1). `npm test -w @btm/replay` fails. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T17: text stand-in tests
Changed:
- packages/replay/test/text.test.ts: TX1–TX9
- packages/replay/test/fake.test.ts: FK8 expects a text stand-in for name (card-directed test change)
- packages/replay/src/fake/text.ts: stub textStandIn
- packages/replay/src/index.ts: one export line for fake/text.ts
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> TX6 fails with "not implemented"; TX1–TX5, TX7–TX9 and FK8 fail; the other FK tests pass
Please run:
  git add packages/replay/test/text.test.ts packages/replay/test/fake.test.ts packages/replay/src/fake/text.ts packages/replay/src/index.ts
  git status
  git commit -m "test(replay): A-T17 pin script-keeping text stand-ins"
  git push -u origin a/A-T17-text-kind
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: `text.ts` (rules 1, 2). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T17: textStandIn
Changed:
- packages/replay/src/fake/text.ts: pools and textStandIn
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> TX6 passes (the null case); TX1–TX5, TX7–TX9 and FK8 still fail
Please run:
  git add packages/replay/src/fake/text.ts
  git status
  git commit -m "feat(replay): A-T17 text stand-ins per character class"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 2: `fake-capsule.ts` (rules 3, 4). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T17: text stand-ins in capsules
Changed:
- packages/replay/src/fake/fake-capsule.ts: text groups, HMAC bytes, claims, copies
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> TX1–TX8 and FK8 pass; TX9 still fails
Please run:
  git add packages/replay/src/fake/fake-capsule.ts
  git status
  git commit -m "feat(replay): A-T17 fake names and phones instead of dropping them"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 3: `refake.ts` (rule 5). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T17: refake for text stand-ins
Changed:
- packages/replay/src/fake/refake.ts: refake renames text stand-ins
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0 (TX1–TX9, FK1–FK11 pass)
Please run:
  git add packages/replay/src/fake/refake.ts
  git status
  git commit -m "feat(replay): A-T17 refake text stand-ins"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 5 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T17: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/replay -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(replay): A-T17 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. You run `npm run check`; open PR "A-T17 text-kind" by 15:25; post the link for review; Yuvraj merges it (merge commit) by 15:45; post `A-T17 merged` in the chat.

**Done when:** TX1 to TX9 and FK1 to FK11 pass; `npm run check` exits 0. The `btm-a` check (a #4 or #5 capture shows a Devanagari stand-in name of the same length) needs Y-T14's seed for #4 (Darwaza's `getMe` and `getGuestPass` routes are already live), so it runs later, in the end-to-end steps of A-T20 and A-T21 (you check it, not the AI).

**Do NOT:** use a faker or name library; copy the real value or any letter of it on purpose (a stand-in letter may equal the real one at the same place by chance, because each letter is drawn from its pool; the claims of rule 3 only stop a whole-value match); change the email path; uppercase anything in `textStandIn` (shapes do that); print a raw value in a test failure message.

**If stuck (after 2 failed attempts):** TX2 fails on `letters`: a mark was replaced by a letter or the reverse; print each code point with its `\p{L}`/`\p{M}` class. TX5 fails: the stand-in for `e` plus U+0301 (canonical `\u{e9}`) must come from the decomposable pool, so `applyShape` can decompose it.

**Prompt for your AI (paste as is):**
```text
Task A-T17 (text-kind). Card: docs/PLAN-A-engine.md, section "A-T17". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.2 (Fingerprint), 3.4, 3.5 (Capsule, RawCapture, 3.5.1 paths), 3.12 (STAND_IN_KEPT), 4.1 (fingerprint.ts) and 4.4. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/replay/src/fake/fake-capsule.ts, refake.ts, shape.ts and canonical.ts, packages/replay/src/index.ts, and packages/replay/test/fixtures/hero-raw.ts and test/fake.test.ts.
Touch only the files in the card's "Files" list (AGENTS R1). Copy the pools exactly as listed.
Write the tests from the card's table first, plus the FK8 change and the text.ts stub (only textStandIn; no pool yet). Write every non-ASCII test input
with the escapes the table gives (for example 'Jose\u{0301}'); never paste the characters (R4, R15).
Run npm test -w @btm/replay, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint and npm test -w @btm/replay before each later checkpoint, and put each result on the Checked line.
Never log a raw value.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T18: Bug #3, the guest pass dated in UTC (Sat 15:45–16:45 · ~60 min · PR title "A-T18 bug3-preapprove")

**STRETCH: start only after gate S1.**

**Why:** a pass for "tomorrow" made between 00:00 and 05:29 IST is valid today, because the server's "today" is the UTC date (plan §6.3 #3). The expectation makes this silent bug visible.

**Before you start:**
- S1 passed. A-T16a merged (`expectations.ts` exists); if its PR is still open at 15:45, **Stack on `a/A-T16a-bug2-dues`** (Darwaza chain; global rules "Saturday chains" and "Stacked parts", AGENTS R23). Your PR still targets `main`. Once A-T16a merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `npm test -w @btm/darwaza-btm` on your branch, then push, then open your PR. Never rebase. If A-T16a merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T16a merged`.
- **Due merged by 16:45** (CONTRACTS 10.3). Open the PR by 16:25. The card is now smaller; keep the slot (Sat 15:45–16:45) and the due time; the freed time is buffer.
- (Deleted: the merge order with Y-T14. No card edits a router any more: `getMe` and `preapproveGuest` are both already routed in `darwaza/apps/darwaza-api/src/router.ts`, which is read-only.)
- Fallback: if not merged by 17:00, A-T19's S2 check and A-T22's night capture are cut.

**Files (touch only these):**
- `apps/darwaza-btm/src/expectations.ts` (add `validOnMatchesSocietyDate` and one `expectations` entry)
- `apps/darwaza-btm/test/preapprove.test.ts` (new), `apps/darwaza-btm/test/expectations.test.ts` (add EX4 to EX7)
- `apps/darwaza-btm/test/options.test.ts`: only the `expectations` value inside BO1's expected object and its import (rule 6, a **Card-directed test change**)
- Not `apps/darwaza-btm/src/btm-options.ts`: its `expectations` field already reads the `expectations` map of `expectations.ts`, and `keepRecent` belongs to Y-T13.
- No `guests/preapprove.ts` and no `router.ts`: both already exist in Darwaza, and `darwaza/**` is read-only.

**Interfaces:**
- Consumes: `SOCIETY_TZ_DEFAULT` and `PASS_ID_RE` (`@btm/shared`; `PASS_ID_RE` in PG1 only); `ExpectationRule`, `ExpectationContext` (CONTRACTS 3.10); the existing `apps/darwaza-btm/src/expectations.ts` (`storedAmountEqualsScreen` and the `expectations` map) and the test setup of `apps/darwaza-btm/test/pay.test.ts`; `app` and `btmOptions` from `apps/darwaza-btm/src/handler.ts` (tests only); `runReplay` from `@btm/replay`, in `apps/darwaza-btm/test/preapprove.test.ts` only (CONTRACTS 1.5 rule 6's test-only permission, now for `apps/darwaza-btm/test/**`).
- Produces: `validOnMatchesSocietyDate` in `apps/darwaza-btm/src/expectations.ts`. CONTRACTS 5.3.6 gives its id, text and rule; the export name is an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds a name inside `apps/darwaza-btm`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description.

**Packages:** none new. Add no other dependency.

**Behaviour:**
1–3. (Deleted: `preapproveGuest` is Darwaza's, already built and read-only at `darwaza/apps/darwaza-api/src/guests/preapprove.ts`. Its checks run NO_SESSION, BAD_JSON/TOO_LARGE, BAD_NAME, BAD_PHONE, BAD_WHEN; its bug line 21 is `const today = new Date().toISOString().slice(0, 10);`; it writes AT4 with fields `pk, sk, passId, userId, flat, guestName, phone, when, validOn, createdAt, expiresAt` and returns 201 `{ passId, guestName, when, validOn }`.)
4. **`validOnMatchesSocietyDate`**: `id: 'valid-on-matches-society-date'`, `text: "The pass date matches the chosen day in the society's time zone"` (CONTRACTS 5.3.6). `holds(ctx)`:
   - `w` is the first entry of `ctx.writes` with `table === 'AppTable'` and `item.sk === 'PASS'`. None → `true`.
   - `zone` is `ctx.env.SOCIETY_TZ` when it is a non-empty string, else `SOCIETY_TZ_DEFAULT` (`'Asia/Kolkata'`; CONTRACTS 5.3.6). Pick the zone before formatting: never pass `undefined` as the time zone.
   - `when` is the `when` field of `ctx.body` when `ctx.body` is a plain object; otherwise undefined.
   - `expected` is the instant `ctx.timeEpoch`, plus 86,400,000 ms only when `when` is `'tomorrow'`, formatted as a `YYYY-MM-DD` date by an `Intl.DateTimeFormat` with locale `'en-CA'` and the `timeZone` option set to `zone`. Example: 1797534600000 with `tomorrow` in `Asia/Kolkata` → `'2026-12-19'`.
   - Result: `w.item.validOn === expected`.
5. Add `'POST /api/app/guests/preapprove': validOnMatchesSocietyDate` to `expectations`.
6. **BO1** (`options.test.ts`; a **Card-directed test change** of BO1's `expectations` value and its import only): only the `expectations` value of BO1's expected object changes, to `{ 'POST /api/app/dues/pay': storedAmountEqualsScreen, 'POST /api/app/guests/preapprove': validOnMatchesSocietyDate }`, both imported from `../src/expectations.ts`. Every other field stays exactly as BO1 on `main` when you branch.

**Tests:**

`apps/darwaza-btm/test/preapprove.test.ts`. Each test calls `runReplay({ app, btmOptions }, E(body, t), B(t))`, with `runReplay` from `@btm/replay` and `app` and `btmOptions` from `../src/handler.ts` (the same pattern as `apps/darwaza-btm/test/pay.test.ts`; never import `app` straight from `@darwaza/api`). PG1–PG6, `E`, `B`, `G` and every value stay exactly as written; they now run Darwaza's real `preapproveGuest`. Inside each test:
- It sets the env var `BTM_REPLAY_ALLOWED` to `'true'` first, and restores the old value in a `finally` block (deleting the variable when it was unset).
- It narrows the outcome `r` with `assert.ok(r.kind === 'pass' || r.kind === 'failure')` before it reads `r.statusCode` or `r.response.body`. It parses the body with a type assertion (CONTRACTS 2.4): `as { passId: string; guestName: string; when: string; validOn: string }` in PG1 and PG2, `as { code: string }` in PG3 to PG6.
- `t` is the row's instant: 1797517800000 (2026-12-17T14:30:00.000Z) unless the row gives another.
- `E(body, t)` is the event `{ version: '2.0', routeKey: 'POST /api/app/guests/preapprove', rawPath: '/api/app/guests/preapprove', rawQueryString: '', headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' }, isBase64Encoded: false, requestContext: { routeKey: 'POST /api/app/guests/preapprove', requestId: 'test-request-1', timeEpoch: t, http: { method: 'POST', path: '/api/app/guests/preapprove' } }, body: JSON.stringify(body) }`.
- `B(t)` is the replay block `{ v: 1, ref: '4bf92f3577b34da6a3ce929d0e0e4736', signature: 'TEST @ unknown', gitSha: 'unknown', instant: { timeEpoch: t, tz: ':UTC' }, dbTape: [], probes: [], expectation: null }`.
- `G` is the body `{ guestName: 'Kiran Rao', phone: '+91 98765 43210', when: 'tomorrow' }`, with the made-up guest and the one test number of CONTRACTS section 0. PG3's `'98765 43210'` is the failing example of CONTRACTS 5.3.6.

| Test | Input | Exact expected output |
|---|---|---|
| PG1 | `G` at 1797517800000 (20:00 IST, Dec 17) | `kind: 'pass'`, `statusCode: 201`; body `validOn: '2026-12-18'`, `guestName: 'Kiran Rao'`, `passId` matching `PASS_ID_RE` |
| PG2 | `G` at 1797534600000 (00:40 IST, Dec 18) | `kind: 'failure'`, `signature: 'EXPECTATION_FAILED/valid-on-matches-society-date @ unknown'`, `statusCode: 201`; body `validOn: '2026-12-18'` |
| PG3 | `G` with `phone: '98765 43210'` | `statusCode: 400`; `code: 'BAD_PHONE'` |
| PG4 | `G` with `when: 'later'` | `statusCode: 400`; `code: 'BAD_WHEN'` |
| PG5 | `G` with `guestName: '   '` | `statusCode: 400`; `code: 'BAD_NAME'` |
| PG6 | `G`; `E(G, t)` with the `x-darwaza-user` header removed | `statusCode: 401`; `code: 'NO_SESSION'` |

`apps/darwaza-btm/test/expectations.test.ts` (`R` is the response `{ statusCode: 201, body: '{}' }`, already in the file for EX1 to EX3; `W(v)` is the writes list `[{ table: 'AppTable', item: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS', validOn: v } }]`):

| Test | `validOnMatchesSocietyDate.holds(...)` | Expected |
|---|---|---|
| EX4 | `{ body: { when: 'tomorrow' }, response: R, writes: W('2026-12-18'), timeEpoch: 1797534600000, env: { SOCIETY_TZ: 'Asia/Kolkata' } }` | `false` (expected `2026-12-19`) |
| EX5 | EX4 with `W('2026-12-19')` | `true` |
| EX6 | EX4 with `timeEpoch: 1797517800000` | `true` |
| EX7 | EX4 with `env: {}` | `false` (falls back to `Asia/Kolkata`; with no fallback, a UTC machine gives `2026-12-18` and `true`) |

`apps/darwaza-btm/test/options.test.ts`: BO1 as in rule 6.

**Steps:**
- [ ] 1. Branch (you, 15:45). If A-T16a is merged: `git fetch origin`, then `git switch -c a/A-T18-bug3-preapprove origin/main`. If its PR is still open ("Before you start"): `git switch -c a/A-T18-bug3-preapprove a/A-T16a-bug2-dues`. Then `npm ci`. Fresh chat, prompt below.
- [ ] 2. The AI writes the tests, the BO1 change (rule 6, a **Card-directed test change**) and one stub: `validOnMatchesSocietyDate` in `apps/darwaza-btm/src/expectations.ts` whose `holds` throws `not implemented` (not yet in the `expectations` map). No `preapproveGuest` stub: Darwaza's is already built. `npm test -w @btm/darwaza-btm` fails. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T18: bug #3 tests
Changed:
- apps/darwaza-btm/test/preapprove.test.ts: PG1–PG6
- apps/darwaza-btm/test/expectations.test.ts: EX4–EX7
- apps/darwaza-btm/test/options.test.ts: BO1 expectations value and its import only (card-directed test change)
- apps/darwaza-btm/src/expectations.ts: stub validOnMatchesSocietyDate
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> PG1, PG3–PG6 pass (Darwaza's preapproveGuest is already built); PG2 fails (kind 'pass': no expectation for the route yet); EX4–EX7 fail with "not implemented"; BO1 fails
Please run:
  git add apps/darwaza-btm/test/preapprove.test.ts apps/darwaza-btm/test/expectations.test.ts apps/darwaza-btm/test/options.test.ts apps/darwaza-btm/src/expectations.ts
  git status
  git commit -m "test(darwaza-btm): A-T18 pin the society-date expectation"
  git push -u origin a/A-T18-bug3-preapprove
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Slice 1: the expectation and its map entry in `expectations.ts` (rules 4, 5). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T18: society-date expectation
Changed:
- apps/darwaza-btm/src/expectations.ts: validOnMatchesSocietyDate, route entry
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> ℹ fail 0 (PG1–PG6, EX1–EX7, BO1 pass); TZ=UTC npm test -w @btm/darwaza-btm -> ℹ fail 0
Please run:
  git add apps/darwaza-btm/src/expectations.ts
  git status
  git commit -m "feat(darwaza-btm): A-T18 society-date expectation for guest passes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. (Old step 4 and its CHECKPOINT 3 were deleted: they wrote `guests/preapprove.ts` and `router.ts`, which Darwaza already has, read-only.) The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 3 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T18: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-btm -> ℹ fail 0; TZ=UTC npm test -w @btm/darwaza-btm -> ℹ fail 0
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(darwaza-btm): A-T18 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. You run `npm run check`; open PR "A-T18 bug3-preapprove" by 16:25 (if you branched from `a/A-T16a-bug2-dues`, only after A-T16a merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); name the BO1 edit (CONTRACTS 1.4) and the internal choice in the description; Yuvraj reviews (he owns `apps/darwaza-btm/src/btm-options.ts` and `apps/darwaza-btm/test/options.test.ts`) and merges it (merge commit) by 16:45.

**Done when:** PG1 to PG6, EX4 to EX7 and BO1 pass, also under `TZ=UTC` (the CONTRACTS 5.3.6 example gives `held: false`); `npm run check` exits 0; merged by 16:45.

**Do NOT:** edit any file under `darwaza/` (read-only submodule; the `toISOString` bug line is `darwaza/apps/darwaza-api/src/guests/preapprove.ts` line 21, never fix it); create `apps/darwaza-api/` at the repo root; read `process.env` in `apps/darwaza-btm/src/expectations.ts` (the expectation gets `env` through its context); touch `apps/darwaza-btm/src/btm-options.ts` or `keepRecent`; change any BO1 field except `expectations`.

**If stuck (after 2 failed attempts):** PG2 passes: print `Object.keys(btmOptions.expectations ?? {})`; it must include `'POST /api/app/guests/preapprove'` (rule 5). If it does, `runReplay`'s frozen clock is not reaching Darwaza's `new Date()` (`darwaza/apps/darwaza-api/src/guests/preapprove.ts` line 21): stop and report it (R43, R44); never edit anything under `darwaza/`. EX7 passes on your Mac but fails with `TZ=UTC npm test -w @btm/darwaza-btm` (and in CI): the fallback is missing. An `Intl.DateTimeFormat` whose time zone is `undefined` uses the machine's zone, which is IST on your Mac, so the test passes there by accident. Pick `zone` first (rule 4).

**Prompt for your AI (paste as is):**
```text
Task A-T18 (bug3-preapprove). Card: docs/PLAN-A-engine.md, section "A-T18". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4 (the options.test.ts row), 1.5 (rule 6), 2.4, 3.1 (RouteKey, HttpApiEvent, HttpResult, JsonValue), 3.6 (ReplayBlock, ReplayOutcome), 3.10 (ExpectationRule, ExpectationContext), 3.12 (PASS_ID_RE, SOCIETY_TZ_DEFAULT), 4.3 (run-replay.ts), 4.9 (AppFn: btmOptions), 5.3.6 and 6.2 (AT4). Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers apps/darwaza-btm). The code builds on apps/darwaza-btm/src/expectations.ts, btm-options.ts and handler.ts, and apps/darwaza-btm/test/pay.test.ts, options.test.ts and expectations.test.ts. You may read darwaza/apps/darwaza-api/src/guests/preapprove.ts; never edit anything under darwaza/.
Touch only the files in the card's "Files" list; options.test.ts gets only BO1's expectations value and its import, a card-directed test change (AGENTS R1).
Write the tests from the card's tables first, exact values, plus the stub (R4, R15).
Run npm test -w @btm/darwaza-btm, show the failure, stop at CHECKPOINT 1, wait for "committed" (R3, R27).
Then one slice per checkpoint in the card's order.
Run npm run typecheck, npm run lint, npm test -w @btm/darwaza-btm and TZ=UTC npm test -w @btm/darwaza-btm before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T19: The clock sweep for bug #3 (Sat 16:45–18:00 · ~75 min · PR title "A-T19 clock-sweep")

**STRETCH: start only after gate S1.**

**Why:** replays at every hour of the recorded day, plus minute bisection, show exactly when the pass date goes wrong: 00:00 to 05:29 IST, because 05:30 IST is 00:00 UTC.

**Before you start:**
- S1 passed; A-T10 (`freezeClock`) merged.
- A-T16b merged; if its PR is still open at 16:45, **Stack on `a/A-T16b-number-flips`** (causes chain; global rules "Saturday chains" and "Stacked parts", AGENTS R23; both cards edit `analyze.ts` and `sentences.ts`). Your PR still targets `main`. Once A-T16b merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `npm test -w @btm/causes` on your branch, then push, then open your PR. Never rebase. If A-T16b merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T16b merged`. If A-T16b was parked at 13:30 (its fallback), branch from `origin/main`.
- A-T18 and Y-T13 are needed only for the S2 check on `btm-a` (step 10); the unit tests use their own fixture (rule 7). If either is not merged at 17:40, post that in the chat; Samarth hides #3 at S2.
- **Due by S2 (18:00).** Open the PR by 17:30. If it is open but not merged by 17:40, you deploy `btm-a` from your branch for the S2 check (step 10). If CHECKPOINT 6 is not committed by 17:30, step 9's fallback applies instead: no PR yet, no branch deploy, and #3 misses S2.
- Fallback: if the #3 clock finding on `btm-a` is not right at S2 (18:00), Samarth hides #3 from the UI.

**Files (touch only these):**
- `packages/causes/src/flips/clock.ts` (new), `analyze.ts`, `sentences.ts`
- `packages/causes/src/index.ts`: one export line for `flips/clock.ts`
- `services/analyze/src/handler.ts`: one line, passing `zone` (rule 8)
- `packages/causes/test/fixtures/preapprove-handler.ts` (new, test-only), `packages/causes/test/clock.test.ts` (new)

**Interfaces:**
- Consumes: `runVariant` and `classify` (`runner.ts`, CONTRACTS 4.5), `analyze` and `AnalyzeOptions` (`analyze.ts`, CONTRACTS 4.5; its `zone` field exists and is unused until now), `ClockFinding` (CONTRACTS 3.7), `SOCIETY_TZ_DEFAULT` (`@btm/shared`); in the fixture, `activeFakeTable` (`@btm/replay`, CONTRACTS 4.3) and `jsonResult` (`@btm/shared`, CONTRACTS 4.1).
- Produces: `clockFinding(target, capsule, zone): Promise<ClockFinding>` (CONTRACTS 4.5); `AnalyzeOptions.zone` now used (CONTRACTS 4.5: default `SOCIETY_TZ_DEFAULT`; AnalyzeFn passes `SOCIETY_TZ`).

**Packages:** none new. Add no other dependency.

**Behaviour:**
1. **Gate** in `analyze`: the capsule has an expectation (`capsule.expectation` is not `null`) and the field is `''` (no email and no number field). Only then: the clock finding, the TZ rows and the clock headline. Every other capsule keeps `clock: null`. The zone is `options.zone` when it is a non-empty string, else `SOCIETY_TZ_DEFAULT`. To count the clock runs in `totalReplays` (CS4; CONTRACTS 4.5 `analyze` step 9), `analyze` passes `clockFinding` a copy of the target whose `app` first adds 1 to a count local to that `analyze` call and then calls the real `app`; `analyze` adds that count (24 hours plus every halving run) to `totalReplays`.
2. **Day start:**
   - `offset` is the zone's UTC offset at the recorded instant, in minutes. Read it from an `Intl.DateTimeFormat` with locale `'en-US'`, the `timeZone` option `zone` and `timeZoneName: 'longOffset'`: the `timeZoneName` part `GMT+05:30` → 330 (`GMT` alone → 0).
   - `localDate` is the recorded instant as `YYYY-MM-DD` in `zone` (an `Intl.DateTimeFormat` with locale `'en-CA'` and the `timeZone` option `zone`).
   - `dayStart` is midnight at the start of `localDate` in the zone, in epoch ms: the epoch ms of `localDate` at `T00:00:00.000Z`, minus `offset` minutes.
   - Example: 1797534600000 in `Asia/Kolkata` → `2026-12-18`, 330, `dayStart` 1797532200000 (`2026-12-17T18:30:00.000Z`). This assumes no daylight saving change that day (a Known limit).
3. **Hours:** for each hour h from 0 to 23, one run (`runVariant`) of a copy of the capsule whose `instant.timeEpoch` is `dayStart` plus h hours. That hour's `outcome` is the `classify` result of the run, and its `at` is the hour as `HH:00`. "Wrong" means `same-failure` or `different-failure`; "right" means `pass`.
4. **Boundaries:** each pair of neighbouring hours (h, h+1) whose wrong/right differ, then the wrap pair (23, the next day's 00:00). The next day's 00:00 is not run: its outcome is taken as hour 0's. The wrap pair is an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds a rule inside `packages/causes`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name each internal choice of this card in the PR description. For each pair, `hourStart` is `dayStart` plus h hours, and the minute is found by halving:
   - The range starts at minute 0 (`lo`) and minute 60 (`hi`). While the range is wider than 1 minute, run at its middle minute (half of `lo` plus `hi`, rounded down): when that run is wrong/right like `lo`, the middle becomes the new `lo`, else the new `hi`. That is 5 or 6 runs per boundary (6 for both CS3 boundaries).
   - The `lo` side's instant is `hourStart` plus `lo` minutes, and the `hi` side's is `hourStart` plus `hi` minutes. Show each as zone `HH:MM` (minute 60 of hour 23 is `00:00`).
   - `failsAt` is the wrong side's time; `passesAt` is the right side's time.
   - `note` is `<hi side in zone HH:MM> <zoneLabel> = <hi side in UTC HH:MM> UTC`, where `zoneLabel` is `IST` for `Asia/Kolkata`, else the zone id. Examples: hour 05 → `lo` 05:29 (wrong), `hi` 05:30 (right), note `05:30 IST = 00:00 UTC`; the wrap pair → `lo` 23:59 (right), `hi` 00:00 (wrong), note `00:00 IST = 18:30 UTC`.
5. **TZ rows:** two variants of the capsule itself (no refake), one run each, at the recorded instant, `':UTC'` first, then `'Asia/Kolkata'` (CONTRACTS 4.5 catalogue). Each variant has `flip: 'tz'`, `group: 'tz'`, `label: 'Server TZ <tz>'`, `casing: null`, `param: <tz>`, `name: 1`, `applicable: true`, `properties: []`, and as `capsule` a `structuredClone` of the capsule with `instant.tz` set to that tz. They go through the normal aggregation, which keys rows by (`flip`, `casing`, `param`) (CONTRACTS 4.5, `analyze` step 6), so they stay two rows of `runs: 1`, after the as-reported row.
6. **Headline when the report has a clock finding.** These templates replace the property headline. Internal choice (Sachin's; not in CONTRACTS): the clock headline templates, built by `clockHeadline(finding: ClockFinding, rows: readonly CauseRow[]): string[]`, exported from `sentences.ts` and called by `analyze.ts`; it finds the `as-reported` row and the two `tz` rows in `rows` and takes `zoneLabel` from `finding.zone` as rule 4 says. `src/index.ts` does not re-export it (its one new line is for `flips/clock.ts`).
   - `Hourly sweep in <zoneLabel>: wrong at <ranges>, right at <ranges>.` (consecutive hours as `HH:00–HH:00` with an en dash, ranges joined by `, `);
   - one line per boundary: `Fails at <failsAt> and passes at <passesAt> <zoneLabel> (<note>).`;
   - `Server time zone made no difference.` when both TZ rows are wrong/right like the as-reported row;
   - `The date changes at 00:00 UTC instead of midnight <zoneLabel>.` when some boundary note ends in `= 00:00 UTC`.
   `honest` stays `null` when the report has a clock finding. Internal choice (Sachin's; not in CONTRACTS): a daytime "clock set by replay" capsule is V6, but the card would mislead.
7. **Fixture** `preapprove-handler.ts` (test-only; exports `preapproveApp`, `PREAPPROVE_OPTIONS`, `preapproveTarget`, `nightTestCapsule`). Not a conflict: a test fixture may read a fixture file with `node:fs` (AGENTS R4), and it lives in `test/fixtures/` (AGENTS R14).
   - `preapproveApp(event)`, in order:
     - it parses `event.body` as JSON (a missing body counts as `null`), with a type assertion to `JsonValue` (CONTRACTS 2.4); `when` is that value's `when` field when the value is a plain object, else undefined;
     - today's date is written exactly as `new Date().toISOString().slice(0, 10)` (the bug line; it runs only inside a replay, where the clock is set from the capsule's instant, so it never reads the machine's clock: not a conflict with AGENTS R14, and engine rule E1 covers `src/` only); `validOn` is that date, or, when `when` is `'tomorrow'`, the `YYYY-MM-DD` part of the ISO string of midnight UTC of that date plus 86,400,000 ms;
     - it takes the active table with `activeFakeTable()`; when there is none, it throws a plain `Error` with the message `preapprove-handler runs only inside a replay`;
     - it calls the table's `put` on `AppTable` with the item `{ pk: 'PASS#p_0123456789abcdef', sk: 'PASS', validOn }` and the condition `'none'` (CONTRACTS 4.3);
     - it returns `jsonResult` with status 201 and the body `{ validOn }`.
   - `PREAPPROVE_OPTIONS` is `{ app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' }, expectations: { 'POST /api/app/guests/preapprove': <the rule below> } }`, and `preapproveTarget` is `{ app: preapproveApp, btmOptions: PREAPPROVE_OPTIONS }`.
   - The rule is an `ExpectationRule` (CONTRACTS 3.10) written in this file, a copy of the CONTRACTS 5.3.6 expectation: `id: 'valid-on-matches-society-date'`, `text: "The pass date matches the chosen day in the society's time zone"`. Its `holds(ctx)` looks at the first entry of `ctx.writes` with `table === 'AppTable'` and `item.sk === 'PASS'`; none → `true`. The zone is `ctx.env.SOCIETY_TZ` when it is a non-empty string, else `SOCIETY_TZ_DEFAULT`. The expected date is the instant `ctx.timeEpoch`, plus 86,400,000 ms only when the body's `when` is `'tomorrow'`, formatted as a `YYYY-MM-DD` date by an `Intl.DateTimeFormat` with locale `'en-CA'` and the `timeZone` option set to that zone. It returns whether the write's `item.validOn` equals the expected date.
   - `nightTestCapsule()` reads `fixtures/capsules/hero.sample.json` inside the function on every call, with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'`) and a type assertion to `Capsule` (CONTRACTS 2.4). It returns that fresh copy with these fields replaced: `request: { method: 'POST', routeKey: 'POST /api/app/guests/preapprove', rawPath: '/api/app/guests/preapprove', pathParameters: {}, headers: { 'content-type': 'application/json', 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' }, body: { guestName: 'Kiran Rao', phone: '+91 98765 43210', when: 'tomorrow' } }`, `response: { statusCode: 201, code: null }`, `trigger: { kind: 'pending' }`, `status: 'pending'`, `instant: { timeEpoch: 1797534600000, tz: ':UTC' }`, `standIns: []`, `fingerprints: {}`, `dbTape: []`, `probes: []`, `sceneFacts: {}`, `expectation: { id: 'valid-on-matches-society-date', text: "The pass date matches the chosen day in the society's time zone", held: false }`, `signature: 'EXPECTATION_FAILED/valid-on-matches-society-date @ unknown'` and `site: null`. An expectation failure has no stack, so its signature always ends in `@ unknown` (CONTRACTS 3.8, case 6); no replay at load is needed.

8. **AnalyzeFn** (`services/analyze/src/handler.ts`, its existing `runAnalysis`): the options object that `runAnalysis` passes to `analyze` gets one more field, `zone`, holding `process.env.SOCIETY_TZ`, or `''` when that variable is unset. An empty string falls back to `SOCIETY_TZ_DEFAULT` inside `analyze` (rule 1), so `handler.ts` needs no new import. Change nothing else in the file.

**Tests** (`packages/causes/test/clock.test.ts`; it imports `clockFinding` and `analyze` from `../src/index.ts`, `preapproveTarget` and `nightTestCapsule` from `./fixtures/preapprove-handler.ts`, and `heroTarget` and `heroTestCapsule` from `./fixtures/hero-handler.ts`). It replays, so it sets `BTM_REPLAY_ALLOWED` around its tests: a `before` hook saves the old value of `process.env.BTM_REPLAY_ALLOWED` and sets it to `'true'`; an `after` hook puts the old value back, or deletes the variable when the old value was `undefined`. Inside each test that needs them:
- `N` is `nightTestCapsule()`, and `T` is `preapproveTarget`.
- `options` is `{ analyzerSha: N.gitSha, nowIso: () => '2026-12-18T00:00:00.000Z', budgetMs: 60_000 }`.
- "The finding" is `await clockFinding(T, N, 'Asia/Kolkata')`, and "the CS4 report" is `await analyze(N, T, { ...options, zone: 'Asia/Kolkata' })`.

| Test | Input | Exact expected output |
|---|---|---|
| CS1 | the finding: `hours.map(h => h.at)` | `'00:00'`, `'01:00'`, ..., `'23:00'` (24 entries) |
| CS2 | the finding: `hours.map(h => h.outcome)` | `'same-failure'` for 00:00 to 05:00; `'pass'` for 06:00 to 23:00 |
| CS3 | the finding: `boundaries` | `[{ failsAt: '05:29', passesAt: '05:30', note: '05:30 IST = 00:00 UTC' }, { failsAt: '00:00', passesAt: '23:59', note: '00:00 IST = 18:30 UTC' }]` |
| CS4 | the CS4 report | `verdict: 'reproduced'`; `rows.map(r => [r.flip, r.param, r.failed, r.runs])` = `[['as-reported', null, 8, 8], ['tz', ':UTC', 1, 1], ['tz', 'Asia/Kolkata', 1, 1]]`; `totalReplays: 49` (3 control + 8 as reported + 2 TZ + 24 hours + 2 × 6 bisection runs) |
| CS5 | the CS4 report: `headline` | `['Hourly sweep in IST: wrong at 00:00–05:00, right at 06:00–23:00.', 'Fails at 05:29 and passes at 05:30 IST (05:30 IST = 00:00 UTC).', 'Fails at 00:00 and passes at 23:59 IST (00:00 IST = 18:30 UTC).', 'Server time zone made no difference.', 'The date changes at 00:00 UTC instead of midnight IST.']` |
| CS6 | `(await analyze(heroTestCapsule(), heroTarget, options)).clock` | `null` |

**Steps:**
- [ ] 1. Branch (you, 16:45). If A-T16b is merged (or was parked at 13:30): `git fetch origin`, then `git switch -c a/A-T19-clock-sweep origin/main`. If its PR is still open ("Before you start"): `git switch -c a/A-T19-clock-sweep a/A-T16b-number-flips`. Then `npm ci`. Fresh chat, prompt below.
- [ ] 2. The AI writes `clock.test.ts` from the table, the stub `flips/clock.ts` and its one `index.ts` export line (global rule "Checkpoint 1 is tests plus stubs"). The stub holds only `clockFinding` with the signature above, which throws `not implemented`; it imports only the types its signature uses. Typecheck may fail only on the `./fixtures/preapprove-handler.ts` import, which COMMIT 2 adds, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T19: clock sweep tests
Changed:
- packages/causes/test/clock.test.ts: CS1–CS6
- packages/causes/src/flips/clock.ts: stub clockFinding
- packages/causes/src/index.ts: one export line for flips/clock.ts
Checked: npm run typecheck -> only error TS2307 on the ./fixtures/preapprove-handler.ts import; npm run lint -> only errors on the lines of clock.test.ts that use names from that fixture; npm test -w @btm/causes -> clock.test.ts fails: cannot find ./fixtures/preapprove-handler.ts (COMMIT 2 adds it)
Please run:
  git add packages/causes/test/clock.test.ts packages/causes/src/flips/clock.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T19 pin the hourly sweep and the boundaries"
  git push -u origin a/A-T19-clock-sweep
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. The fixture `fixtures/preapprove-handler.ts` (rule 7). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T19: night preapprove fixture
Changed:
- packages/causes/test/fixtures/preapprove-handler.ts: test-only app with the UTC-date bug, night capsule
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> CS1–CS3 fail with "not implemented"; CS4, CS5 fail; CS6 passes
Please run:
  git add packages/causes/test/fixtures/preapprove-handler.ts
  git status
  git commit -m "test(causes): A-T19 add the test-only preapprove handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: the day start and the 24 hours in `flips/clock.ts` (rules 2, 3; `boundaries` stays `[]` until slice 2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T19: hourly sweep
Changed:
- packages/causes/src/flips/clock.ts: day start, 24 hours
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> CS1, CS2 pass; CS3–CS5 still fail
Please run:
  git add packages/causes/src/flips/clock.ts
  git status
  git commit -m "feat(causes): A-T19 hourly sweep in the society zone"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: the boundaries in `flips/clock.ts` (rule 4). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T19: minute bisection
Changed:
- packages/causes/src/flips/clock.ts: boundaries, minute bisection, notes
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> CS1–CS3 pass; CS4, CS5 still fail
Please run:
  git add packages/causes/src/flips/clock.ts
  git status
  git commit -m "feat(causes): A-T19 hourly sweep and minute bisection"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 3: the gate, the clock finding and the TZ rows in `analyze.ts` (rules 1, 5). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T19: clock finding and TZ rows
Changed:
- packages/causes/src/analyze.ts: gate, clock finding, TZ rows, zone option
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> CS1–CS4 and CS6 pass; CS5 still fails
Please run:
  git add packages/causes/src/analyze.ts
  git status
  git commit -m "feat(causes): A-T19 clock finding and TZ rows in the report"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. Slice 4: the clock headline in `sentences.ts` and its use in `analyze.ts` (when the report has a clock finding, the clock headline replaces the property headline and `honest` stays `null`), and `zone` in AnalyzeFn (rules 6, 8). **COMMIT 6. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T19: clock headline and AnalyzeFn zone
Changed:
- packages/causes/src/analyze.ts: clock headline and honest null when the report has a clock finding
- packages/causes/src/sentences.ts: clock headline
- services/analyze/src/handler.ts: zone from SOCIETY_TZ
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere (CS1–CS6 pass)
Please run:
  git add packages/causes/src/analyze.ts packages/causes/src/sentences.ts services/analyze/src/handler.ts
  git status
  git commit -m "feat(causes): A-T19 clock headline and the society zone"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 7 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 7 of A-T19: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T19 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 9. You run `npm run check`; open PR "A-T19 clock-sweep" by 17:30 (if you branched from `a/A-T16b-number-flips`, only after A-T16b merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); post the link for review; Yuvraj merges it (merge commit) as soon as it is approved. If CHECKPOINT 6 is not committed by 17:30, open no partial PR: at 17:40 post in the chat that #3 misses S2 (Samarth hides it), skip the branch deploy in step 10, finish the card, then open the PR (with the same stacked-branch condition) as soon as its last checkpoint is committed, by 19:00 at the latest (before the storyboard call), and post the link. If it is not open by 19:00, A-T19 counts as cut at S2: keep the branch pushed, open no PR, and start A-T20 at 19:20 from `origin/main` as its Before you start says.
- [ ] 10. **S2 check on `btm-a`** (you run this, not the AI), at 17:40, once A-T18 and Y-T13 are merged (if either is not, post that in the chat; Samarth hides #3 at S2). Your tree is clean after step 9.
   - If A-T19 is merged: `git fetch origin`, `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`.
   - If it is not merged by 17:40: on `a/A-T19-clock-sweep`, run `git fetch origin`, `git merge --no-edit origin/main` (this brings in A-T18 and Y-T13), `npm ci`, `git push`, then `npm run deploy -- --stack btm-a` from the branch. After A-T19 merges, deploy `btm-a` again from `main`: `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`.
   - Then sign up on `btm-a` and copy `userId`; make ids with `node -e "console.log(crypto.randomBytes(16).toString('hex'), crypto.randomBytes(8).toString('hex'))"`; `curl -s -X POST "<ApiUrl>/api/app/guests/preapprove" -H "content-type: application/json" -H "x-darwaza-user: <userId>" -H "traceparent: 00-<32 hex>-<16 hex>-01" -d '{"guestName":"Kiran Rao","phone":"+91 98765 43210","when":"tomorrow"}'` → 201; `curl -s -X POST "<ApiUrl>/api/btm/reports" -H "content-type: application/json" -d '{"traceId":"<32 hex>"}'` → 201; `curl -s -X POST "<ApiUrl>/api/btm/tickets/<32 hex>/analyze"` → the `clock` of the Done-when line. Run the reports `curl` within 15 minutes of the pre-approve `curl`: a pending capsule is visible for `PENDING_VISIBLE_SECONDS` (900 s, CONTRACTS 3.12).

**Done when:** CS1 to CS6 pass; `npm run check` exits 0; **S2 (18:00; you check this, not the AI):** a daytime #3 capsule on `btm-a`, analysed, shows hours 00:00 to 05:00 wrong and boundaries `05:29`/`05:30` and `23:59`/`00:00`, or Samarth hides #3.

**Do NOT:** read `process.env` in `packages/causes/src` (the zone comes in through options; the `BTM_REPLAY_ALLOWED` hooks in `test/clock.test.ts` are not a conflict); run the sweep for any capsule outside the gate; run hours in parallel.

**If stuck (after 2 failed attempts):** CS2 is shifted by 5:30 hours: the run's instant is in UTC, not zone time; print `new Date(dayStart).toISOString()`, which must be `2026-12-17T18:30:00.000Z`. A bisection takes 7 runs: the loop must stop when `hi - lo === 1`. CS3's wrap note says `23:59`: the note must use the `hi` side (rule 4). CS4 has one `tz` row of 2 runs: the row key is missing `param` (CONTRACTS 4.5, `analyze` step 6).

**Prompt for your AI (paste as is):**
```text
Task A-T19 (clock-sweep). Card: docs/PLAN-A-engine.md, section "A-T19". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (AppHandler, HttpApiEvent, JsonValue), 3.5 (Capsule), 3.6 (ReplayOutcome), 3.7 (CauseRow, CauseReport, ClockFinding), 3.8, 3.10 (ExpectationRule, ExpectationContext, ReplayTarget), 3.12 (SOCIETY_TZ_DEFAULT, PENDING_VISIBLE_SECONDS), 4.1 (http.ts), 4.3 (fake-table.ts, replay-middleware.ts for activeFakeTable, run-replay.ts and clock.ts), 4.5 (with the Saturday catalogue), 4.9 (AnalyzeFn), 5.3.6, 8.1 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/analyze.ts, variants.ts, runner.ts, sentences.ts and index.ts, packages/causes/test/fixtures/hero-handler.ts, and services/analyze/src/handler.ts.
Touch only the files in the card's "Files" list; handler.ts gets one field, index.ts one line (AGENTS R1).
Write the tests and the stub first, exact values with the en dash (R4, R15).
Run npm test -w @btm/causes, show the failure, then stop at CHECKPOINT 1 and wait for "committed" (R3, R27). The fixture comes next, at CHECKPOINT 2.
Then one slice per checkpoint in the card's order. Runs are sequential.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T20: State flips for bug #4 (Sat 19:20–20:30 · ~70 min · PR title "A-T20 state-flips")

**STRETCH: start only after gate S1.**

**Why:** bug #4 has no user input at all. The cause is a stored row with no `vehicles` attribute (plan §6.3 #4). State flips add or remove one attribute of the row the database returned, and show "crashes 8/8 when `vehicles` is absent, passes with `vehicles = []` or one car".

**Before you start:**
- S1 passed; A-T05 and A-T08 merged. Join the 19:00 storyboard call (20 min, A-T24a step 1) first.
- A-T19 merged, or cut at S2. If its PR is still open at 19:20, **Stack on `a/A-T19-clock-sweep`** (causes chain; global rules "Saturday chains" and "Stacked parts", AGENTS R23; both cards edit `sentences.ts` and `index.ts`). Your PR still targets `main`. Once A-T19 merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `npm test -w @btm/causes` on your branch, then push, then open your PR. Never rebase. If A-T19 merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T19 merged`.
- If A-T16b was parked at 13:30, this slot finishes A-T16b instead, and A-T20 is cut (A-T16b fallback).
- Y-T14 (`npm run seed`, the BTM script `scripts/seed.ts` that writes Darwaza's `SEED_ITEMS` from `@darwaza/api/seed`) and A-T17 are needed only for the end-to-end check (step 11). `getMe` is Darwaza's own (`darwaza/apps/darwaza-api/src/me.ts`, bug line 23) and is already live on every stack. If Y-T14 is not merged by 21:40, post that in the chat; Samarth hides the #4 causes table.
- **Due:** open the PR by 20:30; Yuvraj merges it by 21:00 (A-T21 stacks on it; 22:00 is feature freeze).
- **Cut line (20:15):** if slice 5 (rules 10, 11) is not green at 20:15, drop rule 11 (the closing line) first, as a **Card-directed test change** of SA7 only: remove SA7's last expected line (`'The cause came from stored data, not the request.'`) in the slice 5 commit, add `packages/causes/test/state.test.ts` to that checkpoint's Changed and `git add` lines, and say so in the PR.
- Fallback: if SA1 to SA7 are not green at 20:30, post `A-T20 cut` in the team chat; Samarth hides the #4 causes table (the #4 crash ticket still shows), and you start A-T21.

**Files (touch only these):**
- `packages/causes/src/flips/state.ts` (new), `variants.ts` (gate, as-reported properties), `rules.ts` (`missing:` kinds), `sentences.ts` (phrases, `rowNote`, closing line)
- `packages/causes/src/index.ts`: one export line for `flips/state.ts`
- `packages/causes/test/fixtures/me-handler.ts` (new, test-only), `packages/causes/test/state.test.ts` (new)
- Not `analyze.ts`: it already keys rows by (`flip`, `casing`, `param`) (rule 7; CONTRACTS 4.5, `analyze` step 6).

**Interfaces:**
- Consumes: `refake`, `getAtPath`, `splitPrefix` (CONTRACTS 4.4), `activeFakeTable`, `runReplay`, `eventFromCapsule`, `replayBlockOf` (CONTRACTS 4.3), all from `@btm/replay`; `Variant` and `buildVariants` (`variants.ts`), `analyze` (`analyze.ts`), `computeRules` (`rules.ts`), `rowNote`, `headline` and `PROPERTY_PHRASES` (`sentences.ts`), all CONTRACTS 4.5; `AppError` and `jsonResult` (`@btm/shared`, CONTRACTS 4.1); `Item`, `JsonValue`, `DbTapeEntry` (CONTRACTS 3.1, 3.5); flips `add-attribute`, `remove-attribute`, group `state` (3.7, Saturday catalogue in 4.5); the seed items (6.2).
- Produces, as an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds names inside `@btm/causes`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it. Name it in the PR description.

```ts
// packages/causes/src/flips/state.ts
export const STATE_HINTS: Readonly<Record<string, Readonly<Record<string, readonly JsonValue[]>>>>;  // key prefix → attribute → values to add when it is absent
export interface StateTarget { i: number; prefix: string }   // dbTape index of the found GetItem, and its pk prefix
export function stateTarget(capsule: Capsule): StateTarget | null;
export function statePropertiesOf(item: Item, prefix: string, removed: string | null): PropertyId[];
export function stateVariants(capsule: Capsule, target: StateTarget): Variant[];   // add and remove rows only, not the as-reported ones
```

**Behaviour:**
1. **`STATE_HINTS`**, exactly this. Internal choice (Sachin's; not in CONTRACTS); it is app knowledge inside the engine, so name it in the PR description for Yuvraj: `{ 'USER#': { vehicles: [[], [{ type: 'car', slot: 'B-12' }]] } }`.
2. **`stateTarget(capsule)`**: the first `dbTape` index `i` with `op === 'GetItem'`, `outcome.kind === 'found'`, `outcome.item.pk` a string, and `splitPrefix(outcome.item.pk).prefix` a key of `STATE_HINTS`. Return `{ i, prefix }`; none → `null`. Hero: its only GetItem is `not-found` → `null`. Bug #5's `PASS#` row → `null`.
3. **Gate** in `buildVariants`: `field === ''` and `capsule.expectation === null` and `stateTarget(capsule) !== null`. Otherwise nothing in this card runs. (A-T19's clock gate needs an expectation, so the two never meet. CONTRACTS 4.5 appends Saturday groups in the order number, script, clock, tz, state; the gates make them exclusive.)
4. **`statePropertiesOf(item, prefix, removed)`**, in this order: `missing:<a>` for each attribute `a` of `STATE_HINTS[prefix]` (hint order) that is not an own key of `item` (`Object.hasOwn`); then `missing:<removed>` when `removed` is not `null` and not already listed. For the seed item: `['missing:vehicles']`; with `removed = 'name'` (and `name` deleted): `['missing:vehicles', 'missing:name']`; with `vehicles: []` added: `[]`.
5. **As-reported variants** (gate true): the 8 as-reported variants that `buildVariants` already makes when `field` is `''` (label `As reported`, because there is no fingerprint at `field`; each built from `refake(capsule, n)`), but their `properties` are `statePropertiesOf` of the item at `dbTape[i].outcome.item` of that variant's capsule, with `prefix` and `null`.
6. **`stateVariants(capsule, { i, prefix })`**. `item0` is `capsule.dbTape[i].outcome.item`. For each n from 1 to `NAMES_PER_FLIP`, a variant starts from a `structuredClone` of `refake(capsule, n)`, and its change is made on `dbTape[i].outcome.item` of that clone **after** `refake` (so the stand-in copies cannot put a removed attribute back). Every variant has `group: 'state'`, `casing: null`, `applicable: true` and `name: n`. Never change `input.Key`.
   1. **Add rows first:** for each hinted attribute `a` absent from `item0` (hint order), for each hint value `h` (array order): `flip: 'add-attribute'`, label `Add <a> = <h>` and param `<a> = <h>`, where `<h>` is the `JSON.stringify` text of `h`; the change sets attribute `a` of the item to a `structuredClone` of `h`. Seed item: `Add vehicles = []` and `Add vehicles = [{"type":"car","slot":"B-12"}]`.
   2. **Then remove rows:** for each own key of `item0` except `pk` and `sk`, sorted with the default `sort()` (code-unit order, so DynamoDB's attribute order does not matter): `flip: 'remove-attribute'`, label `Remove <a>`, param `<a>`; the change deletes attribute `a` from the item. Seed item: `createdAt`, `flat`, `importedFrom`, `name`, `phone`, `userId`.
   3. `properties` is `statePropertiesOf` of the changed item, with `prefix`, and with `a` for remove rows, else `null`.
   Worked count for the seed item: 8 as reported + 2 add rows × 8 + 6 remove rows × 8 = **72** variants; with the control, **75** replays.
7. **Row key:** nothing to change. `analyze` already makes one `CauseRow` per (`flip`, `casing`, `param`), in order of first appearance (CONTRACTS 4.5, `analyze` step 6), so the two add rows stay two rows of 8 runs.
8. **Kinds of `missing:` properties** (`rules.ts`). Internal choice (Sachin's; not in CONTRACTS): a `missing:<a>` property present in the `as-reported` row follows the shape-type rule (`missing:vehicles` → `primary`). One absent from the `as-reported` row (it comes only from remove rows): `presentRuns === 0` → `not-tested`; every row that has it has the same `outcome` as the `as-reported` row → `no-effect`; otherwise the shape-type rule.
9. **Phrases** (`sentences.ts`; computed for any `missing:<a>`, since attribute names are not known in advance): label `removing <a>`; present `no <a> attribute on the stored row`; no adjective; with-phrase `with <a> on the stored row`.
10. **`rowNote`:** a `state` row is treated like a `shape` row for `fixes it`; a `state` row with a property whose kind is `no-effect` gets `no effect` (same place in the order as the identity rule).
11. **Closing line** (the conclusion of plan §6.3 #4). Internal choice (Sachin's; not in CONTRACTS): when some headline property starts with `missing:`, add `The cause came from stored data, not the request.` as the last headline line.
12. **Fixture** `me-handler.ts` (test-only, never imported from `src/`; exports `meApp`, `ME_OPTIONS`, `meTarget`, `meTestCapsule`). Not a conflict: a test fixture may read a fixture file with `node:fs` (AGENTS R4), and it lives in `test/fixtures/` (AGENTS R14). Write it in this order, because the load replay needs `meTarget`:
    - `ME_OPTIONS` is `{ app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' } }`, and `meTarget` is `{ app: meApp, btmOptions: ME_OPTIONS }`.
    - `meApp(event)`, in order: when the header `x-darwaza-user` is not a string, it throws `AppError` with code `NO_SESSION` and status 401; it takes the active table with `activeFakeTable()`, and when there is none it throws a plain `Error` with the message `me-handler runs only inside a replay`; it reads the row with the table's `get` on `AppTable` and the key `{ pk: 'USER#' + <the user>, sk: 'PROFILE' }`; no row (`null`) → the same `NO_SESSION` error; otherwise it returns `getMe` of the row.
    - `getMe(r: Item): HttpResult` is a module-level function named exactly `getMe`, so signatures name it. It reads `r.vehicles` with a plain type assertion to `{ type: string; slot: string }[]` (never `as any`). It returns `jsonResult` with status 200 and a body with `userId`, `name` and `flat` from `r`, each `null` when the attribute is missing (a missing attribute is `undefined`, which is not a `JsonValue`), and `vehicles`: that array mapped to `{ type, slot }` objects. For the imported row `r.vehicles` is `undefined`, so the map call throws a `TypeError`: that is the bug. Never default `vehicles` to `[]`.
    - The capsule is built once, when the module loads (the CONTRACTS 9.1 pattern, which CONTRACTS 2.4 allows for fixture helpers). The module reads `fixtures/capsules/hero.sample.json` once with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'`) and a type assertion to `Capsule` (CONTRACTS 2.4), and replaces these fields: `request: { method: 'GET', routeKey: 'GET /api/app/me', rawPath: '/api/app/me', pathParameters: {}, headers: { 'x-darwaza-user': 'u_00000000000000a4' }, body: null }`, `response: { statusCode: 500, code: null }`, `trigger: { kind: 'exception' }`, `labels: { route: 'this request', storedBy: {} }`, `standIns: []`, `fingerprints: {}`, `probes: []`, `sceneFacts: {}`, `expectation: null`, `logs: []`, and `dbTape: [{ i: 0, op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'USER#u_00000000000000a4', sk: 'PROFILE' } }, outcome: { kind: 'found', item: <the first seed item of CONTRACTS 6.2, exactly, with its name written as N4 below> } }]`.
    - Then, still at load: it saves `process.env.BTM_REPLAY_ALLOWED`, sets it to `'true'`, runs `runReplay(meTarget, eventFromCapsule(<that capsule>), replayBlockOf(<that capsule>))` once (top-level `await`), and restores the variable (deleting it when it was unset). The outcome's signature is a `TypeError` one, with a site in `getMe`.
    - `meTestCapsule()` returns a fresh `structuredClone` of that capsule on each call, with `signature` set to the outcome's signature and `site` built from the `SIGNATURE_RE` groups (`{ fn, path, line: Number(line) }`), or `null` for `@ unknown`.

**Tests** (`packages/causes/test/state.test.ts`; it imports `stateTarget`, `statePropertiesOf`, `buildVariants` and `analyze` from `../src/index.ts`, `meTarget` and `meTestCapsule` from `./fixtures/me-handler.ts`, and `heroTestCapsule` from `./fixtures/hero-handler.ts`). It replays, so it sets `BTM_REPLAY_ALLOWED` around its tests: a `before` hook saves the old value of `process.env.BTM_REPLAY_ALLOWED` and sets it to `'true'`; an `after` hook puts the old value back, or deletes the variable when the old value was `undefined`. Inside each test that needs them:
- `M` is `meTestCapsule()`, and `T` is `meTarget`.
- `options` is `{ analyzerSha: M.gitSha, nowIso: () => '2026-12-19T13:30:00.000Z', budgetMs: 60_000 }`.
- `R` is the report `await analyze(M, T, options)`, made inside each of SA5 to SA7.
- `N4` is the string `'\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e} \u{0926}\u{0947}\u{0935}\u{0940}'`, the fictional seed name of CONTRACTS 6.2, 11 code points; write it with these escapes, never as pasted characters.

| Test | Input | Exact expected output |
|---|---|---|
| SA1 | `stateTarget(M)`; `stateTarget(heroTestCapsule())` | `{ i: 0, prefix: 'USER#' }`; `null` |
| SA2 | `statePropertiesOf(I, 'USER#', null)` where `I` is M's item (`M.dbTape[0].outcome.item`); `I` without `name` and `removed = 'name'`; `{ ...I, vehicles: [] }` with `null` | `['missing:vehicles']`; `['missing:vehicles', 'missing:name']`; `[]` |
| SA3 | `buildVariants(M, '')`: `length`; distinct `label`s in order of first appearance | `72`; `['As reported', 'Add vehicles = []', 'Add vehicles = [{"type":"car","slot":"B-12"}]', 'Remove createdAt', 'Remove flat', 'Remove importedFrom', 'Remove name', 'Remove phone', 'Remove userId']` |
| SA4 | the variant with label `Remove name` and `name: 1`, its `dbTape[0].outcome.item`; then `M`'s own item; the `Add vehicles = []` variant with `name: 1` | `Object.hasOwn(item, 'name') === false`, `Object.hasOwn(item, 'flat') === true`; M's item still has `name: N4`; its item's `vehicles` deep-equals `[]` |
| SA5 | `R.rows.map(r => [r.flip, r.param, r.failed, r.passed, r.runs, r.note])` | `[['as-reported', null, 8, 0, 8, ''], ['add-attribute', 'vehicles = []', 0, 8, 8, 'fixes it'], ['add-attribute', 'vehicles = [{"type":"car","slot":"B-12"}]', 0, 8, 8, 'fixes it'], ['remove-attribute', 'createdAt', 8, 0, 8, 'no effect'], ['remove-attribute', 'flat', 8, 0, 8, 'no effect'], ['remove-attribute', 'importedFrom', 8, 0, 8, 'no effect'], ['remove-attribute', 'name', 8, 0, 8, 'no effect'], ['remove-attribute', 'phone', 8, 0, 8, 'no effect'], ['remove-attribute', 'userId', 8, 0, 8, 'no effect']]` |
| SA6 | `R.verdict`, `R.totalReplays`, `R.rules.filter(r => r.property.startsWith('missing:')).map(r => [r.property, r.kind])` | `'reproduced'`, `75`, `[['missing:vehicles', 'primary'], ['missing:createdAt', 'no-effect'], ['missing:flat', 'no-effect'], ['missing:importedFrom', 'no-effect'], ['missing:name', 'no-effect'], ['missing:phone', 'no-effect'], ['missing:userId', 'no-effect']]` |
| SA7 | `R.headline` | `['Every replay with no vehicles attribute on the stored row failed (7 kinds of change × 8 names = 56/56).', 'Every replay with vehicles on the stored row passed (16/16).', 'Removing createdAt, removing flat, removing importedFrom, removing name, removing phone and removing userId made no difference.', 'The cause came from stored data, not the request.']` |

SA4 and the fixture use `N4`, never the pasted Devanagari. In SA7, `×` is U+00D7 (write it as `\u{d7}` if your editor cannot type it).

**Steps:**
- [ ] 1. Branch (you, 19:20). If A-T19 is merged or was cut at S2: `git fetch origin`, then `git switch -c a/A-T20-state-flips origin/main`. If its PR is still open ("Before you start"): `git switch -c a/A-T20-state-flips a/A-T19-clock-sweep`. Then `npm ci`. Fresh chat, prompt below.
- [ ] 2. The AI writes `state.test.ts` from the table and the stub `flips/state.ts` with its one `index.ts` export line (global rule "Checkpoint 1 is tests plus stubs"): `STATE_HINTS` is `{}`, `StateTarget` is the interface above, and the three functions throw `not implemented`; the stub imports only the types its signatures use. Typecheck may fail only on the `./fixtures/me-handler.ts` import, which COMMIT 2 adds, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T20: state flip tests
Changed:
- packages/causes/test/state.test.ts: SA1–SA7
- packages/causes/src/flips/state.ts: stubs with the card's signatures
- packages/causes/src/index.ts: one export line for flips/state.ts
Checked: npm run typecheck -> only error TS2307 on the ./fixtures/me-handler.ts import; npm run lint -> only errors on the lines of state.test.ts that use names from that fixture; npm test -w @btm/causes -> state.test.ts fails: cannot find ./fixtures/me-handler.ts (COMMIT 2 adds it)
Please run:
  git add packages/causes/test/state.test.ts packages/causes/src/flips/state.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T20 pin state flips for the imported resident"
  git push -u origin a/A-T20-state-flips
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Fixture (rule 12). **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T20: me handler test fixture
Changed:
- packages/causes/test/fixtures/me-handler.ts: test-only getMe with the vehicles bug, meTestCapsule
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SA1–SA7 fail; every other causes test passes
Please run:
  git add packages/causes/test/fixtures/me-handler.ts
  git status
  git commit -m "test(causes): A-T20 add the test-only me handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: `STATE_HINTS` and `stateTarget` in `flips/state.ts` (rules 1, 2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T20: state hints and target
Changed:
- packages/causes/src/flips/state.ts: STATE_HINTS, stateTarget
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SA1 passes; SA2–SA7 still fail
Please run:
  git add packages/causes/src/flips/state.ts
  git status
  git commit -m "feat(causes): A-T20 state hints and the stored-row target"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: `statePropertiesOf` and `stateVariants` in `flips/state.ts` (rules 4, 6). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T20: state properties and variants
Changed:
- packages/causes/src/flips/state.ts: statePropertiesOf, stateVariants
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SA1, SA2 pass; SA3–SA7 still fail
Please run:
  git add packages/causes/src/flips/state.ts
  git status
  git commit -m "feat(causes): A-T20 add and remove attribute variants"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 3: the gate and the as-reported state properties in `variants.ts` (rules 3, 5). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T20: state variants in buildVariants
Changed:
- packages/causes/src/variants.ts: state gate, as-reported state properties
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SA1–SA4 pass; CE2–CE8 still pass; SA5–SA7 still fail
Please run:
  git add packages/causes/src/variants.ts
  git status
  git commit -m "feat(causes): A-T20 state gate and as-reported state properties"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. Slice 4: kinds and phrases of `missing:` properties (rules 8, 9). **COMMIT 6. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T20: missing-attribute kinds and phrases
Changed:
- packages/causes/src/rules.ts: kinds of missing: properties
- packages/causes/src/sentences.ts: missing: phrases
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SA1–SA4 and SA6 pass; SA5, SA7 still fail
Please run:
  git add packages/causes/src/rules.ts packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T20 kinds and phrases for missing attributes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. Slice 5: row notes and the closing line (rules 10, 11; the cut line in "Before you start" applies here). **COMMIT 7. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 7 of A-T20: state row notes and closing line
Changed:
- packages/causes/src/sentences.ts: state row notes, closing line
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere (SA1–SA7 pass)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T20 state row notes and the stored-data line"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 9. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 8 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 8 of A-T20: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T20 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 10. You run `npm run check`; open PR "A-T20 state-flips" by 20:30 (if you branched from `a/A-T19-clock-sweep`, only after A-T19 merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); post the link for review; Yuvraj or Samarth approves (REPO-SETUP 6.5); Yuvraj merges it (merge commit) by 21:00.
- [ ] 11. **End to end on `btm-a`** (you run this, not the AI), once A-T20, A-T17 and Y-T14 are merged, before 21:40. Do it right after you commit a checkpoint of A-T21 (a clean tree), before you reply "committed": `git fetch origin`, `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`; `npm run seed -- --stack btm-a` → `Seeded 2 fictional residents`; `curl -s -i "<ApiUrl>/api/app/me" -H "x-darwaza-user: u_00000000000000a4"` → 500 with `x-btm-ref: <ref>`; `curl -s "<ApiUrl>/api/btm/tickets/<ref>"` → the stored row's `name` is Devanagari text as long as the seed name, not `[DROPPED]` and not the seed name itself (the A-T17 check); `curl -s -X POST "<ApiUrl>/api/btm/tickets/<ref>/analyze" | grep -o '"headline":\[[^]]*\]'` → the 4 SA7 lines. Post them in the team chat for Samarth (B-T21b's #4 card). Then switch back to A-T21's branch and run `npm ci`.

**Done when:** SA1 to SA7 pass, and every earlier test of `@btm/causes` still passes; `npm run check` exits 0; on `btm-a` the #4 headline equals SA7, and the #4 ticket shows a Devanagari stand-in name (step 11; you check this, not the AI).

**Do NOT:** touch `apps/darwaza-btm` or anything under `darwaza/` (read-only submodule; `me.ts` is Darwaza's, `darwaza/apps/darwaza-api/src/me.ts`); add `?? []` anywhere; add hints for other prefixes; remove `pk` or `sk`; change `input.Key`; mutate the capsule passed in; run state flips when `field !== ''` or an expectation exists.

**If stuck (after 2 failed attempts):** the two add rows come out as one row with `runs: 16`: the two variants have the same `param`; print each add variant's `param` (rule 6.1), and check that `analyze` still keys rows by `param` (CONTRACTS 4.5, `analyze` step 6). An add row still fails: the attribute was set before `refake`, or on another tape entry; print `JSON.stringify(v.capsule.dbTape[0].outcome)` for name 1. Remove rows come back `inconclusive`: `input.Key` was changed, so FakeTable sees an unknown key (R4). SA7 has a sentence `Every replay with no name attribute ...`: rule 8 is missing, so `missing:name` became `also-fails`.

**Prompt for your AI (paste as is):**
```text
Task A-T20 (state-flips). Card: docs/PLAN-A-engine.md, section "A-T20". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (AppHandler, HttpApiEvent, HttpResult, JsonValue, Item), 3.5 (Capsule, DbTapeEntry), 3.6 (ReplayOutcome), 3.7, 3.8, 3.10 (ReplayTarget, WithTimeMachineOptions), 3.12 (NAMES_PER_FLIP, SIGNATURE_RE), 4.1 (errors.ts and http.ts), 4.3 (fake-table.ts, replay-middleware.ts for activeFakeTable, run-replay.ts and event.ts), 4.4 (refake, getAtPath, splitPrefix), 4.5 (with the Saturday catalogue), 6.2 (the seed items), 8.1 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/variants.ts, rules.ts, sentences.ts (PROPERTY_PHRASES, rowNote) and index.ts, and packages/causes/test/fixtures/hero-handler.ts (its load pattern).
Touch only the files in the card's "Files" list (AGENTS R1). Never touch apps/darwaza-btm or anything under darwaza/.
Write the tests and the stubs first, exact values; write the Devanagari name as the escapes of N4 (R4, R15).
Run npm test -w @btm/causes, show the failure, then stop at CHECKPOINT 1 and wait for "committed" (R3, R27). The fixture comes next, at CHECKPOINT 2.
Then one slice per checkpoint in the card's order. Change the tape item only after refake.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy or seed (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T21: Script flips for bug #5 (Sat 20:30–22:00 · ~90 min · PR title "A-T21 script-flips")

**STRETCH: start only after gate S1.**

**Why:** the guest QR crashes for "राहुल शर्मा" but works for "José Mañas", because `btoa` accepts only code points up to U+00FF (plan §6.3 #5). Script flips keep the length and change only the script, so the table shows the real cut-off: "not English vs non-English, the cut-off is U+00FF".

**Before you start:**
- S1 passed; A-T17 merged (text stand-ins; if A-T17 was parked at 15:45, this slot finishes A-T17 instead, and A-T21 is cut: post `A-T21 cut`).
- A-T20 merged, or cut. If its PR is still open at 20:30, **Stack on `a/A-T20-state-flips`** (causes chain; global rules "Saturday chains" and "Stacked parts", AGENTS R23; both cards edit `variants.ts`, `rules.ts`, `sentences.ts` and `index.ts`). Your PR still targets `main`. Once A-T20 merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `npm test -w @btm/causes` on your branch, then push, then open your PR. Never rebase. If A-T20 merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T20 merged`.
- **If A-T20 was cut**, branch from `origin/main` and write `A-T20 cut` in your first message to the AI, after the prompt. The card then has this variant, written that way from COMMIT 1 (so no existing row changes): rule 6 has no `stateTarget` condition; SP5 has only its first two checks (`scriptTarget(G)` and `scriptTarget(heroTestCapsule())`); `script.test.ts` does not import `meTestCapsule` or `storedTextStandIn`.
- Darwaza's `preapproveGuest` (creates the pass) and `getGuestPass` (`darwaza/apps/darwaza-api/src/guests/preapprove.ts` and `darwaza/apps/darwaza-api/src/guests/pass.ts`, bug line 24) are already live on every stack, so the end-to-end check (step 11, at 22:30) waits only for this card's merge.
- **Due merged before the 22:00 feature freeze.** Open the PR by 21:40 at the latest: CI and review take about 15 minutes. Work that is not ready at 21:40 is cut.
- Fallback: at 22:00 (feature freeze) an unmerged A-T21 is cut; Samarth hides the #5 causes table (the #5 crash ticket still shows).

**Files (touch only these):**
- `packages/causes/src/flips/script.ts` (new), `variants.ts`, `rules.ts` (`length` baseline), `sentences.ts` (phrases, `rowNote`, closing line)
- `packages/causes/src/index.ts`: one export line for `flips/script.ts`
- `packages/causes/test/fixtures/pass-handler.ts` (new, test-only), `packages/causes/test/script.test.ts` (new)

**Interfaces:**
- Consumes: `refake`, `getAtPath`, `setAtPath`, `copyShapeOf` (CONTRACTS 4.4), `activeFakeTable`, `runReplay`, `eventFromCapsule`, `replayBlockOf` (CONTRACTS 4.3), all from `@btm/replay`; `STAND_IN_KEPT`, `STAND_IN_NOT_KEPT` (CONTRACTS 3.12), `AppError` and `jsonResult` (CONTRACTS 4.1), from `@btm/shared`; `buildVariants` (`variants.ts`) and `analyze` (`analyze.ts`), CONTRACTS 4.5; `stateTarget` (`packages/causes/src/flips/state.ts`) and `meTestCapsule` (`packages/causes/test/fixtures/me-handler.ts`), already on `main` unless A-T20 was cut; the Saturday catalogue rows `script-ascii` to `double-length` (4.5).
- Produces, as an **Internal choice (Sachin's; not in CONTRACTS)**: it only adds names inside `@btm/causes`; no type in CONTRACTS section 3 changes, and no card of Samarth's or Yuvraj's depends on it (the flip ids, labels and properties are CONTRACTS 4.5's). Name it in the PR description. `src/index.ts` gets one line that exports everything below from `./flips/script.ts`:

```ts
// packages/causes/src/flips/script.ts
export interface ScriptFlip { id: FlipId; label: string; addsLength: boolean; apply: (value: string) => string }   // unchanged result = n/a
export const SCRIPT_FLIPS: readonly ScriptFlip[];
export function scriptPropertiesOf(value: string): PropertyId[];   // ['above-latin1'] or []
export function scriptTarget(capsule: Capsule): string | null;     // path of the stored text copy to change
```

**Behaviour:**
1. **Pools**, module constants in `script.ts`, each in code point order, exactly these (never import them from `packages/replay/src`; SP2 and SP3 depend on this order):
   - `ASCII` (26): `abcdefghijklmnopqrstuvwxyz`.
   - `LATIN1` (27): U+00E0 to U+00E5, U+00E7 to U+00EF, U+00F1 to U+00F6, U+00F9 to U+00FD, and U+00FF (`àáâãäåçèéêëìíîïñòóôõöùúûüýÿ`). This pool keeps `ÿ`: a script flip never puts capitals back, so `ÿ` is safe here.
   - `DEVANAGARI` (34): U+0915 to U+0939, except U+0929, U+0931 and U+0934.
   - `TAMIL` (23): U+0B95, 0B99, 0B9A, 0B9C, 0B9E, 0B9F, 0BA3, 0BA4, 0BA8, 0BA9, 0BAA, 0BAE, 0BAF, 0BB0, 0BB1, 0BB2, 0BB3, 0BB4, 0BB5, 0BB6, 0BB7, 0BB8, 0BB9.
2. **`mapAll(value, pool)`** (internal): for each code point `c` of `[...value]`: when `/\p{L}/u` matches `c` or `c.codePointAt(0) > 0x7F`, it becomes `pool[c.codePointAt(0) % pool.length]`; every other code point (ASCII space, digit, punctuation) is kept. Same code point count. No randomness.
3. **`SCRIPT_FLIPS`**, in this order, labels exact (CONTRACTS 4.5):
   - `script-ascii` `Same length, ASCII`: `mapAll(v, ASCII)`.
   - `script-latin1` `Latin-1 accents (é)`: `mapAll(v, LATIN1)`.
   - `script-devanagari` `Devanagari`: `mapAll(v, DEVANAGARI)`.
   - `script-tamil` `Tamil`: `mapAll(v, TAMIL)`.
   - `script-latin-ext-a` `Latin Extended-A (Ł)`: the ASCII result with its first `\p{L}` replaced by `Ł` (U+0141).
   - `add-rupee-sign` `With ₹`: the ASCII result + `' ₹'`.
   - `add-emoji` `With an emoji`: the ASCII result + `' 🙂'` (U+1F642).
   - `half-length` `Half length` (`addsLength`): the first `Math.ceil(n / 2)` code points, n = code point count.
   - `double-length` `Double length` (`addsLength`): `v + v`.
   Internal choice (Sachin's; not in CONTRACTS): Ł, ₹ and the emoji are applied to the ASCII result, so each of those rows tests exactly one character above U+00FF (CONTRACTS says "append ` ₹`" without naming the base). For the test value `V` the ASCII result is `'udecaa cjrc'`.
4. **`scriptPropertiesOf(value)`**: `['above-latin1']` when some code point is above `0xFF`, else `[]`. Rows from an `addsLength` flip add `'length'` after it.
5. **`scriptTarget(capsule)`**: the paths of every copy with role `stored` of every `text` stand-in, where the path starts with `dbTape[<i>].outcome.item.` for an entry with `op === 'GetItem'` and `outcome.kind === 'found'`, and the copy's value contains a `\p{L}` (so a phone number is never picked). Sort them with the default `sort()`; return the first, or `null`. For bug #5 this is the `guestName` copy.
6. **Gate** in `buildVariants`: `field` is `''`, `capsule.expectation` is `null`, `stateTarget(capsule)` is `null` and `scriptTarget(capsule)` is not `null`. Call the target path `t`.
   - As-reported variants: the 8 that `buildVariants` already makes when `field` is `''` (label `As reported`, because there is no fingerprint at `field`; each built from `refake(capsule, n)`), but their `properties` are `scriptPropertiesOf` of the value at `t` in that variant's capsule (`getAtPath`).
   - Each flip of `SCRIPT_FLIPS`: it is n/a when its `apply` returns the name-0 value (the value at `t` in `capsule`) unchanged; an n/a flip adds nothing and is never shown. Otherwise, for n = 1 to `NAMES_PER_FLIP`: start from `refake(capsule, n)`; the flipped value `w` is the flip's `apply` of the value at `t` there; write `w` at `t` (`setAtPath`) and as the `value` of the stand-in copy whose `path` is `t`; the variant has `flip` the flip's id, `label` the flip's label, `group: 'script'`, `casing: null`, `param: null`, `name: n`, `applicable: true`, and `properties` `scriptPropertiesOf(w)`, followed by `'length'` for an `addsLength` flip.
   Worked count for bug #5: 8 as reported + 9 flips × 8 = **80** variants; with the control, **83** replays.
7. **`length` rule** (`rules.ts`). Internal choice (Sachin's; not in CONTRACTS): rows with `group: 'script'` that have `length` count as identity rows whose baseline is the `as-reported` row. Identity rows keep their existing baselines in `rules.ts`. So `half-length` and `double-length` failing like the as-reported row make `length` `no-effect`.
8. **`PROPERTY_PHRASES` entry** `above-latin1`. Internal choice (Sachin's; not in CONTRACTS): label `characters above U+00FF`; present `a character above U+00FF`; no adjective; with-phrase `with every character at or below U+00FF`.
9. **`rowNote`:** a `script` row is treated like a `shape` row for `fixes it`; a `script` row with a property whose kind is `no-effect` gets `no effect`.
10. **Closing line** (the headline of plan §6.3 #5). Internal choice (Sachin's; not in CONTRACTS): when `above-latin1` is a headline property and the `script-latin1` row's outcome is `passes`, add `Not English vs non-English. The cut-off is U+00FF.` as the last headline line.
11. **Fixture** `pass-handler.ts` (test-only, never imported from `src/`; exports `PASS_GUEST_NAME`, `passApp`, `PASS_OPTIONS`, `passTarget`, `storedTextStandIn` and `passTestCapsule`). Not a conflict: a test fixture may read a fixture file with `node:fs` (AGENTS R4), and it lives in `test/fixtures/` (AGENTS R14). Write it in this order, because the load replay needs `passTarget`:
    - `PASS_GUEST_NAME` is `V`, the escape string of the Tests section below; the test imports it.
    - `PASS_OPTIONS` is `{ app: 'darwaza', captureCodes: [], tables: { AppTable: 'AppTable' } }`, and `passTarget` is `{ app: passApp, btmOptions: PASS_OPTIONS }`.
    - `passApp(event)`, in order: when the header `x-darwaza-user` is not a string, it throws `AppError` with code `NO_SESSION` and status 401; when `event.pathParameters?.id` is not a string, it throws `AppError` with code `BAD_ID` and status 400; it takes the active table with `activeFakeTable()`, and when there is none it throws a plain `Error` with the message `pass-handler runs only inside a replay`; it reads the row with the table's `get` on `AppTable` and the key `{ pk: 'PASS#' + <the id>, sk: 'PASS' }`; when there is no row, or the row's `userId` is not the user, it throws `AppError` with code `NO_SUCH_PASS` and status 404; otherwise it returns `getGuestPass` of the row.
    - `getGuestPass(r: Item): HttpResult` is a module-level function named exactly `getGuestPass`, so signatures name it. Its `token` is written exactly as `btoa(JSON.stringify({ g: r.guestName, f: r.flat, d: r.validOn }))`, the bug line of CONTRACTS 5.3.4. It returns `jsonResult` with status 200 and a body with `passId`, `guestName` and `validOn` from `r`, each `null` when the attribute is missing (a missing attribute is `undefined`, which is not a `JsonValue`), and `token`.
    - `storedTextStandIn(path: string, value: string): StandIn` returns a `text` stand-in with `id: 'v1'`, `kind: 'text'`, `canonical` set to `value`, `kept` a copy of `STAND_IN_KEPT.text`, `notKept` a copy of `STAND_IN_NOT_KEPT.text`, and one copy: `path`, `role: 'stored'`, `value`, and `shape` from `copyShapeOf(value, 'text')`.
    - The capsule is built once, when the module loads (the CONTRACTS 9.1 pattern, which CONTRACTS 2.4 allows for fixture helpers). The module reads `fixtures/capsules/hero.sample.json` once with `readFileSync` from `node:fs` (path `import.meta.dirname` + `'/../../../../fixtures/capsules/hero.sample.json'`) and a type assertion to `Capsule` (CONTRACTS 2.4), and replaces these fields: `request: { method: 'GET', routeKey: 'GET /api/app/guests/{id}/pass', rawPath: '/api/app/guests/p_0123456789abcdef/pass', pathParameters: { id: 'p_0123456789abcdef' }, headers: { 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' }, body: null }`, `response: { statusCode: 500, code: null }`, `trigger: { kind: 'exception' }`, `labels: { route: 'this request', storedBy: {} }`, `fingerprints: {}`, `probes: []`, `sceneFacts: {}`, `expectation: null`, `logs: []`, `dbTape: [{ i: 0, op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS' } }, outcome: { kind: 'found', item: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS', passId: 'p_0123456789abcdef', userId: 'u_7c1e4a9b2d5f8036', flat: 'D-374', guestName: V, phone: '+91 98765 43210', when: 'tomorrow', validOn: '2026-12-18', createdAt: '2026-12-17T14:30:00.000Z' } } }]`, and `standIns: [storedTextStandIn('dbTape[0].outcome.item.guestName', V)]`.
    - Then, still at load: it saves `process.env.BTM_REPLAY_ALLOWED`, sets it to `'true'`, runs `runReplay(passTarget, eventFromCapsule(<that capsule>), replayBlockOf(<that capsule>))` once (top-level `await`), and restores the variable (deleting it when it was unset). The outcome's signature is an `InvalidCharacterError` one, with a site in `getGuestPass`.
    - `passTestCapsule()` returns a fresh `structuredClone` of that capsule on each call, with `signature` set to the outcome's signature and `site` built from the `SIGNATURE_RE` groups (`{ fn, path, line: Number(line) }`), or `null` for `@ unknown`.

**Tests** (`packages/causes/test/script.test.ts`; it imports `SCRIPT_FLIPS`, `scriptPropertiesOf`, `scriptTarget`, `buildVariants` and `analyze` from `../src/index.ts`, `PASS_GUEST_NAME`, `passTarget`, `storedTextStandIn` and `passTestCapsule` from `./fixtures/pass-handler.ts`, `meTestCapsule` from `./fixtures/me-handler.ts`, and `heroTestCapsule` from `./fixtures/hero-handler.ts`). It replays, so it sets `BTM_REPLAY_ALLOWED` around its tests: a `before` hook saves the old value of `process.env.BTM_REPLAY_ALLOWED` and sets it to `'true'`; an `after` hook puts the old value back, or deletes the variable when the old value was `undefined`. Write every non-ASCII value with the escapes given, never as pasted characters. Inside each test that needs them:
- `V` is `PASS_GUEST_NAME`, the string `'\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e} \u{0926}\u{0947}\u{0935}\u{0940}'` (a fictional Devanagari name, 11 code points).
- `A(id)` means: take the `SCRIPT_FLIPS` entry whose `id` is `id`, assert that it exists, and call its `apply` with `V`.
- `G` is `passTestCapsule()`, and `R` is the report `await analyze(G, passTarget, { analyzerSha: G.gitSha, nowIso: () => '2026-12-19T15:00:00.000Z', budgetMs: 60_000 })`, made inside each of SP6 to SP8.

| Test | Input | Exact expected output |
|---|---|---|
| SP1 | `SCRIPT_FLIPS.map(f => [f.id, f.label])` | `[['script-ascii', 'Same length, ASCII'], ['script-latin1', 'Latin-1 accents (é)'], ['script-devanagari', 'Devanagari'], ['script-tamil', 'Tamil'], ['script-latin-ext-a', 'Latin Extended-A (Ł)'], ['add-rupee-sign', 'With ₹'], ['add-emoji', 'With an emoji'], ['half-length', 'Half length'], ['double-length', 'Double length']]` |
| SP2 | `A('script-ascii')`, `A('script-latin1')`, `A('script-latin-ext-a')`, `A('add-rupee-sign')`, `A('add-emoji')` | `'udecaa cjrc'`, `'\u{ec}\u{f6}\u{fa}\u{f5}\u{f4}\u{f3} \u{f6}\u{ff}\u{e9}\u{f5}'`, `'\u{141}decaa cjrc'`, `'udecaa cjrc \u{20b9}'`, `'udecaa cjrc \u{1f642}'` |
| SP3 | `A('script-devanagari')`, `A('script-tamil')`, `A('half-length')`, `A('double-length')` | `'\u{0923}\u{092d}\u{0938}\u{092c}\u{0933}\u{092a} \u{0936}\u{0935}\u{0920}\u{092c}'`, `'\u{0bb1}\u{0b95}\u{0bb8}\u{0bb9}\u{0bb4}\u{0bb7} \u{0bb6}\u{0ba3}\u{0bae}\u{0bb9}'`, `'\u{0938}\u{0941}\u{0928}\u{0940}\u{0924}\u{093e}'`, `V + V` |
| SP4 | `scriptPropertiesOf` of `'Jos\u{e9} Ma\u{f1}as'`, `'Jose\u{0301}'`, `'udecaa cjrc \u{20b9}'`, `'udecaa cjrc'` | `[]`, `['above-latin1']`, `['above-latin1']`, `[]` (the second is NFD: U+0301 is above U+00FF; the NFC form `'Jos\u{e9}'` gives `[]`) |
| SP5 | `scriptTarget(G)`; `scriptTarget(heroTestCapsule())`; `buildVariants(M2, '')`, where `M2` is `meTestCapsule()` with `standIns` set to `[storedTextStandIn('dbTape[0].outcome.item.name', V)]` | `'dbTape[0].outcome.item.guestName'`; `null`; no variant has `group: 'script'` |
| SP6 | `R.rows.map(r => [r.flip, r.failed, r.passed, r.runs, r.note])` | `[['as-reported', 8, 0, 8, ''], ['script-ascii', 0, 8, 8, 'fixes it'], ['script-latin1', 0, 8, 8, 'fixes it'], ['script-devanagari', 8, 0, 8, ''], ['script-tamil', 8, 0, 8, ''], ['script-latin-ext-a', 8, 0, 8, ''], ['add-rupee-sign', 8, 0, 8, ''], ['add-emoji', 8, 0, 8, ''], ['half-length', 8, 0, 8, 'no effect'], ['double-length', 8, 0, 8, 'no effect']]` |
| SP7 | `R.verdict`, `R.totalReplays`, `R.rules.filter(r => ['length', 'above-latin1'].includes(r.property)).map(r => [r.property, r.kind])` | `'reproduced'`, `83`, `[['length', 'no-effect'], ['above-latin1', 'primary']]` |
| SP8 | `R.headline` | `['Every replay with a character above U+00FF failed (8 kinds of change × 8 names = 64/64).', 'Every replay with every character at or below U+00FF passed (16/16).', 'Length made no difference.', 'Not English vs non-English. The cut-off is U+00FF.']` |

The SP2 and SP3 values were computed with Node 24 from rules 1 to 3 (checked again with Node 24.22). The ASCII and Latin-1 values pass `btoa(JSON.stringify(...))`; every other value throws `InvalidCharacterError`.

**Steps:**
- [ ] 1. Branch (you, 20:30). If A-T20 is merged or cut: `git fetch origin`, then `git switch -c a/A-T21-script-flips origin/main`. If its PR is still open ("Before you start"): `git switch -c a/A-T21-script-flips a/A-T20-state-flips`. Then `npm ci`. Fresh chat, prompt below (add `A-T20 cut` after it if A-T20 was cut).
- [ ] 2. The AI writes `script.test.ts` from the table and the stub `flips/script.ts` with its one `index.ts` export line (global rule "Checkpoint 1 is tests plus stubs"): `SCRIPT_FLIPS` is `[]`, `ScriptFlip` is the interface above, and `scriptPropertiesOf` and `scriptTarget` throw `not implemented`; the stub declares no pool and no `mapAll` (COMMIT 3 adds them) and imports only the types its signatures use. Typecheck may fail only on the `./fixtures/pass-handler.ts` import, which COMMIT 2 adds, and lint only with errors on the lines that use a name imported from that fixture (mostly `no-unsafe-*`) (global rule "Checkpoint 1 is tests plus stubs"). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T21: script flip tests
Changed:
- packages/causes/test/script.test.ts: SP1–SP8
- packages/causes/src/flips/script.ts: stubs with the card's signatures
- packages/causes/src/index.ts: one export line for flips/script.ts
Checked: npm run typecheck -> only error TS2307 on the ./fixtures/pass-handler.ts import; npm run lint -> only errors on the lines of script.test.ts that use names from that fixture; npm test -w @btm/causes -> script.test.ts fails: cannot find ./fixtures/pass-handler.ts (COMMIT 2 adds it)
Please run:
  git add packages/causes/test/script.test.ts packages/causes/src/flips/script.ts packages/causes/src/index.ts
  git status
  git commit -m "test(causes): A-T21 pin script flips for the guest pass"
  git push -u origin a/A-T21-script-flips
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Fixture (rule 11). **COMMIT 2 (fixture). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T21: pass handler test fixture
Changed:
- packages/causes/test/fixtures/pass-handler.ts: test-only getGuestPass with the btoa line, passTestCapsule
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SP1–SP8 fail; every other causes test passes
Please run:
  git add packages/causes/test/fixtures/pass-handler.ts
  git status
  git commit -m "test(causes): A-T21 add the test-only pass handler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Slice 1: the pools, `mapAll` and `SCRIPT_FLIPS` in `flips/script.ts` (rules 1 to 3, together: the pools and `mapAll` have no reader before `SCRIPT_FLIPS`, and an unread constant fails typecheck). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of A-T21: script flips
Changed:
- packages/causes/src/flips/script.ts: pools, mapAll, SCRIPT_FLIPS
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SP1–SP3 pass; SP4–SP8 still fail
Please run:
  git add packages/causes/src/flips/script.ts
  git status
  git commit -m "feat(causes): A-T21 script flips that keep the length"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 5. Slice 2: `scriptPropertiesOf` and `scriptTarget` in `flips/script.ts` (rules 4, 5). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of A-T21: script properties and target
Changed:
- packages/causes/src/flips/script.ts: scriptPropertiesOf, scriptTarget
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SP1–SP5 pass; SP6–SP8 still fail
Please run:
  git add packages/causes/src/flips/script.ts
  git status
  git commit -m "feat(causes): A-T21 above-Latin-1 property and the stored text target"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 6. Slice 3: the gate and the script variants, and the `length` rule (rules 6, 7). **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of A-T21: script variants and the length rule
Changed:
- packages/causes/src/variants.ts: script gate and variants
- packages/causes/src/rules.ts: length baseline for script rows
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SP1–SP5 and SP7 pass; SA1–SA7 still pass (when A-T20 is merged); SP6, SP8 still fail
Please run:
  git add packages/causes/src/variants.ts packages/causes/src/rules.ts
  git status
  git commit -m "feat(causes): A-T21 script variants and the length baseline"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 7. Slice 4: the `above-latin1` phrases and the script row notes (rules 8, 9). **COMMIT 6. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of A-T21: script phrases and row notes
Changed:
- packages/causes/src/sentences.ts: above-latin1 phrases, script row notes
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/causes -> SP1–SP7 pass; SP8 still fails
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T21 phrases and notes for script rows"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 8. Slice 5: the closing line (rule 10). **COMMIT 7. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 7 of A-T21: the U+00FF closing line
Changed:
- packages/causes/src/sentences.ts: closing line
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere (SP1–SP8 pass; SA1–SA7 still pass when A-T20 is merged)
Please run:
  git add packages/causes/src/sentences.ts
  git status
  git commit -m "feat(causes): A-T21 the U+00FF cut-off line"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 9. The AI runs `npm run typecheck` and `npm run lint` once more. Only if that changes a file: **COMMIT 8 (only if files changed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 8 of A-T21: lint and types (only if files changed)
Changed:
- <each changed path>: <the lint or type fix>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 everywhere
Please run:
  git add <each changed path>
  git status
  git commit -m "chore(causes): A-T21 lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 10. You run `npm run check`; open PR "A-T21 script-flips" by 21:40 at the latest (if you branched from `a/A-T20-state-flips`, only after A-T20 merges and you have run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push`); post the link for review; Yuvraj or Samarth approves (REPO-SETUP 6.5); Yuvraj merges it (merge commit) before 22:00. If it is not merged at 22:00, it is cut (fallback above). Tell Samarth either way.
- [ ] 11. **End to end on `btm-a`** (you run this, not the AI) at 22:30, after A-T22 part 1, once A-T21 is merged (A-T17 is already merged, per Before you start): `git fetch origin`, `git switch main`, `git pull`, `npm ci`, `npm run deploy -- --stack btm-a`; `curl -s -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" -d '{"email":"test.user@example.com"}'` → 200 with `userId` (sign up first if it says "No account"); `curl -s -X POST "<ApiUrl>/api/app/guests/preapprove" -H "content-type: application/json" -H "x-darwaza-user: <userId>" -d '{"guestName":"राहुल शर्मा","phone":"+91 98765 43210","when":"tomorrow"}'` → 201 with `passId`; `curl -s -i "<ApiUrl>/api/app/guests/<passId>/pass" -H "x-darwaza-user: <userId>"` → 500 with `x-btm-ref: <ref>`; `curl -s "<ApiUrl>/api/btm/tickets/<ref>"` → the stored row's `guestName` is Devanagari text as long as the typed name, not `[DROPPED]` and not the typed name itself (the A-T17 check); `curl -s -X POST "<ApiUrl>/api/btm/tickets/<ref>/analyze"` → the SP8 headline. The same with `"guestName":"José Mañas"` → 200 with a `token`. (These two made-up names are the plan §6.3 #5 examples; type them in the terminal as shown. Only test code must use escapes.)

**Done when:** SP1 to SP8 pass, and every earlier test of `@btm/causes` still passes; `npm run check` exits 0; merged before 22:00; on `btm-a` the #5 headline equals SP8, and the #5 ticket shows a Devanagari stand-in `guestName` (step 11; you check this, not the AI).

**Do NOT:** touch `apps/darwaza-btm` or anything under `darwaza/` (read-only submodule; `guests/pass.ts` is Darwaza's, `darwaza/apps/darwaza-api/src/guests/pass.ts`); use randomness; import from `packages/replay/src`; run script flips when a state target exists; change any stand-in other than the target copy.

**If stuck (after 2 failed attempts):** the `script-ascii` row fails: a code point above U+007F survived `mapAll`; print each code point of `A('script-ascii')` in hex. SP5 picks the phone: the `\p{L}` check is missing. `length` comes out `not-tested`: rule 7 still counts only `identity` rows. SP8 has no closing line: the `script-latin1` row's outcome is not `passes`; check its note is `fixes it`.

**Prompt for your AI (paste as is):**
```text
Task A-T21 (script-flips). Card: docs/PLAN-A-engine.md, section "A-T21". Read AGENTS.md first.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (AppHandler, HttpApiEvent, HttpResult, JsonValue, Item), 3.4 (StandIn, StandInCopy), 3.5 (Capsule, DbTapeEntry), 3.6 (ReplayOutcome), 3.7, 3.8, 3.10 (ReplayTarget, WithTimeMachineOptions), 3.12 (NAMES_PER_FLIP, STAND_IN_KEPT, STAND_IN_NOT_KEPT, SIGNATURE_RE), 4.1 (errors.ts and http.ts), 4.3 (fake-table.ts, replay-middleware.ts for activeFakeTable, run-replay.ts and event.ts), 4.4 (refake, getAtPath, setAtPath, copyShapeOf), 4.5 (with the Saturday catalogue), 5.3.4, 8.1 and 9.1. Open another section of docs/CONTRACTS.md only if this card names it.
Also read the "Global constraints" section of docs/PLAN-A-engine.md and .github/instructions/engine.instructions.md. The code builds on packages/causes/src/variants.ts, rules.ts, sentences.ts, flips/state.ts and index.ts, and packages/causes/test/fixtures/hero-handler.ts and me-handler.ts (their load pattern).
If I write "A-T20 cut", use the card's variant for that case ("Before you start").
Touch only the files in the card's "Files" list (AGENTS R1). Never touch apps/darwaza-btm or anything under darwaza/.
Write the tests and the stubs first; write every non-ASCII value with the card's escapes,
never as pasted characters (R4, R15).
Run npm test -w @btm/causes, show the failure, then stop at CHECKPOINT 1 and wait for "committed" (R3, R27). The fixture comes next, at CHECKPOINT 2.
Then one slice per checkpoint in the card's order. Copy the pools exactly; no randomness.
Run npm run typecheck, npm run lint and npm test -w @btm/causes before each later checkpoint, and put each result on the Checked line.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy (R31).
At the end run the card's "Done when" test commands and npm run check, show the output,
and draft the PR description from .github/pull_request_template.md (R29).
```

### A-T22: Final `btm-live` deploy and the #3 night capture (Sat 22:00–22:30, then Sun 00:30–00:50 · ~50 min · no PR)

**Part 1 (the final deploy) is not stretch. Part 2 (the night capture) is STRETCH: start only after gate S1.**

**Why:** judges, the video and the playground pins all use `btm-live`, so it must run Saturday's merged code. From this deploy on, the app code that AnalyzeFn bundles is frozen, so pinned tickets keep reproducing: no PR changes `apps/darwaza-btm/**` (the wiring, `btm-options.ts`, `expectations.ts`), and the `darwaza` submodule stays at commit `619c1d8` (it never moves during the event). Rule 2's exception (a bug fix Yuvraj approves) still applies to `apps/darwaza-btm`, never to `darwaza/`. Bug #3 happens only between 00:00 and 05:29 IST, and the video uses real captures only (plan §10), so the #3 ticket is captured at night.

**Before you start:**
- Part 1: 22:00 feature freeze reached; every PR meant for the demo is merged and `main`'s CI `check` is green. Samarth is ready to run the web build; Yuvraj seeds `btm-live` after you post (his Y-T14 step); Samarth pins the playground at 22:30–23:00 (his B-C11).
- Part 2: A-T18 and A-T19 merged before 22:00, #3 kept at S2, and Samarth's `btm-live` web build (his `Web deployed: ...` post after part 1) and the report flow (Y-T13) live after part 1. The pre-approve screen is Darwaza's own `Pre-approve a guest` screen (hash `#/guests/new`, opened from Home's `Pre-approve a guest` link). It is in every web build, and no BTM card builds it. If any of these is missing, skip part 2 and do part 3 on Sunday (08:15–08:30). Samarth is the backup for part 2, only if you ask him before 22:30.
- Set two phone alarms: 00:25 and 00:50.

**Files (touch only these):** none in the repo. `.env.local` in `~/btm-live-clone` (never committed).

**Interfaces:**
- Consumes: `npm run deploy` (Y-T02), Samarth's web build (`npm run deploy-web -- --stack btm-live`, B-T11b), Darwaza's `Pre-approve a guest` screen (`#/guests/new`, rendered by `<App/>` from `@darwaza/web/app` inside BTM's `apps/web` Shell), the report flow (Y-T13), the analyze route (A-T09a, A-T09b) and `clockFinding` (A-T19).
- Produces: the final `btm-live` sha; a night #3 ticket id for Samarth's pin at 08:15 (`npm run pin -- 3 <traceId>`, B-T21c's script, which only Samarth or Yuvraj runs, CONTRACTS 6.2 rule 3); or, with no night capture, a daytime #3 ticket for the video only, labelled "clock set by replay" and never pinned (the pin script has no clock option, CONTRACTS 9.3).

**Behaviour (rules you follow):**
1. Deploy `btm-live` only from `~/btm-live-clone`, on `main`, pulled and clean (plan §8 rules).
2. After part 1, `btm-live` is redeployed only for a bug fix that Yuvraj approves in the team chat. After any such redeploy, capture a new hero ticket and check that "Find causes" still says `Reproduced with stand-ins.`
3. Night capture data is made up: account `night.test@example.com`, name `Night Test`; guest `Kiran Rao`, phone `+91 98765 43210` (the one test number of CONTRACTS section 0), "Tomorrow". Use the fresh browser profile (it holds only the fictional saved address).
4. The bug: at 00:40 IST on Sun Dec 20, a pass for "tomorrow" gets `validOn` `2026-12-20` (the UTC date plus one day), while the society's tomorrow is `2026-12-21`.
5. Stop at 00:50 whatever happens, and sleep (6 hours at least). Part 3 is the fallback; it gives a video-only ticket, never a pin.
6. **The test phone never appears on screen in the video** (CONTRACTS section 0). Parts 2 and 3 are never screen-recorded. If a later take shows the pre-approve screen, its phone field must be empty or out of frame; check with Yuvraj before that take.

**Checks:**

| Check | Command or action | Exact expected result |
|---|---|---|
| NC1 | `npm run deploy -- --stack btm-live` in `~/btm-live-clone` | last line `Deployed btm-live at <sha>`, where `<sha>` equals `git rev-parse HEAD` |
| NC2 | MVP-core once, signed out, incognito, on `WebUrl` | "No account" → Send to developers → ticket → Find causes → `Reproduced with stand-ins.` |
| NC3 | `curl -s -i -X POST "<ApiUrl>/api/app/guests/preapprove" -H "content-type: application/json" -d '{}'` | status `401`, body `{"code":"NO_SESSION","message":"Please sign in again"}`. Darwaza always has this route, and A-T18 no longer adds it. A `404` with body `{"message":"Not Found"}` means this deploy's HTTP API has no `POST /api/app/guests/preapprove` route (CONTRACTS 5.2 row 6, in `template.yaml`): post the status line and body to Yuvraj. |
| NC4 | the pass made at 00:40 (part 2) | its date is `2026-12-20`, not `2026-12-21` |
| NC5 | "Find causes" on the #3 ticket | hours 00:00–05:00 wrong, 06:00–23:00 right; boundaries `05:29`/`05:30` and `00:00`/`23:59` (as A-T19 CS2, CS3) |

**Steps (you; no AI needed):**
- [ ] 1. **Part 1, 22:00.** `cd ~/btm-live-clone`, `git switch main`, `git pull`, `git submodule update --init`, then `git submodule status`: it must print one line that starts with a space, then `619c1d8`, then ` darwaza`; if it starts with `-` or `+`, stop and post the line to Yuvraj. Then `git status` (must be clean), `npm ci` (every time: the global rule "Fresh installs").
- [ ] 2. NC1. Post `Deployed btm-live at <sha> (final; darwaza-btm frozen)` in the team chat. Copy `<sha>` from NC1's output. Samarth runs the web build now.
- [ ] 3. NC3 right away (it needs only the API). After Samarth posts `Web deployed: ...`: NC2. If he has not posted by 22:30, ask him in the chat, and run NC2 when he does. Post "btm-live final: OK".
- [ ] 4. **Part 2, 00:30.** Fresh browser profile on `WebUrl`. Sign up `night.test@example.com` (`Night Test`), then sign in (lowercase).
- [ ] 5. At exactly 00:40 IST (the playground hint for #3 says "captured at 00:40 IST", CONTRACTS 5.3.11), pre-approve the guest: `Kiran Rao`, `+91 98765 43210`, "Tomorrow". Note the date it shows (NC4).
- [ ] 6. Within 15 minutes of step 5 (a pending capsule is hidden after 15 minutes, plan §3.4), click "Report a problem", check the consent preview shows no real value, click "Send to developers", open the ticket. Copy the ticket id from the address bar (`#/ticket/<id>`).
- [ ] 7. Click "Find causes" once (NC5).
- [ ] 8. Post: `#3 night capture: <id>, captured at <HH:MM> IST, pass date <date>`. Samarth pins it at 08:15. Sleep.
- [ ] 9. **Part 3 (fallback), Sun 08:15–08:30, only if part 2 failed or was skipped** (after A-T28, before A-T23 at 08:30): steps 4 to 7 in daytime on `btm-live` (the pass date is correct now; the sweep still finds the night failure). Post `#3 daytime capture (clock set by replay, video only): <id>`. Nobody pins it: the pin script has no clock option, so a daytime #3 ticket is never pinned, and the playground has no #3 pin (CONTRACTS 9.3). It is used only in the video, labelled "clock set by replay" (plan §10 rule).

**Done when:** NC1 to NC3 hold and your two posts are in the chat by 22:45; and either the night post (NC4, NC5) is in the chat by 00:50, or the part 3 post is in by 08:30.

**Do NOT:** deploy `btm-live` from your normal clone or a dirty tree; run `npm run pin` (Samarth or Yuvraj only); use a real name, phone or email; stay up past 00:50; redeploy `btm-live` after the capture without Yuvraj's approval; show `.env.local` or the Billing page on screen.

**If stuck (after 2 failed attempts):**
- The deploy fails: follow `RECOVERY.md`. If it still fails at 22:30, `btm-live` keeps its last good deploy; post that, and Samarth hides whatever is not on it.
- NC4 shows `2026-12-21`: check the clock (00:00 to 05:29 IST only) and NC3. If both are fine, post the ticket anyway; NC5 decides.
- The report flow fails at night: message Samarth (if he agreed to be backup); at 00:50 stop and use part 3.

**Prompt for your AI:** none. You run every step (R31). If an error appears, paste only the error lines (never `.env.local`, keys or the account id) and ask:
```text
Explain this error in 3 lines and name the step of docs/RECOVERY.md that fits. Run no command.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
```

### A-T23: Sunday canary on `btm-live` (Sun 08:30–08:45 · ~15 min · no PR)

**Why:** before any recording, prove that no typed value is in `btm-live`'s logs or `BtmTable` (plan §2.1 step 9 and the §12 risk "raw values reach CloudWatch").

**Before you start:** A-T28 done for today. Y-T10b merged (Sat 10:45: `scripts/canary.ts`, `scripts/kill-switch.ts`). If `npm run canary` does not exist, phone Yuvraj; nobody records the privacy split (2:05–2:20) until he has checked.

**Files (touch only these):** none.

**Interfaces:**
- Consumes: `npm run canary -- [--stack <name>]` and `npm run kill-switch -- [--stack <name>]` (Y-T10b, CONTRACTS 7.4; the canary reads every log group of the stack with `--unmask` and scans `BtmTable` for a fixed list of needles, and prints counts, never the matched text).
- Produces: a `Canary: 0 hits` post that lets the takes start (A-T24a, A-T24b, Yuvraj's and Samarth's takes).

**Behaviour:**
1. Run it only against `btm-live`, from `~/btm-live-clone`. No deploy today.
2. A `Control: <n> lines in ...-ControlFn (positive control, not counted)` line is expected and good.
3. Any `hit:` line means stop: no recording until it is fixed. A hit in `BtmTable` can show on a public ticket page: run `npm run kill-switch -- --stack btm-live` at once (it ends `Paused btm-live`) and phone Yuvraj. A hit only in a log group: phone Yuvraj and wait (logs expire after 1 day).

**Checks:**

| Check | Command | Exact expected result |
|---|---|---|
| CN1 | `npm run canary -- --stack btm-live` | no line starting `hit:`; last line `Canary: 0 hits` |
| CN2 | `echo $?` right after CN1 | `0` |

**Steps (you):**
- [ ] 1. `cd ~/btm-live-clone`, `git switch main`, `git pull`, `git submodule update --init`, then `git submodule status`: it must print one line that starts with a space, then `619c1d8`, then ` darwaza`; if it starts with `-` or `+`, stop and post the line to Yuvraj. Then `npm ci` (global rule "Fresh installs"; no deploy today).
- [ ] 2. CN1, CN2.
- [ ] 3. Post `Canary btm-live: 0 hits` in the team chat (or the `hit:` lines, which hold only a group or table name, a needle and a count).

**Done when:** your `Canary btm-live: 0 hits` post is in the chat before 08:45.

**Do NOT:** paste anything but the `hit:` and `Canary:` lines; open CloudWatch Live Tail; run the kill switch on any other stack; start recording before 0 hits.

**If stuck (after 2 failed attempts):** `cannot read <group> with --unmask`: the `btm` role lacks `logs:Unmask`; you own the account, so post the exact error to Yuvraj and, until he answers, run nothing else on the logs. Other `canary:` errors name the failed step (account guard, stack name): fix that step only.

**Prompt for your AI:** none. You run the canary yourself (R31).

### A-T24a: Storyboard lines, the btm-fixed check and take 1 (Sat 19:00–19:20; Sun 08:45–10:00 · ~95 min · no PR)

**Why:** three rows of the video are yours (plan §10): 1:15–1:40 (Find causes), 2:20–2:32 (bug #2) and 2:32–2:44 (the honest card). Sunday has 3 hours for takes, then the edit starts. A-T24a fixes the text of your lines, checks `btm-fixed` for Yuvraj's payoff take, and records take 1. A-T24b records takes 2 and 3 and the voice lines.

**Before you start:**
- Sat 19:00: the 20-minute storyboard call with Yuvraj and Samarth (Yuvraj pins the storyboard in the team chat). Rows whose bug was removed at S2 are dropped there: no #2 → no 2:20–2:32 take; no #6 → no 2:32–2:44 take.
- Sunday: A-T23 posted `Canary btm-live: 0 hits`. OBS (free) at 1920×1080. The shared take folder and file names agreed on Saturday.

**Files (touch only these):** none in the repo. Take files go only to the shared folder.

**Interfaces:**
- Consumes: `btm-live` (A-T22), `btm-fixed` (A-T14b), the ticket page and its causes table (B).
- Produces: the final text of your three lines in the pinned storyboard; takes `0115-a-<k>.mov` (`<k>` = take number); the `btm-fixed` check for Yuvraj's payoff take.

**Behaviour (plan §10 recording rules, word for word; A-T24b follows the same rules):**
1. 1080p, with the browser zoomed to 125%.
2. Use the fresh browser profile, which holds only the fictional saved address.
3. Never show the Billing page (it shows the owner's name and address).
4. Use real captures only. If the #3 ticket isn't a night capture, its tile says "clock set by replay".
5. Every number on screen comes from the app.
6. No real company domains and no employer names.

Also: Do Not Disturb on; quit the chat app, Mail and anything with notifications; never show the AWS console's account menu, `.env.local` or `aws sts get-caller-identity`. On rule 4: a daytime #3 ticket is never pinned on the playground (the pin script has no clock option, CONTRACTS 9.3), so "clock set by replay" appears only as its label in the video.

**Your lines (plan §10, word for word; Yuvraj adds the on-screen text in the edit):**

| Slot | Length | On screen | Voiceover |
|---|---|---|---|
| 1:15–1:40 | 25 s | Click "Find causes" → the table fills in → the headline → the Bedrock chip with its input visible | "We don't let an AI guess. A Lambda re-runs the bug 123 times, changing one thing at a time. Bedrock only rewords what the replays showed. It found a second way in that nobody reported: spaces." |
| 2:20–2:32 | 12 s | #2: "Typed ₹1,00,000 → saved ₹1", with its fingerprint line | "Same tool, another real bug: a lakh-rupee payment saved as one rupee. The fingerprint alone explains it: the commas stop the parser." |
| 2:32–2:44 | 12 s | The honest card (#6) | "And when a bug depends on the real value, we say so instead of guessing." |

If a line runs long, cut words; keep the meaning and every number.

**Checks:**

| Check | Action | Exact expected result |
|---|---|---|
| TK1 | Sat 19:00 call: read each line aloud against a timer | each fits its slot (25 s, 12 s, 12 s); the final text is in the pinned storyboard |
| TK2 | `btm-fixed`: sign up `tanvi.rathod@outlook.com` (name `Tanvi`; 409 is fine), then sign in `Tanvi.Rathod@Outlook.com` | 200 and "Welcome, Tanvi" (A-T14b FX3, with the plan's persona) |
| TK3 | before take 1: on `btm-live`, sign in `tanvi.rathod@outlook.com` in lowercase | "Welcome, Tanvi". If "No account", the 24-hour TTL removed it: sign up again first, or the table will be wrong |
| TK4 | take 1, after "Find causes" | the table shows 64/64 and 16/16, the replay count is 123 |
| TK5 | every take file | 1920×1080, no notification, no address bar other than `cloudfront.net` |

**Steps (you):**
- [ ] 1. Sat 19:00: the storyboard call; TK1. Then A-T20 at 19:20.
- [ ] 2. Sun 08:45: TK2; post "btm-fixed: capitals sign-in 200" for Yuvraj (his payoff take needs it).
- [ ] 3. **Take 1 (1:15–1:40).** TK3. Off camera: in the fresh profile, sign out, sign in with the autofilled `Tanvi.Rathod@Outlook.com` → "No account" → "Send to developers" → open the ticket. Start OBS; click "Find causes"; let the table fill; scroll slowly to the headline and the Bedrock chip with its input. TK4, TK5. Every retake needs a new ticket (a second click is a cache hit and fills at once). If the chip is hidden (S1 fallback), record the template sentence and tell Yuvraj.
- [ ] 4. Copy the take 1 files to the shared folder; post the file names and the best take in the team chat by 10:00.

**Done when:** TK1 held on Saturday; TK2 posted for Yuvraj; take 1 files are in the shared folder and listed in the chat by 10:00 (TK3 to TK5 held).

**Do NOT:** record the Billing page, the AWS console, `.env.local` or a terminal with the account id; type a real email, name or company domain on camera; use a paid recording or editing tool; re-record a number that the app did not show.

**If stuck (after 2 failed attempts):**
- The table shows other numbers than 64/64 and 16/16: the lowercase account was missing when you captured (TK3); sign up again and capture a new ticket.
- "Find causes" answers `DEMO_QUOTA`: the daily cap (300) is reached; tell Yuvraj, and record from an already analysed ticket (the table appears at once).
- TK2 fails (`btm-fixed` answers 404): post it to Yuvraj at once. Then redeploy `btm-fixed` from BTM's `demo/fixed` branch exactly as A-T14b step 4 and A-T14b's If stuck say (run `git submodule update` after `git switch demo/fixed`). BTM's `demo/fixed` only moves the `darwaza` submodule pointer to tag `demo-fixed-2026-12-17`; the code fix itself is on Darwaza's own `demo/fixed` branch, made by Yuvraj. Never edit `signin.ts` yourself.
- Take 1 is not done at 10:00: keep going until 10:20 at most, then start A-T24b and drop its take 3 first.

**Prompt for your AI:** none. Recording needs no code.

### A-T24b: Takes 2 and 3 and your voice lines (Sun 10:00–11:30 · ~90 min · no PR)

**Why:** the bug #2 and honest-card rows of the video (2:20–2:32 and 2:32–2:44) and the voiceover for all three of your rows (plan §10).

**Before you start:** A-T24a done (take 1 posted). The storyboard text pinned on Saturday. The rows dropped at S2 stay dropped.

**Files (touch only these):** none in the repo. Take files go only to the shared folder.

**Interfaces:**
- Consumes: `btm-live` (A-T22), the ticket page (B), the honest card (A-T15), the #2 ticket (A-T16a, A-T16b); the lines table and rules 1 to 6 of A-T24a.
- Produces: takes `0220-a-<k>.mov`, `0232-a-<k>.mov` and voice files `0115-a-<k>.m4a`, `0220-a-<k>.m4a`, `0232-a-<k>.m4a` (`<k>` = take number).

**Behaviour:** A-T24a rules 1 to 6 and its "Also" line, word for word. Voice lines are the A-T24a table's text, as pinned on Saturday.

**Checks:** TK5 of A-T24a for every take file; each voice file is no longer than its slot (25 s, 12 s, 12 s).

**Steps (you):**
- [ ] 1. **Take 2 (2:20–2:32), only if #2 was kept.** In the fresh profile, signed in: Pay dues, corpus `1,00,000` → "Report a problem" within 15 minutes → "Send to developers" → the ticket showing "Typed ₹1,00,000 → saved ₹1" and the fingerprint line. Record the ticket page.
- [ ] 2. **Take 3 (2:32–2:44), only if #6 was kept.** Off camera: sign up with `someone@mailinator.com` (the playground's value) → "Disposable email addresses are not allowed" → "Send to developers" → open the ticket → "Find causes". Record only the honest card on the ticket page, never the sign-up form (the domain belongs to a real service).
- [ ] 3. **Voice.** Quiet room, the laptop's microphone, QuickTime (free). Each line 3 times. Save as `0115-a-1.m4a` and so on.
- [ ] 4. Copy all files to the shared folder; post the file names and the best take of each in the team chat by 11:30.

**Done when:** your takes and voice files are in the shared folder and listed in the chat by 11:30; TK5 held for every take; each voice file fits its slot.

**Do NOT:** record the Billing page, the AWS console, `.env.local` or a terminal with the account id; type a real email, name or company domain on camera (take 3's sign-up form with `mailinator.com` stays off camera); use a paid recording or editing tool; re-record a number that the app did not show.

**If stuck (after 2 failed attempts):**
- Take 2's ticket does not show "Typed ₹1,00,000 → saved ₹1": the pending capsule was hidden (more than 15 minutes passed before "Report a problem"); pay again and report at once.
- "Find causes" answers `DEMO_QUOTA`: the daily cap (300) is reached; tell Yuvraj, and record from an already analysed ticket (the table appears at once).
- Out of time at 11:00: record only the voice lines; the edit can use screenshots from the app.

**Prompt for your AI:** none. Recording needs no code.

### A-T25a: README sections: known limits, architecture, privacy (Sun 11:30–13:00 · ~90 min · PR title "A-T25a readme-limits")

**Why:** judges read the README first. Your sections say honestly what BTM does not do, how the AWS parts fit, and where a raw value could exist (plan §11 items 4, 5, 10). A-T25b adds the cost section and how "possible causes" works (plan §11 items 11 and 6).

**Before you start:** the README skeleton from B-T15 is on `main`. The facts the AI needs from plan §3.1, §3.4 and §11 items 4, 5 and 10 are copied into rules 1 to 3 below. plan.md is outside the repo and the AI never reads files outside the repo root (AGENTS R37), so you paste nothing from it. Open the PR by 12:40, 20 minutes before the 13:00 end, for CI and review.

**Files (touch only these):** `README.md`, only under these headings: "Architecture" (the table and AWS details; Samarth adds the diagram image), "Privacy design", "Honesty / Known limits". If a heading is missing, add it in the README order of plan §11: "Architecture" and "Privacy design" right after "The problem", and "Honesty / Known limits" right after "Add it to your app". Other sections belong to Samarth and Yuvraj (CONTRACTS 1.4: "each person edits only their own sections"). "Cost so far" and `How "possible causes" works` are A-T25b's.

**Interfaces:**
- Consumes: the facts in rules 1 to 3 (copied from plan §3.1, §3.4 and §11 items 4, 5 and 10), including this card's engine limits (rule 1); the wording rules of CONTRACTS 3.7.2.
- Produces: three README sections; the PR "A-T25a readme-limits".

**Behaviour:**
1. **Honesty / Known limits:** one short bullet for each fact below, plus any Saturday flip group that was cut (A-T20 or A-T21). Wording rules of CONTRACTS 3.7.2: "confirmed by N replays", never "proven"; "every replay with X failed", never "fails whenever X". Never call stand-ins "anonymous".
   - Stand-ins are pseudonyms, not anonymity. The key is destroyed, so a stand-in cannot be reversed or linked across tickets. But it keeps each name part's length and the link between the name and the email, so a rare shape (a very long name, an unusual script) can narrow down a person.
   - Scrubbing covers only what BTM knows about: values the wrapper has seen, their derived parts, and the pattern detectors (email, +91 phone, PAN, 12-digit numbers). A value fetched from another API, or logged at cold start before the request context exists, can slip through.
   - Some paths bypass BTM: `console.error(err)` in app code (Darwaza has no `console` call and its own lint rule forbids one; BTM's lint rule does the same for BTM's code), and errors that escape the promise chain, which the Lambda runtime logs itself.
   - CloudWatch masking is only a safety net: AWS keeps the raw value and admins can unmask it. Its Name detector understands Latin script only, and it has no detectors for Indian IDs or phone numbers.
   - TTL is a backstop, not deletion. Never claim "auto-deleted after X".
   - The demo is open by design: the ticket page is public and shows the database tape (other rows' stand-ins, real IDs and amounts), and "Delete now" works for anyone holding the link. In real use the ticket page sits behind developer sign-in, and end users see only the consent preview. Demo sign-in has no password.
   - Probes can find the wrong person: where emails are stored case-sensitively, a shadow probe could find a different person's row, and that row's stand-ins would appear on the reporter's ticket.
   - Pending capsules on `keepRecent` routes cover every user's successful requests, not just reporters'.
   - DynamoDB DocumentClient only; `fetch` and React only.
   - Silent bugs need a one-line expectation.
   - The fake database supports a few operations; anything else is reported as "unsupported".
   - Counts over 8 stand-in names are evidence, not proof, and combinations are not tested.
   - The frozen clock cannot reach libraries that captured `Date` at startup.
   - uuid and random values are not replayed.
   - AnalyzeFn bundles the app handler (in real use, CI would publish it).
   - Engine limits: the clock sweep assumes no daylight-saving change on the recorded day (A-T19); state flips know only the `vehicles` attribute of `USER#` rows (A-T20); script flips change one stored text value per capsule (A-T21).
   - What we did not test on AWS: you write this bullet yourself from the team chat, or leave it out.
2. **Architecture:** one table row per service, with a one-sentence job each:
   - S3 + CloudFront: S3 holds the web build (Darwaza, the ticket page and the playground); CloudFront serves it and forwards `/api/*` to the API, so the browser talks to one origin. Only `btm-live` and `btm-fixed` have it.
   - API Gateway HTTP API: one API, `/api/app/*` for Darwaza and `/api/btm/*` for episodes, tickets, analysis and delete, with a throttle on every route.
   - Lambda (`nodejs24.x`, arm64), four functions: AppFn runs Darwaza wrapped by `withTimeMachine` and writes capsules; BtmApiFn serves episodes, tickets, delete and the playground list; AnalyzeFn, the "replay twin", re-runs capsules with flips and has no IAM access to the app's table; ControlFn (`btm-live` only, no route) is an unwrapped copy of the sign-in failure with a stock logger, to show what CloudWatch catches without BTM.
   - DynamoDB ×2: AppTable holds Darwaza's own data; BtmTable holds capsules, episodes, analyses and daily counters as separate small items, with stand-ins and fingerprints only.
   - Bedrock (Amazon Nova Micro, Converse): rewords the confirmed causes table for the product team; the role may call Nova only.
   - CloudWatch: JSON logs with 1-day retention and a data-protection policy (EmailAddress, Name) on every log group; in `btm-live` also a findings alarm, a `BTM_CRASH` metric filter and an API request-count alarm.
   - SAM CLI + CloudFormation: one `template.yaml` builds (with esbuild) and deploys everything; one stack per person.
   - SAM CLI + Finch: runs AppFn on a Mac in a Lambda-identical container, with the capsule as input.

   Then the three AWS details: we never rethrow, because the Lambda runtime logs raw errors; Lambda runs in UTC (bug #3); AnalyzeFn has no IAM access to the app's table.
   Then this one sentence after the table: "Darwaza, the demo app, is a separate repo (`Yuvii2109/darwaza`) mounted read-only as the git submodule `darwaza/` at commit `619c1d8` (tag `pre-event-2026-12-16`); see the disclosure section for who built what and when."
3. **Privacy design:** a table with the columns "Where", "How long" and "How" (one line each), one row per place below (where; how long; how). No stack URL other than the public `WebUrl`.
   - Browser tab; until the tab closes; only fingerprints leave the browser, and password, card and OTP fields record only "filled" or "empty".
   - URL paths and queries; n/a; no personal data in any path or query, and CloudFront logging is off.
   - Request extras (IP, user agent, cookies, authorization); one invocation; dropped first by the header allow-list, never stored, API access logs off.
   - AppFn memory (raw body, database answers, the key); one invocation; dropped on success, and on failure used to build the capsule, then dropped. The key is never stored or logged.
   - AppTable (Darwaza's users); judge sign-ups expire after 1 day (TTL removes them within days); the demo app's own data, seeded residents are fictional, and a "use a made-up email" banner.
   - Shadow probes; the same invocation; read-only, and faked before storage.
   - CloudWatch Logs; 1-day retention; we never rethrow, one `BTM_CRASH` line with fingerprints, derived parts are scrubbed too, app logging is silenced in replay, and the data-protection policy is a safety net.
   - CloudTrail; management events only; DynamoDB data events stay off.
   - BtmTable; sent tickets until "Delete now" (7-day TTL backstop), pending capsules hidden after 15 minutes, pinned playground samples kept; stand-ins, fingerprints, yes/no scene facts, and real amounts and IDs (they identify nobody).
   - Bedrock; one call; property names, counts and fingerprints only, and model-invocation logging off.
   - GitHub issue; forever; fingerprints, causes and links only.
   - Repo, CI artifacts, laptop replay files; until deleted (CI artifacts 1–3 days); fixtures come only from our own fictional test accounts, and `.btm/` files are git-ignored.
4. (Rule 4 is A-T25b's "Cost so far".)
5. No account id, no `execute-api` URL, no real email except the plan's persona, no employer name, no real company domain.

**Checks:**

| Check | Command | Exact expected result |
|---|---|---|
| RM1 | `grep -n -E '[0-9]{12}' README.md` | no output |
| RM2 | `grep -c 'execute-api' README.md` | `0` |
| RM3 | `grep -n -o -E '[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+' README.md` | only `@example.com` or `@example.org` addresses in any capitals (for example `Test.User@Example.com`), the playground's `someone@mailinator.com`, `Tanvi.Rathod@Outlook.com`, `tanvi.rathod@outlook.com`, or no output |
| RM4 | `grep -n -i -e proven -e whenever README.md` | no output |
| RM5 | GitHub's preview of the PR's `README.md` | every table renders; no `TO FILL` text left in your sections |

RM1 to RM4 are `grep` commands: you run them yourself before each `git add`, and the prompt tells the AI not to run them.

**Steps:**
- [ ] 1. Branch: `git fetch origin`, then `git switch -c a/A-T25a-readme-limits origin/main`, then `npm ci` (global rule "Fresh installs"). Fresh chat, prompt below. Paste nothing from plan.md: rules 1 to 3 hold the facts.
- [ ] 2. Known limits (rule 1). Read every bullet; fix anything that overclaims. **COMMIT 1. AI stops here: summary + commit message; you run RM1–RM4, commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T25a: known limits
Changed:
- README.md: "Honesty / Known limits" section
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (README only); you run RM1–RM4 before git add
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): A-T25a known limits"
  git push -u origin a/A-T25a-readme-limits
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. Architecture and Privacy design (rules 2, 3). **COMMIT 2. AI stops here: summary + commit message; you run RM1–RM4, commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T25a: architecture and privacy
Changed:
- README.md: "Architecture" table and AWS details; "Privacy design" table
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (README only); you run RM1–RM4 before git add
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): A-T25a architecture and privacy design"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. Open PR "A-T25a readme-limits" by 12:40, with the AI's PR description; RM5. Yuvraj or Samarth approves (REPO-SETUP 6.5); Yuvraj merges it (merge commit) by 13:00, or as soon as it is approved. If it is not approved at 13:00, ask in the chat for a review now: it must merge before A-T25b's PR opens (about 15:10). If `README.md` conflicts with Samarth's or Yuvraj's sections: `git fetch origin`, `git merge --no-edit origin/main`, keep both sides' text in their own sections, then `git add README.md`, `git commit --no-edit`, `npm ci` and `git push`.

**Done when:** RM1 to RM5 hold; the PR is open by 13:00 and merged before A-T25b's PR opens.

**Do NOT:** edit other people's README sections or "Cost so far"; paste a Billing screenshot or the account id; claim anything the app does not do.

**If stuck (after 2 failed attempts):** a merge conflict you cannot read: ask the owner of the other section on a call, and keep your text in a scratch note outside the repo until it is solved. A limit you are not sure is true: leave it out and ask Yuvraj; a missing limit is better than a false one.

**Prompt for your AI (paste as is):**
```text
Task A-T25a (readme-limits). Card: docs/PLAN-A-engine.md, section "A-T25a". Read AGENTS.md first.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers README.md).
Then read docs/CONTRACTS.md section 0 and sections 1.4 (the README.md row), 2.4 and 3.7.2 (the wording rules).
Open another section of docs/CONTRACTS.md only if this card names it.
The text goes into the README.md skeleton on main.
Edit only README.md, only the headings the card lists: "Honesty / Known limits", "Architecture",
"Privacy design". Never touch other sections, and not "Cost so far" (CONTRACTS 1.4).
Use only the facts in the card's rules 1, 2, 3 and 5; plan.md is not in the repo. Plain, short English.
Never write "proven", "whenever" or "anonymous"; never an account id, an execute-api URL or a real email.
COMMIT 1 is a docs commit, not tests (AGENTS R25 item 1).
Run npm run typecheck and npm run lint before each checkpoint, and put each result on the Checked line.
Stop at each CHECKPOINT of the card with the AGENTS R27 block and wait for "committed".
After CHECKPOINT 2, draft the PR description from .github/pull_request_template.md (R29).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run grep; I run the RM checks.
```

### A-T25b: README section: cost so far (Sun 14:00–15:30 · ~90 min · PR title "A-T25b readme-cost")

**Why:** judges see that the event cost nothing in real money, and how the zero-rupee setup made sure of it (plan §11 item 11, §13). They also see how the engine finds causes and which published methods it builds on, so nobody thinks we claim a new algorithm (plan §11 item 6, §5).

**Before you start:**
- A-T25a is merged, or its PR is open. If it is still open at 14:00, **Stack on `a/A-T25a-readme-limits`** (step 1; global rule "Stacked parts", AGENTS R23). This PR still targets `main`. Once A-T25a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then push, then open this PR. Never rebase. If A-T25a merges while the AI waits at a checkpoint, commit first, do those steps, then reply in one message: `committed. A-T25a merged`. If A-T25a is still not merged at 15:00, ask Samarth in the chat to approve it and ask Yuvraj to merge it now.
- Today's A-T28 billing check is done.
- The facts the AI needs from plan §5 and §13 are copied into rules 4 and 6 below; plan.md is outside the repo (AGENTS R37), so you paste nothing from it.
- Open the PR by 15:10, 20 minutes before the 15:30 merge, for CI and review.

**Files (touch only these):** `README.md`, only under the headings "Cost so far" and `How "possible causes" works`. If one is missing, add it in the README order of plan §11: `How "possible causes" works` right after "Privacy design", and "Cost so far" right after "Honesty / Known limits".

**Interfaces:**
- Consumes: the facts in rules 4 and 6 (copied from plan §5, the "possible causes" engine, and plan §13, the zero-rupee setup); the wording rules of CONTRACTS 3.7.2; the Billing console, read by you only (A-T28).
- Produces: the "Cost so far" and `How "possible causes" works` sections; the PR "A-T25b readme-cost".

**Behaviour:**
4. **Cost so far:** first the line `Bills: ₹0.00 as of Sun Dec 20, <HH:MM> IST. Credits used: $<x>.`, whose `<HH:MM>` and `<x>` you fill in by hand at about 14:50 from the Billing console (step 4). Then 4 lines on how the zero-rupee setup works, from these facts:
   - Free plan with no payment method: AWS says it "ensures you won't incur any charges"; when the credits run out or 6 months pass, the account closes instead of billing. The expected spend is about $1, against $100 of sign-up credits.
   - Budgets and anomaly alerts: a budget without credits alerts at $1, $5 and $20; a budget with credits alerts at $0.01 and should never fire; Cost Anomaly Detection is on.
   - Throttles and caps: a throttle on every API route (5.75 requests per second in total during the event, 2.0 while judging); capsules of 16 KB or less and episodes of 8 KB or less; daily caps of 2,000 capsules, 2,000 episodes and 300 analyses, after which BTM answers "demo quota reached" and Darwaza keeps working.
   - 1-day log retention on every log group, a request-count alarm (over 5,000 an hour or 50,000 a day), and a kill switch that sets every function's concurrency and every route's limit to 0.

   Read the numbers in the console; never call the Cost Explorer API (it charges per request). No Billing screenshot (it shows the owner's name and address).
5. A-T25a rule 5 applies: no account id, no `execute-api` URL, no real email except the plan's persona, no employer name, no real company domain.
6. **How "possible causes" works** (plan §11 item 6): 5 to 8 short lines from plan §5, written for a judge. The first two lines are exactly:
   - `We change one property at a time, replay the failing request, and count.`
   - `This is Delta Debugging (Zeller & Hildebrandt, IEEE TSE 2002) and DDSET (Gopinath et al., ISSTA 2020), applied to privacy-safe capsules. It is not a new algorithm.`

   Then one short line each: 3 control replays must give the recorded signature; flips are chosen from the fingerprint (name only the flip groups merged on `main`; a cut group is in Known limits: shape flips change only the typed copy, such as casing, edge spaces or accents; identity flips change the stand-in and every linked copy, database rows included; clock flips sweep the 24 hours of the recorded day, hourly in the app's time zone, then narrow each change to the minute; state flips add or remove one attribute on a recorded row; script flips keep a text's length and change only its script); 8 stand-in names per input flip; every run uses a fresh in-memory table, and a read of an unknown key is "inconclusive", never "pass"; the template sentence built from the table is the source of truth, Bedrock (Amazon Nova) only rewords it, and a checker shows the template instead if the reply adds anything. Wording rules of CONTRACTS 3.7.2: "confirmed by N replays", never "proven"; "every replay with X failed", never "fails whenever X".

**Checks:** RM1 to RM5 of A-T25a, on the whole `README.md`, plus RM6:

| Check | Command | Exact expected result |
|---|---|---|
| RM6 | `grep -c -F 'This is Delta Debugging (Zeller & Hildebrandt, IEEE TSE 2002) and DDSET (Gopinath et al., ISSTA 2020)' README.md` | `1` |

You run RM6 yourself, like RM1 to RM4.

**Steps:**
- [ ] 1. 14:00. Branch: `git fetch origin`, then `git switch -c a/A-T25b-readme-cost origin/main` (A-T25a merged) or `git switch -c a/A-T25b-readme-cost a/A-T25a-readme-limits` (its PR still open: **Stack on `a/A-T25a-readme-limits`**, AGENTS R23); then `npm ci` (global rule "Fresh installs"). Fresh chat, prompt below. Paste nothing from plan.md: rules 4 and 6 hold the facts.
- [ ] 2. The AI writes the 4 setup lines and the `Bills:` line with `<HH:MM>` and `<x>` left as placeholders. **COMMIT 1. AI stops here: summary + commit message; you run RM1–RM4, commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T25b: cost setup lines
Changed:
- README.md: "Cost so far" with the zero-rupee setup lines; numbers still <x>
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (README only); you run RM1–RM4 before git add
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): A-T25b zero-rupee setup lines"
  git push -u origin a/A-T25b-readme-cost
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 3. The AI writes the `How "possible causes" works` section (rule 6). **COMMIT 2. AI stops here: summary + commit message; you run RM1–RM4 and RM6, commit and push; reply committed.**
```text
CHECKPOINT 2 of A-T25b: how possible causes works
Changed:
- README.md: How "possible causes" works, with the Delta Debugging and DDSET citation
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (README only); you run RM1–RM4 and RM6 before git add
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): A-T25b how possible causes works"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 4. About 14:50: read Bills and Credits in the Billing console (privately, nobody recording); replace `<HH:MM>` and `<x>` yourself, by hand. Run RM1 to RM4 and RM6. Commit yourself: `git add README.md`, `git commit -m "docs(readme): A-T25b cost so far"`, `git push`.
- [ ] 5. Open PR "A-T25b readme-cost" by 15:10 (if you stacked, only after A-T25a merges and you have merged `origin/main` in); RM5. PR description: the AI's draft, with its first line replaced by `README "Cost so far" (Bills and credits read from the Billing console at <HH:MM> IST) and How "possible causes" works (Delta Debugging and DDSET citation). RM1 to RM6 pass.`, with `<HH:MM>` filled in by you. Yuvraj or Samarth approves (REPO-SETUP 6.5); Yuvraj merges it (merge commit) by 15:30. If `README.md` conflicts: `git fetch origin`, `git merge --no-edit origin/main`, keep both sides' text in their own sections, then `git add README.md`, `git commit --no-edit`, `npm ci` and `git push`.

**Done when:** RM1 to RM6 hold; the `Bills:` line has real numbers from the console; the PR is merged by 15:30.

**Do NOT:** edit any other README section; paste a Billing screenshot or the account id; call the Cost Explorer API; let the AI see the console numbers before you type them (it never needs them); write a cost you did not read in the console; call the engine a new algorithm, or name a flip group that is not merged on `main`.

**If stuck (after 2 failed attempts):** the Billing console shows anything but ₹0.00 in Bills: stop, follow plan §13.6 and phone Yuvraj before writing the section. A merge conflict you cannot read: as A-T25a.

**Prompt for your AI (paste as is):**
```text
Task A-T25b (readme-cost). Card: docs/PLAN-A-engine.md, section "A-T25b". Read AGENTS.md first.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers README.md).
Then read docs/CONTRACTS.md section 0 and sections 1.4 (the README.md row), 2.4 and 3.7.2 (the wording rules).
Open another section of docs/CONTRACTS.md only if this card names it.
The text goes into the README.md on main.
Edit only README.md, only the headings "Cost so far" and How "possible causes" works. Never touch other sections (CONTRACTS 1.4).
Use only the facts in the card's rules 4, 5 and 6; plan.md is not in the repo. Plain, short English.
COMMIT 1 is a docs commit, not tests (AGENTS R25 item 1).
Run npm run typecheck and npm run lint before each checkpoint, and put each result on the Checked line.
Leave the Bills time as <HH:MM> and the credits as <x>: I fill them in myself.
Copy the two first lines of rule 6 exactly, with the Delta Debugging and DDSET citation. Never claim the method is new.
Never write "proven" or "whenever"; never an account id, an execute-api URL or a real email.
Stop at CHECKPOINT 1 and at CHECKPOINT 2 with the AGENTS R27 block and wait for "committed" each time.
After CHECKPOINT 2, draft the PR description from .github/pull_request_template.md (R29), keeping <HH:MM> and <x>; then you are done.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run grep; I run the RM checks.
```

### A-T26: The judge path in incognito, on a phone and a laptop (Sun 16:00–17:00 · ~60 min · no PR)

**Why:** judges follow "Judge this in 90 seconds" in the README (plan §11 item 2). If one step fails for them, the demo fails.

**Before you start:** the video is exported (16:00); `README.md` on `main` has the 90-second path and the live URL.

**Files (touch only these):** none. A README fix goes to the section's owner. A UI fix goes to Samarth only when the failure is in BTM's own UI in `apps/web` (the Shell, the consent preview, the ticket page, the playground, or the `landingExtra` / `signedInExtra` additions); bug-fix PRs only, before 19:30. A failure inside a Darwaza screen (Landing, Sign up, Sign in, Home, Pay dues, Pre-approve a guest, Guest pass, all from `@darwaza/web`) is never fixed in code. Post it to Yuvraj. Nobody edits `darwaza/`.

**Interfaces:**
- Consumes: README "Judge this in 90 seconds", `btm-live`'s `WebUrl`, the playground (B-T21a, B-T21b) and its pins (B-C11).
- Produces: "Judge path OK" in the team chat, or a list of exact failures with the step number.

**Behaviour:**
1. Follow the README's steps word for word, as a judge would, with a timer.
2. Laptop: a new incognito window. Phone: a private tab on mobile data (not the team's Wi-Fi), so nothing is cached or signed in.
3. Made-up data only. Laptop: `test.user@example.com` exactly as the README says. Phone: `phone.check@example.com`, then sign in as `Phone.Check@Example.com`.

**Checks** (each on the laptop and on the phone):

| Check | Action | Exact expected result |
|---|---|---|
| JP1 | README step 1: sign up with the lowercase email | "This email is already registered" or a success message |
| JP2 | step 2: sign in with capitals | "No account with this email" |
| JP3 | step 3: the consent preview | no real email anywhere; "Send to developers", then "Open the developer's ticket" works |
| JP4 | step 4: "Find causes" | the table, with `64/64` and `16/16` in the headline |
| JP5 | step 5: the playground | one card per pinned bug; each opens its ticket. A #3 card appears only if the night capture was pinned, and its text says "Open the pinned ticket: it was captured at 00:40 IST." (CONTRACTS 5.3.11); a daytime #3 ticket is never pinned (CONTRACTS 9.3) |
| JP6 | the timer | steps 1 to 4 within 90 seconds on the laptop |

**Steps (you):**
- [ ] 1. JP1 to JP6 on the laptop. Note each failure with its step number and exact text.
- [ ] 2. JP1 to JP5 on the phone.
- [ ] 3. Post "Judge path OK (laptop, phone)" or the failures, each addressed to its owner (README text: the section's owner; BTM UI in `apps/web`: Samarth; `/api/btm/*` or a `/api/app/*` answer: you or Yuvraj, where the cause can be the wiring in `apps/darwaza-btm` or `packages/node`; a fault inside Darwaza's own code or screens: Yuvraj only, and nobody edits `darwaza/`).
- [ ] 4. Re-check each fixed step after its fix is merged and deployed, before 19:00.

**Done when:** "Judge path OK (laptop, phone)" is in the team chat before 19:00.

**Do NOT:** sign in with your own email or phone number; deploy after 19:30 (submission freeze); fix someone else's file yourself.

**If stuck (after 2 failed attempts):** the page does not load on mobile data: try `WebUrl` again in 2 minutes (CloudFront edge), then post the exact error; if the live link is dead, `RECOVERY.md` section 5 applies (the README points judges to the video).

**Prompt for your AI:** none. This is a manual check.

### A-T27: Teardown dates in the README, and the Monday teardown (Sun 17:00–19:30 · ~45 min, then Mon Dec 21 · ~45 min · PR title "A-T27 teardown")

**Why:** the zero-rupee guarantee ends with a teardown (plan §13.5). Judges and the team must see the dates, and the owner must not forget them for five months.

**Before you start:**
- A-T25b merged (the "Cost so far" section exists). Submission is at 19:30: this PR merges before it, or not at all (no commits after submission).
- **Sunday README order** (plan §8 Sunday; PLAN-B B-C15 and PLAN-Y JOB-README say the same). Three people edit `README.md` between 17:00 and 19:30: Yuvraj's JOB-README, this card and Samarth's B-C15.
  1. JOB-README merges by 17:45.
  2. After it merges, you merge `origin/main` into your branch (`git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push`) before you open this PR, and again just before Yuvraj merges it. If JOB-README is not merged at 18:15, ask Yuvraj in the chat, and do not wait: open this PR by 18:40 anyway, and merge `origin/main` in just before Yuvraj merges it.
  3. Edit only your own lines (CONTRACTS 1.4). A conflict in `README.md`: keep both sides' lines (REPO-SETUP 6.8), commit the merge, push, and ask for a new approval.
- The teardown facts are copied into rules 1 and 2 below; plan.md is outside the repo (AGENTS R37), so you paste nothing from it.

**Files (touch only these):** `README.md`, only a "Teardown" heading inside or after your "Cost so far" section.

**Interfaces:**
- Consumes: the teardown facts in rules 1 and 2 (copied from plan §13.5); AGENTS R32 (`sam delete` is allowed in the teardown); CONTRACTS 7.3 (`WebBucketName`).
- Produces: the README "Teardown" section; the Monday teardown done; private calendar reminders.

**Behaviour:**
1. The section lists, in plain words, plan §13.5 as dated steps:
   - **Sun Dec 20, after submitting:** freeze; no more deploys.
   - **Mon Dec 21:** empty the web bucket of `btm-fixed`, then `sam delete` every dev stack and `btm-fixed`; delete stray log groups; redeploy `btm-live` with `Mode=judging`.
   - **During judging:** keep `btm-live`; check billing weekly; screenshot "Bills: ₹0" monthly (kept privately: the page shows the owner's name and address).
   - **No later than May 15, 2027:** the 6 steps of plan §13.5 (empty the web bucket and `sam delete --stack-name btm-live`; empty the versioned SAM bucket and delete the `aws-sam-cli-managed-default` stack; SSM parameters, GitHub tokens and leftover log groups; the Amplify app if the fallback was used; IAM users, keys, group and policy; Resource Explorer in all regions and "Bills: ₹0", screenshots kept until the Free plan closes, about June 2027).
   - The BTM repo, the Darwaza repo (`https://github.com/Yuvii2109/darwaza`, which every ticket's code permalink opens) and the video stay up for free.
2. **Who does Monday** (you own the Monday teardown; plan §13.5 names no person): each dev stack's owner deletes their own stack (`btm-yuvraj` Yuvraj, `btm-a` you, `btm-b` Samarth); you, as account owner, empty the `btm-fixed` bucket, delete `btm-fixed`, delete stray log groups and redeploy `btm-live` in judging mode. Put this in the section too.

**Checks:**

| Check | Command | Exact expected result |
|---|---|---|
| TD1 | `grep -c 'May 15, 2027' README.md` | `1` or more |
| TD2 | `grep -n -E '[0-9]{12}' README.md` | no output |
| TD3 (Mon) | `aws cloudformation describe-stacks --profile btm --stack-name btm-fixed` | an error ending `Stack with id btm-fixed does not exist` |
| TD4 (Mon) | `aws cloudformation describe-stacks --profile btm --stack-name btm-a` | the same error for `btm-a` |
| TD5 (Mon) | in `~/btm-live-clone`, without pulling: `git rev-parse HEAD`, then `npm run deploy -- --stack btm-live --mode judging` | `git rev-parse HEAD` prints the sha of the last `Deployed btm-live at <sha>` post in the team chat (A-T22 part 1, or a later Sunday fix deploy); the deploy prints `Deployed btm-live at <sha>` with that same sha |

**Steps:**
- [ ] 1. Sun 17:00: `git fetch origin`, then `git switch -c a/A-T27-teardown origin/main`, then `npm ci` (global rule "Fresh installs"). Fresh chat, prompt below. The AI drafts the section from rules 1 and 2; paste nothing from plan.md. You run TD1 and TD2 yourself (they are `grep` commands, and the prompt tells the AI not to run them). **COMMIT 1. AI stops here: summary + commit message; you run TD1, TD2, commit and push; reply committed.**
```text
CHECKPOINT 1 of A-T27: teardown dates
Changed:
- README.md: "Teardown" section with the dated steps of plan §13.5 and who does Monday
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (README only); you run TD1 (-> 1 or more) and TD2 (-> no output) before git add
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): A-T27 teardown dates"
  git push -u origin a/A-T27-teardown
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] 2. After JOB-README merges (about 17:45): `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push`. Then open PR "A-T27 teardown", by 18:40 at the latest, with the AI's PR description; Yuvraj or Samarth approves (REPO-SETUP 6.5). Just before Yuvraj merges it, run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push` again; if that changed anything, ask for a new approval. Yuvraj merges it before 19:00.
- [ ] 3. Private calendar (not the repo, not the chat): every Monday until May 2027 "BTM billing check"; on the 1st of each month "BTM Bills ₹0 screenshot"; May 1, 2027 "BTM final teardown by May 15"; June 2027 "check the Free plan closed".
- [ ] 4. **Mon Dec 21 (you run these, not the AI; R32 allows `sam delete` here):**
  - [ ] `aws cloudformation describe-stacks --profile btm --stack-name btm-fixed --query "Stacks[0].Outputs"`; note `WebBucketName`.
  - [ ] `aws s3 rm s3://<WebBucketName> --recursive --profile btm`.
  - [ ] `sam delete --stack-name btm-fixed --profile btm --region ap-southeast-2` (CloudFront deletion takes a while); then TD3.
  - [ ] `sam delete --stack-name btm-a --profile btm --region ap-southeast-2`; then TD4. Remind Yuvraj and Samarth to delete theirs.
  - [ ] `aws logs describe-log-groups --profile btm --log-group-name-prefix /aws/lambda/btm- --query "logGroups[].logGroupName"`; for each group whose stack is gone: `aws logs delete-log-group --profile btm --log-group-name <name>`. Never a `btm-live` group.
  - [ ] TD5, in `~/btm-live-clone`. Do not pull. `git submodule status` must print one line that starts with a space, then `619c1d8`, then ` darwaza`; if it starts with `-` or `+`, stop and post the line to Yuvraj. `git status` must be clean, and `git rev-parse HEAD` must print the sha of the last `Deployed btm-live at <sha>` post in the team chat. If it prints another sha, run `git switch --detach <that sha>` and `npm ci` first, so judging mode runs exactly the code that was live. Then `npm run deploy -- --stack btm-live --mode judging`. Post "Teardown Dec 21 done; btm-live in judging mode".

**Done when:** the PR is merged before 19:30 on Sunday; on Monday TD3 to TD5 hold and your post is in the chat; the calendar reminders exist.

**Do NOT:** delete `btm-live` or its bucket before the judging ends; delete anything in the console by hand; put a Billing screenshot in the repo or chat; commit after submission.

**If stuck (after 2 failed attempts):** `sam delete` fails with a bucket error: the bucket is not empty; run the `aws s3 rm` step again. The stack ends `DELETE_FAILED`: follow `RECOVERY.md` section 3 and post the exact error name to Yuvraj.

**Prompt for your AI (paste as is):**
```text
Task A-T27 (teardown). Card: docs/PLAN-A-engine.md, section "A-T27". Read AGENTS.md first.
Also read the "Global constraints" section of docs/PLAN-A-engine.md (no .github/instructions file covers README.md).
Then read docs/CONTRACTS.md section 0 and sections 1.4 (the README.md row) and 2.4.
Open another section of docs/CONTRACTS.md only if this card names it.
The section goes into README.md on main, inside or after "Cost so far".
Edit only README.md, only a "Teardown" section.
Write the card's rules 1 and 2 as short dated steps in plain English; use only their facts (plan.md is not in the repo). No account id, no URL of a stack.
COMMIT 1 is a docs commit, not tests (AGENTS R25 item 1).
Run npm run typecheck and npm run lint before the checkpoint, and put each result on the Checked line.
Stop at CHECKPOINT 1 with the AGENTS R27 block and wait for "committed".
Then draft the PR description from .github/pull_request_template.md (R29).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Never run deploy or grep; I run the TD checks (R31).
```

### A-T28: Daily billing check (Thu 07:45, Fri 08:45, Sat 08:15, Sun 08:00, Mon morning · 15 min each · no PR)

**Moved to Yuvraj on Dec 17 (he owns the AWS account); Sachin skips this card.**

**Why:** the owner holds the Billing console. Zero-rupee rule 10: "The owner checks billing daily during the event and weekly after it. Anything above ₹0: stop."

**Before you start:** pre-event items 8 to 13 done (Free plan, MFA, budgets, anomaly detection, alert emails, calendar reminders).

**Files (touch only these):** none. Numbers go into a private note outside the repo.

**Interfaces:**
- Consumes: the Billing and Cost Management console, signed in as the account owner on your own laptop.
- Produces: one text line per day in the team chat; a stop if anything is above ₹0.

**Behaviour:**
1. The zero-rupee rules of plan §13.6 apply word for word (START-HERE 12). Never click Upgrade; never add a card or UPI; never redeem a code.
2. Check privately: nobody recording, no screen sharing. Never screenshot the Billing page into the chat, the repo or an AI (it shows your name and address).
3. Anything above ₹0 due, a budget alert, or an anomaly: stop all deploys, phone Yuvraj (HANDOFF-FRI section 7 allows a call even on Friday). If the cost is growing now and Y-T10b has merged (Sat about 10:45), run `npm run kill-switch -- --stack btm-live` (it ends `Paused btm-live`); before that there is no kill switch, so only stop deploys and phone. Then find the service in the console's Bills page. Never upgrade to fix anything (rule 4).
4. Read costs only in the console. Never call the Cost Explorer API (it charges per request).

**Checks:**

| Check | Where | Exact expected result |
|---|---|---|
| BL1 | Billing home | "Free plan" |
| BL2 | Bills, current month | amount due ₹0.00 (or $0.00) |
| BL3 | Credits | credits remaining above $0; note the used amount |
| BL4 | Budgets | "real-money-net" not exceeded; "credit-burn-gross" note which thresholds fired |
| BL5 | Cost Anomaly Detection | no new anomaly |
| BL6 | Free Tier page | note any service above 80% of its free amount |

**Steps (you):**
- [ ] 1. Thu Dec 17, 07:45: BL1 to BL6. Post `Billing Dec 17: Free plan, Bills ₹0, credits used $<x>`.
- [ ] 2. Fri Dec 18, 08:45: the same; post `Billing Dec 18: ...`.
- [ ] 3. Sat Dec 19, 08:15: the same.
- [ ] 4. Sun Dec 20, 08:00: the same; A-T25b reads the console again at about 14:50 for "Cost so far".
- [ ] 5. Mon Dec 21, morning, after A-T27's teardown: the same; this is the last daily check. Weekly checks follow (A-T27 calendar).

**Done when:** five posts, one per day, Dec 17 to 21, each with BL1 to BL3 numbers; or a stop under rule 3.

**Do NOT:** share the Billing page on screen or in any chat; ask an AI about the bill with your account details; touch Organizations, Identity Center, Marketplace or support plans.

**If stuck (after 2 failed attempts):** you cannot sign in or the account shows "suspended" or "closed": phone Yuvraj and follow `RECOVERY.md` section 4. Never upgrade to recover.

**Prompt for your AI:** none. Never give an AI billing pages or account details.

### A-T29: Friday reviews; Yuvraj merges (Fri 09:00–22:30 · ~10 min per PR · no PR)

**Why:** Yuvraj is at his day job on Friday and offline most of the day. Samarth and you approve each other's PRs with the 10-minute human check. Only Yuvraj can merge into `main`: he merges approved PRs in the evening or on a break. Until then, each author keeps working by stacking the next card on their own unmerged branch (AGENTS R23).

**Before you start:** 09:00 standup in the chat; read `docs/HANDOFF-FRI.md` (Y-T09), especially sections 5 (who may change what), 7 (when to phone Yuvraj) and 8 (reviews).

**Files (touch only these):** none of your own. You review; only an author pushes to their branch.

**Interfaces:**
- Consumes: REVIEW-CHECKLIST section 9; REPO-SETUP 6.5 (Friday: Sachin's PRs → Samarth approves; Samarth's PRs → you approve); `docs/HANDOFF-FRI.md`.
- Produces: approvals or "Request changes" on Samarth's PRs; a `Ready to merge: #<N>` post in the team chat for each approved backend PR, for Yuvraj to merge; "Yuvraj please re-check: <item>" comments for his 08:30 Saturday review.

**Behaviour:**
1. When Samarth requests your review, do REVIEW-CHECKLIST 9 checks 1 to 7 within about 30 minutes. **Review by reading, never by running (REPO-SETUP 6.6):** read the diff in the PR's "Files changed" tab, and rely on the green CI `check`. Never `gh pr checkout`, `npm ci` or `npm run` anything from a teammate's branch: PR code runs only in CI, on no laptop (REPO-SETUP 6.6). For a UI change, ask Samarth for a screenshot. Your AI may help you read a diff you paste into the chat (`gh pr diff <N>`, which you run); the decision is yours, and only you click Approve.
2. Approve only if checks 1 to 6 pass. If a gate (F1 13:00, F2 22:30) depends on the PR and only small things are wrong, approve with the comment `Yuvraj please re-check: <item>` (check 8).
3. Never approve a PR that touches a protected path (REVIEW-CHECKLIST 9 check 2) or contains a secret. Also never approve a PR that changes the `darwaza` submodule or `.gitmodules`, or adds any file under `darwaza/`, `apps/darwaza-api/` or `apps/darwaza-web/`. In "Files changed", a submodule change shows as the path `darwaza` with `Subproject commit <old sha>` -> `Subproject commit <new sha>`. Request changes on such a PR; it never merges. Protected paths and `contract:` PRs wait for Saturday.
4. **Merging:** only Yuvraj merges, with "Create a merge commit" (check 10): the ruleset on `main` lets only him update it. On Friday he merges in the evening or on a break. You never click Merge. You check the backend PRs (`packages/`, `services/`, `apps/darwaza-btm/`): when one is approved, green, and every conversation is resolved, post `Ready to merge: #<N>` in the team chat for Yuvraj. If T2 gate (1) failed, you own `packages/node` for Friday and may open fixes there with Samarth's approval; Yuvraj merges them (HANDOFF-FRI section 5).
5. After any new push to a PR, approve again (the last-push rule). Never click "Update branch", "Commit suggestion" or "Resolve conflicts" in the browser (REPO-SETUP 6.6).
6. Phone Yuvraj only for: money, a closed or suspended account, a leaked secret, a compromised GitHub account (HANDOFF-FRI section 7), or a required check (`check` or `guard`) that is broken on every PR (REPO-SETUP 8.1 step 6: the same check has failed on every PR for 30 minutes, and steps 1 to 3 there did not help). For a broken check, follow REPO-SETUP 8.1 step 6: nobody edits protected paths; everyone keeps committing and pushing on their branches; merges wait. Yuvraj is the only repository admin (REPO-SETUP 2); at his next break he removes only the broken check from the ruleset `main` in a browser or a phone browser and posts what he did. If he cannot be reached by 20:00, nothing merges, and you deploy `btm-live` (A-T13a) from the last `main` commit whose `check` was green. Everything else waits for Saturday 08:30.

**Checks:**

| Check | Command | Exact expected result |
|---|---|---|
| MD1 | `gh pr view <N> --json reviewDecision` before you post `Ready to merge: #<N>` | `"reviewDecision":"APPROVED"`, and the CI `check` and `guard` are green on the PR page |
| MD2 | `gh pr view <N> --json files --jq '.files[].path'` | only paths from the card's "Files" list; none of the protected paths (the REPO-SETUP 3.7 list under "What you must not touch"); never the path `darwaza` or `.gitmodules`, and no path starting with `darwaza/`, `apps/darwaza-api/` or `apps/darwaza-web/` |
| MD3 | after Yuvraj's evening merges: `git fetch origin`, then `git log --merges --oneline -5 origin/main` | each merged PR shows a `Merge pull request #<N>` line |
| MD4 | end of Friday: post in the chat | the list of PRs you approved, the ones still waiting for Yuvraj's merge, and any "Yuvraj please re-check" items |

**Steps (you):**
- [ ] 1. 09:00: read `HANDOFF-FRI.md`. Request your own reviewer by hand on each PR you open. In each new terminal, first run `export SAMARTH_GH=Samarth-254` (the variable of REPO-SETUP 3.1; Thursday's shell is gone), then `gh pr edit <N> --add-reviewer "$SAMARTH_GH"`.
- [ ] 2. For each review request: wait for the CI `check` to be green; read the diff in the "Files changed" tab (or run `gh pr diff <N>` and paste it into the AI chat with the prompt below); then checks 1 to 7. Approve with `gh pr review <N> --approve --body "<one line>"`, or request changes naming the check and the file. Never `gh pr checkout` (rule 1).
- [ ] 3. For each approved backend PR: MD1, MD2, then post `Ready to merge: #<N>` in the team chat. Yuvraj merges it with "Create a merge commit" in the evening or on a break; never click Merge yourself.
- [ ] 4. 22:30, after Yuvraj's evening merges: MD3 (your own branch and working tree stay as they are), MD4.

**Done when:** every PR assigned to you on Friday has an approval or a change request; every approved backend PR is posted as `Ready to merge: #<N>`; your MD4 post is in the chat.

**Do NOT:** approve your own PR; click Merge on any PR (only Yuvraj merges); let an AI run `gh` or any git command that writes; check out, install or run a teammate's branch (REPO-SETUP 6.6); approve or merge a PR with a protected path, a change to `darwaza` or `.gitmodules`, or any file under `darwaza/`, `apps/darwaza-api/` or `apps/darwaza-web/`; squash or rebase merges; push to someone else's branch; dismiss someone's review without their agreement in the chat.

**If stuck (after 2 failed attempts):** CI `check` is red on a PR: request changes and paste the first failing log line from the "Checks" tab; never run the branch yourself to debug it. A required check is broken on every PR (it fails on every PR, or never starts): phone Yuvraj (rule 6, REPO-SETUP 2 and 8.1 step 6); merges wait. A disagreement you cannot settle: approve nothing, write "waits for Yuvraj 08:30" in the PR.

**Prompt for your AI (paste as is; then paste the output of `gh pr diff <N>`, which you run):**
```text
Task <TASK-ID>, card docs/PLAN-B-frontend.md <card heading>.
Review help for PR #<N>. Read AGENTS.md, docs/REVIEW-CHECKLIST.md section 9 and that card first.
Any change to darwaza, .gitmodules, darwaza/**, apps/darwaza-api/** or apps/darwaza-web/** is a fail under check 2.
Then read docs/CONTRACTS.md section 0 and the sections that card's prompt names. Open another section of docs/CONTRACTS.md only if that card names it.
Change no files. Run no command at all: not gh, not git, not npm. I paste the diff (REPO-SETUP 6.6).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
For checks 1 to 6 of section 9, say pass or fail, with the file and line for each failure.
For check 4, list every hit of the search words and whether the card gives a reason.
End with one line: "Suggest: approve" or "Suggest: request changes: <check, file>".
The decision is mine.
```

