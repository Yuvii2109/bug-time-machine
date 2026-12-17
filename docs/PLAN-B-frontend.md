# Browser SDK, web app, hosting and CLI implementation plan

> For the AI assistant: read AGENTS.md first, then docs/CONTRACTS.md section 0 and the sections your card's prompt names. Do one task at a time. Write the tests from the task's table first, run them and see them fail, then implement, then run the Done-when commands and paste their output into the PR description.

> **Schedule rule (Yuvraj's decision, Dec 17):** work started at about 16:00 IST on Thu Dec 17, not 08:00. Every clock time in this plan is now only a guide to order and size. Do your cards in order. A time-based trigger or fallback ("if X is not merged by HH:MM", "at 09:30 do Y", "post at 09:00") does NOT fire on the clock: ask Yuvraj in the team chat instead. Event-based steps ("when Y-T01a is merged, do Z") still apply. Only Yuvraj can merge into `main`: wherever this plan says a PR "merges" or is "merged", Yuvraj clicks Merge after the approval (ask him in the team chat). Your own `git merge --no-edit origin/main` on your branch is unchanged.

- **Owner and machine:** Samarth (B, Windows). Windows 11, PowerShell, VS Code with GitHub Copilot (GPT Luna 6.x: 6.1 if the picker lists it, else 6) and Google Antigravity (Gemini 4 Hydrogen, very high reasoning), on Pro plans you already owned before the event (START-HERE 6). GitHub `@Samarth-254`. Repo: `https://github.com/Yuvii2109/bug-time-machine` (private, owner Yuvraj; there is no org; you are a collaborator with Write access: you clone it and push your branches to it). Branch prefix `b/`. Own stack `btm-b`. No containers: `sam build` and `sam deploy` run natively with esbuild; you never run `sam local`.
- **Teammates:** Sachin (A, Mac), `@Sachin78278`: engine, deploys `btm-live` and `btm-fixed`. Yuvraj (Y, Mac), `@Yuvii2109`: capture and AWS plumbing, AWS account owner (since Dec 17), **at his day job and offline most of Friday Dec 18** (he merges Friday's PRs in the evening or on a break). Below they are just Sachin and Yuvraj. Task IDs stay `A-Txx`, `Y-Txx`, `B-Txx`.
- **Goal:** a judge on the live CloudFront URL hits the hero bug, sees exactly what developers will get and sends or deletes it; a developer opens a ticket with steps, fingerprints, stand-ins and causes, and replays it on a laptop with one command.
- **What you own:**
  - `packages/shared/src/fingerprint.ts`, `describe.ts`, `ticket.ts` and their tests (the rest of `packages/shared` is Yuvraj's);
  - `packages/browser/**` (the SDK), from B-T03a (Y-T01a creates `package.json` with the `typecheck` and `test` scripts, `tsconfig.json`, `README.md`; you never edit a workspace `package.json` for those two scripts, CONTRACTS 2.8);
  - `apps/web/**` (the Shell in `src/App.tsx` that renders Darwaza's `App` from `@darwaza/web/app`, plus the consent preview, ticket page, playground and the mock API), from B-T02. You never build or edit a Darwaza screen: they ship in `darwaza/apps/darwaza-web`, which is read-only;
  - `services/btm-api/**` (BtmApiFn) except `src/routes/reports.ts` and its one handler line (Yuvraj, Y-T13), from B-T06b;
  - `tools/cli/**` (`pull`, `replay`, `replay --browser`), from B-T13;
  - in `template.yaml`, only the lines between the two pairs of `# --- CDN (owner B) start ---` / `# --- CDN (owner B) end ---` markers (CONTRACTS 1.4);
  - `scripts/deploy-web.ts`, `scripts/pin-playground.ts`;
  - `README.md` skeleton (B-T15) and draft sections (B-T23), `docs/bug-provenance.md`, `docs/architecture.drawio`, `docs/architecture.png`;
  - non-code jobs: the `btm-b` deploys, the web build on `btm-live`, the F2 runs, the phone check, the playground pins, your video takes and voice lines, editing the video with Yuvraj, the final README screenshots; backup for the #3 night capture.
- **What you must not touch:**
  - `darwaza/**` (the Darwaza git submodule, pinned to commit `619c1d8`, Darwaza's tag `pre-event-2026-12-16`) and `.gitmodules`. They are read-only for you and your AI: never create, edit, delete, format or commit anything there, never run npm or git inside `darwaza/`, and never move the submodule to another commit. Your AI may run only `git submodule status` about it. You use Darwaza only through its package entry points (`@darwaza/web/app`, `@darwaza/web/session`); you never copy its code.
  - Anything outside the list above, except the planned cross-owner edits of CONTRACTS 1.4: one `export * from './fingerprint.ts';`, one `export * from './describe.ts';` and one `export * from './ticket.ts';` line in `packages/shared/src/index.ts`; the CDN block of `template.yaml`.
  - Every path the `guard` check protects. This is the full "Protected paths" list of REPO-SETUP 3.7 and of `.github/workflows/guard.yml` as committed, copied exactly (exact and case-sensitive; a path ending in `/` means anything under it):
    - folders, at any depth: `.github/`, `.agents/`, `.agent/` (Antigravity; `.agent/` is the legacy name), `.claude/`, `.vscode/`, `.gemini/`, `.cursor/`;
    - file names, at any depth: `AGENTS.md`, `CLAUDE.md`, `CLAUDE.local.md`, `GEMINI.md`, `.mcp.json`, `.npmrc`;
    - root files: `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.base.json`, `eslint.config.js`, `.gitignore`, `.gitattributes`, `samconfig.toml`, `replay.env.json`, `.gitmodules`;
    - Darwaza: the submodule path `darwaza` (any change to its pinned commit) and anything under `darwaza/`; the root paths `apps/darwaza-api/` and `apps/darwaza-web/` (they must not exist);
    - scripts: `scripts/guard.ts`, `scripts/deploy.ts`, `scripts/kill-switch.ts`, `scripts/canary.ts`, `scripts/seed.ts`;
    - contract code: `packages/shared/src/types.ts`, `packages/shared/src/constants.ts`;
    - everything under `docs/`, except `docs/bug-provenance.md`, `docs/architecture.drawio`, `docs/architecture.png`, `docs/img/`, `docs/DEPLOY.md` and `docs/RECOVERY.md`;
    - any workspace `package.json` that step 4 flags (REPO-SETUP 3.7 step 4: a new `install`, `prepare`, `pre...` or `post...` script).

    Only B-T22b changes `package-lock.json` (Saturday, Yuvraj approves).
  - `scripts/deploy.ts`, `scripts/guard.ts` and the other scripts (Yuvraj's): you run them, you never edit them. `fixtures/*` (Yuvraj's; Sachin regenerates `fixtures/reports/hero.json`). `plan.md`, `research/`, `bugs/`.
  - Your AI never edits `AGENTS.md`, `.github/**`, `.agents/**` or `docs/CONTRACTS.md` (AGENTS R42). A contract change goes through a `contract:` PR (R30).
- **Depends on** (CONTRACTS 10.3; "lands" means merged into `main`, IST):

  | What you need | Producer | Lands | Used in | If late |
  |---|---|---|---|---|
  | Root `package.json` with workspaces, every workspace's `package.json` with its `typecheck` and `test` scripts, `@btm/shared` types and constants, CI; the root workspaces also list `darwaza/apps/darwaza-api` (`@darwaza/api`) and `darwaza/apps/darwaza-web` (`@darwaza/web`) and copy Darwaza's `overrides` (D2), so `npm ci` works only after `darwaza/` is checked out in your clone (B-C01 submodule step) | Y-T01a | Thu 09:30 | B-T01a and B-T01b (tests run from 09:30), everything | B-T01a keeps writing tests; see its "Before you start" |
  | `randomHex`, `isTraceId`, `formatTraceparent`, `AppError`, `http.ts`, fixture samples 8.1 to 8.4, `scripts/guard.ts`, root `tsconfig.json` | Y-T01b | Thu 10:00 | B-T01a (F23 reads the capsule sample), B-T02M, B-T03a, B-T03b, B-T06b, B-T11b | F23 and F24 fail until it lands; every other row runs from 09:30 |
  | `template.yaml` v0, `scripts/deploy.ts`, `replay.env.json` | Y-T02 | Thu 10:30 | B-C02 (T1), B-T11a | Sachin deploys `btm-b` later (T1 rule) |
  | `docs/DEPLOY.md` | Y-T03 | Thu 11:00 | B-C02 | Use Y-T02's `deploy:` messages and START-HERE |
  | `FakeTable`, `runReplay`, `formatReplayLine`, `eventFromCapsule`, `replayBlockOf` | A-T01b (after A-T01a) | Thu 12:15 | B-T13, B-T14, B-T22b | B-T13 waits; work on B-T12 first |
  | `safeHandler`, `writeLogLine` | Y-T04a | Thu 12:15 | B-T06b | Write the routes and tests first; the handler file waits |
  | Darwaza `app` (pre-built in `@darwaza/api`) and BTM's `btmOptions` (file `apps/darwaza-btm/src/btm-options.ts`): import both with `import { app, btmOptions } from '@btm/darwaza-btm';` (the package root is its only export; never import `app` straight from `@darwaza/api`, CONTRACTS 3), and the `NO_SUCH_ID` throw at `darwaza/apps/darwaza-api/src/auth/signin.ts` line 14 (site strings keep the path `apps/darwaza-api/src/auth/signin.ts`, D9) | Y-T05a (`btmOptions` only) | Thu 15:15 | B-T13, B-T14 | Keep using the mock |
  | Darwaza `signUp` (pre-built; nobody writes it) | none: AppFn runs Darwaza's own `handler` (`@darwaza/api/lambda`) from the first deploy (D4); `x-btm-*` headers appear only after Y-T05a switches AppFn to `apps/darwaza-btm/src/handler.ts` and that stack is redeployed | Thu 10:30 (plain Darwaza), Thu 15:15 (with BTM, Y-T05a) | B-T05 (real stack) | Keep using the mock |
  | `takeDailySlot`, `btmDocumentClient` | Y-T06a | Thu 17:00 | B-T06b | At 18:45 post "B-T06b waits for Y-T06a"; `isEpisode` first, the store and routes after it lands (B-T06b "If stuck") |
  | Real `fixtures/*/hero.json` | Y-T08, A-T07 | Thu 21:00 (capsule, Y-T08); Thu 21:45 (report, A-T07, after A-T08) | B-T08, B-T09a | Use `hero.sample.json` |
  | `docs/HANDOFF-FRI.md`, `docs/RECOVERY.md` | Y-T09 | Thu 22:30 | Friday | Ask Sachin |
  | Identity flips | A-T08 | Thu 21:15 (Fri 11:30 latest) | B-T09a | The sample report already has identity rows |
  | Analyze route (5.3.10) | A-T09b | Fri 11:30 | B-T09b, F1 | Build against the mock; F1 fallback |
  | Real `siteFromStack` | A-T10 | Fri 13:00 | B-T14 (CL5 asserts 0) | CL5 stays red; the B-T14 PR stays a draft until A-T10 merges (B-T14 "Before you start") |
  | `wordWithBedrock` (`wording` in reports) | A-T11b | Fri 17:00 | B-T16 | The page shows the template sentence, no chip |
  | `permalink` | A-T12 | Fri 18:00 | B-T12 (19:45) | Swap B-T12 with B-T15 (21:30) |
  | `btm-live` deployed | A-T13a | Fri 20:30 (F2 22:30) | B-C06 | Run the web build as soon as Sachin posts `Deployed btm-live at <sha>` (not the line that ends in `(no CDN yet)`) |
  | `btm-fixed` | A-T14b | Sat 11:00 | B-C12 (payoff take) | Yuvraj's take; nothing for you |
  | Honest card in reports | A-T15 | Sat 11:45 | B-T17 (live check) | Check with the test fixture only |
  | BTM capture of `DISPOSABLE_EMAIL` and the scene facts (Darwaza's disposable check in `signUp` is pre-built) | Y-T12 | Sat 13:30 | B-T17 (live check), B-T21b (#6 card) | No #6 card |
  | BTM work for bug #2 (what A-T16a keeps: expectations and tests; `payDues` itself is pre-built in Darwaza) | A-T16a | Sat, after Y-T12 merges or by 13:45 (PR open about 12:40) | B-T19 (live check) | Mock only; no #2 card |
  | Pending capsules, reports route | Y-T13 | Sat 15:45 | B-T18 (live check) | Mock only |
  | `npm run seed` (`scripts/seed.ts`, which imports `SEED_ITEMS` from `@darwaza/api/seed`, D11); `getMe` is pre-built in Darwaza | Y-T14 | Sat 17:00 | B-T21b | No #4 card. Without the seed the imported resident `u_00000000000000a4` has no PROFILE item, so Darwaza's Home gets 401 `NO_SESSION` from `GET /api/app/me` instead of the bug #4 500 (Darwaza's Home always calls `/me`) |
  | BTM work for bugs #3 and #5 (what A-T18 and Y-T15 keep: expectations, fixtures, tests; `preapproveGuest` and `getGuestPass` are pre-built in Darwaza) | A-T18, Y-T15 | Sat 16:45, 18:00 | B-T20 (live check) | Mock only; no #3 or #5 card |

  Others wait for you: `fingerprint` (B-T01a, merged by Thu 11:00) and `describe` (B-T01b, PR open by 10:45, merged by Thu 12:00), for your B-T03a at 12:00, Sachin's A-T03b at 12:20 and Yuvraj's Y-T04b slice 4 at about 12:45; the mock API (B-T02M, Thu 15:00: your own hand checks from B-T04 on), `ticketFromItems` (Thu 18:30: A-T09a on Friday), the episodes and tickets routes (Thu 19:15, 19:40 at the latest: Y-T08 at 19:45), CDN block and `deploy-web.ts` (Fri 16:00: A-T13a), `npm run btm -- pull` (Fri 17:15: A-T13b Finch smoke test), the report modal (Sat 12:45: Y-T13), the playground route (Sat 16:15: your B-T21b and B-C11), the pin script (B-T21c, merged by Sat 21:40, or 20:30 if B-T22b is cut: Sachin's A-T22 and your B-C11 at 22:30).
- **Gates** (plan §8; the fallback happens without debate):
  - **T1, Thu 11:00.** `npm run deploy` printed `Deployed btm-b at <sha>` and you posted that line in the team chat (B-C02). If your Windows deploy still fails at 11:30, you go on with the front end and Sachin deploys `btm-b` from his Mac.
  - **T2, Thu 22:30.** Gate part (3) is yours: on `btm-yuvraj`, a sign-in with capitals opens the consent preview, **Send to developers** returns 201, and `GET /api/btm/tickets/<ref>` then shows `episode` not null with the steps (B-C03). B-T06a, B-T06b and B-T07 merged.
  - **F1, Fri 13:00.** Sachin's part: "Find causes" works on `btm-a`. Your part: B-T09a and B-T09b merged by 12:30 so the ticket page has the button and the table. If F1 fails, you keep building the causes UI against the mock (it serves the 8.3 report) and Sachin works only on AnalyzeFn.
  - **F2, Fri 22:30.** MVP-core (plan §2.1 steps 1 to 7) works on the live CloudFront URL **twice, in a signed-out InPrivate window** (B-C06). If not: all three work on MVP-core Sat 09:00–11:00, S1 moves to 13:00, stretch items 4 to 7 are cut.
  - **S1, Sat 11:00.** MVP-core and MVP-show (plan §2.1 steps 1 to 12) on `btm-live`. Yours: the Bedrock chip (B-T16) and the "File GitHub issue" button (B-T12) on the live page; the judge path works on a phone (B-C08). If Bedrock still fails, the page shows the template sentence and hides the chip. **Nothing marked STRETCH starts before S1.**
  - **S2, Sat 18:00.** Keep only bugs whose tables are correct; remove the rest from the UI (B-C10). ("The UI" means BTM's UI only: playground cards and BTM pages. Darwaza's screens stay as built; nobody edits `darwaza/`, D1.) If the Playwright headed run is not green, it is cut from the video.

## Global constraints

- No project code, repo or project file before Thu Dec 17 08:00 IST. Before that, only "Before Dec 17" below. This rule is about BTM. Darwaza, the demo app, was built Dec 9–16 by Yuvraj with Claude Code in its own repo (tag `pre-event-2026-12-16`) and is mounted read-only at `darwaza/`; all BTM code and every integration line are written Dec 17–20, and Darwaza's `demo/fixed` branch is made at the event. Use exactly these facts wherever you describe the project (README drafts, video lines).
- Versions are exact: Node 24.12.0 or later 24.x; TypeScript 6.0.3; typescript-eslint 8.74.0; esbuild 0.28.2; fast-check 4.11.x; Vite 8.4.1; React and React DOM 19.3.1; `@vitejs/plugin-react` 6.3.1, `@types/react` 19.3.3, `@types/react-dom` 19.3.0 (the same exact pins as `@darwaza/web`, so the lockfile holds one copy of each); `@playwright/test` 1.65.2 (B-T22b only); SAM CLI 1.174.x; AWS CLI v2 2.32 or later (CONTRACTS 2.1).
- Add no other dependency: no router, UI kit, CSS framework, state, date or QR library, no jsdom, no Express (AGENTS R5, W9, CONTRACTS 2.8). One workspace exception: `@btm/web` imports the Darwaza workspace package `@darwaza/web` (folder `darwaza/apps/darwaza-web`, version 1.0.0). It is not a registry package and adds nothing to install. Y-T01a declares it in `apps/web/package.json` as `"@darwaza/web": "1.0.0"`; you never edit `apps/web/package.json` for it.
- Tests: `node:test`, `node:assert/strict` and `fast-check` only, in `<package>/test/<topic>.test.ts`, copied from the card's tables exactly (R4, R14, R15). Tests may also import `node:fs`, `node:path` and `node:url` to read fixtures (AGENTS R4 limits test libraries, not Node modules). A test reads a fixture inside the tests that need it, never at module top level, and gives the parsed JSON a type assertion to its type (CONTRACTS 2.4). A small helper used by one test file lives in that file; shared helpers go in `test/fixtures/` (AGENTS R14). `apps/web` tests cover `.ts` modules only; components are checked by hand.
- Browser code (`packages/shared/src`, `packages/browser/src`, `apps/web/src`) never imports `node:*` or `@aws-sdk/*` and never uses `process` or `Buffer` (R13, W1). Darwaza imports: `apps/web/src` imports only `@darwaza/web/app` (`App`) and `@darwaza/web/session` (`setUserId`, `getUserId`, `clearUserId`, `subscribeSession`). It never imports `@darwaza/api` or any `@darwaza/api/*` subpath (the root, `./db`, `./lambda` and `./local/*` pull in the AWS SDK or Node code) and never uses a relative path into `darwaza/`. `packages/shared/src` and `packages/browser/src` import nothing from `@darwaza/*`. If a later card needs another Darwaza entry point, that card names it.
- Typed values never leave the page; labels come from `aria-label`, else `(unlabelled)` (`data-btm-label` is never read: Darwaza has no `data-btm-*` attributes, and every Darwaza control carries a fixed-text `aria-label` and a `data-testid`); never `innerText`, `textContent`, `value` or `placeholder` (W2, W3).
- Step time is `Math.round(performance.now())`; random ids come from `randomHex` (`crypto.getRandomValues`); never `Date.now()` or `Math.random()` in the SDK (R8, R18, W4).
- Nothing is sent before the user clicks **Send to developers**, **Delete**, **Delete now** or **Report a problem**; no `sendBeacon` (B14, W5).
- UI text: copied from the card or CONTRACTS character for character; fingerprint text only from `describe()` or `describeShort()`; error text from `ERROR_MESSAGES`; verdicts from `VERDICT_TEXT`; no `dangerouslySetInnerHTML` (R19, W7, R40).
- Privacy: `@example.com` or `@example.org` and made-up names only. The plan's fictional persona `Tanvi.Rathod@Outlook.com`, and its case and spacing variants used as test inputs, appear only in the fingerprint, describe and fake-engine test tables of CONTRACTS or of a card (for example FE1 to FE5 in B-T01a), and in your video browser profile (Before Dec 17, item 27). The playground's disposable address `someone@mailinator.com` (and its domain `mailinator.com`) appears only where CONTRACTS 0 allows it: in the test rows, fixtures and mock routes of a card that names it (B-T02M row DC5), in the bug 6 `tryIt` text of B-T21c, and in the live checks a card gives. The GitHub issue link never carries a stand-in (W6).
- Zero rupees: plan §13.6, word for word in START-HERE 12. Bill above ₹0: stop and phone Sachin.
- AWS: profile `btm` only, region `ap-southeast-2`, no default profile, and no `AWS_*` variables in your shell, your code or your scripts (R36). **One written exception: AGENTS R36's carve-out, the same sentence as CONTRACTS 4.8, with the values CONTRACTS 7.4 lists under "Set in-process by tools".** The carve-out names three files: your `tools/cli/src/replay.ts` and `tools/cli/src/browser/run.ts`, and Sachin's `services/analyze/src/local.ts`. The replay process sets five dummy values (`AWS_ENDPOINT_URL_DYNAMODB` = `http://127.0.0.1:9`, `AWS_REGION` = `ap-southeast-2`, `AWS_ACCESS_KEY_ID` = `replay`, `AWS_SECRET_ACCESS_KEY` = `replay`, plus `BTM_REPLAY_ALLOWED` = `true`) inside its own process only: in `tools/cli/src/replay.ts` (B-T14 rule 3), in `tools/cli/src/browser/run.ts` (B-T22b rule 3.4). The B-T14 tests only save these five values before each test and restore them after; the B-T22b tests save `BTM_REPLAY_ALLOWED`, set it to `'true'` and restore it, and set no `AWS_*` value (CONTRACTS 7.4). They point DynamoDB at a port where nothing listens and are never real credentials. Nowhere else in your files. You deploy only `btm-b` with `npm run deploy`, plus the web build on `btm-live` in B-C06 (plan §8 Friday). Never `sam deploy`, `sam delete` or console changes (R32).
- Your AI's commands (AGENTS R28). It may run only:
  - read-only git: `git status`, `git diff`, `git log`, `git show`, `git grep`, `git ls-files`, `git submodule status`;
  - `npm run <script>` and `npm test`, for scripts already in `package.json` that its card lists for tests and checks (`npm test -w <workspace>`, `npm run typecheck`, `npm run lint`, `npm run check`, `npm run build -w @btm/web`);
  - read-only text search: `Select-String` (PowerShell).

  It never runs `git add`, `git commit`, `git push`, `git pull`, `git fetch`, `git switch`, `git checkout`, `git merge`, `git rebase`, `git reset`, `git tag`, `git config`, `git -c`; any other `git submodule` subcommand (`update`, `add`, `sync`, `foreach`, `deinit`); any `git -C darwaza ...`; any command run inside `darwaza/`; `gh` (any subcommand); `curl`, `wget`, `Invoke-WebRequest`, `npm publish`, `npx`, `aws`, `sam`; `npm install`, `npm ci`, `npm run deploy|deploy-web|pin|seed|canary|kill-switch|btm|dev|mock|preview|local`; or any other network, account or AWS command (R9, R28, R31, R39). It prints the command; you run it in PowerShell. Scripts that keep running (`npm run dev`, `npm run mock`, `npm run preview`, `npm run local -w @darwaza/api` (Darwaza's local API), any watch or serve) are always yours: you run them in a second terminal; the AI never runs them.
- Git: branch `b/<ID>-<slug>` from an up-to-date `origin/main` (`git fetch origin`, then `git switch -c <branch> origin/main`; AGENTS R23). Never amend, rebase or force-push (R24). Bring in `main` with `git fetch origin` then `git merge --no-edit origin/main`. From Thu 09:30 you run `npm ci` right after creating a branch and after every `git merge --no-edit origin/main` (about a minute; it is the only way new dependencies reach your branch). `npm ci` needs the `darwaza/` submodule checked out (the root workspaces include `darwaza/apps/darwaza-api` and `darwaza/apps/darwaza-web`). If `npm ci` fails with a missing path under `darwaza/`, or `git submodule status` prints a line that starts with `-`, you (not the AI) run `git submodule update --init`, then `npm ci` again. A line that starts with `+` means `darwaza/` is at another commit: stop and tell Yuvraj. Never run `git submodule update --remote`.
- Stacked branches (AGENTS R23), and only these: the next lettered part of a split card, or a card whose Before you start says **Stack on `<branch>`** (one of your own earlier branches, usually your previous card's), may branch from that branch while its PR is still open (`git switch -c <later branch> <earlier branch>`). Its PR still targets `main`; open it only after the earlier PR merges and you have merged `origin/main` in. When an earlier card in a stack merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on each open later branch, then push. Never rebase. Every other branch starts from an up-to-date `origin/main`.
- Commit checkpoints (AGENTS R27). Each step that ends in **COMMIT n. AI stops here: summary + commit message; you commit and push; reply committed.** is followed by a `CHECKPOINT n of <ID>` block. The AI posts that block filled in and stops. You run its `Please run` lines yourself: the exact `git add <paths>` (never `.` or `-A`), `git status` (it must list only those paths under "Changes to be committed"), `git commit -m "<message>"`, and `git push` (the first push of a branch is `git push -u origin <branch>`). Then you reply "committed". If something merges while the AI waits at a checkpoint, you merge it in first and reply in one message, for example `committed. Y-T01a merged`.
- Commit pattern: checkpoint 1 is `test(<scope>): <ID> <what>` with the card's tests **plus stub exports with the exact signatures whose bodies throw `new Error('not implemented')`**, so typecheck passes and the tests fail for the right reason. A stub keeps the CONTRACTS parameter names and declares nothing else: it imports only the types its signature uses, and each value import, constant or variable arrives with the rule that first reads it (`noUnusedLocals`, CONTRACTS 2.3). Unused parameters pass lint (CONTRACTS 2.4). Exception (REVIEW-CHECKLIST 6): the first commit's type matches the card's own COMMIT 1 message. B-T08, B-T11a, B-T11b, B-T15, B-T21c, B-T22b, B-T23 and B-C14 start with the `chore`, `docs` or `feat` commit their card states (B-T08 starts with its `feat` ticket page v0). Then one `feat(<scope>): <ID> <slice>` per green slice (1 or 2 rules, at most about 100 changed lines), `chore(<scope>): <ID> lint and types` or `fix(...)`, and docs and config in their own commits. 3 to 6 commits per task.
- From Thu 09:30 the AI runs `npm run typecheck`, `npm run lint` and the card's tests at every checkpoint, and puts each result on the Checked line (AGENTS 6). Only COMMIT 1 may fail typecheck or lint (AGENTS R25). A card's own test checkpoint, and rows of a later slice, may still fail until their slice lands, exactly as the card's Checked line says (AGENTS 6); that is not a conflict.
- One task, one PR, title `<ID> <card title>` exactly as in the card heading (R29, START-HERE 11). Open it at least 20 minutes before the card's due time, which is a merge time (CONTRACTS 10.1 rule 4); each card says when. Only Yuvraj can merge into `main` (ruleset `main`): after the approval and green `check` and `guard`, ask Yuvraj in the team chat to merge it. He merges with "Create a merge commit". You never run `gh pr merge`.
- Friday: Sachin approves your PRs and you approve his, with REVIEW-CHECKLIST §9 (10 minutes each). You review by reading the diff on GitHub and by relying on CI; you never check out, install or run his branch anywhere, and he never runs yours (REPO-SETUP 6.6/6.9 and REVIEW-CHECKLIST 2; B-C05). Yuvraj is at his day job on Friday: approved PRs wait for him, and he merges them in the evening or on a break. Meanwhile you keep working by stacking your next card on your own unmerged branch (AGENTS R23 stacking rules, "Stacked branches" above). A PR that touches a protected path waits until Saturday. Yuvraj is the only owner and the only person who can merge: if a required check is broken or the ruleset blocks every merge, Sachin phones Yuvraj, who fixes it at a break from a browser (laptop, or a phone browser in desktop mode; never the GitHub mobile app, which may not show ruleset screens, UNVERIFIED; REPO-SETUP 8.1 step 5); until then you keep committing and pushing on your branches, and merges wait.
- Windows: PowerShell commands in this plan; paths built with `node:path` or `new URL(..., import.meta.url)` plus `fileURLToPath`, never by joining strings with `/` or `\`; LF line endings (`.gitattributes` `* text=auto eol=lf`, `core.autocrlf input`); long paths on (W10, START-HERE 4).
- CONTRACTS.md wins over this plan. Items marked **Internal choice (Samarth's; not in CONTRACTS)** are your own choices: names, markers and texts that live only inside your own files and never enter `types.ts` or `constants.ts`. They are not missing contract items, so the AI does not stop to ask about them (AGENTS R46). Each card explains the label the first time it uses it, because cards are pasted without this section. Post each one in the team chat when the task starts.
- STRETCH tasks start only after gate S1. Sat 22:00 is feature freeze: only bug fixes after it. Sleep at least 6 hours a night.

## Review focus

The five failure modes most likely to hurt a real user, and where they are pinned:

1. **A typed value leaves the page**: a raw value in an input step, a label read from page text, a value in a URL or in the GitHub issue. Pinned by IK11 to IK14 and TG8 (B-T03a), FW tests (B-T03b), U2 and UX3 (B-T12), and the REVIEW-CHECKLIST §9 searches on every PR.
2. **The browser and Node fingerprint a value differently**, or differently from the fixture, so the ticket's "same capitals" claim is false. Pinned by F1 to F24, FE1 to FE46, ME1 to ME12 (B-T01a), DE1 to DE46 (B-T01b) and IK11 (B-T03a).
3. **Something is sent before the user clicks**, or a second episode goes out within a minute. Pinned by TS1 to TS8, TR1 to TR6 and BR5 to BR8 (B-T04), and the manual "no request in the Network tab before Send" check (B-T07, B-T10).
4. **The ticket page retypes or invents text**: a number, a verdict, the grouped identity row or Bedrock's wording that is not in the `CauseReport`. Pinned by CV1 to CV14 (B-T09a, B-T09b) and BC1 to BC4 (B-T16).
5. **BtmApiFn shows a ticket it must hide, deletes a pinned trace, or throws**. Pinned by TK1 to TK16 (B-T06a), EP1 to EP13, RT1 to RT13 and SQ1 to SQ6 (B-T06b), PG1 to PG3 (B-T21c).

## Timeline

| Day | Time (IST) | Task IDs | Gate |
|---|---|---|---|
| Thu Dec 17 | 08:00–08:50 | B-C01 (kickoff, clone, REPO-SETUP section 5 tests) | "rules on" (done at BOOT) |
| | 08:50–10:10 | B-T01a `fingerprint` (tests first; run them from 09:30, when Y-T01a merges) | |
| | 10:10–10:45 | B-T01b `describe` and `stepText` (B-T01a merged by 11:00; B-T01b PR open by 10:45, merged by 12:00) | |
| | 10:45–11:30 | B-C02 (T1: deploy `btm-b`) | **T1 11:00** |
| | 11:30–12:00 | B-T02 (PR open by about 12:05, merged by 12:45) | |
| | 12:00–13:30 | B-T03a (Stack on B-T02 while its PR is open) | |
| | 13:30–14:15 | Lunch | |
| | 14:15–15:00 | B-T02M (mock; start it when B-T03a's PR opens, about 13:10, and finish after lunch; PR open by 14:40, merged by 15:00, CONTRACTS 10.3) | |
| | 15:00–15:30 | B-T03b (Stack on B-T02M while its PR is open) | |
| | 15:30–16:30 | B-T04 (Stack on B-T03b) | |
| | 16:30–18:00 | B-T05 (Stack on B-T04) | |
| | 18:00–18:30 | B-T06a (start it when B-T05's PR opens, about 17:40, from `origin/main`; PR open by 18:10, merged by 18:30) | |
| | 18:30–19:15 | B-T06b (Stack on B-T06a; start it when B-T06a's PR opens, about 18:10, with `fake-dynamo.ts`) | |
| | 19:15–19:45 | Dinner | |
| | 19:45–21:00 | B-T06b live check with Yuvraj (19:45–20:00), then B-T07 (consent preview with Send; ticket page v0 is B-T08's first checkpoint) | |
| | 21:00–22:30 | B-T08 (ticket page v0 first, then the real data; the copy button is its last checkpoint, cut first if late) | |
| | 22:30–23:00 | B-C03 (handoff call) | **T2 22:30** |
| Fri Dec 18 | 09:00–09:15 | B-C04 (standup, read `HANDOFF-FRI.md`); B-C05 (reviews) all day | |
| | 09:15–10:30 | B-T09a | |
| | 10:30–11:30 | B-T09b | |
| | 11:30–13:00 | B-T10 | **F1 13:00** |
| | 13:00–14:00 | Lunch | |
| | 14:00–15:00 | B-T11a | |
| | 15:00–16:00 | B-T11b | |
| | 16:00–17:15 | B-T13 | |
| | 17:15–18:00 | B-T14 part 1 | |
| | 18:00–19:00 | Dinner | |
| | 19:00–19:45 | B-T14 part 2 | |
| | 19:45–20:30 | B-T12 (`permalink` from A-T12 lands 18:00) | |
| | 20:30–21:30 | B-C06 (web build on `btm-live` once Sachin posts `Deployed btm-live`, F2 runs) | |
| | 21:30–22:30 | B-T15 | **F2 22:30** |
| Sat Dec 19 | 08:30–09:00 | B-C07 (standup; Yuvraj's audit of Friday's PRs) | |
| | 09:00–10:00 | B-T16 | |
| | 10:00–10:30 | B-C08 (judge path on a phone) | |
| | 10:30–11:00 | MVP gap fixes (`b/<ID>-fix-<slug>` branches) | **S1 11:00** (B-C09) |
| | 11:00–11:45 | B-T17 (STRETCH) | |
| | 11:45–12:45 | B-T18 (STRETCH) | |
| | 12:45–13:30 | B-T19 (STRETCH) | |
| | 13:30–14:15 | Lunch | |
| | 14:15–15:30 | B-T20 (STRETCH) | |
| | 15:30–16:15 | B-T21a (STRETCH; route, `listPins`, handler line and PL rows; the pin script is B-T21c) | |
| | 16:15–17:00 | B-T21b (STRETCH) | |
| | 17:00–18:00 | B-T22a (STRETCH) | **S2 18:00** (B-C10) |
| | 18:00–19:00 | Dinner. If B-T22b is kept at S2 (Yuvraj's OK there): its Playwright install and COMMIT 1 run 18:20–19:00 | |
| | 19:00–20:30 | Storyboard call with Sachin and Yuvraj (19:00–19:20, B-T22b's first step), then B-T22b from COMMIT 2 (STRETCH; only if B-T22a was green at S2). If B-T22b is cut: B-T21c (STRETCH, the pin script) 19:20–20:00, in B-T22b's slot | |
| | 20:30–22:00 | B-T23 (20:00–22:00 after B-T21c if B-T22b is cut; join the 19:00 storyboard call first). If B-T22b is kept: B-T21c 20:30–21:10 first, then B-T23 21:10–22:00 | **Freeze 22:00** |
| | 22:30–23:00 | B-C11 (pin the playground on `btm-live`) | |
| Sun Dec 20 | 00:30–00:50 | B-C11 backup role for the #3 night capture (only if Sachin asks) | |
| | 08:15–08:30 | B-C11 (pin #3 if captured) | |
| | 08:30–11:30 | B-C12 (takes and voice lines) | |
| | 11:30–16:00 | B-C13 (edit the video with Yuvraj; 15:00 short-cut trigger) | **Video 16:00** |
| | 16:00–17:00 | B-C14 (final README screenshots) | |
| | 17:00–19:30 | B-C15 (fix README issues) | Submit 19:30–21:00 (Yuvraj) |

B-T05 (16:30–18:00), B-T19 (12:45–13:30), B-T20 (14:15–15:30) and the Home-from-`/me` part of B-T21b (16:15–17:00) were written to build Darwaza screens. Darwaza ships those screens, so each of these cards does only the BTM work its card now states; the time it frees is buffer, and no other row moves. (The times in this table are only a guide to order and size; see the schedule rule at the top.)

## Before Dec 17

Setup and learning only (plan §9). No repo, no project code, no project files. Drills happen in THROWAWAY folders outside any repo, deleted by Dec 16.

- [ ] **Item 2 (by Dec 8):** register for Winter Hacks; verify student status on AWS Builder Center with the **same email** as the registration. Allow 24–48 h if SheerID asks for documents.
- [ ] **Item 3 (Dec 9):** Builder Center profile (photo, about section).
- [ ] **Item 4 (Dec 9):** join the team with the code Yuvraj shares.
- [ ] **Item 11 (Dec 11):** accept Yuvraj's AWS invite; set up profile `btm` with `aws login` or `aws configure sso` (or the IAM user key Yuvraj gives you, kept only in `%USERPROFILE%\.aws\credentials`).
- [ ] **Item 12 (Dec 11):** account guard: profile `btm` only, region `ap-southeast-2`, no `[default]` profile; `Get-ChildItem Env:AWS_*` prints nothing.
- [ ] **Item 19 (Dec 13):** practice deploy on Windows in a scratch folder outside any repo: 2-package npm-workspaces hello world, HTTP API, a Lambda, a DynamoDB table, a LogGroup with a DataProtectionPolicy; `sam build --build-in-source`, `sam deploy --stack-name hello-samarth`, `curl.exe` it, read the logs, `sam delete`, clean up the SAM bucket. Note anything Windows-specific for the T1 deploy.
- [ ] **Item 20 (Dec 13, with Sachin):** S3 + CloudFront hello world: private bucket with OAC, plus an `/api/*` behaviour to that HTTP API with `CachingDisabled` and `AllViewerExceptHostHeader`. Confirm the page and `/api/*` work on one `*.cloudfront.net` origin. If CloudFront is blocked on the plan, test the Amplify Basic-plan fallback instead (plan §12). Confirm an SNS email subscription works. Delete everything.
- [ ] **Item 22 (Dec 9):** install Node 24 (24.12.0 or later 24.x), Git for Windows, VS Code with Copilot Chat, Antigravity, AWS CLI v2 2.32+, SAM CLI 1.174.x (`AWS_SAM_CLI_64_PY3.msi`). Check `node -v`, `aws --version`, `sam --version` (START-HERE 4).
- [ ] **Item 24 (Dec 11):** `winver` shows Windows 11 (Playwright needs it; which Windows 11 build Antigravity's sandbox needs is UNVERIFIED, START-HERE 6.3; step 5 of the START-HERE 6.5 dry run checks the result on your machine). In PowerShell as administrator: `New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force`; then `git config --global core.autocrlf input` and `git config --global core.longpaths true`. Write your own PowerShell notes for deploying (they become your input to Yuvraj's `DEPLOY.md`).
- [ ] **Item 25 (Dec 13):** in a scratch folder: `npm init playwright@latest`, `npx playwright test --headed`, `npx playwright codegen https://playwright.dev`. Note how codegen writes `getByRole`, `getByLabel` and `getByTestId`. Then the **dot-folder check for B-T22b** (UNVERIFIED in this plan: when no config file sets `testDir`, Playwright may skip test files that `.gitignore` lists, and `.btm/` is git-ignored in the repo): in the same scratch folder, delete `playwright.config.ts`; create a `.gitignore` holding the one line `.btm/`; copy `tests\example.spec.ts` to `.btm\x.spec.ts`; run (a) `npx playwright test .btm/x.spec.ts --list` and (b) `npx playwright test --config .btm x --list`. Write down which of them lists the test. B-T22b rule 3.6 uses form (b); if only (a) lists it, tell Yuvraj before Dec 17 so the card is changed; if neither does, tell him too. Delete the folder.
- [ ] **Item 26 (Dec 9):** GitHub 2FA on, no payment method; REPO-SETUP 2.1; accept Yuvraj's invitation to the private repo `Yuvii2109/bug-time-machine` (collaborator, Write access; there is no org and no team); `git config --global user.email` = your GitHub account's noreply email.
- [ ] **Item 27 (Dec 14):** OBS plus Clipchamp or DaVinci Resolve (free). Record 30 s, export 1080p, upload to YouTube as unlisted, check it plays signed out, delete it. Create a **fresh browser profile** with only the fictional saved address `Tanvi.Rathod@Outlook.com` for autofill.
- [ ] **Item 28 (Dec 14):** draw.io (diagrams.net) with the AWS Architecture Icons library loaded.
- [ ] **Item 29 (Dec 14):** list your AI tools for the README: Gemini 4 Hydrogen (very high reasoning) in Google Antigravity and GPT Luna 6.x in GitHub Copilot, on Pro plans we already own. Buy nothing. Yuvraj writes the README's AI tools table on Sunday (JOB-README); you check your row then.
- [ ] **Item 32 (Dec 15):** drills in a THROWAWAY folder: a 20-line fetch wrapper that adds a header; `Intl.Segmenter` and `\p{Script=Devanagari}` in `node -e`; Playwright `waitForResponse` created before the click; CloudFront cache behaviours (read the docs page on managed cache and origin request policies).
- [ ] **Item 34 (Dec 15):** on paper: Darwaza, consent-preview and ticket wireframes, using the structure and copy of B-T05, B-T07, B-T09a and B-T09b below.
- [ ] **Item 36 and START-HERE 6.5 (Dec 16):** 30-minute dry run: show `node -v`, `sam --version`, `aws sts get-caller-identity --profile btm` (never paste the account id); read plan §8; check that Copilot and Antigravity load the repo rules (START-HERE 6.5); REPO-SETUP 2.4 checks.

## Tasks

The tasks are in the order you do them. Coded tasks follow START-HERE 8: branch from `origin/main` (`git fetch origin`, `git switch -c <branch> origin/main`, then `npm ci`), or stack when the card says **Stack on**; fresh AI chat; paste the whole card; stop at each checkpoint; commit and push yourself; open the PR with `gh pr create --base main --web` at least 20 minutes before the card is due; request the reviewer of the day by hand (`gh pr edit <N> --add-reviewer <login>`; Thursday Yuvraj or Sachin, but only Sachin from 10:00 to 11:00, when Yuvraj reviews no PR; Friday Sachin; Saturday Yuvraj or Sachin). Tasks named B-C are checklists with no PR.

**Running things on your machine (PowerShell), used by many cards:**
- You run Darwaza's local API, the mock and the dev server yourself, each in its own terminal; they never exit, so the AI never runs `npm run local -w @darwaza/api`, `npm run mock`, `npm run dev` or `npm run preview`.
- **Mock API** (CONTRACTS 9.2): terminal 0 `npm run local -w @darwaza/api` (Darwaza's real API on `http://127.0.0.1:8780`; its in-memory table starts with the two seeded residents and no accounts; restart it for a fresh table); terminal 1 `npm run mock` (answers `/api/btm/*` itself and forwards every `/api/app/*` request to 8780, adding the `x-btm-*` headers); terminal 2 `$env:BTM_API_URL = "http://127.0.0.1:8787"` then `npm run dev`; open `http://localhost:5173/`. Sign up before you sign in. A sign-in to an email that was never signed up answers 404 `NO_SUCH_ID` with `x-btm-ref` (it opens the consent preview); `quota@example.com` gets `x-btm-status: quota` and `notstored@example.com` gets `x-btm-status: not-stored`. A value set in the shell wins over `.env.local` (CONTRACTS 10.2, "B-T22b and Vite"), so you never need to edit `.env.local` to switch.
- **A real stack:** in terminal 2, `$env:BTM_API_URL = "<ApiUrl of that stack>"`, then `npm run dev`. Read an `ApiUrl` yourself, never from chat: `aws cloudformation describe-stacks --profile btm --stack-name <stack> --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text`. A new terminal starts without `$env:BTM_API_URL`; then Vite uses the `BTM_API_URL` line of `.env.local` (your `btm-b`), else the mock.
- **What the page sends:** Edge or Chrome DevTools → Network tab, "Preserve log" on.
- **Hand checks in the browser** use only the special emails of CONTRACTS 9.2 or other `@example.com` addresses. Never your own email.

### B-C01: kickoff, clone and rules tests (Thu 08:00–08:50 · ~50 min · no PR)

**Why:** you must be able to push and open PRs from Windows, and the team must see that the repo rules refuse what they should before any real PR (REPO-SETUP 5).

**Steps:**
- [ ] Join the kickoff call. BOOT is done: the repo `https://github.com/Yuvii2109/bug-time-machine` exists, its rules are on (ruleset `main`, id `29792266`), and `main` holds Yuvraj's commits `4481850`, `6e1a9b7`, `c1d23fe` and `41ab1d3` (the last one mounts Darwaza at `darwaza/`). Clone into a short path (long paths, START-HERE 4), one line at a time: `git config --global core.longpaths true`, `New-Item -ItemType Directory -Force C:\code`, `cd C:\code`, `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git`, `cd bug-time-machine`, `git config submodule.recurse true`.
- [ ] `git pull`, then `git submodule update --init`, then `git submodule status`. It must print one line that starts with a space, then `619c1d80cf2df67ee763d3699155ec40bcad1699 darwaza` (any text in brackets after `darwaza` does not matter). A leading `-`: run `git submodule update --init` again. A leading `+`: stop and tell Yuvraj. No line at all: run `git pull` again; still none: tell Yuvraj. Never edit, commit or run npm inside `darwaza/`.
- [ ] Check your settings: `git config core.autocrlf` prints `input`; `git config core.longpaths` prints `true`; `git config user.email` prints your GitHub noreply address.
- [ ] The REPO-SETUP 5 commands already contain the real names (`Yuvii2109/bug-time-machine`, ruleset id `29792266`), so you set no variables. Run them one line at a time (PowerShell has no `&&` before version 7: run the parts separately). Where a command block shows Sachin's branch name `a/test-...`, use your own `b/test-...` name instead.
- [ ] Your rows of REPO-SETUP 5, each with its expected result: **V2** (prints `never`), **V4** from Windows (direct push refused with GH013), **V8** on `b/test-pr-flow` (PR opens; `check` and `guard` pass; note `<N>`), **V12** (approve Sachin's PR when he asks; approve again after his push), **V13** (approve Sachin's guard PR when he asks), **V14** (403 or 404, then `active`), **V17** on your own PR (your login on every line), **V20** from PowerShell on `b/test-workflow-scope` (the push that adds `.github/workflows/scope-test.yml` is refused with a `! [remote rejected]` line ending in `` (refusing to allow an OAuth App to create or update workflow `.github/workflows/scope-test.yml` without `workflow` scope) ``; if it goes through, follow REPO-SETUP V20's last paragraph). Run V20 right after V13 (REPO-SETUP 5 "Timing"). Skip **V7** and **V24**: there is no branches or tags ruleset (only ruleset `main`), so a force-push to a `b/` branch and a tag push are not refused. Never force-push or push a tag anyway (R24).
- [ ] Close your test PR: `gh pr close <N> --delete-branch` (it also deletes your local branch and switches you to `main`).

**Done when:** `git submodule status` printed the `619c1d80cf2df67ee763d3699155ec40bcad1699 darwaza` line of step 2; every expected refusal happened; `gh pr list --state open --author "@me"` prints nothing; after `git fetch --prune origin`, `git branch -r` lists no `origin/b/test-*` branch.

**If stuck:** `git clone` or `gh` says the repository is not found: accept Yuvraj's invitation at `https://github.com/Yuvii2109/bug-time-machine/invitations`, then retry. A refusal test that **succeeds**: stop and tell Yuvraj at once; nobody opens a real PR until the rules are fixed. `gh` asks to log in: `gh auth login`, GitHub.com, HTTPS, browser.

### B-T01a: fingerprint (Thu 08:50–10:10 · ~80 min · PR title "B-T01a fingerprint")

**Why:** every fingerprint in the product comes from this file: the browser SDK, the capture wrapper (Y-T04b) and the fake-value engine (A-T03b) all call it, and the ticket, consent preview and GitHub issue show its text through `describe` (B-T01b). If the browser and Node disagree, the "same capitals" claim on the ticket is false. Sachin and Yuvraj need it merged by 11:00. (Plan §8's one block for this work runs over 90 minutes, so it is split into B-T01a and B-T01b; each has its own branch, PR, tests and checkpoints.)

**Before you start:**
- Branch from an up-to-date `main` (after BOOT it ends at commit `41ab1d3`; CONTRACTS 10.1 rule 5): `git fetch origin`, then `git switch -c b/B-T01a-fingerprint origin/main`. If Y-T01a is not merged yet, `main` has no package files, so there is no `npm ci` until it merges. If Y-T01a is already merged when you create the branch: run `npm ci` right after `git switch -c`, and start your first message to the AI with `Y-T01a merged` (add `Y-T01b merged` if Y-T01b is merged too).
- Y-T01a (root `package.json` with workspaces, the `@btm/shared` workspace with its `typecheck` and `test` scripts, `types.ts`, `constants.ts`, the two-line `index.ts`, CI) merges by **09:30**. Until then nothing in `packages/shared` runs, and the AI runs no npm command until you write "Y-T01a merged" in its chat. Write checkpoint 1 now; Yuvraj may ask you to approve Y-T01a in the meantime (see the approval bullet below).
- You, not the AI, in PowerShell, right after a checkpoint commit (`git status` clean). When Y-T01a is merged (09:30): `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `npm run typecheck` (exit 0), `npm test -w @btm/shared` (only the fingerprint tests fail), `git push`; then write "Y-T01a merged" in the AI chat (if the AI is waiting at a checkpoint, in one message: `committed. Y-T01a merged`). If the AI has uncommitted edits in `fingerprint.ts` at 09:30, merge anyway: Y-T01a does not touch that file, so `git merge` works with the edits in place. Then run only `npm ci` and `git push`; the AI runs the typecheck and the tests. When Y-T01b is merged (10:00): the same, `npm ci` included (you run it after every merge from 09:30); then write "Y-T01b merged" in the AI chat. You need not run `npm run check` before the index step: its test step fails while the stubs throw, which is expected. Y-T01b brings the fixture samples and five more `index.ts` lines: F23 and F24 fail with a file-not-found error until then, which is expected.
- If Yuvraj asks you to approve Y-T01a (about 09:25) or Y-T01b (about 09:55), approve in the browser right after your current checkpoint. You are the first approver; Sachin approves only if you do not answer within 2 minutes. This is the quick check of the "skeleton PRs" note in REVIEW-CHECKLIST 9, not the full section 9: approve when `check` and `guard` are green and, for Y-T01a only, the PR description lists the two install-script packages (esbuild, fsevents) and the versions; for Y-T01b, green `check` and `guard` are enough. `"preview"` in `apps/web/package.json` is expected.
- From 10:00 to 11:00 Yuvraj reviews no PR. Sachin may ask you to approve A-T01a (about 10:05): do the REVIEW-CHECKLIST 9 check right after your current checkpoint.
- Fallback: if Y-T01a is not merged at 09:45, post "B-T01a waiting on Y-T01a" in the team chat (A-T03b and Y-T04b wait for you) and keep the AI drafting rules 1 to 7: it writes "waiting for Y-T01a merged" and posts no checkpoint until you write "Y-T01a merged". Still not merged at 10:15: ask Yuvraj for a time in the team chat and tell Sachin that B-T01a will merge after 11:00.

**Files (touch only these):**
- `packages/shared/src/fingerprint.ts` (new)
- `packages/shared/test/fingerprint.test.ts` (new)
- `packages/shared/src/index.ts` (append exactly one line, CONTRACTS 1.4: `export * from './fingerprint.ts';`)

**Interfaces:**
- Consumes: CONTRACTS 3.2 `FieldKind`, `CasePattern`, `Grouping`, `Fingerprint`; 3.12 `GROUPING_RES`, `SCRIPT_NAMES`, `NBSP_CHARS`, `ZERO_WIDTH_CHARS`. Import them relatively inside the package, and each one only in the checkpoint that first uses it (`noUnusedLocals` is on, CONTRACTS 2.3). The stub has a type-only import of `Fingerprint` and `FieldKind` from `./types.ts`. Add `NBSP_CHARS` and `ZERO_WIDTH_CHARS` from `./constants.ts` with rule 2, `SCRIPT_NAMES` with rule 5 and `GROUPING_RES` with rule 8. The two character lists are readonly tuples: test membership with a `Set<string>` built once at module load (TypeScript rejects `.includes` with a plain `string`).
- Produces (CONTRACTS 4.1, exact):

  ```ts
  // packages/shared/src/fingerprint.ts
  export function fingerprint(value: string, kind: FieldKind): Fingerprint;
  export function fingerprintsMatch(a: Fingerprint, b: Fingerprint): boolean;
  ```
  Nothing else is exported. Consumers: B-T01b, A-T03b (FK5), A-T04a (as-reported label), Y-T04b slice 4, B-T03a.

**Behaviour:** (the full grammar is CONTRACTS 3.2 and 3.2.1; these rules say how to build it)
1. **Counts.** `codePoints` = `[...value].length`; `utf16` = `value.length`; `utf8Bytes` = `new TextEncoder().encode(value).length`; `graphemes` = the number of segments of one module-level `new Intl.Segmenter('en', { granularity: 'grapheme' })`; `letters` = code points matching `/\p{L}/u`; `capitals` = `/[\p{Lu}\p{Lt}]/u`; `digits` = `/\p{Nd}/u`. Example: `'Jose\u0301'` → codePoints 5, graphemes 4, utf8Bytes 6 (F17).
2. **Spaces.** A space is a code point matching `/\s/u` that is not U+FEFF (JavaScript's `\s` includes U+FEFF; we count it as zero-width instead). `leadingSpaces` counts spaces from the start; `trailingSpaces` from the end, and is 0 when the whole value is spaces; `innerSpaces` = all spaces − leading − trailing. `nbsp` counts the code points in `NBSP_CHARS`; `zeroWidth` counts those in `ZERO_WIDTH_CHARS`. Examples: `'  '` → 2 / 0 / 0 (F21); `'\u00A0tanvi@example.com'` → 1 / 0 / 0, nbsp 1 (FE16); `'\uFEFFtanvi@example.com'` → 0 / 0 / 0, zeroWidth 1 (FE17).
3. **Shape** (3.2.1). Map each code point, first match wins: `\p{Lu}` or `\p{Lt}` → `X`; `\p{Ll}` → `x`; other `\p{L}` → `a`; `\p{M}` → `m`; `\p{Nd}` → `9`; a space (rule 2) → `_`; `\p{Cf}` → `z`; anything else is copied as is, except `_` → `\_`, `+` → `\+`, `\` → `\\`. Then a run of 2 or more identical **class symbols** becomes the symbol plus `+`. Literals are never collapsed. Examples: `'Tanvi.Rathod@Outlook.com'` → `Xx+.Xx+@Xx+.x+`; `'राहुल'` → `amama`; the family emoji with two U+200D joiners → `👨z👩z👧` (FE33).
4. **casePattern**, checks in this order: no `\p{Lu}`, `\p{Lt}` or `\p{Ll}` code point → `'none'`; `capitals === 0` → `'lower'`; no `\p{Ll}` and `capitals >= 2` → `'UPPER'`; every capital at a word start → `'Title'`; else `'mixed'`. Word start = index 0, or the previous code point is neither `\p{L}` nor `\p{M}`. Examples: `'r2D2'` → Title (FE11, `D` follows a digit); `'AB@example.com'` → mixed (FE7); `'McDonald'` → mixed (FE10).
5. **scripts.** For each `\p{L}` code point, the first `SCRIPT_NAMES` entry whose `\p{Script=<name>}` matches (build each regex once with `new RegExp('\\p{Script=' + name + '}', 'u')` at module load), else `'Other'`. Unique names in order of first appearance. `mixedScript` = `scripts.length > 1`. Example: `'p\u0430ypal@example.com'` → `["Latin","Cyrillic"]` (F8).
6. **normalization:** `maxCodePoint <= 0x7F` → `'ascii'`; `value === value.normalize('NFC')` → `'NFC'`; `value === value.normalize('NFD')` → `'NFD'`; else `'neither'`. **maxCodePoint**: the highest code point, 0 for `''`. **codePointClass**: `<= 0x7F` ascii, `<= 0xFF` latin1, else above-latin1. Example: `'Jose\u0301 Ram\u00EDrez'` → `'neither'` (FE21).
7. **commas, dots:** the counts of `,` and `.`.
8. **number-like only**, three more keys after `dots`: `grouping` (take `value.trim()`, remove `/^₹\s*/`, test `GROUPING_RES` in the order indian, western, spaces; otherwise `'irregular'` if it contains `,`, else `'none'`); `numberResult` = `String(Number(value))`; `parseFloatResult` = `String(parseFloat(value))`, both on the untrimmed value. For `email` and `text` these three keys are absent (not `undefined`: not present at all).
9. **Key order** is exactly the order of the 3.2 interface: `v, kind, graphemes, codePoints, utf16, utf8Bytes, letters, capitals, digits, casePattern, shape, leadingSpaces, trailingSpaces, innerSpaces, nbsp, zeroWidth, scripts, mixedScript, normalization, maxCodePoint, codePointClass, commas, dots`, then the three number-like keys. Build one object literal in that order (F24 compares `JSON.stringify`).
10. **fingerprintsMatch:** true when, for every key present in `a` or `b` except `maxCodePoint` and `graphemes`, both have the key and the values are equal; `scripts` compares element by element. A key present in one and absent in the other → false.

**Tests:**
- `packages/shared/test/fingerprint.test.ts`: rows **F1 to F22** (every column), **F23, F24** and **M1 to M5** of CONTRACTS 4.1, copied exactly, plus FE1 to FE46 and ME1 to ME12 below. F23 reads `fixtures/capsules/hero.sample.json` as UTF-8 text with `node:fs`, from a path built from the test file's own URL (`../../../fixtures/capsules/hero.sample.json`, turned into a file path with `fileURLToPath`; tests may use `node:*`; AGENTS R4 limits test libraries, not Node modules). Give the parsed file a type assertion to an object whose `fingerprints` field maps strings to `Fingerprint`, so the typescript-eslint no-unsafe rules pass. Read the file inside the F23 test and again inside the F24 test, or in one helper function that only those two tests call. Never read it at module top level: until Y-T01b lands the file is missing, and a top-level read fails every row in the file, not just F23 and F24. M5 is a fast-check property over `fc.string` with the option `unit: 'binary'`. FE1 to FE5 are case variants of the plan's fictional persona on purpose (CONTRACTS 0); copy them exactly.
- `fingerprint.test.ts` imports `fingerprint` and `fingerprintsMatch` from `../src/fingerprint.ts` and types from `../src/types.ts`, never from `@btm/shared`.
- One `test()` per row, named by the row id (`'F1'`, `'FE12'`). Each F and FE row asserts every column with `assert.equal` or `assert.deepEqual`. Write each value exactly as the JS literal shown, escapes included. Only the `value` column and the call columns are JS literals. The `shape` column is plain text: each `\` in it is one backslash character, so double it in the test source. F2's shape is the JS literal `'x+\\_x+\\+x+@x+.x+'`, and F22's is `'\\+9+_9+_9+'`. F9's shape is the empty string `''`. Test callbacks are plain synchronous functions; F23 uses `readFileSync`.
- Every FE and ME value below was computed with Node 24.22 from the rules above. If one disagrees with your code, the code is wrong; if you are sure the row is wrong, stop and ask (R4).

FE rows (columns as F1 to F22; `mixedScript` is `true` only for FE24):

| # | value (JS literal) | kind | codePoints | graphemes | utf16 | utf8Bytes | letters | capitals | digits | casePattern | shape | lead / trail / inner | nbsp | zeroWidth | scripts | normalization | maxCodePoint | codePointClass | commas | dots | grouping / numberResult / parseFloatResult |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| FE1 | `'Tanvi.rathod@outlook.com'` | email | 24 | 24 | 24 | 24 | 21 | 1 | 0 | Title | `Xx+.x+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| FE2 | `'tanvi.Rathod@outlook.com'` | email | 24 | 24 | 24 | 24 | 21 | 1 | 0 | Title | `x+.Xx+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| FE3 | `'tanvi.rathod@Outlook.com'` | email | 24 | 24 | 24 | 24 | 21 | 1 | 0 | Title | `x+.x+@Xx+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| FE4 | `'Tanvi.Rathod@Outlook.Com'` | email | 24 | 24 | 24 | 24 | 21 | 4 | 0 | Title | `Xx+.Xx+@Xx+.Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| FE5 | `'TaNvi.rathod@outlook.com'` | email | 24 | 24 | 24 | 24 | 21 | 2 | 0 | mixed | `XxXx+.x+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 118 | ascii | 0 | 2 | (absent) |
| FE6 | `'A@example.com'` | email | 13 | 13 | 13 | 13 | 11 | 1 | 0 | Title | `X@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 1 | (absent) |
| FE7 | `'AB@example.com'` | email | 14 | 14 | 14 | 14 | 12 | 2 | 0 | mixed | `X+@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 1 | (absent) |
| FE8 | `'Test.User@Example.com'` | email | 21 | 21 | 21 | 21 | 18 | 3 | 0 | Title | `Xx+.Xx+@Xx+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 2 | (absent) |
| FE9 | `"O'Brien"` | text | 7 | 7 | 7 | 7 | 6 | 2 | 0 | Title | `X'Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 114 | ascii | 0 | 0 | (absent) |
| FE10 | `'McDonald'` | text | 8 | 8 | 8 | 8 | 8 | 2 | 0 | mixed | `XxXx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 111 | ascii | 0 | 0 | (absent) |
| FE11 | `'r2D2'` | text | 4 | 4 | 4 | 4 | 2 | 1 | 2 | Title | `x9X9` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | ascii | 114 | ascii | 0 | 0 | (absent) |
| FE12 | `'Jose\u0301Luis'` | text | 9 | 8 | 9 | 10 | 8 | 2 | 0 | mixed | `Xx+mXx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFD | 769 | above-latin1 | 0 | 0 | (absent) |
| FE13 | `'\u01C5emal'` | text | 5 | 5 | 5 | 6 | 5 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 453 | above-latin1 | 0 | 0 | (absent) |
| FE14 | `'  Tanvi@Example.com '` | email | 20 | 20 | 20 | 20 | 15 | 2 | 0 | Title | `_+Xx+@Xx+.x+_` | 2 / 1 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 1 | (absent) |
| FE15 | `'tanvi@example.com\t'` | email | 18 | 18 | 18 | 18 | 15 | 0 | 0 | lower | `x+@x+.x+_` | 0 / 1 / 0 | 0 | 0 | ["Latin"] | ascii | 120 | ascii | 0 | 1 | (absent) |
| FE16 | `'\u00A0tanvi@example.com'` | email | 18 | 18 | 18 | 19 | 15 | 0 | 0 | lower | `_x+@x+.x+` | 1 / 0 / 0 | 1 | 0 | ["Latin"] | NFC | 160 | latin1 | 0 | 1 | (absent) |
| FE17 | `'\uFEFFtanvi@example.com'` | email | 18 | 18 | 18 | 20 | 15 | 0 | 0 | lower | `zx+@x+.x+` | 0 / 0 / 0 | 0 | 1 | ["Latin"] | NFC | 65279 | above-latin1 | 0 | 1 | (absent) |
| FE18 | `' '` | text | 1 | 1 | 1 | 1 | 0 | 0 | 0 | none | `_` | 1 / 0 / 0 | 0 | 0 | [] | ascii | 32 | ascii | 0 | 0 | (absent) |
| FE19 | `'Kiran  Rao'` | text | 10 | 10 | 10 | 10 | 8 | 2 | 0 | Title | `Xx+_+Xx+` | 0 / 0 / 2 | 0 | 0 | ["Latin"] | ascii | 114 | ascii | 0 | 0 | (absent) |
| FE20 | `'Ame\u0301lie'` | text | 7 | 6 | 7 | 8 | 6 | 1 | 0 | Title | `Xx+mx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFD | 769 | above-latin1 | 0 | 0 | (absent) |
| FE21 | `'Jose\u0301 Ram\u00EDrez'` | text | 13 | 12 | 13 | 15 | 11 | 2 | 0 | Title | `Xx+m_Xx+` | 0 / 0 / 1 | 0 | 0 | ["Latin"] | neither | 769 | above-latin1 | 0 | 0 | (absent) |
| FE22 | `'Jose\u0301@example.com'` | email | 17 | 16 | 17 | 18 | 14 | 1 | 0 | Title | `Xx+m@x+.x+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFD | 769 | above-latin1 | 0 | 1 | (absent) |
| FE23 | `'राहुल'` | text | 5 | 3 | 5 | 15 | 3 | 0 | 0 | none | `amama` | 0 / 0 / 0 | 0 | 0 | ["Devanagari"] | NFC | 2369 | above-latin1 | 0 | 0 | (absent) |
| FE24 | `'Tanvi राहुल'` | text | 11 | 9 | 11 | 21 | 8 | 1 | 0 | Title | `Xx+_amama` | 0 / 0 / 1 | 0 | 0 | ["Latin","Devanagari"] | NFC | 2369 | above-latin1 | 0 | 0 | (absent) |
| FE25 | `'सुनीता देवी'` | text | 11 | 6 | 11 | 31 | 5 | 0 | 0 | none | `amamam_amam` | 0 / 0 / 1 | 0 | 0 | ["Devanagari"] | NFC | 2375 | above-latin1 | 0 | 0 | (absent) |
| FE26 | `'தமிழ்'` | text | 5 | 3 | 5 | 15 | 3 | 0 | 0 | none | `a+mam` | 0 / 0 / 0 | 0 | 0 | ["Tamil"] | NFC | 3021 | above-latin1 | 0 | 0 | (absent) |
| FE27 | `'கவிதா'` | text | 5 | 3 | 5 | 15 | 3 | 0 | 0 | none | `a+mam` | 0 / 0 / 0 | 0 | 0 | ["Tamil"] | NFC | 3007 | above-latin1 | 0 | 0 | (absent) |
| FE28 | `'M\u00FCller'` | text | 6 | 6 | 6 | 7 | 6 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 252 | latin1 | 0 | 0 | (absent) |
| FE29 | `'Jos\u00E9 Ma\u00F1as'` | text | 10 | 10 | 10 | 12 | 9 | 2 | 0 | Title | `Xx+_Xx+` | 0 / 0 / 1 | 0 | 0 | ["Latin"] | NFC | 241 | latin1 | 0 | 0 | (absent) |
| FE30 | `'Dvo\u0159\u00E1k'` | text | 6 | 6 | 6 | 8 | 6 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 345 | above-latin1 | 0 | 0 | (absent) |
| FE31 | `'\u015Eahin'` | text | 5 | 5 | 5 | 6 | 5 | 1 | 0 | Title | `Xx+` | 0 / 0 / 0 | 0 | 0 | ["Latin"] | NFC | 350 | above-latin1 | 0 | 0 | (absent) |
| FE32 | `'\u{1F642}'` | text | 1 | 1 | 2 | 4 | 0 | 0 | 0 | none | `🙂` | 0 / 0 / 0 | 0 | 0 | [] | NFC | 128578 | above-latin1 | 0 | 0 | (absent) |
| FE33 | `'\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'` | text | 5 | 1 | 8 | 18 | 0 | 0 | 0 | none | `👨z👩z👧` | 0 / 0 / 0 | 0 | 2 | [] | NFC | 128105 | above-latin1 | 0 | 0 | (absent) |
| FE34 | `'\u20B9 1,00,000'` | number-like | 10 | 10 | 10 | 12 | 0 | 0 | 6 | none | `₹_9,9+,9+` | 0 / 0 / 1 | 0 | 0 | [] | NFC | 8377 | above-latin1 | 2 | 0 | indian / "NaN" / "NaN" |
| FE35 | `'\u20B9100'` | number-like | 4 | 4 | 4 | 6 | 0 | 0 | 3 | none | `₹9+` | 0 / 0 / 0 | 0 | 0 | [] | NFC | 8377 | above-latin1 | 0 | 0 | none / "NaN" / "NaN" |
| FE36 | `'10,00,000'` | number-like | 9 | 9 | 9 | 9 | 0 | 0 | 7 | none | `9+,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 2 | 0 | indian / "NaN" / "10" |
| FE37 | `'7,21,794'` | number-like | 8 | 8 | 8 | 8 | 0 | 0 | 6 | none | `9,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 57 | ascii | 2 | 0 | indian / "NaN" / "7" |
| FE38 | `'1,00,00,000'` | number-like | 11 | 11 | 11 | 11 | 0 | 0 | 8 | none | `9,9+,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 3 | 0 | indian / "NaN" / "1" |
| FE39 | `'1,000'` | number-like | 5 | 5 | 5 | 5 | 0 | 0 | 4 | none | `9,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 1 | 0 | western / "NaN" / "1" |
| FE40 | `'1,00,000.50'` | number-like | 11 | 11 | 11 | 11 | 0 | 0 | 8 | none | `9,9+,9+.9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 53 | ascii | 2 | 1 | indian / "NaN" / "1" |
| FE41 | `' 1,00,000 '` | number-like | 10 | 10 | 10 | 10 | 0 | 0 | 6 | none | `_9,9+,9+_` | 1 / 1 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 2 | 0 | indian / "NaN" / "1" |
| FE42 | `'1,0,000'` | number-like | 7 | 7 | 7 | 7 | 0 | 0 | 5 | none | `9,9,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 2 | 0 | irregular / "NaN" / "1" |
| FE43 | `'\u0967,\u0966\u0966,\u0966\u0966\u0966'` | number-like | 8 | 8 | 8 | 20 | 0 | 0 | 6 | none | `9,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | NFC | 2407 | above-latin1 | 2 | 0 | irregular / "NaN" / "NaN" |
| FE44 | `'12 34 567'` | number-like | 9 | 9 | 9 | 9 | 0 | 0 | 7 | none | `9+_9+_9+` | 0 / 0 / 2 | 0 | 0 | [] | ascii | 55 | ascii | 0 | 0 | spaces / "NaN" / "12" |
| FE45 | `'100000.00'` | number-like | 9 | 9 | 9 | 9 | 0 | 0 | 8 | none | `9+.9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 0 | 1 | none / "100000" / "100000" |
| FE46 | `'1,00,000'` | text | 8 | 8 | 8 | 8 | 0 | 0 | 6 | none | `9,9+,9+` | 0 / 0 / 0 | 0 | 0 | [] | ascii | 49 | ascii | 2 | 0 | (absent) |

ME rows (`fp` = `fingerprint`):

| # | Call | Expected |
|---|---|---|
| ME1 | `fingerprintsMatch(fp('Test.User@Example.com','email'), fp('Ashok.Bhadra@Example.com','email'))` | `false` |
| ME2 | `fingerprintsMatch(fp('1,00,000','number-like'), fp('7,21,794','number-like'))` (`parseFloatResult` "1" vs "7" and `maxCodePoint` 49 vs 57 differ; rule 10 ignores `maxCodePoint`, so `parseFloatResult` makes it `false`) | `false` |
| ME3 | `fingerprintsMatch(fp('1,00,000','number-like'), fp('2,00,000','number-like'))` | `false` |
| ME4 | `fingerprintsMatch(fp('Tanvi.Rathod@Outlook.com','email'), fp(' Tanvi.Rathod@Outlook.com','email'))` | `false` |
| ME5 | `fingerprintsMatch(fp('राहुल शर्मा','text'), fp('सुनीता देवी','text'))` | `false` |
| ME6 | `fingerprintsMatch(fp('Jos\u00E9 Ma\u00F1as','text'), fp('Ren\u00E9 Pe\u00F1as','text'))` | `true` |
| ME7 | `fingerprintsMatch(fp('Kiran Rao','text'), fp('Asha Menon','text'))` | `false` |
| ME8 | `fingerprintsMatch(fp('Kiran Rao','text'), fp('Arjun Das','text'))` (only `maxCodePoint` differs) | `true` |
| ME9 | `fingerprintsMatch(fp('test.user@example.com','email'), fp('kiran.rao2@example.com','email'))` | `false` |
| ME10 | `fingerprintsMatch(fp('Test.User@Example.com','email'), fp('Kiran.Rao@Example.com','email'))` | `true` |
| ME11 | `fingerprintsMatch(fp('Test.User@Example.com','email'), fp('Test.User@Example.com','text'))` | `false` |
| ME12 | `fingerprintsMatch(fp('Ame\u0301lie','text'), fp('Am\u00E9lie','text'))` | `false` |

**Steps:**
- [ ] Deleted: the V24 tag test. There is no tags ruleset (only ruleset `main`), so a tag push is not refused; never push a tag. Branch (Before you start) and open a fresh AI chat with the prompt below.
- [ ] Write `fingerprint.test.ts` from the F, M, FE and ME tables, and `fingerprint.ts` as a **stub**: both exports have their exact signatures and the body `throw new Error('not implemented');`. Before Y-T01a is merged in nothing can run; after it is merged in, `npm test -w @btm/shared` must show these tests failing with `not implemented` and nothing else (F23 and F24 fail with file-not-found until Y-T01b). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T01a: fingerprint tests and stubs
Changed:
- packages/shared/test/fingerprint.test.ts: F1–F24, M1–M5, FE1–FE46, ME1–ME12
- packages/shared/src/fingerprint.ts: fingerprint and fingerprintsMatch stubs with the contract signatures
Checked: git status --untracked-files=all -> the 2 files under "Untracked files"; before Y-T01a merges: checked by reading; after Y-T01a merges: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> these tests fail with not implemented only (F23, F24: file not found until Y-T01b merges)
Please run:
  git add packages/shared/src/fingerprint.ts packages/shared/test/fingerprint.test.ts
  git status
  git commit -m "test(shared): B-T01a pin fingerprint and fingerprintsMatch"
  git push -u origin b/B-T01a-fingerprint
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Only if needed, right after you write "Y-T01a merged": if the AI's first `npm run lint` reports a problem in `fingerprint.test.ts`, it fixes only that file before any rule is committed. A lint fix that changes no test name, input or expected value is allowed (R4 is about results). Lint problems in `fingerprint.ts` are fixed inside the checkpoint that writes that code. **COMMIT 1b (only if needed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1b of B-T01a: lint and types
Changed:
- packages/shared/test/fingerprint.test.ts: lint fixes only; no test name, input or expected value changed
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> the same rows pass and fail as before the fix
Please run:
  git add packages/shared/test/fingerprint.test.ts
  git status
  git commit -m "chore(shared): B-T01a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You merge `main` with Y-T01a into the branch (Before you start). Rules 1 to 7 (counts, spaces, shape, casePattern, scripts, normalization, maxCodePoint, codePointClass, commas, dots). These short rules are one slice of about 45 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. Every F and FE row whose kind is `email` or `text` passes: F1 to F9, F16 to F22, FE1 to FE33 and FE46. The number-like rows (F10 to F15, FE34 to FE45), M, ME, F23 and F24 still fail. `npm run typecheck` and `npm run lint` pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T01a: counts, spaces, shape, case and scripts
Changed:
- packages/shared/src/fingerprint.ts: rules 1 to 7 (counts, spaces, shape, casePattern, scripts, normalization, maxCodePoint, codePointClass, commas, dots)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> F1–F9, F16–F22, FE1–FE33, FE46 pass; number-like, M, ME, F23, F24 still fail
Please run:
  git add packages/shared/src/fingerprint.ts
  git status
  git commit -m "feat(shared): B-T01a counts, spaces, shape, case and scripts"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 8 to 10 (number-like keys, key order, `fingerprintsMatch`). Do not wait for Y-T01b: every row passes except F23 and F24, which need its fixture. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T01a: number-like fields and fingerprintsMatch
Changed:
- packages/shared/src/fingerprint.ts: rules 8 to 10 (number-like keys, key order, fingerprintsMatch)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems; npm test -w @btm/shared -> all F, FE, M and ME rows pass except F23 and F24 (file not found until Y-T01b)
Please run:
  git add packages/shared/src/fingerprint.ts
  git status
  git commit -m "feat(shared): B-T01a number-like fields and fingerprintsMatch"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] When Y-T01b is merged, you merge `main` with Y-T01b into the branch and run `npm ci` (Before you start); F23 and F24 now pass. Append `export * from './fingerprint.ts';` as the last line of `index.ts` (after Y-T01b's lines; on a merge conflict in that file keep every line from both sides); run `npm run check`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T01a: export fingerprint
Changed:
- packages/shared/src/index.ts: one line, export * from './fingerprint.ts';
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0
Please run:
  git add packages/shared/src/index.ts
  git status
  git commit -m "feat(shared): B-T01a export fingerprint"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Only if needed: if `npm run check` still shows a lint problem, fix it as a last checkpoint with only those files. **COMMIT 5 (only if needed). AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of B-T01a: lint and types
Changed:
- <only the files the lint fix touches>: lint fixes only; no test name, input or expected value changed
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0
Please run:
  git add <those paths>
  git status
  git commit -m "chore(shared): B-T01a lint and types"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T01a fingerprint" by about 10:20 (`gh pr create --base main --web`). Ask Sachin to review (REPO-SETUP 6.5: the other teammate; Yuvraj reviews no PR from 10:00 to 11:00). It must merge by 11:00; tell Sachin and Yuvraj when it merges.

**Done when:**
- `npm run check` exits 0; the `@btm/shared` test output lists F1 to F24, FE1 to FE46, M1 to M5 and ME1 to ME12, all passing, and `ℹ fail 0`.
- `git diff --stat origin/main...HEAD` lists only `packages/shared/src/fingerprint.ts`, `packages/shared/test/fingerprint.test.ts` and `packages/shared/src/index.ts`.
- `Select-String -CaseSensitive -Path packages/shared/src/fingerprint.ts -Pattern 'node:|Buffer|process\.'` prints nothing.

**Do NOT:**
- Import `node:*`, use `Buffer` or `process` in `src` (CONTRACTS 4.1 Do NOT); use `.length` where a field says code points or graphemes.
- Re-declare `Fingerprint` or any constant (R13); hard-code any table string in `src` (R4); edit a table value to make a test pass.
- Touch any other line of `index.ts`, or any file Y-T01a or Y-T01b owns; create `describe.ts` (B-T01b).

**If stuck (after 2 failed attempts):**
- A Unicode count disagrees: the AI stops (R44). You, not the AI, check the value in PowerShell: `node -e "console.log([...'<value>'].length)"` and `node -e "console.log([...new Intl.Segmenter('en',{granularity:'grapheme'}).segment('<value>')].length)"`. Write `<value>` with the table's `\u` escapes; for a value that holds a quote, ask Yuvraj. Compare with the table before changing code. If the table looks wrong, ask Yuvraj; never edit the table (CONTRACTS 4.1 If stuck).
- F24 fails but F23 passes: the key order differs; compare `Object.keys` of both objects (rule 9).
- Y-T01a is late or `npm ci` fails on Windows: post the first 20 lines of the error to Yuvraj; fallback in "Before you start".
- Y-T01b not merged at 10:10: post "B-T01a waiting on Y-T01b" in the team chat, do checkpoint 4 anyway (F23 and F24 still fail), and open the PR at 10:20. As soon as Y-T01b merges, you merge `main` in (keep both sides of `index.ts`), run `npm ci` and push; the PR merges only when CI is green.

**Prompt for your AI (paste as is):**

```text
Task B-T01a from docs/PLAN-B-frontend.md (card "B-T01a: fingerprint").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4, 2.3, 2.4, 3.2, 3.2.1, 3.12, 4.1 (fingerprint.ts and its F and M rows), 8.1 (the capsule F23 reads) and the "B-T01a and B-T01b" part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on Y-T01a's packages/shared/src/types.ts, constants.ts and index.ts (on this branch once Y-T01a is merged in) and Y-T01b's fixtures/capsules/hero.sample.json (once Y-T01b is merged in).
Touch only the three files in the card's "Files" list. Do not create describe.ts (that is B-T01b).
First write fingerprint.test.ts from the F, M, FE and ME tables, plus stub exports that throw new Error('not implemented').
Until I write 'Y-T01a merged', run no npm command. The editor will show errors such as 'Cannot find module'; ignore them. Never create package.json, tsconfig, types.ts, constants.ts, a fixture, a local copy of a type or constant, or a @ts-ignore.
F23 and F24 fail until I write 'Y-T01b merged'.
Post checkpoint 1 as soon as the tests and stubs are written (its Checked line says 'before Y-T01a merges: checked by reading'). If you finish a later slice before I write 'Y-T01a merged', stop, write 'waiting for Y-T01a merged', and post no checkpoint. When I write it, run the three commands and then post the checkpoint. If that first npm run lint reports a problem in fingerprint.test.ts, post checkpoint 1b first (the card's Steps).
Then implement one checkpoint at a time, in the order of the card's Steps and Behaviour rules. Stubs keep the contract parameter names; unused parameters pass lint (CONTRACTS 2.4).
From 'Y-T01a merged' on, before each checkpoint run npm run typecheck, npm run lint and npm test -w @btm/shared, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
At the end run the Done-when commands and draft the PR description with their real output.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T01b: describe and stepText (Thu 10:10–10:45 · ~35 min · PR title "B-T01b describe and stepText")

**Why:** the ticket, the consent preview and the GitHub issue show a fingerprint only as the text these functions make, and every step line comes from `stepText`. The capture wrapper (Y-T04b) puts `describeShort` in its `BTM_CRASH` line. Open the PR by 10:45 (before B-C02); it must merge by 12:00. Its first users are Yuvraj's Y-T04b slice 4 at about 12:45 and Sachin's A-T04a (its slice 2, about 15:15).

**Before you start:**
- You, not the AI: B-T01a is done (its PR is open or merged). `git fetch origin`. If B-T01a is merged: `git switch -c b/B-T01b-describe origin/main`, then `npm ci`.
- Stacked part (AGENTS R23): B-T01b may branch from B-T01a's branch while B-T01a's PR is still open: `git switch -c b/B-T01b-describe b/B-T01a-fingerprint`, then `npm ci`. This PR still targets `main`. Once B-T01a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T01a merged`. Never rebase. Only then open this PR. Stay on this branch: skip START-HERE 11's `git switch main` cleanup for B-T01a. Delete the old branch from here with `git branch -d b/B-T01a-fingerprint`.

**Files (touch only these):**
- `packages/shared/src/describe.ts` (new)
- `packages/shared/test/describe.test.ts` (new; it imports `fingerprint` from `../src/fingerprint.ts`, which B-T01a wrote)
- `packages/shared/src/index.ts` (append exactly one line, CONTRACTS 1.4: `export * from './describe.ts';`)

**Interfaces:**
- Consumes: CONTRACTS 3.2 `Fingerprint`, 3.2.2 (the 17 segments); 3.3 `Step` and its members. Import them relatively: a type-only import of `Fingerprint` and `Step` from `./types.ts`.
- Produces (CONTRACTS 4.1, exact):

  ```ts
  // packages/shared/src/describe.ts
  export function describe(fp: Fingerprint): string;
  export function describeShort(fp: Fingerprint): string;
  export function stepText(step: Step): string;
  ```
  Nothing else is exported. Consumers: Y-T04b slice 4 (the `BTM_CRASH` fingerprints), A-T04a (as-reported label), B-T07, B-T08, B-T12.

**Behaviour:** (the full grammar is CONTRACTS 3.2.2; these rules say how to build it)
1. **describe / describeShort** follow the 17 segments of 3.2.2 in order, joined with `' · '` (space, U+00B7, space). Empty value (`codePoints === 0`) → `'<kind> · empty'` and `'<kind>: empty'`. Hex in segment 14 is uppercase with at least 4 digits: `U+00A0`, `U+1F44B`. Plurals: singular only for exactly 1.
2. **describeShort detail:** email, or text with `casePattern !== 'none'` → `no capitals` / `1 capital` / `N capitals`; text with `'none'` → segment 13's text without the word "script" (`Devanagari`, `mixed scripts: A + B`, `no letters`); number-like → segment 4's text.
3. **stepText** (exact, arrow U+2192): nav → `Opened <route>`; click → `Clicked "<label>" (<role>)`; input → `Entered "<label>" (<describeShort(fp)>)`, or `Entered "<label>" (secret: filled)` / `(secret: empty)` when `secret` is not null, plus ` · pasted` when `pasted > 0`; request → `<METHOD> <route> → <status> in <ms> ms`, or `<METHOD> <route> → network error in <ms> ms` when status is 0; flag → `App flagged <code>`; report → `Reported a problem`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): an input step with both `fp` and `secret` null (cannot happen under 3.3) gives `Entered "<label>"`.

**Tests:**
- `packages/shared/test/describe.test.ts`: **D1 to D24** and **ST1 to ST10** of CONTRACTS 4.1, plus DE1 to DE46 below. From `node:test` import only `test`; its `describe` clashes with ours. `describe.test.ts` imports `describe`, `describeShort` and `stepText` from `../src/describe.ts`, `fingerprint` from `../src/fingerprint.ts` and types from `../src/types.ts`, never from `@btm/shared` (its export line comes at checkpoint 3).
- One `test()` per row, named by the row id (`'D1'`, `'DE12'`, `'ST3'`). Assert each string with `assert.equal`. Write each value exactly as shown, `·` (U+00B7) and `→` (U+2192) included. Only the call columns are JS literals. The `describe` and `describeShort` strings are plain text: each `\` in them is one backslash character, so double it in the test source. The `describe` string of row D2, written as a JS literal, ends `shape x+\\_x+\\+x+@x+.x+'`.
- ST rows: fields an ST row does not name take these values: `t: 0`; target role `textbox` for inputs, with `name: null` and `testId: null`; `pasted: 0`; `edits: 1`; `spanId: '00f067aa0ba902b7'`; `ref: null`. `HERO_FP` is `fingerprint('Tanvi.Rathod@Outlook.com', 'email')` (it deep-equals 8.1, F23).
- Every DE value below was computed with Node 24.22 from the rules of B-T01a and this card. If one disagrees with your code, the code is wrong; if you are sure the row is wrong, stop and ask (R4).

DE rows: `describe(fingerprint(value, kind))` and `describeShort(...)` for the value and kind of the FE row with the same number in `packages/shared/test/fingerprint.test.ts` (B-T01a's test file, already on this branch; DE1 uses FE1's value and kind, and so on; copy each value exactly as that file writes it):

| # | `describe` | `describeShort` |
|---|---|---|
| DE1 | `email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape Xx+.x+@x+.x+` | `email: 24 chars · 1 capital` |
| DE2 | `email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape x+.Xx+@x+.x+` | `email: 24 chars · 1 capital` |
| DE3 | `email · 24 chars · 1 capital (at word start) · no edge spaces · Latin script · shape x+.x+@Xx+.x+` | `email: 24 chars · 1 capital` |
| DE4 | `email · 24 chars · 4 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.Xx+` | `email: 24 chars · 4 capitals` |
| DE5 | `email · 24 chars · 2 capitals (some inside words) · no edge spaces · Latin script · shape XxXx+.x+@x+.x+` | `email: 24 chars · 2 capitals` |
| DE6 | `email · 13 chars · 1 capital (at word start) · no edge spaces · Latin script · shape X@x+.x+` | `email: 13 chars · 1 capital` |
| DE7 | `email · 14 chars · 2 capitals (some inside words) · no edge spaces · Latin script · shape X+@x+.x+` | `email: 14 chars · 2 capitals` |
| DE8 | `email · 21 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+` | `email: 21 chars · 3 capitals` |
| DE9 | `text · 7 chars · 2 capitals (at word starts) · Latin · max code point U+0072 (ASCII)` | `text: 7 chars · 2 capitals` |
| DE10 | `text · 8 chars · 2 capitals (some inside words) · Latin · max code point U+006F (ASCII)` | `text: 8 chars · 2 capitals` |
| DE11 | `text · 4 chars · 1 capital (at word start) · Latin · max code point U+0072 (ASCII)` | `text: 4 chars · 1 capital` |
| DE12 | `text · 8 chars · 9 code points · 2 capitals (some inside words) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)` | `text: 8 chars · 2 capitals` |
| DE13 | `text · 5 chars · 1 capital (at word start) · Latin · max code point U+01C5 (above Latin-1)` | `text: 5 chars · 1 capital` |
| DE14 | `email · 20 chars · 2 capitals (at word starts) · edge spaces: 2 at start, 1 at end · Latin script · shape _+Xx+@Xx+.x+_` | `email: 20 chars · 2 capitals` |
| DE15 | `email · 18 chars · no capitals · edge spaces: 0 at start, 1 at end · Latin script · shape x+@x+.x+_` | `email: 18 chars · no capitals` |
| DE16 | `email · 18 chars · no capitals · edge spaces: 1 at start, 0 at end · 1 non-breaking space · Latin script · max code point U+00A0 (Latin-1) · shape _x+@x+.x+` | `email: 18 chars · no capitals` |
| DE17 | `email · 18 chars · no capitals · no edge spaces · 1 zero-width character · Latin script · max code point U+FEFF (above Latin-1) · shape zx+@x+.x+` | `email: 18 chars · no capitals` |
| DE18 | `text · 1 char · edge spaces: 1 at start, 0 at end · no letters · max code point U+0020 (ASCII)` | `text: 1 char · no letters` |
| DE19 | `text · 10 chars · 2 capitals (at word starts) · Latin · max code point U+0072 (ASCII)` | `text: 10 chars · 2 capitals` |
| DE20 | `text · 6 chars · 7 code points · 1 capital (at word start) · decomposed accents (NFD) · Latin · max code point U+0301 (above Latin-1)` | `text: 6 chars · 1 capital` |
| DE21 | `text · 12 chars · 13 code points · 2 capitals (at word starts) · mixed normalization · Latin · max code point U+0301 (above Latin-1)` | `text: 12 chars · 2 capitals` |
| DE22 | `email · 16 chars · 17 code points · 1 capital (at word start) · no edge spaces · decomposed accents (NFD) · Latin script · max code point U+0301 (above Latin-1) · shape Xx+m@x+.x+` | `email: 16 chars · 1 capital` |
| DE23 | `text · 3 chars · 5 code points · Devanagari · max code point U+0941 (above Latin-1)` | `text: 3 chars · Devanagari` |
| DE24 | `text · 9 chars · 11 code points · 1 capital (at word start) · mixed scripts: Latin + Devanagari · max code point U+0941 (above Latin-1)` | `text: 9 chars · 1 capital` |
| DE25 | `text · 6 chars · 11 code points · Devanagari · max code point U+0947 (above Latin-1)` | `text: 6 chars · Devanagari` |
| DE26 | `text · 3 chars · 5 code points · Tamil · max code point U+0BCD (above Latin-1)` | `text: 3 chars · Tamil` |
| DE27 | `text · 3 chars · 5 code points · Tamil · max code point U+0BBF (above Latin-1)` | `text: 3 chars · Tamil` |
| DE28 | `text · 6 chars · 1 capital (at word start) · Latin · max code point U+00FC (Latin-1)` | `text: 6 chars · 1 capital` |
| DE29 | `text · 10 chars · 2 capitals (at word starts) · Latin · max code point U+00F1 (Latin-1)` | `text: 10 chars · 2 capitals` |
| DE30 | `text · 6 chars · 1 capital (at word start) · Latin · max code point U+0159 (above Latin-1)` | `text: 6 chars · 1 capital` |
| DE31 | `text · 5 chars · 1 capital (at word start) · Latin · max code point U+015E (above Latin-1)` | `text: 5 chars · 1 capital` |
| DE32 | `text · 1 char · no letters · max code point U+1F642 (above Latin-1)` | `text: 1 char · no letters` |
| DE33 | `text · 1 char · 5 code points · 2 zero-width characters · no letters · max code point U+1F469 (above Latin-1)` | `text: 1 char · no letters` |
| DE34 | `number-like · 10 chars · 2 commas · Indian (lakh) grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN` | `number-like: 10 chars · 2 commas` |
| DE35 | `number-like · 4 chars · no commas · no grouping · max code point U+20B9 (above Latin-1) · Number()=NaN · parseFloat()=NaN` | `number-like: 4 chars · no commas` |
| DE36 | `number-like · 9 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=10` | `number-like: 9 chars · 2 commas` |
| DE37 | `number-like · 8 chars · 2 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=7` | `number-like: 8 chars · 2 commas` |
| DE38 | `number-like · 11 chars · 3 commas · Indian (lakh) grouping · Number()=NaN · parseFloat()=1` | `number-like: 11 chars · 3 commas` |
| DE39 | `number-like · 5 chars · 1 comma · Western grouping · Number()=NaN · parseFloat()=1` | `number-like: 5 chars · 1 comma` |
| DE40 | `number-like · 11 chars · 2 commas · Indian (lakh) grouping · 1 dot · Number()=NaN · parseFloat()=1` | `number-like: 11 chars · 2 commas` |
| DE41 | `number-like · 10 chars · 2 commas · Indian (lakh) grouping · edge spaces: 1 at start, 1 at end · Number()=NaN · parseFloat()=1` | `number-like: 10 chars · 2 commas` |
| DE42 | `number-like · 7 chars · 2 commas · irregular commas · Number()=NaN · parseFloat()=1` | `number-like: 7 chars · 2 commas` |
| DE43 | `number-like · 8 chars · 2 commas · irregular commas · max code point U+0967 (above Latin-1) · Number()=NaN · parseFloat()=NaN` | `number-like: 8 chars · 2 commas` |
| DE44 | `number-like · 9 chars · no commas · spaces as separators · Number()=NaN · parseFloat()=12` | `number-like: 9 chars · no commas` |
| DE45 | `number-like · 9 chars · no commas · no grouping · 1 dot · Number()=100000 · parseFloat()=100000` | `number-like: 9 chars · no commas` |
| DE46 | `text · 8 chars · no letters · max code point U+0031 (ASCII)` | `text: 8 chars · no letters` |

**Steps:**
- [ ] Write `describe.test.ts` from the D, DE and ST tables, and `describe.ts` as a stub (three exports, bodies `throw new Error('not implemented');`). `npm run typecheck` and `npm run lint` pass; `npm test -w @btm/shared` shows only these new tests failing, with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T01b: describe tests and stubs
Changed:
- packages/shared/test/describe.test.ts: D1–D24, DE1–DE46, ST1–ST10
- packages/shared/src/describe.ts: describe, describeShort and stepText stubs with the contract signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> only the new D, DE and ST tests fail, with not implemented
Please run:
  git add packages/shared/src/describe.ts packages/shared/test/describe.test.ts
  git status
  git commit -m "test(shared): B-T01b pin describe, describeShort and stepText"
  git push -u origin b/B-T01b-describe
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 3 (`describe`, `describeShort`, `stepText`): D, DE and ST rows pass. These three short rules are one slice of about 75 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T01b: describe, describeShort and stepText
Changed:
- packages/shared/src/describe.ts: rules 1 to 3
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems; npm test -w @btm/shared -> D, DE and ST rows pass
Please run:
  git add packages/shared/src/describe.ts
  git status
  git commit -m "feat(shared): B-T01b describe, describeShort and stepText"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Append `export * from './describe.ts';` as the last line of `index.ts`; `npm run typecheck`, `npm run lint` and `npm run check` pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T01b: export describe
Changed:
- packages/shared/src/index.ts: one line, export * from './describe.ts';
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0
Please run:
  git add packages/shared/src/index.ts
  git status
  git commit -m "feat(shared): B-T01b export describe"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: once B-T01a is merged and you have merged `main` into this branch, open the PR "B-T01b describe and stepText" by 10:45 (`gh pr create --base main --web`). Ask Sachin to review (REPO-SETUP 6.5: the other teammate; Yuvraj reviews no PR from 10:00 to 11:00). It must merge by 12:00; tell Sachin and Yuvraj when it merges (they wait for it).

**Done when:**
- `npm run check` exits 0; the `@btm/shared` test output lists D1 to D24, DE1 to DE46 and ST1 to ST10 (and B-T01a's rows), all passing, and `ℹ fail 0`.
- `git diff --stat origin/main...HEAD` (once B-T01a is merged and merged into this branch) lists only `packages/shared/src/describe.ts`, `packages/shared/test/describe.test.ts` and `packages/shared/src/index.ts`.
- `Select-String -CaseSensitive -Path packages/shared/src/describe.ts -Pattern 'node:|Buffer|process\.'` prints nothing.

**Do NOT:**
- Import `node:*`, use `Buffer` or `process` in `src`; change `fingerprint.ts` (B-T01a is done; a bug there is a `fix(shared): B-T01a ...` PR of its own).
- Hard-code any table string in `src` (R4); edit a table value to make a test pass; use any separator other than `' · '` (space, U+00B7, space).
- Touch any other line of `index.ts`, or any file Y-T01a or Y-T01b owns.

**If stuck (after 2 failed attempts):**
- A `describe` string differs: print both strings with `JSON.stringify` to see the separator (it must be U+00B7) and spaces.
- A DE row differs only in the count or the max code point: check the FE row with the same number in `fingerprint.test.ts` first; if that FE row passes, the error is in this card's segment rules.
- At 10:45, whatever the state, the AI stops at its last committed checkpoint; push and go to B-C02. Right after you post the B-C02 deploy line (or the 11:30 hand-over to Sachin): `git switch b/B-T01b-describe`, then `npm ci`; finish any remaining checkpoints in a fresh chat with the Resume prompt (START-HERE 8.4). Once B-T01a is merged: `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push`, `git branch -d b/B-T01a-fingerprint`, then open this PR. It must merge by 12:00.

**Prompt for your AI (paste as is):**

```text
Task B-T01b from docs/PLAN-B-frontend.md (card "B-T01b: describe and stepText").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4, 2.4, 3.2, 3.2.2, 3.3, 4.1 (describe.ts and its D and ST rows) and the "B-T01a and B-T01b" part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on packages/shared/src/fingerprint.ts and packages/shared/test/fingerprint.test.ts (B-T01a's), and on types.ts and index.ts.
Touch only the three files in the card's "Files" list. fingerprint.ts is done (B-T01a): do not change it.
First write describe.test.ts from the D and ST rows of CONTRACTS 4.1 and the DE table (take each DE row's value and kind from the FE row with the same number in packages/shared/test/fingerprint.test.ts), plus stub exports that throw new Error('not implemented'). Stubs keep the contract parameter names; unused parameters pass lint (CONTRACTS 2.4).
Then implement one checkpoint at a time, in the order of the card's Steps and Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/shared, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
At the end run the Done-when commands and draft the PR description with their real output.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C02: T1, deploy btm-b from Windows (Thu 10:45–11:30 · ~45 min · no PR)

**Why:** gate T1. Every person needs their own stack before the afternoon, and this is the first real test of SAM on Windows. If it fails for 30 minutes, Sachin deploys `btm-b` from his Mac and you go on with the front end (plan §8).

**Before you start:** B-T01b's last committed checkpoint is pushed. Its PR is open if B-T01a has merged; if not, open it as soon as B-T01a merges and you have merged `main` into it (B-T01b "If stuck", the 10:45 bullet); it must merge by 12:00. Y-T02 (template, `scripts/deploy.ts`) and Y-T03 (`docs/DEPLOY.md`) are on `main`. If Y-T03 is not merged yet, use Y-T02's PR description and START-HERE 4.

**Steps** (all in PowerShell; you run them, never the AI, R31):
- [ ] `git switch main`, `git pull`, `git submodule update --init`, `npm ci`, `git status` (must say "nothing to commit, working tree clean"). `sam build` bundles AppFn from the `darwaza/` folder, so it must be checked out.
- [ ] One time: `Copy-Item .env.local.example .env.local`; open it with `notepad .env.local`; fill `TEAM_ACCOUNT_ID` (Yuvraj sends it privately) and `BTM_STACK=btm-b`. Save. Never paste this file anywhere (R37).
- [ ] Sign in to profile `btm` the way you set it up (plan §9 item 11). `aws sts get-caller-identity --profile btm --query Account --output text` must match `TEAM_ACCOUNT_ID` **by eye**. `Get-ChildItem Env:AWS_*` prints nothing.
- [ ] `npm run deploy`. The first deploy takes a few minutes. **While it runs, do not switch branches or edit files** (it builds from your working tree). If B-T01a merges meanwhile, wait for `Deployed btm-b at <sha>`, then do the B-T01b steps (B-T01b "If stuck", the 10:45 bullet). The last line must be `Deployed btm-b at <sha>`.
- [ ] Post that exact line in the team chat (a commit sha is safe to post).
- [ ] Read your outputs: `aws cloudformation describe-stacks --profile btm --stack-name btm-b --query "Stacks[0].Outputs" --output table`. Put `ApiUrl` into `.env.local` as `BTM_API_URL=<ApiUrl>`.
- [ ] Smoke test (DEPLOY.md section 4): `Set-Content -Path "$env:TEMP\smoke.json" -Value '{"email":"a@example.com"}' -NoNewline -Encoding ascii`, then `curl.exe -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" --data-binary "@$env:TEMP\smoke.json"`. Expected now: `404` and `{"code":"NO_SUCH_ID","message":"No account with this email"}`, with no `x-btm-ref` or `x-btm-status` header. AppFn runs Darwaza's own `handler` (`@darwaza/api/lambda`) until Y-T05a (D4), and the new table has no accounts. If `docs/DEPLOY.md` section 4 says `NOT_FOUND`, it is out of date: expect `NO_SUCH_ID`.

**Done when:** `Deployed btm-b at <sha>` is in the team chat and the smoke test printed 404 `NO_SUCH_ID`.

**If stuck:**
- A `deploy:` message: follow its fix in DEPLOY.md section 6 (for example `profile btm is signed in to a different AWS account than TEAM_ACCOUNT_ID`: sign in again).
- `sam` is not recognised: close and reopen PowerShell after the MSI install; `sam --version` must print 1.174.x.
- `sam build` fails: copy the first 20 lines of the error into the team chat for Yuvraj; check that the clone is under `C:\code\` and long paths are on. Also check `git submodule status` (its line must not start with `-`).
- The smoke test answers 500 `{"message":"Something went wrong"}`: Darwaza's handler could not read the stack's AppTable (env `APP_TABLE` or IAM). Post the status line and body to Yuvraj; never change the template yourself.
- **At 11:30, whatever the state:** post "btm-b: please deploy from your Mac" with the error and go on with B-T02. Sachin runs `npm run deploy -- --stack btm-b` (A-T02). Your `.env.local` then needs his `ApiUrl`: read it yourself with the `describe-stacks` command above.

### B-T02: web scaffold and hash router (Thu 11:30–12:00 · ~30 min · PR title "B-T02 web scaffold")

**Why:** this Vite app serves Darwaza's screens (drawn by `App` from `@darwaza/web/app`, never copied), the consent preview and the ticket page. The dev server's proxy is how the page reaches the mock, your `btm-b` and Yuvraj's `btm-yuvraj` without CORS.

**Before you start:** Y-T01a merged (`apps/web/package.json` with the `typecheck`, `test`, `dev`, `build`, `preview` and `mock` scripts, `apps/web/tsconfig.json`, React and Vite installed; CONTRACTS 2.8). B-T01a and B-T01b do not need to be merged (B-T02 uses neither). Branch: `git fetch origin`, then `git switch -c b/B-T02-web-scaffold origin/main`, then `npm ci`. Open the PR by about 12:05; it should merge by 12:45 (B-T03a stacks on this branch until then). Y-T01a also lists the Darwaza workspaces in the root `package.json`, and `darwaza/` must be checked out in your clone (B-C01 submodule step). After `npm ci`, `Test-Path node_modules/@darwaza/web/package.json` prints `True`; if not, stop and tell Yuvraj.

**Files (touch only these):** (Y-T01a added the `typecheck`, `test`, `dev`, `build`, `preview` and `mock` scripts to `apps/web/package.json`; check they are there; if not, stop and tell Yuvraj. Never edit that file: CONTRACTS 2.8 "No later card adds them again".)
- `apps/web/index.html`, `apps/web/vite.config.ts`
- `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, `apps/web/src/routes.ts`
- Deleted: `apps/web/src/screens/Landing.tsx`. B-T02 creates no screen: Darwaza's own Landing (inside `App` from `@darwaza/web/app`) is shown. No BTM file under `apps/web/src/screens/` is ever created.
- `apps/web/src/copy.ts` (CONTRACTS 1.2: every fixed UI string of the web app, one exported `COPY` object)
- `apps/web/src/styles.css` (CONTRACTS 1.2: plain CSS, no framework)
- `apps/web/test/routes.test.ts`

**Interfaces:**
- Consumes: CONTRACTS 2.3 (`@btm/web` tsconfig), 2.6 (Vite), 5.1, 10.2 note "B-T22b and Vite"; `App` from `@darwaza/web/app` (a React 19 component with optional props `landingExtra`, `signedInExtra`, `notFound`; its contract is `darwaza/docs/SEAMS.md`, section "Web app (`@darwaza/web`)", which you read but never edit).
- Produces (5.1, exact): `WebRoute`, `WEB_ROUTES`, `WEB_ROUTE_PATHS` in `src/routes.ts`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), in the same file:

  ```ts
  export interface RouteMatch { route: WebRoute; params: Record<string, string> }
  export function matchWebRoute(hashPath: string): RouteMatch | null;
  ```
- `src/copy.ts` (CONTRACTS 1.2): one exported object named `COPY`, declared `as const`, holding the UI strings of every card in this plan. Screens import strings from it; tests compare against it. This task adds only the keys `goToStart` = `Go to the start` (B-T08 reuses it) and `notBuilt` = `This screen is not built yet.`. Do not add `appName`, `tagline` or `notFound`: Darwaza's `App` shows its own name, tagline and not-found screen.

**Behaviour:**
1. **`routes.ts`:** `WEB_ROUTES` and `WEB_ROUTE_PATHS` exactly as CONTRACTS 5.1, same order. `matchWebRoute(hashPath)`: split the path and each template on `/`; the segment counts must be equal; a template segment starting with `:` matches any **non-empty** segment and is stored in `params` under the name after `:`, without decoding; every other segment must be equal. First match in `WEB_ROUTES` order; no match → `null`.
2. **Vite config, as settings** (`vite.config.ts`, first line `/// <reference types="node" />`, an internal choice like the mock in 9.2):
   - `plugins`: only the React plugin, the default export of `@vitejs/plugin-react`;
   - `resolve.dedupe`: `["react", "react-dom"]` (BTM and Darwaza must share one React; a second copy gives "Invalid hook call");
   - `server.port` 5173, `server.strictPort` true (internal choice: fail loudly instead of moving to 5174, which B-T22b cannot find);
   - `server.proxy`: one entry, for the path prefix `/api`, with the `target` below and `changeOrigin` true (changeOrigin sets the `Host` header API Gateway needs);
   - `target`, first non-empty value wins: `process.env.BTM_API_URL`; then `BTM_API_URL` from `loadEnv(mode, <repo root>, 'BTM_')`, where the repo root is `fileURLToPath(new URL('../..', import.meta.url))`; then `http://127.0.0.1:8787`. An empty value counts as not set;
   - `build.sourcemap` true; output stays `apps/web/dist/` (Vite's default `dist` inside `apps/web`);
   - **do not** set `envDir` or `envPrefix`: the client only ever sees `VITE_*` variables (`VITE_GIT_SHA`, B-T11b), and `.env.local` (account id, emails) never reaches the browser bundle.
3. **`index.html`:** `lang="en"`, `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">` (phone check, B-C08), `<title>Darwaza</title>`, one `<div id="root">`, one module script `/src/main.tsx`. No external fonts, scripts or CDNs.
4. **`main.tsx`:** imports `./styles.css`, then renders the `App` component into `#root` with `createRoot`, wrapped in `StrictMode`. If `#root` is missing it throws `new Error('missing #root')`.
5. **`App.tsx`** (BTM's Shell; function component, no router library, W9). It imports `import { App as DarwazaApp } from '@darwaza/web/app';`. It holds the current hash path in state (`location.hash.slice(1)`, or `'/'` when empty) and updates it on `hashchange`; the listener is added when the component mounts and removed when it unmounts. It renders:
   - (a) when `matchWebRoute(path)?.route.screen` is `'TicketPage'` or `'Playground'`: a `<main>` holding a `<p>` with `COPY.notBuilt` (B-T08 and B-T21b replace these with their pages);
   - (b) for every other path, including no match: `<DarwazaApp />` with no props. Darwaza draws its own screens, header and `Page not found.` page; do not pass `notFound`.
   Later tasks add one line per BTM page and pass `landingExtra` or `signedInExtra` to `<DarwazaApp />` (each such card says which); no task adds a Darwaza screen. Do not import `@darwaza/web/styles.css`: Darwaza's `App` loads its own stylesheet. Rule 4 (`main.tsx`) stays: it renders this `App`.
6. Deleted: the `Landing.tsx` rule. Darwaza's Landing already has both links: `href="#/signin"` with `data-testid="landing-signin"` and `aria-label="Sign in"`, and `href="#/signup"` with `data-testid="landing-signup"` and `aria-label="Sign up"`. The Playground link (B-T21b) goes in through `landingExtra`.
7. **`styles.css`**, as settings: system font stack; base font size 18px set on `body`, never on `html` or `:root` (Darwaza's stylesheet sizes text in `rem`, so a root font size would enlarge every Darwaza screen); `main` max width 40rem, centred, 1rem padding; buttons and inputs at least 44px tall (phone); a `.error` class with a dark red text colour and a `.banner` class with a light yellow background; table cells with 0.25rem 0.5rem padding and a 1px bottom border. No other rules in this task. No rule whose selector starts with `.darwaza`.

**Tests:** `apps/web/test/routes.test.ts` (first line `/// <reference types="node" />`; its only project import is `../src/routes.ts`).

| Test | Input | Exact expected output |
|---|---|---|
| WR1 | `WEB_ROUTE_PATHS` | `['/', '/signup', '/signin', '/home', '/dues', '/guests/new', '/guests/:id/pass', '/ticket/:id', '/playground']` |
| WR2 | `matchWebRoute('/')` | `route.screen` `'Landing'`, `params` `{}` |
| WR3 | `matchWebRoute('/ticket/4bf92f3577b34da6a3ce929d0e0e4736')` | `route.screen` `'TicketPage'`, `params` `{ id: '4bf92f3577b34da6a3ce929d0e0e4736' }` |
| WR4 | `matchWebRoute('/guests/p_0123456789abcdef/pass')` | `route.screen` `'GuestPass'`, `params` `{ id: 'p_0123456789abcdef' }` |
| WR5 | `matchWebRoute('/guests/new')` | `route.screen` `'PreapproveGuest'`, `params` `{}` |
| WR6 | `matchWebRoute('/nope')` | `null` |
| WR7 | `matchWebRoute('/ticket/')` | `null` |
| WR8 | `matchWebRoute('/signin/')` | `null` |
| WR9 | `WEB_ROUTES.map(r => r.screen)` | `['Landing', 'SignUp', 'SignIn', 'Home', 'PayDues', 'PreapproveGuest', 'GuestPass', 'TicketPage', 'Playground']` |

**Steps:**
- [ ] Write the test file, `routes.ts` with the full `WEB_ROUTES` data and a `matchWebRoute` stub that throws `new Error('not implemented')` (it keeps the parameter name `hashPath`; unused parameters pass lint, CONTRACTS 2.4). `npm run typecheck` and `npm run lint` pass; `npm test -w @btm/web` shows WR1 and WR9 passing and WR2 to WR8 failing with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T02: web route tests and stub
Changed:
- apps/web/test/routes.test.ts: WR1–WR9
- apps/web/src/routes.ts: WEB_ROUTES and WEB_ROUTE_PATHS data; matchWebRoute stub
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> WR1 and WR9 pass; WR2 to WR8 fail with not implemented
Please run:
  git add apps/web/src/routes.ts apps/web/test/routes.test.ts
  git status
  git commit -m "test(web): B-T02 pin web routes and route matching"
  git push -u origin b/B-T02-web-scaffold
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 1. WR1 to WR9 pass; `npm run typecheck` and `npm run lint` pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T02: hash route matching
Changed:
- apps/web/src/routes.ts: matchWebRoute (rule 1)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> WR1 to WR9 pass
Please run:
  git add apps/web/src/routes.ts
  git status
  git commit -m "feat(web): B-T02 hash route matching"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 and 3. `npm run typecheck` and `npm run lint` pass; WR1 to WR9 still pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T02: vite config and index.html
Changed:
- apps/web/vite.config.ts: rule 2 settings, with the /api proxy and resolve.dedupe
- apps/web/index.html: rule 3
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems; npm test -w @btm/web -> WR1 to WR9 pass
Please run:
  git add apps/web/vite.config.ts apps/web/index.html
  git status
  git commit -m "chore(web): B-T02 vite config with the api proxy"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4, 5 and 7 (rule 6 is deleted). These rules are one slice of about 60 lines; this card sets the slice, so it is not a conflict. `npm run typecheck` and `npm run lint` pass; you check the screens by hand (Done when). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T02: shell around the Darwaza app
Changed:
- apps/web/src/main.tsx, App.tsx: rules 4 and 5 (App renders DarwazaApp from @darwaza/web/app, except #/ticket/:id and #/playground)
- apps/web/src/copy.ts: goToStart, notBuilt
- apps/web/src/styles.css: rule 7
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> WR1 to WR9 pass; the hand checks are listed for you
Please run:
  git add apps/web/src/main.tsx apps/web/src/App.tsx apps/web/src/copy.ts apps/web/src/styles.css
  git status
  git commit -m "feat(web): B-T02 shell around the Darwaza app"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: run `npm run check`, then open the PR "B-T02 web scaffold" by about 12:05 (`gh pr create --base main --web`) and ask Yuvraj or Sachin to review. It should merge by 12:45; post in the team chat when it merges.

**Done when:**
- `npm run check` exits 0 and `npm test -w @btm/web` shows WR1 to WR9 passing.
- (You run this in a second terminal; the AI never runs it.) `npm run dev` prints `Local:   http://localhost:5173/`. In the browser: `http://localhost:5173/` shows Darwaza's landing (the `Darwaza` header and heading, the tagline `A tiny housing-society app for gate passes and society dues.`, and the **Sign in** and **Sign up** buttons); `#/signin` shows Darwaza's sign-in form (an Email box and a **Sign in** button; do not submit, no API is needed for this check); `#/ticket/4bf92f3577b34da6a3ce929d0e0e4736` and `#/playground` show `This screen is not built yet.`; `#/nope` shows Darwaza's `Page not found.` and its `Go to the start` link goes back to `#/`.
- `npm run build -w @btm/web` exits 0, and (you run this one, not the AI) `Get-ChildItem apps/web/dist/assets/*.map` lists at least one file.
- In DevTools Elements, the two landing links carry `data-testid="landing-signin"` with `aria-label="Sign in"` and `data-testid="landing-signup"` with `aria-label="Sign up"` (Darwaza's markers; there is no `data-btm-label`).

**Do NOT:**
- Add a router, UI kit, CSS framework or any package (W9, R5); add `envDir` or `envPrefix`; set `server.host` (Vite stays on localhost).
- Read `.env.local` anywhere except through `loadEnv` in `vite.config.ts`; print `BTM_API_URL` or any other value from it.
- Use `dangerouslySetInnerHTML` (R40); create any Darwaza screen or copy Darwaza code into `apps/web` (Darwaza's `App` renders them); import Darwaza through a relative path into `darwaza/`; create, edit or delete anything under `darwaza/`; import `@darwaza/web/styles.css`.

**If stuck (after 2 failed attempts):**
- `tsc` cannot find `node:url` or `process` in `vite.config.ts`: check that its first line is exactly `/// <reference types="node" />`.
- `Port 5173 is in use`: close the other Vite (`Get-Process node`), never change the port.
- `Failed to resolve import "@darwaza/web/app"` or `Cannot find module '@darwaza/web/app'`: `darwaza/` is not checked out, or `npm ci` ran before it was. You (not the AI): `git submodule update --init`, then `npm ci`.
- `Invalid hook call` or a warning about two copies of React: check `resolve.dedupe` in `vite.config.ts` (rule 2).
- The proxy question cannot be checked yet (no mock): that is B-T02M's check. Ask Yuvraj only if `npm run dev` itself fails.

**Prompt for your AI (paste as is):**

```text
Task B-T02 from docs/PLAN-B-frontend.md (card "B-T02: web scaffold and hash router").
Files under darwaza/ are read-only: never create, edit or delete anything there and never run a command inside darwaza/; the only submodule command you may run is git submodule status.
Read darwaza/docs/SEAMS.md, section "Web app (@darwaza/web)", for the App props (read only).
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.3, 2.4, 2.6, 2.8, 5.1 and 10.2 ("B-T22b and Vite"). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on Y-T01a's apps/web/package.json (its scripts) and apps/web/tsconfig.json.
Touch only the files in the card's "Files" list. Never edit apps/web/package.json: its scripts already exist.
First write the test table WR1 to WR9 and the routes.ts stub (it keeps the parameter name; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. Copy every UI string exactly from the card.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end run the Done-when commands you can run, list the browser checks for me, and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T03a: SDK steps: ring, ids, targets, inputs and clicks (Thu 12:00–13:30 · ~90 min · PR title "B-T03a SDK steps")

**Why:** the browser SDK records what the user did as steps that never hold a typed value. The input step's fingerprint must equal the one the server stores (EF2), and labels must come only from fixed attributes (W3), or a name or email typed on screen ends up in a ticket.

**Before you start:** B-T01a merged (`fingerprint`, due 11:00); Y-T01b merged (`randomHex`). B-T01b need not be merged: this card uses neither `describe` nor `stepText`. B-T02 gives `WEB_ROUTE_PATHS` and `main.tsx`. Branch: `git fetch origin`; if B-T02 is merged, `git switch -c b/B-T03a-sdk-steps origin/main`; if not, **Stack on `b/B-T02-web-scaffold`**: `git switch -c b/B-T03a-sdk-steps b/B-T02-web-scaffold` (AGENTS R23). Then `npm ci`. When B-T02 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T02 merged`. Open this PR only after B-T02 has merged and you have merged `origin/main` in. If B-T02 is not merged at 12:45, ask Yuvraj and Sachin in the team chat to review it now, and keep going with the checkpoints.

**Files (touch only these):** (Y-T01a added the `typecheck` and `test` scripts to `packages/browser/package.json`; check they are there; if not, stop and tell Yuvraj. Never edit that file.)
- `packages/browser/src/index.ts`, `ids.ts`, `ring.ts`, `targets.ts`, `inputs.ts`, `clicks.ts` (all new)
- `packages/browser/test/ids.test.ts`, `ring.test.ts`, `targets.test.ts`, `inputs.test.ts` (new)
- `apps/web/src/btm.ts` (new; moved here from B-T04 so the page can be checked) and `apps/web/src/main.tsx` (one line: `import './btm.ts';`)

**Interfaces:**
- Consumes: CONTRACTS 3.1 `TraceId`, `SpanId`; 3.2 `FieldKind`; 3.3 (`Target`, steps); 3.9 `EpisodeAccepted`, `Deleted`, `ReportAccepted` (types in the 4.7 declarations); 4.1 `randomHex`, `fingerprint`; 3.12 `EPISODE_MAX_STEPS`, `SECRET_FIELD_RE`, `FLAG_CODE_RE`; 5.1 `WEB_ROUTE_PATHS` (in `btm.ts`).
- Produces in `index.ts` (4.7, exact): `InitOptions`, `Capture`, `SendResult`, `BtmClient`, `init`. `routeTemplateOf`, `matchNavRoute` and `trimEpisode` are added by B-T03b and B-T04.
- Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): these module exports (pure, for tests; not re-exported from `index.ts`):

  ```ts
  // ids.ts
  export function newTraceId(): TraceId;      // randomHex(16)
  export function newSpanId(): SpanId;        // randomHex(8)
  export function newTabId(): string;         // randomHex(8)
  // ring.ts
  export interface Ring<T> { push(item: T): void; all(): T[] }
  export function createRing<T>(max: number): Ring<T>;
  // targets.ts
  export interface TargetSource { readonly tagName: string; getAttribute(name: string): string | null }
  export function targetOf(el: TargetSource): Target;
  // clicks.ts
  export const CLICK_SELECTOR = 'button, a, [role=button], input[type=submit], input[type=checkbox]';
  export const IGNORE_ATTRIBUTE = 'data-btm-ignore';
  export function clickStepOf(el: TargetSource, t: number): ClickStep;
  // inputs.ts
  export function isSecretField(el: TargetSource): boolean;
  export function fieldKindOf(el: TargetSource): FieldKind;
  export function inputStepOf(el: TargetSource, value: string, counts: { pasted: number; edits: number }, t: number): InputStep;
  ```
- `apps/web/src/btm.ts` (CONTRACTS 1.2 and 7.4 "Web build variable", the app's one SDK client): exports one value `btm` of type `BtmClient`.
- **Internal choice:** the attribute `data-btm-ignore` on an element turns off click and input recording inside it. The consent preview (B-T07) and the ticket page carry it, so clicking **Send to developers** is not itself a step of the episode it sends (the 9.2 Done when expects exactly 7 steps).

**Behaviour:**
1. **ids:** `newTraceId` returns `randomHex(16)` (32 hex); `newSpanId` and `newTabId` return `randomHex(8)` (16 hex). Nothing else makes random values (R18).
2. **ring:** keeps the newest `max` items, oldest first; `all()` returns a new array each time (changing it does not change the ring).
3. **targetOf** (3.3, W3). An attribute that is missing **or empty** counts as missing (internal choice).
   - `role`: the `role` attribute; else by lower-cased `tagName`: `input` with lower-cased `type` `submit` → `button`, `checkbox` → `checkbox`, any other `input` → `textbox`; `textarea` → `textbox`; `button` → `button`; `a` → `link`; `select` → `combobox`; anything else → `generic` (internal choice).
   - `label`: `aria-label`, else `(unlabelled)`. `data-btm-label` is never read (Darwaza has none; every Darwaza control has a fixed-text `aria-label`). Never text content, `value` or `placeholder`: `TargetSource` cannot even reach them.
   - `name`: the `name` attribute or `null`; `testId`: `data-testid` or `null`.
   - Key order `role, label, name, testId`.
4. **clickStepOf** returns a click step: `kind` `'click'`, the given `t`, and `targetOf(el)` as `target`, in that key order.
5. **isSecretField** (B5): `type` is `password`, or `autocomplete` is `one-time-code` or starts with `cc-`, or `name` matches `SECRET_FIELD_RE`.
6. **fieldKindOf** (B5): `type` `email` or `autocomplete` `email` → `'email'`; `inputmode` `numeric` or `decimal`, or `data-btm-kind` `number-like` → `'number-like'`; else `'text'`. Attribute values are compared lower-cased and trimmed.
7. **inputStepOf:** for a secret field, `fp` is null and `secret` is `'empty'` when the value is the empty string, else `'filled'`; otherwise `fp` is the `fingerprint` of the value with the kind `fieldKindOf(el)` gives, and `secret` is null. Key order `kind, t, target, fp, secret, pasted, edits`. The value is read only here, in memory, and never stored (B7, W2).
8. **init(options)** (B1, B5, B6, B9, B12), DOM code in `index.ts` (checked by hand, not unit-tested):
   - B1: a module-level client; a second `init` call returns the first client unchanged.
   - The client keeps one step ring made by `createRing` with room for `EPISODE_MAX_STEPS` steps. `t` is always `Math.round(performance.now())`.
   - Listeners on `document` for `input` and `change`, in the capture phase: only for `HTMLInputElement`, `HTMLTextAreaElement` and `HTMLSelectElement` targets, never `type` `checkbox`, `submit` or `button`, and never inside `closest('[data-btm-ignore]')`. `input` adds 1 to that field's `edits`, and also to `pasted` when `inputType` is `insertFromPaste` or `insertFromDrop` (counters in a `WeakMap<Element, { pasted, edits }>`). `change` pushes the step `inputStepOf` makes from the element, its current value, its counters (zero `pasted` and zero `edits` when it has none) and `t`, then deletes the counters.
   - A listener on `document` for `click`, in the capture phase: when the event target is an `Element` not inside `[data-btm-ignore]`, take its closest ancestor-or-self matching `CLICK_SELECTOR`; if there is one, push the step `clickStepOf` makes for it.
   - `steps()` returns the ring's `all()`. `flag(code)` pushes a flag step (`kind` `'flag'`, `t`, `code`) only when `code` matches `FLAG_CODE_RE`; nothing else (B12). `onCapture(listener)` adds the listener to a `Set` and returns a function that removes it; `options.onCapture`, when given, is added the same way.
   - `send`, `discard` and `report` are stubs that return a promise rejected with `new Error('not implemented')` until B-T04 and B-T18. They keep the 4.7 parameter names (unused parameters pass lint, CONTRACTS 2.4) and declare nothing else. Nothing calls them before then.
9. **`apps/web/src/btm.ts`:** `release` is `VITE_GIT_SHA` (read from `import.meta.env`) when that is a non-empty string, else `'dev'`. Read it as `unknown` and narrow it, so there is no `any`. The exported `btm` is the client from `init` with endpoint `/api/btm`, app `darwaza`, that release, and routes `WEB_ROUTE_PATHS`. Internal choice, a dev hook: in dev builds only (`import.meta.env.DEV` is true), also expose the client as `window.btm`, so you can type `btm.steps()` in the DevTools console. Reach `window.btm` through a cast to a type with an optional `btm` field of type `BtmClient`, never through `any`. Vite removes this branch from production builds.

**Tests:** in `packages/browser/test/`. Each test file imports from `../src/<module>.ts`; TG12 and TG13 (in `targets.test.ts`) import `clickStepOf` and `CLICK_SELECTOR` from `../src/clicks.ts`. `src(tag, attrs)` and `EMAIL_SRC` are written into `targets.test.ts` and into `inputs.test.ts`, the two files that use them (each copy is used by its own test file, AGENTS R14); `ids.test.ts` and `ring.test.ts` declare neither (an unused helper fails `noUnusedLocals`, CONTRACTS 2.3). `src(tag, attrs)` returns a `TargetSource` whose `tagName` is `tag` and whose `getAttribute(n)` gives `attrs[n]`, or null when `attrs` has no such key. `E` is the 8.2 sample `fixtures/episodes/hero.sample.json`: TG12 and IK11 each read it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')` and parse it with a type assertion to `Episode` (CONTRACTS 2.4); never at module top level. Not a conflict: a helper used by one test file may live in that file (AGENTS R14), and `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only). `EMAIL_SRC` is `src('INPUT', { type: 'email', autocomplete: 'email', name: 'email', 'aria-label': 'Email', 'data-testid': 'signin-email' })` (the exact attributes of Darwaza's sign-in Email box).

| Test | Input | Exact expected output |
|---|---|---|
| ID1 | `newTraceId()` | matches `TRACE_ID_RE` |
| ID2 | `newSpanId()` and `newTabId()` | each matches `/^[0-9a-f]{16}$/` |
| ID3 | two calls of `newTraceId()` | different strings |
| RG1 | `createRing(3)`, push 1, 2, 3, 4, 5, then `all()` | `[3, 4, 5]` |
| RG2 | `createRing(3)`, push 1; `a = all()`; `a.push(9)`; `all()` | `[1]` |
| RG3 | `createRing(50)`, push 0 to 49, `all()` | length 50, first `0`, last `49` |
| RG4 | `createRing(5).all()` | `[]` |
| TG1 | `targetOf(EMAIL_SRC)` | `{ role: 'textbox', label: 'Email', name: 'email', testId: 'signin-email' }` |
| TG2 | `targetOf(src('BUTTON', { 'aria-label': 'Sign in', 'data-testid': 'signin-submit' }))` | `{ role: 'button', label: 'Sign in', name: null, testId: 'signin-submit' }` |
| TG3 | `targetOf(src('A', { href: '#/signin', 'aria-label': 'Sign in', 'data-testid': 'landing-signin' }))` | `{ role: 'link', label: 'Sign in', name: null, testId: 'landing-signin' }` |
| TG4 | `targetOf(src('INPUT', { type: 'submit' }))` | `{ role: 'button', label: '(unlabelled)', name: null, testId: null }` |
| TG5 | `targetOf(src('INPUT', { type: 'checkbox', 'aria-label': 'Remember me' }))` | `{ role: 'checkbox', label: 'Remember me', name: null, testId: null }` |
| TG6 | `targetOf(src('SELECT', { name: 'head', 'aria-label': 'What for', 'data-testid': 'dues-head' }))` | `{ role: 'combobox', label: 'What for', name: 'head', testId: 'dues-head' }` |
| TG7 | `targetOf(src('DIV', { role: 'button', 'aria-label': 'Close' }))` | `{ role: 'button', label: 'Close', name: null, testId: null }` |
| TG8 | `targetOf(src('BUTTON', { 'data-btm-label': '', 'aria-label': '' }))` | `{ role: 'button', label: '(unlabelled)', name: null, testId: null }` |
| TG9 | `targetOf(src('TEXTAREA', {}))` | `{ role: 'textbox', label: '(unlabelled)', name: null, testId: null }` |
| TG10 | `targetOf(src('SPAN', {}))` | `{ role: 'generic', label: '(unlabelled)', name: null, testId: null }` |
| TG11 | `targetOf(src('BUTTON', { 'data-btm-label': 'Pay', 'aria-label': 'Pay now' }))` | `label` `'Pay now'` (`data-btm-label` is ignored) |
| TG12 | `clickStepOf(src('BUTTON', { 'aria-label': 'Sign in', 'data-testid': 'signin-submit' }), 6480)` | deep-equals `E.steps[4]` |
| TG13 | `CLICK_SELECTOR` | `'button, a, [role=button], input[type=submit], input[type=checkbox]'` |
| IK1 | `isSecretField(src('INPUT', { type: 'password' }))` | `true` |
| IK2 | `isSecretField(src('INPUT', { autocomplete: 'one-time-code' }))` | `true` |
| IK3 | `isSecretField(src('INPUT', { autocomplete: 'cc-number' }))` | `true` |
| IK4 | `isSecretField(src('INPUT', { name: 'otp' }))` | `true` |
| IK5 | `isSecretField(EMAIL_SRC)` | `false` |
| IK6 | `isSecretField(src('INPUT', { name: 'passId' }))` | `true` (`SECRET_FIELD_RE` matches "pass") |
| IK7 | `fieldKindOf(src('INPUT', { type: 'email' }))` | `'email'` |
| IK8 | `fieldKindOf(src('INPUT', { autocomplete: 'email' }))` | `'email'` |
| IK9 | `fieldKindOf(src('INPUT', { inputmode: 'decimal', 'data-btm-kind': 'number-like' }))` | `'number-like'` |
| IK10 | `fieldKindOf(src('INPUT', { autocomplete: 'name' }))` | `'text'` |
| IK11 | `inputStepOf(EMAIL_SRC, 'Tanvi.Rathod@Outlook.com', { pasted: 0, edits: 1 }, 6020)` | deep-equals `E.steps[3]` (EF2) |
| IK12 | `JSON.stringify` of IK11's result | contains none of `Tanvi`, `tanvi`, `Rathod`, `rathod`, `Outlook`, `outlook` |
| IK13 | `inputStepOf(src('INPUT', { type: 'password', 'aria-label': 'Password' }), 'hunter2', { pasted: 0, edits: 7 }, 100)` | `{ kind: 'input', t: 100, target: { role: 'textbox', label: 'Password', name: null, testId: null }, fp: null, secret: 'filled', pasted: 0, edits: 7 }` |
| IK14 | the same with value `''` | `secret: 'empty'`, `fp: null` |
| IK15 | `Object.keys` of IK11's result | `['kind', 't', 'target', 'fp', 'secret', 'pasted', 'edits']` |

**Steps:**
- [ ] Write the four test files and the five pure modules as stubs (exact signatures, bodies `throw new Error('not implemented')`; `CLICK_SELECTOR` and `IGNORE_ATTRIBUTE` already hold their values). Stubs keep the parameter names and import only the types their signatures use; each value import (`randomHex`, `fingerprint`, `SECRET_FIELD_RE`, `targetOf`) arrives with the rule that first uses it (`noUnusedLocals`). `npm run typecheck` and `npm run lint` pass; `npm test -w @btm/browser` fails with `not implemented` only, except TG13 (a constant), which passes. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T03a: ids, ring, targets and input tests and stubs
Changed:
- packages/browser/test/ids.test.ts, ring.test.ts, targets.test.ts, inputs.test.ts: ID, RG, TG and IK rows
- packages/browser/src/ids.ts, ring.ts, targets.ts, clicks.ts, inputs.ts: stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> the new tests fail with not implemented, except TG13 (constant), which passes
Please run:
  git add packages/browser/src/ids.ts packages/browser/src/ring.ts packages/browser/src/targets.ts packages/browser/src/clicks.ts packages/browser/src/inputs.ts packages/browser/test/ids.test.ts packages/browser/test/ring.test.ts packages/browser/test/targets.test.ts packages/browser/test/inputs.test.ts
  git status
  git commit -m "test(browser): B-T03a pin ids, ring, targets and input steps"
  git push -u origin b/B-T03a-sdk-steps
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: ID and RG rows pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T03a: ids and step ring
Changed:
- packages/browser/src/ids.ts: newTraceId, newSpanId, newTabId (rule 1)
- packages/browser/src/ring.ts: createRing (rule 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> ID1–ID3 and RG1–RG4 pass
Please run:
  git add packages/browser/src/ids.ts packages/browser/src/ring.ts
  git status
  git commit -m "feat(browser): B-T03a ids and step ring"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 3 and 4: TG rows pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T03a: targets and click steps
Changed:
- packages/browser/src/targets.ts: targetOf (rule 3)
- packages/browser/src/clicks.ts: clickStepOf (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> TG1–TG13 pass
Please run:
  git add packages/browser/src/targets.ts packages/browser/src/clicks.ts
  git status
  git commit -m "feat(browser): B-T03a targets and click steps"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 to 7: IK rows pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T03a: secret fields, kinds and input steps
Changed:
- packages/browser/src/inputs.ts: isSecretField, fieldKindOf, inputStepOf (rules 5 to 7)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> IK1–IK15 pass
Please run:
  git add packages/browser/src/inputs.ts
  git status
  git commit -m "feat(browser): B-T03a secret fields, kinds and input steps"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 8 and 9 (`main.tsx` and `routes.ts` come from B-T02 and are on this branch); `npm run typecheck`, `npm run lint` and `npm run check` pass; hand check below. **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of B-T03a: init with input and click listeners
Changed:
- packages/browser/src/index.ts: init and the 4.7 exports (rule 8)
- apps/web/src/btm.ts: the app's btm client (rule 9)
- apps/web/src/main.tsx: one line, import './btm.ts';
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; the hand check is listed for you
Please run:
  git add packages/browser/src/index.ts apps/web/src/btm.ts apps/web/src/main.tsx
  git status
  git commit -m "feat(browser): B-T03a init with input and click listeners"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: do the hand check, then open the PR "B-T03a SDK steps" by 13:10 (`gh pr create --base main --web`), after B-T02 has merged and you merged `origin/main` in. Ask Yuvraj or Sachin to review. It must merge by 13:30 (CONTRACTS 10.3). Then start B-T02M from `origin/main` until lunch.

**Done when:**
- `npm run check` exits 0; `npm test -w @btm/browser` lists ID1 to ID3, RG1 to RG4, TG1 to TG13, IK1 to IK15, all passing.
- Hand check (you run `npm run dev` in a second terminal; the AI never runs it; no API needed): open `http://localhost:5173/`, click **Sign in**, then in the DevTools console run `btm.steps()`. It shows exactly one `click` step with `target` `{ role: 'link', label: 'Sign in', name: null, testId: 'landing-signin' }`. Run `btm.flag('NO_SUCH_ID')`, `btm.flag('bad code')`, then `btm.steps()`: one new `flag` step only.
- `Select-String -CaseSensitive -Path packages/browser/src/*.ts -Pattern 'innerText|textContent|\.placeholder|localStorage|sessionStorage|document\.cookie|sendBeacon|Math\.random|Date\.now'` prints nothing.

**Do NOT:**
- Read `innerText`, `textContent`, `placeholder`, cookies or storage; store `value` anywhere (B7, W2, W3).
- Send anything over the network in this task (B14); add `sendBeacon` or a `pagehide` handler.
- Use `Date.now()` or `Math.random()` (R8, R18); import `node:*` in `packages/browser/src` (W1).

**If stuck (after 2 failed attempts):**
- IK11 differs from `E.steps[3]`: compare `JSON.stringify` of both; the difference is almost always key order (rule 7) or a missing `autocomplete` in `EMAIL_SRC`.
- `window.btm` is undefined in the console: check that `main.tsx` imports `./btm.ts` and that you are on the dev server, not `npm run preview`.
- `tsc` complains about `import.meta.env` in `btm.ts`: the `@btm/web` tsconfig has `"types": ["vite/client"]` (CONTRACTS 2.3); ask Yuvraj if it does not.

**Prompt for your AI (paste as is):**

```text
Task B-T03a from docs/PLAN-B-frontend.md (card "B-T03a: SDK steps: ring, ids, targets, inputs and clicks").
Files under darwaza/ are read-only: never create, edit or delete anything there and never run a command inside darwaza/; the only submodule command you may run is git submodule status.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.3, 2.4, 3.1, 3.2, 3.3, 3.9 (EpisodeAccepted, Deleted and ReportAccepted, which the 4.7 declarations name), 3.12, 4.1 (ids.ts and fingerprint.ts), 4.7 (the index.ts declarations and rules B1 to B14), 5.1, 7.4 ("Web build variable", for btm.ts) and 8.2. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on packages/shared (types.ts, constants.ts, ids.ts, fingerprint.ts), Y-T01a's packages/browser/package.json and tsconfig.json, and B-T02's apps/web/src/main.tsx and routes.ts, which are on this branch. If main.tsx is missing when you reach checkpoint 5, stop and tell me.
Touch only the files in the card's "Files" list.
First write the four test files from the card's table, plus stub modules that throw new Error('not implemented'). Stubs keep the parameter names (unused parameters pass lint, CONTRACTS 2.4) and import only the types their signatures use; each value import comes with the rule that first uses it. Run npm test -w @btm/browser and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps and Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/browser, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end run the Done-when commands you can run, list the browser checks for me, and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T02M: mock API, Thursday routes (Thu 14:15–15:00 · ~45 min · PR title "B-T02M mock API")

**Why:** you build the consent preview and the ticket page against this mock on Thursday, before any stack has real data, and never wait for anyone's deploy (CONTRACTS 9.2). The mock answers `/api/btm/*` itself from the sample fixtures and forwards every `/api/app/*` request to Darwaza's real local API on `127.0.0.1:8780` (`npm run local -w @darwaza/api`), adding the `x-btm-*` headers a BTM stack would add. Saturday tasks add only `/api/btm/*` rows (reports, playground); the `/api/app/*` rows that B-T19, B-T20 and B-T21b used to add are answered by Darwaza through the forward.

**Before you start:** B-T02 merged (`vite.config.ts` proxy, used by the Done-when browser check). Y-T01b merged (the three `hero.sample.json` files). Branch: `git fetch origin`, then `git switch -c b/B-T02M-mock origin/main` (the `<ID>-<slug>` pattern of REPO-SETUP 6.1; CONTRACTS 10.2), then `npm ci`. Start it as soon as B-T03a's PR is open (about 13:10), while B-T03a is in review, and finish it after lunch. Due **merged at 15:00** (CONTRACTS 10.3): open the PR by 14:40 and ask the reviewer at once. B-T03b stacks on this branch while the PR is open; B-T04's hand check needs the mock. The Done-when browser check also needs Darwaza's local API: you run `npm run local -w @darwaza/api` in its own terminal; it prints `Darwaza local API on http://127.0.0.1:8780 (in-memory table, 2 seeded residents)`. The AI never runs it.

**Files (touch only these):**
- `apps/web/mock/server.ts` (new): the `node:http` listener
- `apps/web/mock/routes.ts` (new, CONTRACTS 1.2): the pure answer function, so it can be tested without a network
- `apps/web/test/mock.test.ts` (new)

**Interfaces:**
- Consumes: CONTRACTS 9.2 rows for `/api/btm/episodes`, tickets GET and DELETE, analyze and "anything else" (the `/api/app/*` rows are replaced by the forward and `decorateAppReply` below), 5.4 `ERROR_MESSAGES`, 3.12 `TRACE_ID_RE`, `EPISODE_MAX_BYTES`, `HEADER_REF`, `HEADER_STATUS`, `HEADER_CACHE`; types 3.1 `JsonValue`, 3.3 `Episode`, 3.7 `CauseReport`, 3.9 `Ticket`; the three sample fixtures (8.2 to 8.4). `EMAIL_RE` is not used.
- Produces, in `mock/routes.ts`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it):

  ```ts
  export interface MockFixtures { ticket: Ticket; report: CauseReport; episode: Episode }
  export interface MockState { deleted: boolean; analysed: boolean; episode: Episode }
  export interface MockRequest { method: string; path: string; headers: Record<string, string | undefined>; body: string }
  export interface MockReply { status: number; headers: Record<string, string>; body: JsonValue; delayMs: number }
  export interface UpstreamReply { status: number; headers: Record<string, string>; body: string }
  export const HERO_REF = '4bf92f3577b34da6a3ce929d0e0e4736';
  export const DARWAZA_LOCAL_ORIGIN = 'http://127.0.0.1:8780';
  export function createMockState(fixtures: MockFixtures): MockState;
  export function mockAnswer(state: MockState, fixtures: MockFixtures, req: MockRequest, nowEpochMs: number): MockReply;
  export function isAppPath(path: string): boolean;
  export function decorateAppReply(req: MockRequest, upstream: UpstreamReply): UpstreamReply;
  ```
  `MockState` has no `passes` and no `passCounter`: Darwaza answers the guest routes. No route reads `nowEpochMs` any more (Darwaza answers dues through the forward); keep the parameter so every `mockAnswer` call keeps its shape (unused parameters pass lint, CONTRACTS 2.4).

**Behaviour:**
1. Both files start with `/// <reference types="node" />` (9.2). `routes.ts` uses no `node:*` import, so tests can call it directly.
2. **Every reply** has the header `content-type` with the value `application/json; charset=utf-8`, plus the row's extra headers; `delayMs` is 0 except the first analyze. A 4xx body holds `code` and `message`, where `message` is `ERROR_MESSAGES[code]`. A route reads `body` with `JSON.parse` into a value typed `unknown` and narrows it before use (CONTRACTS 2.4); when `JSON.parse` throws, the body is "not JSON".
3. **`isAppPath(path)`** is true exactly when `path` starts with `/api/app/`. `DARWAZA_LOCAL_ORIGIN` is `http://127.0.0.1:8780`. `mockAnswer` never answers `/api/app/*` itself (server.ts forwards them, rule 10); if called with one it falls through to rule 9.
4. **`decorateAppReply(req, upstream)`** (pure; never changes `upstream`) returns a new object with `upstream.status`, a copy of `upstream.headers` and `upstream.body`, then applies the first case that matches. The upstream code is: `JSON.parse(upstream.body)` in a try/catch, typed `unknown`; its `code` property when it is a non-null object whose `code` is a string; else none.
   - (a) status 500 → `body` becomes `JSON.stringify({ message: 'Something went wrong', ref: HERO_REF })` and header `HEADER_REF` (`x-btm-ref`) = `HERO_REF`.
   - (b) `req.method` `POST`, `req.path` `/api/app/signin`, status 404, code `NO_SUCH_ID` → read `email` from `req.body` (`JSON.parse` in a try/catch, narrowed to a string): exactly `quota@example.com` → header `HEADER_STATUS` (`x-btm-status`) = `quota`; exactly `notstored@example.com` → `x-btm-status` = `not-stored`; anything else → `x-btm-ref` = `HERO_REF`.
   - (c) `req.method` `POST`, `req.path` `/api/app/signup`, status 400, code `DISPOSABLE_EMAIL` → `x-btm-ref` = `HERO_REF`.
   - (d) otherwise nothing changes.
5. **`POST /api/btm/episodes`:** UTF-8 bytes of `body` over `EPISODE_MAX_BYTES` → 413 `TOO_LARGE`; not JSON → 400 `BAD_JSON`; `v !== 1` or `traceId` fails `TRACE_ID_RE` → 400 `BAD_EPISODE`; `traceId !== HERO_REF` or `deleted` → 404 `NO_SUCH_TICKET`; otherwise 201 `{"ok":true,"ticket":<traceId>}`, and the parsed body becomes `state.episode`.
6. **`GET /api/btm/tickets/{id}`** (`id` is the path segment): fails `TRACE_ID_RE` → 400 `BAD_ID`; not `HERO_REF` or `deleted` → 404 `NO_SUCH_TICKET`; otherwise 200 with `fixtures.ticket`, its `episode` replaced by `state.episode` and its `analysis` set to `fixtures.report` when `state.analysed` is true, else null (same key order as 8.4).
7. **`DELETE /api/btm/tickets/{id}`:** `BAD_ID` as above; `HERO_REF` and not `deleted` → 200 `{"deleted":3}`, and `state.deleted` becomes true; otherwise 200 `{"deleted":0}`.
8. **`POST /api/btm/tickets/{id}/analyze`:** `BAD_ID`; not `HERO_REF` or `deleted` → 404 `NO_SUCH_TICKET`; `analysed` false → `delayMs` 1500, `state.analysed` becomes true, 200 with `fixtures.report` and `x-btm-cache: miss`; `analysed` true → 200 at once with `x-btm-cache: hit`.
9. **Anything else** → 404 `{"code":"NOT_FOUND","message":"No such route"}`. (Saturday tasks add only `/api/btm/reports` and `/api/btm/playground`; every `/api/app/*` path is forwarded to Darwaza by server.ts.)
10. **`server.ts`:** reads the three `hero.sample.json` files once at start with `readFileSync(fileURLToPath(new URL('../../../fixtures/<folder>/hero.sample.json', import.meta.url)), 'utf8')` and parses each with a type assertion to `Ticket`, `CauseReport` or `Episode` (CONTRACTS 2.4); `createServer` listening on `127.0.0.1` port 8787 only; prints `mock API on http://127.0.0.1:8787`. The request listener is not async: it collects the body as UTF-8 text from the request's `data` and `end` events, then answers. It calls `mockAnswer` with the state, the fixtures, a `MockRequest` built from the request (its method, its path, its headers with an array value reduced to its first item, so the forward can copy `x-darwaza-user`; Node already gives header names in lower case; and the body text) and `Date.now()` (server time, not a step time); waits `delayMs` with `setTimeout`; writes the reply; prints `<METHOD> <path> -> <status>` (no body, no header values). When `isAppPath(<the path>)` is true, the listener forwards instead of calling `mockAnswer` (internal choice, Samarth's): it calls the global `fetch` with `DARWAZA_LOCAL_ORIGIN + req.url` (path and query), the same method, a headers object holding only `content-type` and `x-darwaza-user` copied from the request when present, and the body text as `body` (no `body` for `GET` and `HEAD`). On the response it reads the status, the `content-type` header (default `application/json; charset=utf-8`) and the body text, passes `{ status, headers: { 'content-type': <that> }, body: <text> }` and the `MockRequest` to `decorateAppReply`, writes the result, and prints `<METHOD> <path> -> <status>`. When the fetch rejects (Darwaza's local API is not running) it replies 502 with `content-type: application/json; charset=utf-8` and body `{"message":"Bad Gateway"}`, and prints `<METHOD> <path> -> 502 (start Darwaza: npm run local -w @darwaza/api)`. The listener stays non-async: chain `.then(...)` and end with `.catch(...)` so no promise floats. Never print a forwarded body or header value. Every other path goes to `mockAnswer` as before.

**Tests:** `apps/web/test/mock.test.ts` (first line `/// <reference types="node" />`; it imports `../mock/routes.ts`). `F` holds the three sample fixtures: a small helper in the test file, called inside each test, reads them as in rule 10 (folders `tickets`, `reports` and `episodes`, path `'../../../fixtures/<folder>/hero.sample.json'` from `apps/web/test/`) and parses each with a type assertion to `Ticket`, `CauseReport` or `Episode` (CONTRACTS 2.4); never at module top level. Each row starts from a fresh `createMockState(F)`; `req(method, path, body)` is a helper that builds a `MockRequest` with empty `headers`; every `mockAnswer` call gets `NOW`, which is 1797517800000. Not a conflict: helpers used by one test file live in that file (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4); `apps/web/mock` runs in Node (W1); the mock's `Date.now()` is server time, not a step time (W4). The test file also imports `decorateAppReply`, `isAppPath` and `DARWAZA_LOCAL_ORIGIN` from `../mock/routes.ts`, and has a helper `UP(status, body)` that returns `{ status, headers: { 'content-type': 'application/json; charset=utf-8' }, body }`. One `test()` per row. Deleted: rows MK1 to MK10 (the mock no longer answers sign-up and sign-in itself; Darwaza does, through the forward); rows DC1 to DC11 replace them.

| Test | Request(s) | Exact expected output |
|---|---|---|
| DC1 | `decorateAppReply(req('POST', '/api/app/signin', '{"email":"Test.User@Example.com"}'), UP(404, '{"code":"NO_SUCH_ID","message":"No account with this email"}'))` | `status` 404; `body` the same string; `headers['x-btm-ref']` `'4bf92f3577b34da6a3ce929d0e0e4736'`; `headers['content-type']` `'application/json; charset=utf-8'`; no `x-btm-status` key |
| DC2 | as DC1 with email `quota@example.com` | `headers['x-btm-status']` `'quota'`; no `x-btm-ref` key |
| DC3 | as DC1 with email `notstored@example.com` | `headers['x-btm-status']` `'not-stored'`; no `x-btm-ref` key |
| DC4 | signin body `'{"email":"kiran.rao@example.com"}'` with `UP(200, '{"userId":"u_2b8d4f6a1c3e5079","name":"Kiran Rao","flat":"D-449"}')` | deep-equals that `UP(...)` value |
| DC5 | `req('POST', '/api/app/signup', '{"email":"someone@mailinator.com","name":"Asha"}')` with `UP(400, '{"code":"DISPOSABLE_EMAIL","message":"Disposable email addresses are not allowed"}')` | `status` 400; `body` the same string; `headers['x-btm-ref']` `HERO_REF` |
| DC6 | signup body `'{"email":"taken@example.com","name":"Asha"}'` with `UP(409, '{"code":"ALREADY_REGISTERED","message":"This email is already registered"}')` | deep-equals the `UP(...)` value |
| DC7 | `req('GET', '/api/app/me', '')` with `UP(500, '{"message":"Something went wrong"}')` | `status` 500; `JSON.parse(body)` deep-equals `{ message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' }`; `headers['x-btm-ref']` `HERO_REF` |
| DC8 | signin body `'{"email":"not-an-email"}'` with `UP(400, '{"code":"BAD_EMAIL","message":"Enter a valid email address"}')` | deep-equals the `UP(...)` value |
| DC9 | keep DC1's `UP(...)` in a const `u`, call as DC1 | `Object.hasOwn(u.headers, 'x-btm-ref')` is `false` (input not changed) |
| DC10 | `isAppPath` of `'/api/app/signin'`, `'/api/app/guests/p_0123456789abcdef/pass'`, `'/api/btm/episodes'`, `'/api/app'`, `'/api/application'` | `true`, `true`, `false`, `false`, `false` |
| DC11 | `DARWAZA_LOCAL_ORIGIN` | `'http://127.0.0.1:8780'` |
| MK11 | `GET /api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736` | 200; body deep-equals `{ ...F.ticket, analysis: null }` |
| MK12 | `POST .../4bf92f3577b34da6a3ce929d0e0e4736/analyze` twice, then the GET of MK11 | first: 200, `delayMs` 1500, `x-btm-cache` `'miss'`, body deep-equals `F.report`; second: `delayMs` 0, `'hit'`; GET: `analysis` deep-equals `F.report` |
| MK13 | `DELETE /api/btm/tickets/<HERO_REF>` twice, then the GET | `{ deleted: 3 }`; `{ deleted: 0 }`; GET 404 `{ code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' }` |
| MK14 | `POST /api/btm/episodes` with `JSON.stringify(F.episode)`; then `'{"v":2}'`; then `'a'.repeat(8193)` | 201 `{ ok: true, ticket: HERO_REF }`; 400 `BAD_EPISODE`; 413 `TOO_LARGE` |
| MK15 | `GET /api/btm/tickets/xyz` | 400; `{ code: 'BAD_ID', message: 'That id is not valid' }` |
| MK16 | `GET /api/nothing` | 404; `{ code: 'NOT_FOUND', message: 'No such route' }` |
| MK17 | every reply of MK11 to MK16 | `headers['content-type']` `'application/json; charset=utf-8'` |
| MK18 | MK14's first request, then the GET of MK11 | GET body `episode` deep-equals `F.episode` |

**Steps:**
- [ ] Test file and `routes.ts` stubs (`createMockState`, `mockAnswer`, `isAppPath` and `decorateAppReply` throw `not implemented`; `HERO_REF` and `DARWAZA_LOCAL_ORIGIN` already hold their values; parameter names kept; only the types the signatures use are imported). Typecheck and lint pass; DC1–DC10 and MK11–MK18 fail with `not implemented`; DC11 (a constant) passes. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T02M: mock API tests and stubs
Changed:
- apps/web/test/mock.test.ts: DC1–DC11, MK11–MK18
- apps/web/mock/routes.ts: the card's types, HERO_REF, DARWAZA_LOCAL_ORIGIN, and the createMockState, mockAnswer, isAppPath and decorateAppReply stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> DC1–DC10 and MK11–MK18 fail with not implemented; DC11 passes
Please run:
  git add apps/web/mock/routes.ts apps/web/test/mock.test.ts
  git status
  git commit -m "test(web): B-T02M pin the mock API answers"
  git push -u origin b/B-T02M-mock
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 to 4: DC1 to DC11 and MK16 pass. These rules are one slice of about 60 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T02M: app forward rules and x-btm decorations
Changed:
- apps/web/mock/routes.ts: createMockState, reply headers, isAppPath, decorateAppReply (rules 2 to 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> DC1–DC11 and MK16 pass
Please run:
  git add apps/web/mock/routes.ts
  git status
  git commit -m "feat(web): B-T02M app forward rules and x-btm decorations"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 to 9: all MK rows pass. These rules are one slice of about 60 lines (one short branch per route), under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T02M: mock episodes, tickets and analyze
Changed:
- apps/web/mock/routes.ts: episodes, ticket GET and DELETE, analyze, anything else (rules 5 to 9)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> DC1–DC11 and MK11–MK18 pass
Please run:
  git add apps/web/mock/routes.ts
  git status
  git commit -m "feat(web): B-T02M mock episodes, tickets and analyze"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 10; `npm run typecheck`, `npm run lint` and `npm run check` pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T02M: mock server with the Darwaza forward
Changed:
- apps/web/mock/server.ts: the node:http listener on 127.0.0.1:8787 and the /api/app forward to 127.0.0.1:8780 (rule 10)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0
Please run:
  git add apps/web/mock/server.ts
  git status
  git commit -m "feat(web): B-T02M mock server with the Darwaza forward"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T02M mock API" by 14:40 (`gh pr create --base main --web`) and request the reviewer of the day at once; merged by 15:00 (CONTRACTS 10.3). If the PR is not open by 14:40, cut nothing: open it at once and go on with B-T03b, stacked on this branch. As soon as B-T02M is approved, ask Yuvraj in the team chat to merge it (only he can merge).

**Done when:**
- `npm run check` exits 0; DC1 to DC11 and MK11 to MK18 pass.
- (You run these, each in its own terminal; the AI never runs them.) Terminal 0: `npm run local -w @darwaza/api` prints `Darwaza local API on http://127.0.0.1:8780 (in-memory table, 2 seeded residents)`. Terminal 1: `npm run mock` prints `mock API on http://127.0.0.1:8787`. Terminal 2: the dev server pointed at the mock ("Running things on your machine"). In the DevTools console: `await (await fetch('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736')).json()` returns the ticket and the mock prints `GET /api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736 -> 200`; then `(await fetch('/api/app/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'Test.User@Example.com' }) })).headers.get('x-btm-ref')` returns `'4bf92f3577b34da6a3ce929d0e0e4736'`, the mock prints `POST /api/app/signin -> 404` and the Darwaza terminal prints `POST /api/app/signin -> 404`.

**Do NOT:** import `@btm/node`, `@btm/replay`, `@btm/causes` or any AWS SDK; import anything from `@darwaza/*` or a path under `darwaza/` (the mock reaches Darwaza only over HTTP at `DARWAZA_LOCAL_ORIGIN`); forward any path that does not start with `/api/app/`; copy Darwaza route logic into the mock; print a forwarded body or header value; add Express or any package; bind to `0.0.0.0`; write files; print a request body (9.2 Do NOT).

**If stuck (after 2 failed attempts):** Windows path errors: build every path with `new URL('../../../fixtures/...', import.meta.url)` and `fileURLToPath`, never by joining strings (9.2 If stuck). `EADDRINUSE`: another mock is running; close it (`Get-Process node`). Still stuck: post the R44 summary to Yuvraj; meanwhile point the dev server at `btm-b`. `-> 502` lines for `/api/app/*` in the mock terminal: Darwaza's local API is not running; you start `npm run local -w @darwaza/api` in another terminal. Every sign-in answers 404 locally: Darwaza's in-memory table starts with no accounts; sign up first (restarting `npm run local` empties it).

**Prompt for your AI (paste as is):**

```text
Task B-T02M from docs/PLAN-B-frontend.md (card "B-T02M: mock API, Thursday routes").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10; apps/web/mock runs in Node, W1). Then read docs/CONTRACTS.md section 0, and sections 1.2, 2.4, 3.1, 3.3, 3.7, 3.9, 3.12, 5.3.7 to 5.3.10, 5.4, 8.1 to 8.4 and 9.2. Open another section of docs/CONTRACTS.md only if this card names it. Where CONTRACTS 9.2 lists /api/app/* rows, this card's rules 3, 4 and 10 and rows DC1 to DC11 apply instead. Files under darwaza/ are read-only; never run a command inside darwaza/.
The card builds on Y-T01a's apps/web/package.json (the mock script) and apps/web/tsconfig.json, packages/shared types.ts and constants.ts, and Y-T01b's fixtures/tickets, fixtures/reports and fixtures/episodes hero.sample.json.
Touch only apps/web/mock/server.ts, apps/web/mock/routes.ts and apps/web/test/mock.test.ts.
First write the test rows DC1 to DC11 and MK11 to MK18 and the routes.ts stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps and Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local; I run them in other terminals.
At the end run the Done-when commands you can run and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T03b: SDK fetch wrapper (Thu 15:00–15:30 · ~30 min · PR title "B-T03b SDK fetch wrapper")

**Why:** the fetch wrapper adds the `traceparent` header that joins the browser's steps to the server's capsule, and records each `/api/app/*` request as a step with the `x-btm-ref` it got back. It must never touch other origins or the BTM API itself (B2).

**Before you start:** B-T03a merged (due 13:30). B-T02M need not be merged: every test here is pure (fakes, no network); only the Done-when hand check needs the mock. Branch: `git fetch origin`; if B-T02M is merged, `git switch -c b/B-T03b-fetch-wrapper origin/main`; if its PR is still open, **Stack on `b/B-T02M-mock`**: `git switch -c b/B-T03b-fetch-wrapper b/B-T02M-mock` (AGENTS R23), then `git merge --no-edit origin/main` so B-T03a's merge is in. Then `npm ci`. If B-T03a is not merged at 15:00: post "B-T03b waits for B-T03a" in the team chat, ask Yuvraj or Sachin to review it at once, and stack on `b/B-T03a-sdk-steps` instead (the lettered-part rule of AGENTS R23). When the card you stacked on merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message, for example `committed. B-T02M merged`. Open this PR only after that card has merged. Do the hand check once B-T02M is merged into this branch.

**Files (touch only these):**
- `packages/browser/src/fetch-wrapper.ts` (new), `packages/browser/src/index.ts`
- `packages/browser/test/fetch-wrapper.test.ts` (new)

**Interfaces:**
- Consumes: CONTRACTS 4.7 B2, B3; 4.1 `formatTraceparent`, `isTraceId`; 3.12 `HEADER_REF`, `HEADER_TRACEPARENT`.
- Produces: `routeTemplateOf(path)` (4.7, re-exported from `index.ts`). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), in `fetch-wrapper.ts`:

  ```ts
  export interface FetchHost { fetch: typeof fetch }
  export interface WrapOptions { pageOrigin: string; endpoint: string; now: () => number; onRequest: (step: RequestStep, traceId: TraceId) => void }
  export function routeTemplateOf(path: string): string;
  export function shouldTrace(url: string, pageOrigin: string, endpoint: string): boolean;
  export function requestStepOf(method: string, path: string, status: number, startT: number, endT: number, spanId: SpanId, refHeader: string | null): RequestStep;
  export function installFetchWrapper(host: FetchHost, options: WrapOptions): void;
  ```

**Behaviour:**
1. **routeTemplateOf:** split on `/`; every segment that is not empty and does not match `/^[a-z-]+$/` becomes `:param`; empty segments stay empty; join with `/`.
2. **shouldTrace:** `u` is `url` resolved against `pageOrigin` (`new URL(url, pageOrigin)`); true only when `u.origin` equals `pageOrigin`, and `u.pathname` starts with `/api/` and does not start with `endpoint` followed by `/`.
3. **requestStepOf** returns a request step with these keys, in this order: `kind` `'request'`; `t` is `startT`; `method` is `method` upper-cased; `route` is `routeTemplateOf(path)`; `status`; `ms` is `endT` minus `startT`; `spanId`; `ref` is `refHeader` when `isTraceId(refHeader)` is true, else null.
4. **installFetchWrapper:** wraps `host.fetch` once per host (a module-level `WeakSet` of wrapped hosts; a second call does nothing). The wrapper:
   - passes the call through unchanged when the input is a `Request` object (internal choice; our code always passes a string) or when `shouldTrace` is false for the input as a string, the page origin and the endpoint;
   - otherwise makes a new trace id with `newTraceId()` and a new span id with `newSpanId()`, copies `init.headers` into a new `Headers` object, sets `traceparent` on it to `formatTraceparent(traceId, spanId)`, and calls the original fetch with the other fields of `init` and those headers;
   - it reads `startT` from `options.now()` before the call. On the response it reads `endT` from `options.now()` and calls `onRequest` with two arguments: the step `requestStepOf` makes from the method (`init.method`, or `'GET'` when there is none), the pathname of `u`, the response status, `startT`, `endT`, the span id and the response's `HEADER_REF` header (null when absent); and the trace id. `u` is the request URL resolved against `options.pageOrigin` (as in `shouldTrace`). Then it returns the response unchanged;
   - when the call rejects: `onRequest` with status 0 and `ref` null, then rethrows the same error.
5. **index.ts:** `init` calls `installFetchWrapper` with `window` as the host and these options: `pageOrigin` is `location.origin`, `endpoint` is `options.endpoint`, `now` returns `Math.round(performance.now())`, and `onRequest` pushes the step onto the ring. `onRequest` keeps no trace id in this card: B-T18 adds `lastTraceId` (for `report()`, B13) together with its first reader. Export `routeTemplateOf` from `index.ts`.

**Tests:** `packages/browser/test/fetch-wrapper.test.ts`; it imports from `../src/fetch-wrapper.ts`. `E` is the 8.2 sample: FW7 reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')` and parses it with a type assertion to `Episode` (CONTRACTS 2.4); never at module top level. Not a conflict: `fakeHost`, `nowSeq` and `makeOptions` are used only by this test file, so they live in it (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only). `fakeHost(reply)` returns `{ host, calls }`: `host.fetch` records `{ input, init }` and resolves `reply` (a `new Response(...)`) or rejects. `nowSeq(...)` returns a new function that returns the given numbers in turn (it keeps a counter). `makeOptions()` returns a **new** `{ pageOrigin: 'http://localhost:5173', endpoint: '/api/btm', now: nowSeq(6490, 6677), onRequest: <records its arguments> }` with its own records. Every FW row that installs a wrapper builds its own host with `fakeHost(...)` and its own `O = makeOptions()` inside that test; never share one `O` or one host between tests (the counter would carry over and the `t` and `ms` values would depend on test order). FW11 builds the same kind of host as FW10. FW13 passes the same `O` to both `installFetchWrapper` calls.

| Test | Input | Exact expected output |
|---|---|---|
| BR1 | `routeTemplateOf('/api/app/signin')` | `'/api/app/signin'` |
| BR2 | `routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736')` | `'/api/btm/tickets/:param'` |
| BR3 | `routeTemplateOf('/api/app/guests/p_0123456789abcdef/pass')` | `'/api/app/guests/:param/pass'` |
| BR4 | `routeTemplateOf('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736/analyze')` | `'/api/btm/tickets/:param/analyze'` |
| FW1 | `shouldTrace('/api/app/signin', 'http://localhost:5173', '/api/btm')` | `true` |
| FW2 | `shouldTrace('/api/btm/episodes', 'http://localhost:5173', '/api/btm')` | `false` |
| FW3 | `shouldTrace('https://example.com/api/app/signin', 'http://localhost:5173', '/api/btm')` | `false` |
| FW4 | `shouldTrace('http://localhost:5173/api/app/signin', 'http://localhost:5173', '/api/btm')` | `true` |
| FW5 | `shouldTrace('/src/main.tsx', 'http://localhost:5173', '/api/btm')` | `false` |
| FW6 | `shouldTrace('/apis/x', 'http://localhost:5173', '/api/btm')` | `false` |
| FW7 | `requestStepOf('post', '/api/app/signin', 404, 6490, 6677, '00f067aa0ba902b7', '4bf92f3577b34da6a3ce929d0e0e4736')` | deep-equals `E.steps[5]` |
| FW8 | the same with `refHeader` `null`, then with `'not-a-ref'` | `ref: null` both times |
| FW9 | `Object.keys` of FW7's result | `['kind', 't', 'method', 'route', 'status', 'ms', 'spanId', 'ref']` |
| FW10 | install on `fakeHost(new Response('{}', { status: 404, headers: { 'x-btm-ref': '4bf92f3577b34da6a3ce929d0e0e4736' } }))` with `O`; `host.fetch('/api/app/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })` | resolves the same response; the fake saw `traceparent` matching `/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/` and `content-type` `'application/json'`; `onRequest` called once with `{ kind: 'request', t: 6490, method: 'POST', route: '/api/app/signin', status: 404, ms: 187, spanId: <the 16 hex of the header>, ref: '4bf92f3577b34da6a3ce929d0e0e4736' }` and the header's 32-hex trace id |
| FW11 | a new host and `O` built as in FW10; `host.fetch('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736')` | the fake saw no `traceparent`; `onRequest` not called |
| FW12 | a fake that rejects with `new TypeError('Failed to fetch')`; `host.fetch('/api/app/signin', { method: 'POST' })` | rejects with that same error object; `onRequest` called once with `status: 0`, `ref: null`, `ms: 187` |
| FW13 | `installFetchWrapper` twice on the same host, then one `host.fetch('/api/app/signin', { method: 'POST' })` | `onRequest` called exactly once; the fake was called once |
| FW14 | `host.fetch(new Request('http://localhost:5173/api/app/signin', { method: 'POST' }))` | the fake saw the same `Request` object and no `init`; `onRequest` not called |

**Steps:**
- [ ] Test file and `fetch-wrapper.ts` stubs. Stubs keep the parameter names and import only the types their signatures use; `newTraceId`, `newSpanId`, `formatTraceparent`, `isTraceId` and `HEADER_REF` arrive with the rule that first uses them (`noUnusedLocals`). `npm run typecheck` and `npm run lint` pass; the BR and FW tests fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T03b: route template and fetch wrapper tests and stubs
Changed:
- packages/browser/test/fetch-wrapper.test.ts: BR1–BR4, FW1–FW14
- packages/browser/src/fetch-wrapper.ts: stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> the new BR and FW tests fail with not implemented only
Please run:
  git add packages/browser/src/fetch-wrapper.ts packages/browser/test/fetch-wrapper.test.ts
  git status
  git commit -m "test(browser): B-T03b pin route templates and the fetch wrapper"
  git push -u origin b/B-T03b-fetch-wrapper
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 3: BR1 to BR4, FW1 to FW9 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T03b: route templates and request steps
Changed:
- packages/browser/src/fetch-wrapper.ts: routeTemplateOf, shouldTrace, requestStepOf (rules 1 to 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> BR1–BR4 and FW1–FW9 pass
Please run:
  git add packages/browser/src/fetch-wrapper.ts
  git status
  git commit -m "feat(browser): B-T03b route templates and request steps"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4 and 5: all rows pass; `npm run typecheck`, `npm run lint` and `npm run check` pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T03b: traceparent fetch wrapper
Changed:
- packages/browser/src/fetch-wrapper.ts: installFetchWrapper (rule 4)
- packages/browser/src/index.ts: init installs the wrapper; routeTemplateOf exported (rule 5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; BR1–BR4 and FW1–FW14 pass
Please run:
  git add packages/browser/src/fetch-wrapper.ts packages/browser/src/index.ts
  git status
  git commit -m "feat(browser): B-T03b traceparent fetch wrapper"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T03b SDK fetch wrapper" by 15:10 (`gh pr create --base main --web`), once the card you stacked on has merged and you merged `origin/main` in; ask the reviewer of the day. It must merge by 15:30 (CONTRACTS 10.3). B-T04 stacks on this branch meanwhile.

**Done when:**
- `npm run check` exits 0; BR1 to BR4 and FW1 to FW14 pass.
- Hand check against the mock (you run `npm run local -w @darwaza/api`, `npm run mock` and `npm run dev`, each in its own terminal; the AI never runs them): in the console, `await fetch('/api/app/signin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'Test.User@Example.com' }) })`. The Network tab shows a `traceparent` request header on it; `btm.steps()` ends with a `request` step whose `ref` is `'4bf92f3577b34da6a3ce929d0e0e4736'` (the mock adds `x-btm-ref` to Darwaza's 404 `NO_SUCH_ID`). Then `await fetch('/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736')`: no `traceparent` header, and no new step.

**Do NOT:** add `traceparent` to other origins or to `/api/btm/*` (4.7 Do NOT); read or log a request or response body; change the response; swallow a fetch error.

**If stuck (after 2 failed attempts):** "Illegal invocation" in the browser: the original fetch must be called with `window` as `this` (keep the original as `host.fetch.bind(host)`, made once when the wrapper is installed). FW10 cannot read the header: the fake receives a `Headers` object; read it with `new Headers(init.headers).get('traceparent')`. Still stuck: R44 summary to Yuvraj.

**Prompt for your AI (paste as is):**

```text
Task B-T03b from docs/PLAN-B-frontend.md (card "B-T03b: SDK fetch wrapper").
Files under darwaza/ are read-only: never create, edit or delete anything there and never run a command inside darwaza/; the only submodule command you may run is git submodule status.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1, 3.3 (RequestStep), 3.12, 4.1 (ids.ts), 4.7 (rules B2, B3 and B13) and 8.2. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on B-T03a's packages/browser/src/index.ts, ids.ts and ring.ts, and on packages/shared ids.ts, types.ts and constants.ts.
Touch only packages/browser/src/fetch-wrapper.ts, packages/browser/src/index.ts and packages/browser/test/fetch-wrapper.test.ts.
First write the test table BR1 to BR4 and FW1 to FW14 and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/browser and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps and Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/browser, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal. The hand check needs Darwaza's local API and the mock: list it for me; I do it after B-T02M merges.
At the end run the Done-when commands you can run, list the browser checks for me, and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T04: SDK triggers, nav steps, send and discard (Thu 15:30–16:30 · ~60 min · PR title "B-T04 SDK triggers")

**Why:** this turns a captured failure into the consent preview (the `onCapture` trigger) and sends the user's steps only after they click (B10, B14). Rate limits here keep one tab from flooding the episodes route.

**Before you start:** **Stack on `b/B-T03b-fetch-wrapper`** while B-T03b's PR is open (it is due merged at 15:30): `git fetch origin`, then `git switch -c b/B-T04-sdk-triggers b/B-T03b-fetch-wrapper` (AGENTS R23); if B-T03b is already merged, `git switch -c b/B-T04-sdk-triggers origin/main` instead. Then `npm ci`. When B-T03b merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T03b merged`. Open this PR only after B-T03b has merged. If B-T03b is not merged at 15:50, ask Yuvraj or Sachin in the team chat to review it at once. The hand check uses the mock (B-T02M, due 15:00) and Darwaza's local API (`npm run local -w @darwaza/api`, port 8780); the mock forwards every `/api/app/*` request to it.

**Files (touch only these):**
- `packages/browser/src/nav.ts`, `episode.ts`, `transport.ts`, `errors.ts` (all new; CONTRACTS 1.2)
- `packages/browser/src/fetch-wrapper.ts` (add `shouldNotify`, `flagCodeOf` and autoFlag), `packages/browser/src/index.ts`
- `packages/browser/test/nav.test.ts`, `episode.test.ts`, `transport.test.ts`, `errors.test.ts`, `flag-code.test.ts` (new), `packages/browser/test/fetch-wrapper.test.ts` (add TR4 to TR6; rule 10 changes how its 4xx rows wait)

**Interfaces:**
- Consumes: CONTRACTS 4.7 B4, B8, B10, B11, B12, B12a, B14 and `trimEpisode`; 3.3 `Episode`, `EpisodeEnv`; 3.9 `EpisodeAccepted`, `Deleted`, `ApiError`, `ApiCrash`; 5.4 client-only codes; 3.12 `EPISODE_MAX_BYTES`, `EPISODE_MIN_INTERVAL_MS`, `TRIGGER_DEDUPE_MS`, `ERROR_MESSAGES`, `FLAG_CODE_RE`.
- Produces (4.7, exact, exported from `index.ts`): `matchNavRoute`, `trimEpisode`, `flagCodeOf`; `send`, `discard`, `onCapture` behaviour; the autoFlag step (B12a). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): these module exports:

  ```ts
  // nav.ts
  export function matchNavRoute(hashPath: string, routes: readonly string[]): string;
  export function navStepOf(hash: string, routes: readonly string[], t: number): NavStep;
  // episode.ts
  export function trimEpisode(episode: Episode, maxBytes: number): Episode;
  export function buildEpisode(parts: Omit<Episode, 'v'>): Episode;
  export function findTrigger(steps: readonly Step[], ref: Ref): RequestStep | null;
  export function currentEnv(): EpisodeEnv;                       // DOM; not unit-tested
  // errors.ts (also exported from index.ts, so apps/web/src/api.ts uses the same texts)
  export const CLIENT_MESSAGES: { readonly TOO_SOON: string; readonly NETWORK: string; readonly RATE_LIMITED: string; readonly HTTP: string };
  export function errorFromBody(status: number, bodyText: string): ApiError | ApiCrash;
  // transport.ts
  export function canSend(lastSentAt: number | null, now: number): boolean;
  export function postEpisode(endpoint: string, episode: Episode, fetchFn: typeof fetch): Promise<SendResult>;
  export function discardTicket(endpoint: string, ref: Ref, fetchFn: typeof fetch): Promise<Deleted | null>;
  // fetch-wrapper.ts
  export function shouldNotify(lastNotifiedAt: number | null, now: number): boolean;
  export function flagCodeOf(status: number, bodyText: string): string | null;   // CONTRACTS 4.7 B12a; also exported from index.ts
  ```

**Behaviour:**
1. **matchNavRoute** (B8): the same matching as `matchWebRoute` in `apps/web/src/routes.ts`: split on `/`, equal segment counts, a `:` template segment matches any non-empty segment, every other segment must be equal; first match wins; returns the **template**; no match → `'(unmatched)'`. **navStepOf** returns a nav step: `kind` `'nav'`, the given `t`, and `route` from `matchNavRoute` applied to the hash without its leading `#` (`'/'` when that leaves nothing) and `routes`.
2. **trimEpisode:** returns a new object (never changes its input). While the UTF-8 byte length of `JSON.stringify` is over `maxBytes` and steps remain, drop the oldest step. If it is still too large with no steps, return it with `steps: []`.
3. **buildEpisode** returns the episode with `v` 1 and the given parts, keys in this order: `v`, `app`, `release`, `tabId`, `traceId`, `trigger`, `steps`, `env`. **findTrigger:** the newest `request` step whose `ref` equals the given ref, else `null`. **currentEnv** returns, in this key order, `lang` from `navigator.language`, `tz` from `Intl.DateTimeFormat().resolvedOptions().timeZone`, and `viewport` with `w` from `window.innerWidth` and `h` from `window.innerHeight`.
4. **CLIENT_MESSAGES** (5.4, exact): `TOO_SOON` `You can send one report per minute. Try again shortly.`; `NETWORK` `Could not reach the server. Try again.`; `RATE_LIMITED` `Too many requests right now. Try again in a minute.`; `HTTP` `Something went wrong. Try again.`.
5. **errorFromBody(status, bodyText)**, first match wins. Parse `bodyText` with `JSON.parse` into a value typed `unknown` and narrow it before use (CONTRACTS 2.4); a `JSON.parse` failure counts as no object:
   - an object with a string `code` and a string `message` → `{ code, message }`;
   - an object whose `message` is exactly `Something went wrong` and has no `code` → `{ message: 'Something went wrong' }`, plus `ref` when `isTraceId(body.ref)`;
   - status 429 → `{ code: 'RATE_LIMITED', message: CLIENT_MESSAGES.RATE_LIMITED }`;
   - else → `{ code: 'HTTP_' + status, message: CLIENT_MESSAGES.HTTP }`.
6. **canSend:** `lastSentAt === null` or `now - lastSentAt >= EPISODE_MIN_INTERVAL_MS`. **shouldNotify:** `lastNotifiedAt === null` or `now - lastNotifiedAt >= TRIGGER_DEDUPE_MS`.
7. **postEpisode** (B10): one `fetchFn` call to `endpoint` followed by `/episodes`, with method `POST`, the header `content-type` `text/plain;charset=UTF-8`, the body `JSON.stringify(episode)` and `keepalive` true. 201 → the response body, parsed with `JSON.parse` into a value typed `unknown` and narrowed to `EpisodeAccepted` before it is returned (CONTRACTS 2.4). Any other status → the result of `errorFromBody` for that status and the body text: when it has a `code`, resolve `{ ok: false, code, message }` with its code and message; else `{ ok: false, code: 'HTTP_' + status, message: CLIENT_MESSAGES.HTTP }`. A rejection → `{ ok: false, code: 'NETWORK', message: CLIENT_MESSAGES.NETWORK }`.
8. **discardTicket** (B11): one `fetchFn` call to `endpoint` followed by `/tickets/` and `ref`, with method `DELETE`; 200 → the body parsed into a value typed `unknown` and narrowed to `Deleted`; any other status, bad JSON or a rejection → `null`.
9. **index.ts wiring:**
   - B8: at `init`, push the nav step `navStepOf` makes from `location.hash`, `options.routes` (an empty list when not given) and `t`; on every `hashchange`, push another.
   - B4: in `onRequest`, after pushing the step, when the step's `ref` is not null and `shouldNotify` allows the last notified time and the step's `t`: first record the step's `t` as the last notified time, then call every listener with a `Capture` holding the step's `ref`, its `status` and the step itself. Each listener call is wrapped in `try`/`catch` so a broken listener never breaks the page's fetch.
   - B10: at `init` the client makes one tab id with `newTabId()` (used by `buildEpisode`). `send(ref)` takes the current `t` as its send time. When `canSend` is false for the last sent time and that send time, it resolves `{ ok: false, code: 'TOO_SOON', message: CLIENT_MESSAGES.TOO_SOON }` with no request. It looks up the trigger with `findTrigger` on the ring's steps and `ref`; when there is none, it resolves `{ ok: false, code: 'NO_SUCH_TICKET', message: ERROR_MESSAGES.NO_SUCH_TICKET }` with no request (internal choice). Otherwise it builds the episode with `buildEpisode` from `options.app`, the release (`options.release`, or `'dev'` when not given), the tab id, `ref` as the `traceId`, the trigger, the ring's steps and `currentEnv()`; trims it with `trimEpisode` to `EPISODE_MAX_BYTES`; and sends it with `postEpisode` to `options.endpoint`, passing a function that calls the global `fetch` with the same two arguments. When the result is ok, the send time becomes the last sent time (the minute starts only after a 201, internal choice).
   - B11: `discard(ref)` returns what `discardTicket` gives for `options.endpoint`, `ref` and the same kind of fetch function. `report()` resolves `null` until B-T18.
   - B14: nothing in this file sends a request except `send`, `discard` and (later) `report`.
10. **autoFlag (CONTRACTS 4.7 B12a).** Darwaza never calls `btm.flag`, so the SDK adds the flag step itself:
   - **flagCodeOf(status, bodyText)** (in `fetch-wrapper.ts`, exported from `index.ts`): returns the body's `code` when `status` is 400 to 499, `bodyText` parses (`JSON.parse` into a value typed `unknown`, then narrowed, CONTRACTS 2.4) to a non-null object, its `code` is a string and `FLAG_CODE_RE.test(code)` is true; otherwise `null`. A `JSON.parse` failure gives `null`.
   - **installFetchWrapper:** for a request it traces (B2; never `/api/btm/*`) whose response status is 400 to 499, return the response to the page at once and unchanged, and read `response.clone().text()` in the background. When that read resolves, call `onRequest` with the step, the trace id and `flagCodeOf(status, text)`; when it rejects, with `null`. For every other status, and for a rejected fetch, call `onRequest` at once as before, with `null` as the third argument, and read no body. `WrapOptions.onRequest` becomes `(step: RequestStep, traceId: TraceId, flagCode: string | null) => void`.
   - **index.ts `onRequest`:** push the request step (B3); when `flagCode` is not null, push `{ kind: 'flag', t, code: flagCode }` with `t` = `Math.round(performance.now())`; only then run B4 (rule 9), so the capture's steps already hold the flag (8.2 order: request, then flag). No network call. Do not use `setApiObserver` from `@darwaza/web/api`.

**Tests:** in `packages/browser/test/`. Each test file imports from `../src/<module>.ts`; TR4 to TR6 import `shouldNotify`, and BR9 to BR13 (`flag-code.test.ts`) import `flagCodeOf`, from `../src/fetch-wrapper.ts`. Rule 10 makes the wrapper call `onRequest` later for a 400 to 499 answer: in every B-T03b `FW` row whose fake answers 400 to 499 (for example FW10), add `await new Promise((resolve) => setTimeout(resolve, 0));` after `await host.fetch(...)` and before checking `onRequest`, and expect `null` as `onRequest`'s third argument. Change nothing else in those rows. `E` is the 8.2 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')` and parses it with a type assertion to `Episode` (CONTRACTS 2.4); never at module top level. `ROUTES` is the nine `WEB_ROUTES` paths of CONTRACTS 5.1, copied into the test as a literal array. `fake(status, body)` returns a `fetchFn` that records `{ input, init }` and resolves `new Response(body, { status })`; `rejecting()` returns one that rejects with `new TypeError('Failed to fetch')`. `C(i)` is the click step `{ kind: 'click', t: i, target: { role: 'button', label: 'Step ' + i, name: null, testId: null } }`. Not a conflict: `fake`, `rejecting` and `C` are small helpers in the test files that use them (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only).

| Test | Input | Exact expected output |
|---|---|---|
| BR5 | `matchNavRoute('/ticket/4bf92f3577b34da6a3ce929d0e0e4736', ROUTES)` | `'/ticket/:id'` |
| BR6 | `matchNavRoute('/nope', ROUTES)` | `'(unmatched)'` |
| NV1 | `navStepOf('', ROUTES, 310)` | deep-equals `E.steps[0]` |
| NV2 | `navStepOf('#/signin', ROUTES, 2150)` | deep-equals `E.steps[2]` |
| NV3 | `navStepOf('#', ROUTES, 5)` | `{ kind: 'nav', t: 5, route: '/' }` |
| NV4 | `matchNavRoute('/ticket/', ROUTES)` | `'(unmatched)'` |
| NV5 | `matchNavRoute('/guests/p_0123456789abcdef/pass', ROUTES)` | `'/guests/:id/pass'` |
| BR7 | `trimEpisode(E, 8192)` | deep-equals `E`; its UTF-8 size is 1,380 bytes |
| BR8 | `trimEpisode({ ...E, steps: [C(0), ..., C(49)] }, 1500)` | 11 steps, the first `t` 39, the last `t` 49; UTF-8 size 1,410 (12 steps would be 1,505) |
| EV1 | after BR8 | the input episode still has 50 steps |
| EV2 | `trimEpisode(E, 200)` | `steps` `[]`; every other key deep-equals `E`'s |
| EV3 | `buildEpisode({ app: E.app, release: E.release, tabId: E.tabId, traceId: E.traceId, trigger: E.trigger, steps: E.steps, env: E.env })` | `JSON.stringify` equals `JSON.stringify(E)` |
| EV4 | `findTrigger(E.steps, '4bf92f3577b34da6a3ce929d0e0e4736')` | deep-equals `E.steps[5]` |
| EV5 | `findTrigger(E.steps, 'ffffffffffffffffffffffffffffffff')` | `null` |
| EV6 | `findTrigger([{ ...E.steps[5], t: 100 }, { ...E.steps[5], t: 200 }], '4bf92f3577b34da6a3ce929d0e0e4736')` | the step with `t` 200 |
| ER1 | `errorFromBody(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}')` | `{ code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' }` |
| ER2 | `errorFromBody(500, '{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}')` | `{ message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' }` |
| ER3 | `errorFromBody(500, '{"message":"Something went wrong"}')` | `{ message: 'Something went wrong' }` |
| ER4 | `errorFromBody(429, '{"message":"Too Many Requests"}')` | `{ code: 'RATE_LIMITED', message: 'Too many requests right now. Try again in a minute.' }` |
| ER5 | `errorFromBody(500, '{"message":"Internal Server Error"}')` | `{ code: 'HTTP_500', message: 'Something went wrong. Try again.' }` |
| ER6 | `errorFromBody(503, 'not json')` | `{ code: 'HTTP_503', message: 'Something went wrong. Try again.' }` |
| ER7 | `errorFromBody(500, '{"message":"Something went wrong","ref":"xyz"}')` | `{ message: 'Something went wrong' }` |
| ER8 | `errorFromBody(429, '{"code":"DEMO_QUOTA","message":"Demo quota reached, try tomorrow"}')` | `{ code: 'DEMO_QUOTA', message: 'Demo quota reached, try tomorrow' }` |
| TR1 | `canSend(null, 5000)` | `true` |
| TR2 | `canSend(1000, 60999)` | `false` |
| TR3 | `canSend(1000, 61000)` | `true` |
| TR4 | `shouldNotify(null, 0)` | `true` |
| TR5 | `shouldNotify(1000, 10999)` | `false` |
| TR6 | `shouldNotify(1000, 11000)` | `true` |
| TS1 | `postEpisode('/api/btm', E, fake(201, '{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}'))` | `{ ok: true, ticket: '4bf92f3577b34da6a3ce929d0e0e4736' }`; one call: `input` `'/api/btm/episodes'`, `init.method` `'POST'`, `new Headers(init.headers).get('content-type')` `'text/plain;charset=UTF-8'`, `init.keepalive` `true`, `init.body` `=== JSON.stringify(E)` |
| TS2 | `fake(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}')` | `{ ok: false, code: 'NO_SUCH_TICKET', message: 'No such ticket. It may have been deleted.' }` |
| TS3 | `fake(429, '{"message":"Too Many Requests"}')` | `{ ok: false, code: 'RATE_LIMITED', message: 'Too many requests right now. Try again in a minute.' }` |
| TS4 | `fake(500, '{"message":"Something went wrong"}')` | `{ ok: false, code: 'HTTP_500', message: 'Something went wrong. Try again.' }` |
| TS5 | `rejecting()` | `{ ok: false, code: 'NETWORK', message: 'Could not reach the server. Try again.' }` |
| TS6 | `discardTicket('/api/btm', '4bf92f3577b34da6a3ce929d0e0e4736', fake(200, '{"deleted":3}'))` | `{ deleted: 3 }`; `input` `'/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736'`, `init.method` `'DELETE'` |
| TS7 | `fake(400, '{"code":"BAD_ID","message":"That id is not valid"}')` | `null` |
| TS8 | `rejecting()` | `null` |
| BR9 | `flagCodeOf(404, '{"code":"NO_SUCH_ID","message":"No account with this email"}')` | `'NO_SUCH_ID'` |
| BR10 | `flagCodeOf(500, '{"message":"Something went wrong"}')` | `null` |
| BR11 | `flagCodeOf(400, 'not json')` | `null` |
| BR12 | `flagCodeOf(404, '{"code":"bad code"}')` | `null` |
| BR13 | `flagCodeOf(200, '{"code":"NO_SUCH_ID"}')` | `null` |

**Steps:**
- [ ] All new test rows and stubs (`nav.ts`, `episode.ts`, `transport.ts`, `errors.ts`; `shouldNotify` and `flagCodeOf` stubs; `CLIENT_MESSAGES` already holds its four strings). Stubs keep the parameter names and import only the types their signatures use; each value import arrives with the rule that first uses it (`noUnusedLocals`). `npm run typecheck` and `npm run lint` pass; the new rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T04: nav, episode, error and transport tests and stubs
Changed:
- packages/browser/test/nav.test.ts, episode.test.ts, transport.test.ts, errors.test.ts, flag-code.test.ts: the card's new rows
- packages/browser/test/fetch-wrapper.test.ts: TR4 to TR6 added
- packages/browser/src/nav.ts, episode.ts, transport.ts, errors.ts: stubs with the card's signatures
- packages/browser/src/fetch-wrapper.ts: shouldNotify and flagCodeOf stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> the new rows fail with not implemented only; the B-T03a and B-T03b rows still pass
Please run:
  git add packages/browser/src/nav.ts packages/browser/src/episode.ts packages/browser/src/transport.ts packages/browser/src/errors.ts packages/browser/src/fetch-wrapper.ts packages/browser/test/nav.test.ts packages/browser/test/episode.test.ts packages/browser/test/transport.test.ts packages/browser/test/errors.test.ts packages/browser/test/flag-code.test.ts packages/browser/test/fetch-wrapper.test.ts
  git status
  git commit -m "test(browser): B-T04 pin nav steps, episodes, errors and transport"
  git push -u origin b/B-T04-sdk-triggers
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 3: BR5 to BR8, NV and EV rows pass. These rules are one slice of about 55 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T04: nav steps and episode trimming
Changed:
- packages/browser/src/nav.ts: matchNavRoute, navStepOf (rule 1)
- packages/browser/src/episode.ts: trimEpisode, buildEpisode, findTrigger, currentEnv (rules 2 and 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> BR5–BR8, NV and EV rows pass
Please run:
  git add packages/browser/src/nav.ts packages/browser/src/episode.ts
  git status
  git commit -m "feat(browser): B-T04 nav steps and episode trimming"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4 to 8 and `flagCodeOf` (rule 10, first bullet): ER, TR, TS and BR9 to BR13 rows pass. These rules are one slice of about 85 lines (small pure functions), under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T04: error bodies, rate limits and transport
Changed:
- packages/browser/src/errors.ts: CLIENT_MESSAGES, errorFromBody (rules 4 and 5)
- packages/browser/src/transport.ts: canSend, postEpisode, discardTicket (rules 6 to 8)
- packages/browser/src/fetch-wrapper.ts: shouldNotify (rule 6), flagCodeOf (rule 10)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> ER, TR, TS and BR9 to BR13 rows pass
Please run:
  git add packages/browser/src/errors.ts packages/browser/src/transport.ts packages/browser/src/fetch-wrapper.ts
  git status
  git commit -m "feat(browser): B-T04 error bodies, rate limits and transport"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 9 and the autoFlag wiring of rule 10; `npm run typecheck`, `npm run lint` and `npm run check` pass. The hand check comes after the PR opens. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T04: nav, capture trigger, send and discard
Changed:
- packages/browser/src/index.ts: rule 9 wiring (nav steps, capture trigger, send, discard, exports) and the flag step of rule 10
- packages/browser/src/fetch-wrapper.ts: the 4xx body read of rule 10 (autoFlag)
- packages/browser/test/fetch-wrapper.test.ts: the 4xx FW rows wait one timer turn (rule 10)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; the hand check is listed for you
Please run:
  git add packages/browser/src/index.ts packages/browser/src/fetch-wrapper.ts packages/browser/test/fetch-wrapper.test.ts
  git status
  git commit -m "feat(browser): B-T04 nav, capture trigger, send and discard"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T04 SDK triggers" by 16:10 (`gh pr create --base main --web`), once B-T03b has merged and you merged `origin/main` in; ask the reviewer of the day. It must merge by 16:30 (CONTRACTS 10.3). Do the Done-when hand check while it is in review; B-T05 stacks on this branch meanwhile.

**Done when:**
- `npm run check` exits 0; every row above passes.
- Hand check with the mock, after the PR is open (you run these, never the AI; three terminals: first `npm run local -w @darwaza/api` (Darwaza's real API on 127.0.0.1:8780, in-memory table), then a restarted `npm run mock` so its state is fresh, then `npm run dev`), on a fresh load of `http://localhost:5173/`:
  1. Click **Sign in**: `btm.steps()` shows `nav /`, the click, `nav /signin`.
  2. `btm.onCapture((c) => console.log('capture', c.ref))`, then run the B-T03b console `fetch` for `Test.User@Example.com` twice: `capture 4bf92f3577b34da6a3ce929d0e0e4736` is printed **once**. `btm.steps()` ends with a `request` step and then `{ kind: 'flag', ..., code: 'NO_SUCH_ID' }` (rule 10).
  3. Until step 4, the Network tab shows no request to `/api/btm/` at all.
  4. `await btm.send('4bf92f3577b34da6a3ce929d0e0e4736')` → `{ ok: true, ticket: '4bf92f3577b34da6a3ce929d0e0e4736' }`; the request has `content-type: text/plain;charset=UTF-8`. Again at once → `code: 'TOO_SOON'` and no request.
  5. `await btm.discard('4bf92f3577b34da6a3ce929d0e0e4736')` → `{ deleted: 3 }`.

**Do NOT:** send anything outside `send`, `discard`, `report` (B14); use `sendBeacon` or a page-hide handler; retry a failed send by yourself; put a typed value or a URL query in the episode.

**If stuck (after 2 failed attempts):** BR8 is off by one: measure with `new TextEncoder().encode(JSON.stringify(x)).length`, not `.length` of the string. `onCapture` fires twice: `shouldNotify` must compare step times (`step.t`), and `lastNotifiedAt` must be set before calling listeners. No `flag` step after the 404: the wrapper must read `response.clone().text()` (rule 10), and the body must hold a `code` matching `FLAG_CODE_RE`. Still stuck: R44 summary to Yuvraj; B-T05 (BTM's apps/web/src/api.ts helpers) can start without the trigger.

**Prompt for your AI (paste as is):**

```text
Task B-T04 from docs/PLAN-B-frontend.md (card "B-T04: SDK triggers, nav steps, send and discard").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1, 3.3, 3.9, 3.12, 4.1 (ids.ts), 4.7 (B4, B8, B10 to B14, B12a autoFlag, trimEpisode), 5.1, 5.4 and 8.2. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on B-T03a's and B-T03b's packages/browser/src (index.ts, ids.ts, ring.ts, fetch-wrapper.ts) and test/fetch-wrapper.test.ts, and on packages/shared types.ts, constants.ts and ids.ts.
Touch only the files in the card's "Files" list. Never edit anything under darwaza/.
First write all new test rows and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/browser and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps and Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/browser, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals. The hand check is mine, after the PR opens: list it for me.
At the end run the Done-when commands you can run, list the browser checks for me, and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T05: Darwaza screens: sign up, sign in, home (Thu 16:30–18:00 · ~90 min · PR title "B-T05 Darwaza screens")

**Shrunk card:** Darwaza's sign-up, sign-in and home screens were built before the event and are read-only in `darwaza/`. This card now writes only `apps/web/src/api.ts` and its tests, about 40 minutes; the rest of 16:30–18:00 is buffer. Keep the heading, the PR title `B-T05 Darwaza screens`, the branch `b/B-T05-darwaza-screens` and the 16:30–18:00 slot exactly as written (AGENTS R23/R29 exact names; CONTRACTS 10.2 slug). No other card moves.

**Why:** BTM's own pages (consent preview B-T07, ticket page B-T08, causes B-T09a, delete B-T10) need one typed fetch helper for the /api/btm/* routes, with exact error texts. The sign-up, sign-in and home screens are Darwaza's: pre-built in `darwaza/apps/darwaza-web/src/screens/` (read-only) and rendered by the BTM Shell (B-T02) for every hash except `#/ticket/:id` and `#/playground`. Yuvraj's first real capsule (Y-T07, 18:00) uses Darwaza's sign-in screen and does not wait for this card. Due 18:00.

**Before you start:** **Stack on `b/B-T04-sdk-triggers`** while B-T04's PR is open (it is due merged at 16:30): `git fetch origin`, then `git switch -c b/B-T05-darwaza-screens b/B-T04-sdk-triggers` (AGENTS R23); if B-T04 is already merged, `git switch -c b/B-T05-darwaza-screens origin/main` instead. Then `npm ci`. When B-T04 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T04 merged`. Open this PR only after B-T04 has merged. If B-T04 is not merged at 16:50, ask Yuvraj or Sachin in the team chat to review it at once. The hand checks use the mock (B-T02M) and Darwaza's local API (`npm run local -w @darwaza/api`, port 8780), which the mock forwards `/api/app/*` to.

**Files (touch only these):**
- `apps/web/src/api.ts` (new)
- `apps/web/test/api.test.ts` (new)

Nothing else: no `apps/web/src/session.ts`, no `apps/web/src/screens/*`, no change to `apps/web/src/App.tsx` or `apps/web/src/copy.ts`, no `session.test.ts` or `copy.test.ts`. Never create or edit anything under `darwaza/`.

**Interfaces:**
- Consumes: CONTRACTS 4.7 `ApiResult`; 5.0 rule 2; 5.4; 3.1 `Ref`; 3.9 `ApiError`, `ApiCrash`; 4.1 `isTraceId`; `errorFromBody`, `CLIENT_MESSAGES` from `@btm/browser` (B-T04); 3.12 `HEADER_REF`, `HEADER_STATUS`, `ERROR_MESSAGES`.
- Produces (`api.ts`; `ApiResult` exact from 4.7; the rest is an internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it)):

  ```ts
  export type ApiResult<T> =
    | { ok: true; status: number; data: T; ref: Ref | null }
    | { ok: false; status: number; error: ApiError | ApiCrash; ref: Ref | null; quota: boolean };
  export function resultOf<T>(status: number, refHeader: string | null, statusHeader: string | null, bodyText: string): ApiResult<T>;
  export function messageOf(error: ApiError | ApiCrash): string;
  export function apiRequest<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>>;
  ```
  BTM writes no `Resident`, `signUp`, `signIn`, `session.ts` or `welcomeText`: Darwaza already has them (`@darwaza/web/api`, `@darwaza/web/session`, its `copy.ts`).

**Behaviour:**
1. **resultOf**, first match wins: status 0 → `{ ok: false, status: 0, error: { code: 'NETWORK', message: CLIENT_MESSAGES.NETWORK }, ref: null, quota: false }`. Otherwise `ref` is `refHeader` when `isTraceId(refHeader)` is true, else null, and `quota` is true exactly when `statusHeader` is `'quota'`. Status 200 to 299 with a body that parses (`JSON.parse`, with a type assertion to `T` on the result, CONTRACTS 2.4) → `{ ok: true, status, data, ref }`; one that does not parse → `{ ok: false, status, error: { code: 'HTTP_' + status, message: CLIENT_MESSAGES.HTTP }, ref, quota }`. Any other status → `{ ok: false, status, error: errorFromBody(status, bodyText), ref, quota }`.
2. **messageOf** (what the screen shows, W7): an error with a `code` that is a key of `ERROR_MESSAGES` → `ERROR_MESSAGES[code]`; `TOO_SOON`, `NETWORK`, `RATE_LIMITED` or a code starting with `HTTP_` → its `message`; any other code → `CLIENT_MESSAGES.HTTP` (never a server text we do not know). An `ApiCrash` → `Something went wrong. Reference: <ref>` when it has a `ref`, else `Something went wrong.`.
3. **Requests:** `apiRequest(method, path, body?)`, exported from `api.ts` (exported so `noUnusedLocals` passes before B-T07 adds its first caller). Relative path only (5.0 rule 2); when `body` is not undefined, header `content-type: application/json` and body `JSON.stringify(body)`; no `x-darwaza-user` header (only Darwaza's routes read it, and Darwaza's own `@darwaza/web/api` sends it); call the global `fetch` (the SDK has wrapped it); then `resultOf` with the response status, its `HEADER_REF` and `HEADER_STATUS` headers (null when absent) and its body text; a rejection → `resultOf(0, null, null, '')`. This card adds no route helper. `getTicket` (B-T07), `analyzeTicket` (B-T09a), `deleteTicket` (B-T10) and `getPlayground` (B-T21b) call `apiRequest`. BTM never adds `signUp`, `signIn`, `getMe`, `getGuestPass`, `payDues` or `preapproveGuest`.

Deleted: old rules 4 to 9 and the COPY key table (session, welcomeText, SignIn, SignUp and Home screens, App.tsx resident state). Darwaza was built before the event, and its pre-built `SignIn.tsx`, `SignUp.tsx`, `Home.tsx`, `session.ts` and `copy.ts` (in `darwaza/apps/darwaza-web/src/`) already do what those rules described: the email is sent exactly as typed; success → `setUserId` then `#/home`; Home shows `welcomeText(name)` and `Flat <flat>` from `GET /api/app/me`; errors show Darwaza's message in a `role="alert"` paragraph with `data-testid="form-error"`. Two old behaviours go with them: the screen's `btm.flag(code)` call (the SDK's own fetch wrap now adds the flag step, B-T04 rule 10) and the quota banner (dropped for the event: BTM does not show it; tell Sachin to list it under `## Honesty / Known limits`).

**Tests:** only `apps/web/test/api.test.ts` (first line `/// <reference types="node" />`); it imports from `../src/api.ts`. Rows SS1 to SS5 and WT1 to WT4 are deleted: Darwaza's own `darwaza/apps/darwaza-web/test/session.test.ts` and `copy.test.ts` already cover its session and welcome text.

| Test | Input | Exact expected output |
|---|---|---|
| AR1 | `resultOf(200, null, null, '{"userId":"u_2b8d4f6a1c3e5079","name":"Kiran Rao","flat":"D-449"}')` | `{ ok: true, status: 200, data: { userId: 'u_2b8d4f6a1c3e5079', name: 'Kiran Rao', flat: 'D-449' }, ref: null }` |
| AR2 | `resultOf(404, '4bf92f3577b34da6a3ce929d0e0e4736', null, '{"code":"NO_SUCH_ID","message":"No account with this email"}')` | `{ ok: false, status: 404, error: { code: 'NO_SUCH_ID', message: 'No account with this email' }, ref: '4bf92f3577b34da6a3ce929d0e0e4736', quota: false }` |
| AR3 | `resultOf(404, null, 'quota', <AR2 body>)` | `ref: null`, `quota: true` |
| AR4 | `resultOf(404, null, 'not-stored', <AR2 body>)` | `ref: null`, `quota: false` |
| AR5 | `resultOf(500, '4bf92f3577b34da6a3ce929d0e0e4736', null, '{"message":"Something went wrong","ref":"4bf92f3577b34da6a3ce929d0e0e4736"}')` | `error` `{ message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' }`; `ref` `'4bf92f3577b34da6a3ce929d0e0e4736'` |
| AR6 | `resultOf(0, null, null, '')` | `{ ok: false, status: 0, error: { code: 'NETWORK', message: 'Could not reach the server. Try again.' }, ref: null, quota: false }` |
| AR7 | `resultOf(200, null, null, 'oops')` | `error` `{ code: 'HTTP_200', message: 'Something went wrong. Try again.' }` |
| AR8 | `resultOf(404, 'nope', null, '{"message":"Not Found"}')` | `error` `{ code: 'HTTP_404', message: 'Something went wrong. Try again.' }`; `ref: null` |
| MS1 | `messageOf({ code: 'NO_SUCH_ID', message: 'anything' })` | `'No account with this email'` |
| MS2 | `messageOf({ code: 'RATE_LIMITED', message: 'Too many requests right now. Try again in a minute.' })` | `'Too many requests right now. Try again in a minute.'` |
| MS3 | `messageOf({ message: 'Something went wrong', ref: '4bf92f3577b34da6a3ce929d0e0e4736' })` | `'Something went wrong. Reference: 4bf92f3577b34da6a3ce929d0e0e4736'` |
| MS4 | `messageOf({ message: 'Something went wrong' })` | `'Something went wrong.'` |
| MS5 | `messageOf({ code: 'SOMETHING_NEW', message: '<b>x</b>' })` | `'Something went wrong. Try again.'` |

**Steps:** (the old checkpoints 3 and 4, SignIn, App.tsx, SignUp and Home, are deleted: Darwaza already has those screens)
- [ ] `apps/web/test/api.test.ts` with the AR and MS rows; `apps/web/src/api.ts` with the `ApiResult` type and stubs for `resultOf` and `messageOf`. Stubs keep the parameter names and import only the types their signatures use; each value import arrives with the rule that first uses it (`noUnusedLocals`). `npm run typecheck` and `npm run lint` pass; the new rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T05: api result and message tests and stubs
Changed:
- apps/web/test/api.test.ts: AR and MS rows
- apps/web/src/api.ts: ApiResult type; resultOf and messageOf stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> the new rows fail with not implemented only
Please run:
  git add apps/web/src/api.ts apps/web/test/api.test.ts
  git status
  git commit -m "test(web): B-T05 pin api results and messages"
  git push -u origin b/B-T05-darwaza-screens
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 3: AR and MS rows pass; `npm run typecheck`, `npm run lint` and `npm run check` pass. About 50 lines, under AGENTS R25's 100-line limit. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T05: api result, message and request helpers
Changed:
- apps/web/src/api.ts: resultOf, messageOf, apiRequest (rules 1 to 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> AR and MS rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/api.ts
  git status
  git commit -m "feat(web): B-T05 api result, message and request helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: once checkpoint 2 is committed, B-T04 has merged and you merged `origin/main` in, open the PR "B-T05 Darwaza screens" (`gh pr create --base main --web`) by 17:40 at the latest. In the description write: `Darwaza's screens are pre-built in darwaza/ (read-only); this PR adds only apps/web/src/api.ts and its tests.` Ask the reviewer of the day. It must merge by 18:00 (CONTRACTS 10.3). Then start B-T06a from `origin/main` (it does not stack on this branch).

**Done when:**
- `npm run check` exits 0; AR and MS rows pass.
- Integration check of the Shell, the SDK and Darwaza's pre-built screens (you run these, never the AI; three terminals: `npm run local -w @darwaza/api` (restart it so its in-memory table is fresh), a restarted `npm run mock`, and `npm run dev`), on a fresh load of `http://localhost:5173/`:
  1. Sign up as `kiran.rao@example.com`, name `Kiran Rao` → Home shows `Welcome, Kiran` and `Flat D-` followed by three digits; DevTools → Application → Session storage shows `darwaza.userId` = `u_` followed by 16 lowercase hex digits. Darwaza makes a random id, so it is not `u_2b8d4f6a1c3e5079` or `D-449`. `This email is already registered` means Darwaza's local API was not restarted.
  2. Open `http://localhost:5173/` again and reload, click **Sign in**, type `Test.User@Example.com`, click **Sign in** → `No account with this email` appears. `btm.steps().map((s) => s.kind)` is `['nav', 'click', 'nav', 'input', 'click', 'request', 'flag']`. The `flag` step comes from the SDK's own fetch wrap (B-T04 rule 10), not from a screen.
  3. Run `btm.onCapture((c) => console.log('capture', c.ref))` first, then sign in as `Test.User@Example.com` again: `capture 4bf92f3577b34da6a3ce929d0e0e4736` printed once.
  4. DevTools Elements: Darwaza's SignUp and SignIn controls carry the 5.1 `data-testid` and `name` values and an `aria-label` equal to the 5.1 `data-btm-label` value. Darwaza has no `data-btm-*` attributes; that is expected.

(The old quota-banner check is deleted: BTM does not show the quota banner.)

**Do NOT:** create, copy or edit anything from `darwaza/` (screens, `session.ts`, `copy.ts`, styles); add `signUp`, `signIn` or any other `/api/app/*` helper to BTM's `api.ts` (Darwaza's `@darwaza/web/api` sends those, with the email exactly as typed); add a `btm.flag` call; show `error.message` from the server for unknown codes; use `dangerouslySetInnerHTML`.

**If stuck (after 2 failed attempts):** `tsc` cannot find `@btm/browser` exports: check the `export` lines in `packages/browser/src/index.ts` (B-T04). `'apiRequest' is declared but its value is never read`: it must be exported (rule 3). In the hand check there is no `traceparent` header on `/api/app/signin`: `main.tsx` must import `./btm.ts` before the first render (B-T02/B-T03a); tell Yuvraj, do not fix it in this card. Sign-up or sign-in in the hand check fails with no Darwaza error text: `npm run local -w @darwaza/api` is not running on 127.0.0.1:8780. Still stuck at 17:30: open the PR with what is committed and tell Yuvraj (B-T07 needs `api.ts` at 20:00; Y-T07 does not need this card).

**Prompt for your AI (paste as is):**

```text
Task B-T05 from docs/PLAN-B-frontend.md (card "B-T05: Darwaza screens: sign up, sign in, home"). This card now writes only apps/web/src/api.ts and apps/web/test/api.test.ts. Darwaza's screens, session and copy are pre-built in darwaza/ (read-only) and are not part of this card.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.1, 3.9, 3.12, 4.1 (ids.ts), 4.7 (api.ts and the @btm/browser exports), 5.0 and 5.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on errorFromBody and CLIENT_MESSAGES exported from packages/browser/src/index.ts (B-T04), on this branch.
Touch only apps/web/src/api.ts and apps/web/test/api.test.ts. Never create or edit any file under darwaza/. Never add session.ts, screens, signUp or signIn to apps/web.
First write the AR and MS tests and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do checkpoint 2 (rules 1 to 3). No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line. Before checkpoint 2 also run npm run check.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals.
At the end run the Done-when commands you can run, list the browser checks for me, and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T06a: ticket visibility rules (Thu 18:00–18:30 · ~30 min · PR title "B-T06a ticketFromItems")

**Why:** one pure function decides what a ticket shows: the newest visible capsule, its episode and analysis, and nothing expired or hidden. BtmApiFn (B-T06b) and AnalyzeFn (A-T09a) both use it, so a mistake here shows deleted or hidden data, or hides a real ticket.

**Before you start:** nothing to wait for: this card uses only `packages/shared` types and the Y-T01b fixtures. It does not stack on B-T05 (it uses nothing from it). Branch: `git fetch origin`, then `git switch -c b/B-T06a-ticket origin/main`, then `npm ci`. Start it as soon as B-T05's PR is open (about 17:40), while B-T05 is in review. Open the PR by 18:10; it must merge by 18:30 (CONTRACTS 10.3). While it is in review, start B-T06b stacked on this branch.

**Files (touch only these):**
- `packages/shared/src/ticket.ts` (new)
- `packages/shared/src/index.ts` (append exactly one line, CONTRACTS 1.4: `export * from './ticket.ts';`)
- `packages/shared/test/ticket.test.ts` (new), `packages/shared/test/fixtures/items.ts` (new, CONTRACTS 1.2 test helper)

**Interfaces:**
- Consumes: CONTRACTS 3.1 `Item`, 3.5 `Capsule`, 3.9 `Ticket`, 6.2 BT1 to BT4, 6.3 T1 to T7.
- Produces (4.1, exact): `export function ticketFromItems(items: readonly Item[], nowEpochSeconds: number): Ticket | null;` Consumers: B-T06b, A-T09a.
- Test helper (new, CONTRACTS 1.2, `test/fixtures/items.ts`): `capItem(c: Capsule): Item`, `episodeItem(traceId: TraceId, e: Episode, expiresAt: number): Item`, `analysisItem(traceId: TraceId, spanId: SpanId, r: CauseReport, expiresAt: number): Item`, `reportItem(traceId: TraceId, expiresAt: number): Item`.

**Behaviour:**
1. Never throws. Parse each item's `json` with `JSON.parse` inside `try`, into a value typed `unknown`; a failure, or a result that is not a non-null object, makes that item absent. A non-null object gets a type assertion to `Capsule`, `Episode` or `CauseReport` by item kind (CONTRACTS 2.4).
2. An item counts only when its `expiresAt` is a number and `expiresAt > now`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): a missing or non-number `expiresAt` makes it absent.
3. Item kinds by `type`: `'CAP'` (and `sk` starts with `CAP#`), `'EPISODE'`, `'ANALYSIS'`, `'REPORT'`. Any other type (`PIN`, counters) is ignored.
4. T2: a CAP item is visible when rule 2 holds and (it has no `hiddenAfter` attribute, or `hiddenAfter > now`, or a counting REPORT item exists).
5. T1: sort visible CAP items by `createdAt` descending, then `sk` descending (plain string comparison); the first one's parsed `json` is `capsule`. T3: none → `null`. T4: `otherCapsules` is the visible count minus 1.
6. T5: `episode` is the parsed EPISODE item, else `null`. T6: `analysis` is the parsed ANALYSIS item whose `sk` is `ANALYSIS#` followed by the capsule's `spanId`, else `null`. T7: `reported` is true when a counting REPORT item exists.
7. The result has these keys, in this order (8.4): `v` 1, `id` (the capsule's `traceId`), `capsule`, `otherCapsules`, `episode`, `analysis`, `reported`.
8. Helpers in `test/fixtures/items.ts`. Each returns an item with these attributes, in this order (6.2). `pk` is `TRACE#` followed by the trace id; `json` is `JSON.stringify` of the object passed in; `bytes` is the UTF-8 length of `json`.

   | Helper | Attributes, in order |
   |---|---|
   | `capItem(c)` | `pk`, `sk` (`CAP#` followed by `c.spanId`), `type` `'CAP'`, `status`, `createdAt` and `expiresAt` from `c`, `bytes`, `json`; then `hiddenAfter` from `c`, only when it is not `null` |
   | `episodeItem(traceId, e, expiresAt)` | `pk`, `sk` `'EPISODE'`, `type` `'EPISODE'`, `createdAt` `'2026-12-17T14:31:40.000Z'`, `expiresAt`, `bytes`, `json` |
   | `analysisItem(traceId, spanId, r, expiresAt)` | `pk`, `sk` (`ANALYSIS#` followed by `spanId`), `type` `'ANALYSIS'`, `createdAt` and `verdict` from `r`, `expiresAt`, `bytes`, `json` |
   | `reportItem(traceId, expiresAt)` | `pk`, `sk` `'REPORT'`, `type` `'REPORT'`, `createdAt` `'2026-12-17T14:35:00.000Z'`, `expiresAt` (no `bytes` or `json`) |

**Tests:** `packages/shared/test/ticket.test.ts`; it imports `ticketFromItems` from `../src/ticket.ts` and the helpers from `./fixtures/items.ts`. `S`, `E`, `R` and `T` are the 8.1, 8.2, 8.3 and 8.4 samples. Each test that uses one reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/<folder>/hero.sample.json', import.meta.url)), 'utf8')` (folders `capsules`, `episodes`, `reports`, `tickets`; the path is relative to `packages/shared/test/`) and parses it with a type assertion to `Capsule`, `Episode`, `CauseReport` or `Ticket` (CONTRACTS 2.4); never at module top level. `CAP(x)` is a small helper in the test file: it reads `S` the same way and returns `capItem` of `S` with the fields of `x` laid over it (`capItem({ ...S, ...x })`); `CAP()` is `capItem(S)`. `ref` is `'4bf92f3577b34da6a3ce929d0e0e4736'`. `now` is 1797517900 unless stated. Not a conflict: `CAP` lives in this test file (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only). Rows TK1 to TK10 are CONTRACTS 6.3, copied exactly, with these items:
- TK2: `[CAP(), episodeItem(ref, E, 1798122600), analysisItem(ref, '00f067aa0ba902b7', R, 1798122600)]`.
- TK4 and TK5: `[CAP({ status: 'pending', hiddenAfter: 1797518700 })]`, with `now` 1797518699 and 1797518700.
- TK6: `[CAP({ status: 'pending', hiddenAfter: 1797518700 }), reportItem(ref, 1798122600)]`, with `now` 1797518800.
- TK7: `[CAP(), CAP({ createdAt: '2026-12-17T14:30:05.000Z', spanId: '1111111111111111' })]`.
- TK8: `[CAP(), analysisItem(ref, '1111111111111111', R, 1798122600)]`.
- TK9: `[{ ...CAP(), json: '{bad' }]`.

| # | Items | `now` | Expected |
|---|---|---|---|
| TK1 to TK10 | as CONTRACTS 6.3 | | as CONTRACTS 6.3 (TK2 deep-equals `T`) |
| TK11 | `[CAP(), episodeItem(ref, E, 1797517900)]` | default | `episode: null` |
| TK12 | `[CAP(), reportItem(ref, 1797517800)]` | default | `reported: false` |
| TK13 | `[CAP(), { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'PIN', type: 'PIN', bug: 1, expiresAt: 1814313600 }]` | default | deep-equals TK1's expected value |
| TK14 | `[{ ...CAP(), expiresAt: '1798122600' }]` | default | `null` |
| TK15 | `[CAP(), analysisItem(ref, '00f067aa0ba902b7', R, 1797517800)]` | default | `analysis: null` |
| TK16 | `Object.keys` of TK2's result | default | `['v', 'id', 'capsule', 'otherCapsules', 'episode', 'analysis', 'reported']` |

**Steps:**
- [ ] Tests, helper and a stub (the stub keeps the contract parameter names and imports only the types its signature uses). `npm run typecheck` and `npm run lint` pass; the TK rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T06a: ticket visibility tests and stub
Changed:
- packages/shared/test/ticket.test.ts: TK1–TK16
- packages/shared/test/fixtures/items.ts: the item-building test helper
- packages/shared/src/ticket.ts: ticketFromItems stub with the contract signature
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> TK rows fail with not implemented only
Please run:
  git add packages/shared/src/ticket.ts packages/shared/test/ticket.test.ts packages/shared/test/fixtures/items.ts
  git status
  git commit -m "test(shared): B-T06a pin ticket visibility rules"
  git push -u origin b/B-T06a-ticket
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 7; all TK rows pass; add the `index.ts` line; `npm run typecheck`, `npm run lint` and `npm run check` pass. Rules 1 to 7 are one slice of about 60 lines (one pure function), under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T06a: ticketFromItems
Changed:
- packages/shared/src/ticket.ts: ticketFromItems (rules 1 to 7)
- packages/shared/src/index.ts: one line, export * from './ticket.ts';
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; TK1–TK16 pass
Please run:
  git add packages/shared/src/ticket.ts packages/shared/src/index.ts
  git status
  git commit -m "feat(shared): B-T06a ticketFromItems"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T06a ticketFromItems" by 18:10 (`gh pr create --base main --web`) and ask the reviewer of the day; it must merge by 18:30 (CONTRACTS 10.3). Tell Sachin when it merges (A-T09a uses it on Friday). Then start B-T06b, stacked on this branch, with its `fake-dynamo.ts` while this PR is in review.

**Done when:** `npm run check` exits 0; TK1 to TK16 pass; after `git fetch origin`, `git diff --stat origin/main...HEAD` shows only the four files.

**Do NOT:** import `node:*` in `src`; change any other line of `index.ts`; compare `createdAt` as dates (it is ISO text; string order is the order).

**If stuck (after 2 failed attempts):** TK2 is not deep-equal: print `Object.keys` of both objects; the usual cause is key order (rule 7) or `analysis` built from the wrong span. Ask Yuvraj if a CONTRACTS row looks wrong; never edit it.

**Prompt for your AI (paste as is):**

```text
Task B-T06a from docs/PLAN-B-frontend.md (card "B-T06a: ticket visibility rules").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md; packages/shared/src is browser code). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 1.4, 2.4, 3.1, 3.3, 3.5, 3.7, 3.9, 4.1 (ticket.ts), 6.2, 6.3 and 8.1 to 8.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on packages/shared/src/types.ts and index.ts, and on Y-T01b's fixtures/capsules, episodes, reports and tickets hero.sample.json.
Touch only the four files in the card's "Files" list.
First write the TK1 to TK16 tests and the test helper, plus a stub that throws new Error('not implemented') (it keeps the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/shared and show the failures.
Then implement the card's Behaviour rules.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/shared, show the output, and put each result on the Checked line. Before the second checkpoint also run npm run check.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
At the end draft the PR description with the real output of the Done-when commands.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T06b: BtmApiFn: episodes and tickets routes (Thu 18:30–19:15 · ~45 min · PR title "B-T06b BtmApiFn episodes and tickets")

**Why:** this is the server half of consent: the episode is stored only when the user clicks Send, it joins the capsule of the same trace, and "Delete now" removes everything except pinned playground samples. Yuvraj's hero export (Y-T08, 19:45) sends an episode through it.

**Before you start:** Y-T04a (`safeHandler`, merged 12:15) and Y-T06a (`takeDailySlot`, `btmDocumentClient`, due merged 17:00) on `main`. **Stack on `b/B-T06a-ticket`**: start as soon as B-T06a's PR opens (about 18:10): `git fetch origin`, then `git switch -c b/B-T06b-btm-api b/B-T06a-ticket` (AGENTS R23); if B-T06a is already merged, `git switch -c b/B-T06b-btm-api origin/main` instead. Then `npm ci`. The AI writes `test/fixtures/fake-dynamo.ts` first, while B-T06a is in review. When B-T06a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T06a merged`. Open this PR only after B-T06a has merged, by 18:55; it must merge by 19:15 (CONTRACTS 10.3). If it slips, finish during dinner, merged by 19:40 at the latest, because Yuvraj deploys `btm-yuvraj` from `main` at 19:45 (Y-T08). If Y-T06a is not merged at 18:45, follow "If stuck".

**Files (touch only these):**
- `services/btm-api/src/handler.ts` (replaces Y-T02's placeholder), `src/store.ts`, `src/routes/episodes.ts`, `src/routes/tickets.ts` (new)
- `services/btm-api/test/episodes.test.ts`, `tickets.test.ts`, `store.test.ts` (new)
- `services/btm-api/test/fixtures/fake-dynamo.ts`, `test/fixtures/events.ts` (new test helpers)

**Interfaces:**
- Consumes: CONTRACTS 4.9 BtmApiFn, 5.0, 5.3.7 to 5.3.9, 5.4, 6.2 rule 4, 6.4 AP11 to AP13; `safeHandler`, `takeDailySlot`, `btmDocumentClient` from `@btm/node`; `ticketFromItems`, `readJsonBody`, `jsonResult`, `AppError`, `isTraceId` from `@btm/shared`.
- Produces (4.9, exact): `handler`, `isEpisode`, `queryTrace`, `putEpisode`, `deleteTrace`, `isPinned` (`listPins` is added by B-T21a). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): these additions:

  ```ts
  // store.ts
  export interface BtmStore {
    queryTrace(traceId: TraceId): Promise<Item[]>;
    putEpisode(traceId: TraceId, episode: Episode, expiresAt: number, nowEpochMs: number): Promise<void>;
    deleteTrace(traceId: TraceId): Promise<number>;
    isPinned(traceId: TraceId): Promise<boolean>;
    takeSlot(kind: 'episodes', nowEpochMs: number): Promise<boolean>;
  }
  export function makeStore(doc: DynamoDBDocumentClient, tableName: string): BtmStore;
  export function defaultStore(): BtmStore;                 // one per process: makeStore(btmDocumentClient(), BTM_TABLE)
  // routes/episodes.ts
  export function postEpisode(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult>;   // may throw AppError
  // routes/tickets.ts
  export function getTicket(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult>;     // may throw AppError
  export function deleteTicket(event: HttpApiEvent, nowEpochMs: number, store?: BtmStore): Promise<HttpResult>;  // may throw AppError
  // handler.ts
  export const ROUTES: Record<RouteKey, (event: HttpApiEvent) => Promise<HttpResult>>;
  ```
  The CONTRACTS module functions `queryTrace`, `putEpisode`, `deleteTrace`, `isPinned` call the same methods on `defaultStore()`. Yuvraj's Y-T13 later adds the `POST /api/btm/reports` route key to `ROUTES`.
  Note: keep `DynamoDBDocumentClient` and `QueryCommand`/`PutCommand`/`GetCommand`/`DeleteCommand` sent with `.send(...)` in services/btm-api (`store.ts` and its tests). This is BTM's own BtmTable client from `btmDocumentClient()` (@btm/node, Y-T06a). The rule "Darwaza's `doc` is a `DynamoDBDocument` with `.get`/`.put`; there is no `baseClient`" applies only to code that imports `doc`/`ddb` from `@darwaza/api/db` (apps/darwaza-btm, scripts/seed.ts), never here. `fake-dynamo.ts` attaches to BTM's own test `DynamoDBClient`, never to Darwaza's `ddb`.

**Behaviour:**
1. **isEpisode** (4.9), true only when all hold; every "object" check means a non-null, non-array object whose **sorted key list equals** the one given (unknown or missing keys → false); every number must be finite:
   - top level keys `v, app, release, tabId, traceId, trigger, steps, env`; `v` is 1; `app` and `release` non-empty strings; `tabId` matches `/^[0-9a-f]{16}$/`; `isTraceId(traceId)`;
   - `trigger` is a valid `request` or `report` step (rule below);
   - `steps` is an array of at most `EPISODE_MAX_STEPS` valid steps;
   - `env` keys `lang, tz, viewport`; `lang` and `tz` strings; `viewport` keys `w, h`, both numbers.
   - Steps: `nav` has keys `kind, t, route` (string route); `click` has `kind, t, target`; `input` has `kind, t, target, fp, secret, pasted, edits`, with `secret` one of `'filled'`, `'empty'`, `null`, `fp` `null` exactly when `secret` is not `null`, `pasted` and `edits` numbers; `request` has `kind, t, method, route, status, ms, spanId, ref` (strings, numbers, `spanId` 16 lowercase hex, `ref` a trace id or `null`); `flag` has `kind, t, code`, with `code` matching `FLAG_CODE_RE`; `report` has `kind, t`.
   - `target` keys `role, label, name, testId`; `role` and `label` strings; `name` and `testId` string or `null`.
   - `fp` (when not null): `v` is 1; every key is one of the 26 `Fingerprint` keys of 3.2; each value is a string, number, boolean or array of strings. (This stops a raw value riding in an extra key.)
2. **postEpisode** (5.3.7, in this order): read the body with `readJsonBody(event, EPISODE_MAX_BYTES)` (it throws `TOO_LARGE` or `BAD_JSON`); when `isEpisode` is false, or the trigger is a `request` step whose `ref` is not the episode's `traceId`, throw an `AppError` with code `BAD_EPISODE` and status 400; when `ticketFromItems` of the store's `queryTrace(traceId)` items, at `now` in whole seconds (rounded down), is null → `NO_SUCH_TICKET` 404; when the store's `takeSlot('episodes', now)` is false → `DEMO_QUOTA` 429; then call the store's `putEpisode` with the trace id, the body, the ticket capsule's `expiresAt` and `now`, and return `jsonResult(201, { ok: true, ticket: traceId })`.
3. **getTicket** (5.3.8): the id is the `id` of `event.pathParameters` (which may be missing); when `isTraceId` is false for it → `BAD_ID` 400; when `ticketFromItems` of the store's items for that id, at `now` in whole seconds, is null → `NO_SUCH_TICKET` 404; else build the 200 result directly: `statusCode` 200, `headers` `{ 'content-type': 'application/json; charset=utf-8' }` (the same headers `jsonResult` gives) and `body` the `JSON.stringify` of the ticket. This avoids a cast of the `Ticket` interface.
4. **deleteTicket** (5.3.9): `BAD_ID` as in rule 3; then `jsonResult(200, { deleted })`, where `deleted` is the count the store's `deleteTrace(id)` returns.
   - Rules 2 to 4 check the body (`readJsonBody`, then `isEpisode`) or the id before any store call. They use the `store` argument, or `defaultStore()` when it is not given, only at the first store call; never as a default parameter value (the tests, RT13 included, run without `BTM_TABLE`).
5. **makeStore(doc, table)** (6.4):
   - `queryTrace`: `QueryCommand` `{ TableName, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'TRACE#' + id }, ConsistentRead: true }`; follow `LastEvaluatedKey` with `ExclusiveStartKey` until it is absent; return all `Items`.
   - `putEpisode`: `PutCommand` `{ TableName, Item: { pk: 'TRACE#' + id, sk: 'EPISODE', type: 'EPISODE', createdAt: new Date(now).toISOString(), expiresAt, bytes, json } }`, where `json` is `JSON.stringify(episode)` and `bytes` its UTF-8 length; keys in that order. A second episode replaces the first (same key).
   - `isPinned`: `GetCommand` `{ TableName, Key: { pk: 'TRACE#' + id, sk: 'PIN' }, ConsistentRead: true }` → `Item` present.
   - `deleteTrace` (AP13): `isPinned` true → return 0 and stop. Else the query of `queryTrace` plus `ProjectionExpression: 'pk, sk'`, all pages; one `DeleteCommand` `{ TableName, Key: { pk, sk } }` per item, one at a time; return the count.
   - `takeSlot(kind, now)` returns what `takeDailySlot(kind, now, doc, table)` returns.
   - `defaultStore()`: made on first use from `btmDocumentClient()` and the table name in `process.env.BTM_TABLE`; when that variable is undefined it throws `new Error('BTM_TABLE is not set')` (fixed text, the same as `takeDailySlot`). Later calls return the same store.
6. **handler.ts:** `ROUTES` maps the three route keys `POST /api/btm/episodes`, `GET /api/btm/tickets/{id}` and `DELETE /api/btm/tickets/{id}` to `postEpisode`, `getTicket` and `deleteTicket`, each called with the event and the current epoch ms (`Date.now()`, server time). `handler` is what `safeHandler('BtmApiFn', inner)` returns; `inner` looks up the event's `routeKey` in `ROUTES` and throws an `AppError` with code `NOT_FOUND` and status 404 when there is none (5.0 rule 9). `safeHandler` turns an `AppError` into its 4xx body and anything else into the 500 body with a `BTM_ERROR` line; nothing here logs (R16).

**Tests:** in `services/btm-api/test/`. Test files import from `../src/<module>.ts` and `./fixtures/<helper>.ts`. `E`, `S`, `R` and `T` are the 8.2, 8.1, 8.3 and 8.4 samples. Each test that uses one reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/<folder>/hero.sample.json', import.meta.url)), 'utf8')` (folders `episodes`, `capsules`, `reports`, `tickets`; the path is relative to `services/btm-api/test/`) and parses it with a type assertion to `Episode`, `Capsule`, `CauseReport` or `Ticket` (CONTRACTS 2.4); never at module top level. `ev(routeKey, body?, id?)` (in `fixtures/events.ts`) builds an `HttpApiEvent` with `version: '2.0'`, `rawPath` from the route key with `{id}` replaced, `rawQueryString: ''`, `headers: { 'content-type': 'text/plain;charset=UTF-8' }`, `pathParameters: id ? { id } : {}`, `body`, `isBase64Encoded: false`, `requestContext: { routeKey, requestId: 'test-1', timeEpoch: 1797517900000, http: { method, path: rawPath } }`. `fakeStore(over)` (in `fixtures/events.ts`, because two test files use it) returns a `BtmStore` whose methods record their arguments and return `over`'s values (defaults: `queryTrace` → `[]`, `takeSlot` → `true`, `deleteTrace` → 0, `isPinned` → false). `fixtures/events.ts` also exports `capItem`, `episodeItem`, `analysisItem` and `reportItem`, copied from `packages/shared/test/fixtures/items.ts` (a test cannot import another package's test files, CONTRACTS 1.5). `ITEMS2` is the item list `[capItem(S), episodeItem(ref, E, 1798122600), analysisItem(ref, '00f067aa0ba902b7', R, 1798122600)]`, with `ref` `'4bf92f3577b34da6a3ce929d0e0e4736'`. `NOW` is 1797517900000. `fake-dynamo.ts` is written fresh in this package: a middleware named `testFakeDynamo`, added to the base `DynamoDBClient` at `step` `'initialize'` with `priority` `'low'`; it records each call as `{ op, input }`, where `op` is the low-level command name without `Command` (`Query`, `PutItem`, `GetItem`, `DeleteItem`), and returns the test's answer for that call as the output without calling `next`. The file exports `interface FakeCall { op: string; input: Record<string, unknown> }`, `interface FakeDynamo { calls: FakeCall[]; answer: (call: FakeCall) => Record<string, unknown> }` and `function attachFakeDynamo(client: DynamoDBClient): FakeDynamo`. The call resolves with the fields that `answer` returns plus an empty `$metadata`; if `answer` throws, the call rejects with that error; the default `answer` returns an empty object. Each test empties `fake.calls` and sets `fake.answer` as it needs. The base client has region `ap-southeast-2` and the dummy credentials `accessKeyId` `test` and `secretAccessKey` `test`, with the fake attached; `doc` is `DynamoDBDocumentClient.from` that base client. Not a conflict: helpers used by two test files live in `test/fixtures/` (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4). Assert every "rejects `AppError` <CODE>, <status>" row (RT2 to RT6, RT8, RT9, RT11) structurally: `await assert.rejects(<call>, { name: 'AppError', code: '<CODE>', status: <status> })`. Never use `instanceof AppError`. The routes still throw `new AppError(...)` imported from `@btm/shared`.

| Test | Input | Exact expected output |
|---|---|---|
| EP1 | `isEpisode(E)` | `true` (EF6) |
| EP2 | `{ ...E, v: 2 }` | `false` |
| EP3 | `{ ...E, tabId: 'XYZ' }` | `false` |
| EP4 | `{ ...E, traceId: '00000000000000000000000000000000' }` | `false` |
| EP5 | `{ ...E, trigger: { kind: 'flag', t: 1, code: 'X' } }` | `false` |
| EP6 | `{ ...E, steps: <51 copies of E.steps[0]> }` | `false` |
| EP7 | E with `steps[3]` given an extra key `value: 'x'` | `false` |
| EP8 | E with `env.viewport.w` = `'1280'` | `false` |
| EP9 | `{ ...E, ua: 'x' }` | `false` |
| EP10 | `{ ...E, trigger: { kind: 'report', t: 7000 }, steps: [] }` | `true` |
| EP11 | E with `steps[1].target.label` = 42 | `false` |
| EP12 | `{ ...E, app: '' }` | `false` |
| EP13 | E with `steps[3].fp` given an extra key `raw: 'x'` | `false` |
| RT1 | `postEpisode(ev('POST /api/btm/episodes', JSON.stringify(E)), NOW, fakeStore({ queryTrace: [capItem(S)] }))` | `statusCode` 201; `body` `'{"ok":true,"ticket":"4bf92f3577b34da6a3ce929d0e0e4736"}'`; `putEpisode` called once with `('4bf92f3577b34da6a3ce929d0e0e4736', <deep-equal E>, 1798122600, 1797517900000)` |
| RT2 | body of 8,193 ASCII bytes | rejects `AppError` `TOO_LARGE`, 413 |
| RT3 | body `'{bad'` | rejects `BAD_JSON`, 400 |
| RT4 | E with `trigger.ref` = `'ffffffffffffffffffffffffffffffff'` | rejects `BAD_EPISODE`, 400 |
| RT5 | E; store `queryTrace` → `[]` | rejects `NO_SUCH_TICKET`, 404; `takeSlot` not called |
| RT6 | E; `queryTrace` → `[capItem(S)]`, `takeSlot` → `false` | rejects `DEMO_QUOTA`, 429; `putEpisode` not called |
| RT7 | `getTicket(ev('GET /api/btm/tickets/{id}', undefined, '4bf92f3577b34da6a3ce929d0e0e4736'), NOW, fakeStore({ queryTrace: ITEMS2 }))` | `statusCode` 200; `headers` `{ 'content-type': 'application/json; charset=utf-8' }`; `JSON.parse(body)` deep-equals `T` |
| RT8 | `getTicket` with id `'XYZ'` | rejects `BAD_ID`, 400; `queryTrace` not called |
| RT9 | `getTicket` hero id, `queryTrace` → `[]` | rejects `NO_SUCH_TICKET`, 404 |
| RT10 | `deleteTicket` hero id, `deleteTrace` → 4 | `statusCode` 200, `body` `'{"deleted":4}'` |
| RT11 | `deleteTicket` with id `'4BF92F3577B34DA6A3CE929D0E0E4736'` | rejects `BAD_ID`, 400 |
| RT12 | `handler(ev('GET /api/btm/nothing'), { awsRequestId: 'r', functionName: 'f' })` | `statusCode` 404, `body` `'{"code":"NOT_FOUND","message":"No such route"}'` |
| RT13 | `handler(ev('POST /api/btm/episodes', 'a'.repeat(8193)), <ctx>)` | `statusCode` 413, `body` `'{"code":"TOO_LARGE","message":"The request body is too large"}'` |
| SQ1 | `makeStore(doc, 'btm-b-btm').queryTrace('4bf92f3577b34da6a3ce929d0e0e4736')`, answer `{ Items: [{ pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'EPISODE' }] }` | that one item; one call, `op` `'Query'`, `input` deep-equals `{ TableName: 'btm-b-btm', KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736' }, ConsistentRead: true }` |
| SQ2 | the first answer adds `LastEvaluatedKey: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'EPISODE' }`, the second has `Items: [{ pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'REPORT' }]` | both items in order; the second call's `input.ExclusiveStartKey` equals that key |
| SQ3 | `putEpisode('4bf92f3577b34da6a3ce929d0e0e4736', E, 1798122600, 1797517900000)` | one call, `op` `'PutItem'`, `input` deep-equals `{ TableName: 'btm-b-btm', Item: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'EPISODE', type: 'EPISODE', createdAt: '2026-12-17T14:31:40.000Z', expiresAt: 1798122600, bytes: 1380, json: JSON.stringify(E) } }` |
| SQ4 | `isPinned(hero)`, answer `{}`; then answer `{ Item: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'PIN' } }` | `false`, then `true`; `op` `'GetItem'`, `input` `{ TableName: 'btm-b-btm', Key: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'PIN' }, ConsistentRead: true }` |
| SQ5 | `deleteTrace(hero)`; `GetItem` → `{}`; `Query` → `Items` with sks `CAP#00f067aa0ba902b7` and `EPISODE` | resolves 2; ops in order `['GetItem', 'Query', 'DeleteItem', 'DeleteItem']`; the `Query` input has `ProjectionExpression: 'pk, sk'`; the deletes' `Key.sk` are `'CAP#00f067aa0ba902b7'` then `'EPISODE'` |
| SQ6 | `deleteTrace(hero)`; `GetItem` → `{ Item: { pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'PIN', type: 'PIN', bug: 1 } }` | resolves 0; exactly one call |

**Steps:**
- [ ] Test files and helpers, `fake-dynamo.ts` first; stubs for every export (handler keeps Y-T02's placeholder until checkpoint 4). Stubs keep the parameter names and import only the types their signatures use; each value import arrives with the rule that first uses it (`noUnusedLocals`). `npm run typecheck` and `npm run lint` pass; the new rows fail with `not implemented`, except RT12 (it passes on the placeholder) and RT13 (404 instead of 413 until checkpoint 4). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T06b: isEpisode, route and store tests and stubs
Changed:
- services/btm-api/test/episodes.test.ts, tickets.test.ts, store.test.ts: EP, RT and SQ rows
- services/btm-api/test/fixtures/fake-dynamo.ts, events.ts: test helpers
- services/btm-api/src/store.ts, routes/episodes.ts, routes/tickets.ts: stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/btm-api -> the new rows fail with not implemented, except RT12 (passes on the placeholder) and RT13 (404 instead of 413 until checkpoint 4)
Please run:
  git add services/btm-api/src/store.ts services/btm-api/src/routes/episodes.ts services/btm-api/src/routes/tickets.ts services/btm-api/test/episodes.test.ts services/btm-api/test/tickets.test.ts services/btm-api/test/store.test.ts services/btm-api/test/fixtures/fake-dynamo.ts services/btm-api/test/fixtures/events.ts
  git status
  git commit -m "test(btm-api): B-T06b pin isEpisode, routes and store commands"
  git push -u origin b/B-T06b-btm-api
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 5: EP and SQ rows pass. The two rules are pure and independent; this card puts them in one slice to fit its 45 minutes, so that is not a conflict with AGENTS R25. Rule 5 needs Y-T06a (`takeDailySlot`, `btmDocumentClient`); if it is not merged yet, follow "If stuck". **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T06b: isEpisode and BtmTable store
Changed:
- services/btm-api/src/routes/episodes.ts: isEpisode (rule 1)
- services/btm-api/src/store.ts: makeStore and defaultStore (rule 5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/btm-api -> EP and SQ rows pass
Please run:
  git add services/btm-api/src/routes/episodes.ts services/btm-api/src/store.ts
  git status
  git commit -m "feat(btm-api): B-T06b isEpisode and BtmTable store"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 to 4: RT1 to RT11 pass. These three short route rules are one slice of about 40 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T06b: episodes, ticket and delete routes
Changed:
- services/btm-api/src/routes/episodes.ts: postEpisode route (rule 2)
- services/btm-api/src/routes/tickets.ts: getTicket and deleteTicket routes (rules 3 and 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/btm-api -> RT1–RT11 pass
Please run:
  git add services/btm-api/src/routes/episodes.ts services/btm-api/src/routes/tickets.ts
  git status
  git commit -m "feat(btm-api): B-T06b episodes, ticket and delete routes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 6: RT12, RT13 pass; `npm run typecheck`, `npm run lint` and `npm run check` pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T06b: handler and route map
Changed:
- services/btm-api/src/handler.ts: the route map and handler, replacing Y-T02's placeholder (rule 6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; RT12 and RT13 pass
Please run:
  git add services/btm-api/src/handler.ts
  git status
  git commit -m "feat(btm-api): B-T06b handler and route map"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T06b BtmApiFn episodes and tickets" by 18:55 (`gh pr create --base main --web`), once B-T06a has merged and you merged `origin/main` in. Ask Yuvraj to review it first (he deploys `btm-yuvraj` from `main` at 19:45). It must merge by 19:15 (CONTRACTS 10.3), 19:40 at the latest.

**Done when:**
- `npm run check` exits 0; EP1 to EP13, RT1 to RT13, SQ1 to SQ6 pass.
- **19:45 call with Yuvraj (Y-T08; you run all of this, never the AI):** after he deploys `btm-yuvraj` from `main` and posts a fresh hero ref `<ref>`, read his stack's `ApiUrl` yourself (describe-stacks for `btm-yuvraj`), then in PowerShell:
  - `(Get-Content fixtures/episodes/hero.sample.json -Raw).Replace('4bf92f3577b34da6a3ce929d0e0e4736', '<ref>') | Set-Content -Path "$env:TEMP\ep.json" -NoNewline -Encoding ascii` (the sample is ASCII only; `-Encoding ascii` avoids the byte-order mark that `utf8` adds in Windows PowerShell);
  - `curl.exe -s -i -X POST "<ApiUrl>/api/btm/episodes" -H "content-type: text/plain;charset=UTF-8" --data-binary "@$env:TEMP\ep.json"` → `201` and `{"ok":true,"ticket":"<ref>"}`;
  - `curl.exe -s "<ApiUrl>/api/btm/tickets/<ref>"` → the body contains `"episode":{"v":1`.
  - Then `Remove-Item "$env:TEMP\ep.json"`. (Tonight's B-T07 replaces this with the real **Send** button.)

**Do NOT:** `Scan`; log anything (R16; `safeHandler` writes the only line); return `err.message`; delete a pinned trace; build `TableName` from anything but `BTM_TABLE`; add an AWS SDK package (they are already in 2.8).

**If stuck (after 2 failed attempts):**
- The fake middleware sees marshalled input (`{ S: ... }`): it must be added to the base `DynamoDBClient` at `step` `'initialize'`, `priority` `'low'` (Tests).
- On `btm-yuvraj` the GET answers 500: `aws logs tail /aws/lambda/<BtmApiFn log group> --profile btm --since 10m` (name pattern in DEPLOY.md section 5) and read the `BTM_ERROR` signature; `AccessDeniedException` means the template's IAM lines: post it to Yuvraj.
- Y-T06a not merged at 18:45: every store method needs it (`btmDocumentClient`, `takeDailySlot`), so no route can go live without it. Post "B-T06b waits for Y-T06a" in the team chat. The AI does rule 1 (the EP rows), writes 'waiting for Y-T06a merged' and posts no checkpoint. When Y-T06a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`, and write `Y-T06a merged`; the AI adds rule 5, posts CHECKPOINT 2 and goes on. At 19:15, if Y-T06a is still not merged, tell Yuvraj: his 19:45 deploy needs both; B-T06b must merge by 19:40.

**Prompt for your AI (paste as is):**

```text
Task B-T06b from docs/PLAN-B-frontend.md (card "B-T06b: BtmApiFn: episodes and tickets routes").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers services/btm-api). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.5, 2.4, 3.1, 3.2, 3.3, 3.9, 3.12, 4.1 (errors.ts, http.ts, ids.ts, ticket.ts), 4.2 (safe-handler.ts, counters.ts, capsule-writer.ts), 4.9 (BtmApiFn), 5.0, 5.3.7 to 5.3.9, 5.4, 6.2, 6.3, 6.4 and 8.1 to 8.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on Y-T02's services/btm-api/src/handler.ts placeholder, Y-T01a's services/btm-api/package.json and tsconfig.json, @btm/shared (ticket.ts, http.ts, errors.ts, ids.ts), @btm/node (safeHandler; takeDailySlot and btmDocumentClient from Y-T06a), and packages/shared/test/fixtures/items.ts, whose helpers you copy into test/fixtures/events.ts.
Touch only the files in the card's "Files" list.
First write test/fixtures/fake-dynamo.ts, then the EP, RT and SQ tests and test/fixtures/events.ts, plus stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/btm-api and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps and Behaviour rules. No logging anywhere.
Rule 5 needs takeDailySlot and btmDocumentClient from @btm/node (Y-T06a). If they are missing when you reach checkpoint 2, do rule 1, write 'waiting for Y-T06a merged' and post no checkpoint; when I write 'Y-T06a merged', add rule 5 and post checkpoint 2.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/btm-api, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
At the end run the Done-when commands you can run and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T07: consent preview with Send, and ticket page v0 (Thu 20:00–21:00 · ~60 min · PR title "B-T07 consent preview and ticket v0")

**Why:** this is plan §2.1 step 3: the user sees exactly what developers will get before anything of theirs is sent, and only a click on **Send to developers** sends the steps. It is gate T2 part (3). The ticket page v0 named in this card's title is now B-T08's first checkpoint (CONTRACTS 10.1 rule 7); this card writes the ticket's text helpers (`ticket/view.ts`), which the consent preview and the ticket page both use. The PR title stays exactly as in the heading.

**Before you start:** B-T05 merged (due 18:00; this card builds on its api.ts: messageOf and apiRequest). App.tsx (the BTM Shell, which renders Darwaza's App from @darwaza/web/app) and copy.ts come from B-T02. B-T06b need not be merged: this card's checks use the mock, and the live check is B-C03. The 19:45 call with Yuvraj is done (B-T06b Done when). Branch: `git fetch origin`, then `git switch -c b/B-T07-consent-ticket origin/main`, then `npm ci`. If B-T05 is still open at 20:00, ask the reviewer of the day to review it at once; the AI does checkpoints 1 and 2 meanwhile (they need only `@btm/shared`), and checkpoint 3 waits for your `committed. B-T05 merged` (you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`). Not merged by 20:30: tell Yuvraj, because T2 (3) at 22:30 needs it. Open this PR by 20:40; it must merge by 21:00 (B-T08 stacks on this branch until then).

**Files (touch only these):**
- `apps/web/src/ticket/view.ts` (new, CONTRACTS 1.2: pure text helpers), `apps/web/test/view.test.ts` (new)
- `apps/web/src/consent/ConsentPreview.tsx` (new)
- `apps/web/src/api.ts` (add `getTicket`), `apps/web/src/App.tsx` (capture state and the dialog), `apps/web/src/copy.ts` (new keys)

**Interfaces:**
- Consumes: CONTRACTS 3.1 `TraceId` and `Ref`, 3.3 `Step`, 3.4 `StandIn` and `CopyRole`, 3.5 `Capsule`, 3.9 `Ticket`, 4.1 `describe` and `stepText`, 4.7 (`Capture`, `send`, `steps`, `onCapture`; the `api.ts` helper names), 5.1 (ConsentPreview markers), 5.3.8; `btm` from `src/btm.ts`; `messageOf` and `apiRequest` from `api.ts` (B-T05: `apiRequest<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>>`; it sends no `x-darwaza-user` header).
- Produces: `api.ts`: `export function getTicket(id: TraceId): Promise<ApiResult<Ticket>>;` (4.7 helper name). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), `ticket/view.ts`:

  ```ts
  export interface StandInRow { where: string; role: string; value: string }
  export function sha7(sha: string): string;
  export function whereItFailed(capsule: Capsule): string;
  export function requestLine(capsule: Capsule): string;
  export function fingerprintLines(capsule: Capsule): { path: string; text: string }[];
  export function roleWord(role: CopyRole): string;
  export function standInRows(capsule: Capsule): StandInRow[];
  export function standInSummary(capsule: Capsule): string[];
  ```

**Behaviour:**
1. `sha7(sha)`: the first 7 characters when `sha` matches `/^[0-9a-f]{40}$/`, else `'unknown'`.
2. `whereItFailed(c)`: `` `${site.fn}, ${site.path}:${site.line}` `` when `c.site` is not null, else `'unknown'`. (Thursday's stacks still give `@ unknown`; A-T10 brings real sites on Friday.)
3. `requestLine(c)`: `` `${request.method} ${request.rawPath} → ${response.statusCode}` `` plus `' ' + response.code` when `code` is not null.
4. `fingerprintLines(c)`: one entry per `c.fingerprints` key, in key order: `{ path, text: describe(fp) }`.
5. `roleWord`: `'input'` → `'Typed'`, `'lookup'` → `'Looked up'`, `'stored'` → `'Stored'`.
6. `standInRows(c)`: one row per copy, stand-ins in order, copies in order: `{ where: copy.path, role: roleWord(copy.role), value: copy.value }`.
7. `standInSummary(c)`: per stand-in, in order:
   - kind `'email'`: `We swapped your email for a fake one with the same shape.`; `Fake value: <v>` (v = the first copy with role `'input'`, else the first copy); `Kept: <kept joined with ", ">.`; `Not kept: <notKept joined with ", ">.`
   - kind `'text'`: the same four lines, the first one `We swapped a text value for a fake one with the same shape.`
   - kind `'secret'`: one line, `We dropped a secret value. It was never stored.`
   - A `Kept:` or `Not kept:` line whose list is empty is left out.
8. **getTicket(id):** `export function getTicket(id: TraceId): Promise<ApiResult<Ticket>> { return apiRequest<Ticket>('GET', '/api/btm/tickets/' + id); }` (no body).
9. **App.tsx (the BTM Shell from B-T02):** keeps one state value, `capture` of type `Capture | null`. When the Shell mounts it subscribes with `btm.onCapture`, storing each capture it receives; when it unmounts it unsubscribes, using the function `onCapture` returned. While a capture is present, the Shell renders the ConsentPreview component, keyed by the capture's `ref` and given that capture, as the next sibling after what it renders for the current hash (Darwaza's `App` from `@darwaza/web/app`, or a BTM page), outside Darwaza's `<div class="darwaza">`. Do not pass it to Darwaza's `App` through `landingExtra` or `signedInExtra`: neither slot is rendered on the signed-out Sign in screen, where the hero failure happens. Closing it sets `capture` back to none. No CSS in this card (`styles.css` is not in its Files; B-C08 checks the dialog on a phone). Never edit anything under `darwaza/`. (The `/ticket/:id` route comes with the ticket page in B-T08; until then the Shell shows its B-T02 placeholder for that route.)
10. **ConsentPreview** (`consent/ConsentPreview.tsx`; props: the capture and an `onClose` callback), structure and copy:
    - The outer element is a `div` with `role` `dialog`, `aria-modal` `true`, `aria-labelledby` `consent-title` and an empty `data-btm-ignore` attribute (the SDK records no click or input inside an element that has it). On open, focus moves to its level-2 heading, which has `id` `consent-title` and `tabIndex` -1 (so it can take focus), text `Here's exactly what the developers will get`.
    - The plan paragraph (plan §2.1 step 3, exact), in five parts: `A copy with fake values was already saved. `, then `Send to developers` in a `strong` element, then ` adds your steps. `, then `Delete` in a `strong` element, then ` removes it now.`
    - On open: call `getTicket(capture.ref)` from an effect, started with `void` (CONTRACTS 2.4 `no-floating-promises`; an async click handler in a JSX attribute passes, since `no-misused-promises` allows attributes). While waiting: a paragraph with `role` `status`: `Loading what was saved…`. On error: a paragraph with `role` `alert` holding `Could not load what was saved.`, one space, then `messageOf(error)`, in that one paragraph, and only the Close button.
    - When loaded, read the SDK's `steps()` once (the flag step is in the ring by then) and show:
      - a level-3 heading `Your steps`, then an ordered list with one item per step, its `stepText(step)`; none → `No steps recorded yet.`
      - a level-3 heading `Fingerprint`, then a list with one item per `fingerprintLines` entry, its `text` (that is `describe(fp)`); none → `No typed values were fingerprinted.`
      - a level-3 heading `Stand-ins`, then one paragraph per `standInSummary` line; none → `No personal values were captured.`
    - Buttons: one with `data-testid` `consent-send` and `aria-label` `Send to developers` (no `data-btm-label`: the SDK reads `aria-label`), text `Send to developers` (text `Sending…` and disabled while waiting); one with `data-testid` `consent-close` (internal-choice marker), text `Close`, which calls `onClose`. The Delete button arrives in B-T10.
    - Send calls `btm.send(capture.ref)`. Ok → the Send button is gone; show a paragraph with `role` `status`: `Sent. Thank you.`, and a link to `#/ticket/<ref>` with `data-testid` `consent-open-ticket` (internal-choice marker), text `Open the developer's ticket`; clicking it also calls `onClose`. Not ok → a paragraph with `role` `alert` and `data-testid` `consent-error` holding `messageOf` of the result's `code` and `message`; Send stays available.
11. The consent preview's strings above are `COPY` keys: `consentTitle`, `consentPlanStart`, `consentPlanSend`, `consentPlanMiddle`, `consentPlanDelete`, `consentPlanEnd`, `consentLoading`, `consentLoadError`, `stepsHeading`, `noStepsYet`, `fingerprintHeading`, `noFingerprints`, `standInsHeading`, `noStandInsConsent`, `sendButton`, `sending`, `sent`, `openTicket`, `close`. (The ticket page's keys come with it in B-T08.)

**Tests:** `apps/web/test/view.test.ts` (first line `/// <reference types="node" />`); it imports from `../src/ticket/view.ts`. `S` is the 8.1 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `Capsule` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. `CF4` is `'email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+'`. `SECRET` is declared with the type `StandIn` (a type-only import from `@btm/shared`), so its `kind` stays `'secret'`: `{ id: 'v2', kind: 'secret', canonical: '[DROPPED]', kept: [], notKept: ['everything (dropped)'], copies: [{ path: 'request.body.otp', role: 'input', value: '[DROPPED]', shape: null }] }`. Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only).

| Test | Input | Exact expected output |
|---|---|---|
| VW1 | `sha7(S.gitSha)` | `'3f9c2e1'` |
| VW2 | `sha7('unknown')` | `'unknown'` |
| VW3 | `sha7('3F9C2E1A7B4D5E6F8091A2B3C4D5E6F708192A3B')` | `'unknown'` |
| VW4 | `whereItFailed(S)` | `'signIn, apps/darwaza-api/src/auth/signin.ts:14'` |
| VW5 | `whereItFailed({ ...S, site: null })` | `'unknown'` |
| VW6 | `requestLine(S)` | `'POST /api/app/signin → 404 NO_SUCH_ID'` |
| VW7 | `requestLine({ ...S, response: { statusCode: 500, code: null } })` | `'POST /api/app/signin → 500'` |
| VW8 | `fingerprintLines(S)` | `[{ path: 'request.body.email', text: CF4 }]` |
| VW9 | `fingerprintLines({ ...S, fingerprints: {} })` | `[]` |
| VW10 | `(['input', 'lookup', 'stored'] as const).map(roleWord)` | `['Typed', 'Looked up', 'Stored']` |
| VW11 | `standInRows(S)` | `[{ where: 'request.body.email', role: 'Typed', value: 'Ashok.Bhadra@Example.com' }, { where: 'dbTape[0].input.Key.pk', role: 'Looked up', value: 'ACCT#Ashok.Bhadra@Example.com' }, { where: 'probes[0].key.pk', role: 'Looked up', value: 'ACCT#ashok.bhadra@example.com' }, { where: 'probes[0].item.pk', role: 'Stored', value: 'ACCT#ashok.bhadra@example.com' }]` |
| VW12 | `standInSummary(S)` | `['We swapped your email for a fake one with the same shape.', 'Fake value: Ashok.Bhadra@Example.com', "Kept: total length, each part's length, capitals pattern, dots, plus-tag, digit count, script, name↔email link.", 'Not kept: actual letters, real provider.']` |
| VW13 | `standInSummary({ ...S, standIns: [SECRET] })` | `['We dropped a secret value. It was never stored.']` |
| VW14 | `standInSummary({ ...S, standIns: [] })` | `[]` |

**Steps:**
- [ ] Test file and `view.ts` stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; the VW rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T07: ticket view helper tests and stubs
Changed:
- apps/web/test/view.test.ts: VW rows
- apps/web/src/ticket/view.ts: stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> the VW rows fail with not implemented only
Please run:
  git add apps/web/src/ticket/view.ts apps/web/test/view.test.ts
  git status
  git commit -m "test(web): B-T07 pin ticket view helpers"
  git push -u origin b/B-T07-consent-ticket
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 7: VW rows pass. These seven small pure helpers are one slice of about 70 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T07: ticket view helpers
Changed:
- apps/web/src/ticket/view.ts: rules 1 to 7
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> VW rows pass
Please run:
  git add apps/web/src/ticket/view.ts
  git status
  git commit -m "feat(web): B-T07 ticket view helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 8 and 10, and the consent keys of rule 11 (needs B-T05's `api.ts` on this branch; see Before you start). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T07: getTicket and the consent preview
Changed:
- apps/web/src/api.ts: getTicket (rule 8)
- apps/web/src/consent/ConsentPreview.tsx: the consent preview with Send (rule 10)
- apps/web/src/copy.ts: the consent keys of rule 11
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass
Please run:
  git add apps/web/src/api.ts apps/web/src/consent/ConsentPreview.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T07 getTicket and the consent preview"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 9. `npm run typecheck`, `npm run lint` and `npm run check` pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T07: consent preview on capture
Changed:
- apps/web/src/App.tsx: capture state and the consent preview (rule 9)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/App.tsx
  git status
  git commit -m "feat(web): B-T07 consent preview on capture"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T07 consent preview and ticket v0" by 20:40 (`gh pr create --base main --web`) and ask the reviewer of the day; it must merge by 21:00 (B-T08 stacks on this branch; T2 (3) at 22:30 needs it merged).

**Done when:**
- `npm run check` exits 0; VW1 to VW14 pass.
- Mock check (you run these, never the AI; three terminals: `npm run local -w @darwaza/api` (Darwaza's real API on 127.0.0.1:8780; the mock forwards `/api/app/*` to it); a freshly restarted `npm run mock`; and in the third `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`; an InPrivate window; DevTools Network with Preserve log):
  1. Open `http://localhost:5173/`, click **Sign in**, type `Test.User@Example.com`, click **Sign in**: the dialog opens; Your steps is `Opened /`, `Clicked "Sign in" (link)`, `Opened /signin`, `Entered "Email" (email: 21 chars · 3 capitals)`, `Clicked "Sign in" (button)`, `POST /api/app/signin → 404 in <n> ms`, `App flagged NO_SUCH_ID`. Network (filter Fetch/XHR) shows `signin` and `tickets/4bf9…` only (the ticket GET may appear twice: React StrictMode runs effects twice in the dev server): **no `episodes` request yet**.
  2. Click **Send to developers**: one `episodes` request, status 201; its payload (Network → Payload) has 7 steps and does not contain `Test.User`. `Sent. Thank you.` and **Open the developer's ticket** appear; the link opens `#/ticket/<ref>`, which shows `This screen is not built yet.` until B-T08 adds the ticket page.

**Do NOT:** send anything when the dialog opens except the `GET` of the ticket; record clicks inside the dialog; show a value typed by the user (the dialog shows fingerprints and stand-ins only); put `ref` or values in the URL other than `#/ticket/<ref>`; use `dangerouslySetInnerHTML`; write the ticket page (B-T08).

**If stuck (after 2 failed attempts):** the dialog never opens: first check that `npm run local -w @darwaza/api` is running and the mock terminal prints `POST /api/app/signin -> 404` (the mock forwards sign-in to Darwaza's local API and adds `x-btm-ref`); then in the DevTools console, subscribe with `btm.onCapture` and log each capture's `ref`, then sign in again; nothing printed means the SDK did not see `x-btm-ref` (check the mock row "contains `[A-Z]`", CONTRACTS 9.2). The dialog shows 6 steps without the flag: the SDK's `steps()` was read at capture time, not after the ticket loaded (rule 10), or the SDK's autoFlag is not on this branch yet (no Darwaza screen calls `btm.flag`; the SDK's fetch wrap pushes the flag step, B-T04 rule 10). Still stuck at 20:40: open the PR with what is committed and tell Yuvraj; B-T08 stacks on this branch and starts at 21:00 anyway, and consent with Send is the T2 (3) gate, so this PR must merge before 22:30.

**Prompt for your AI (paste as is):**

```text
Task B-T07 from docs/PLAN-B-frontend.md (card "B-T07: consent preview with Send, and ticket page v0").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.1 (TraceId and Ref), 3.3, 3.4, 3.5, 3.9, 4.1 (describe.ts), 4.7 (BtmClient, Capture and the api.ts helper names), 5.1 (ConsentPreview markers), 5.3.8 and 8.1. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/api.ts (messageOf and apiRequest), App.tsx, copy.ts and btm.ts, and on describe and stepText from @btm/shared. This card does not write the ticket page.
Touch only the files in the card's "Files" list. Copy every UI string, attribute and element order exactly from the card. Never edit anything under darwaza/.
First write the VW tests and the view.ts stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Checkpoint 3 needs src/api.ts from B-T05. If it is missing, stop after checkpoint 2, write 'waiting for B-T05 merged' and wait for my message.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals.
At the end list the card's browser checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T08: ticket page with the real capture: tape, probes, replay commands (Thu 21:00–22:30 · ~90 min · PR title "B-T08 ticket page real data")

**Why:** plan §2.1 step 4: the developer opens a ticket with the steps, fingerprints and stand-ins, plus the database tape, the shadow probe and the replay commands. The ticket page v0 (moved here from B-T07, CONTRACTS 10.1 rule 7) is this card's first checkpoint, so the page exists early; the copy button is its last checkpoint and is cut first if the card runs late. Yuvraj's real hero export (Y-T08, ~21:00) is the first capture that did not come from a hand-written sample, so this is where the page meets real data.

**Before you start:** **Stack on `b/B-T07-consent-ticket`** while B-T07's PR is open (it is due merged at 21:00; this card's ticket page uses its `view.ts` helpers and `getTicket`): `git fetch origin`, then `git switch -c b/B-T08-ticket-real b/B-T07-consent-ticket` (AGENTS R23); if B-T07 is already merged, `git switch -c b/B-T08-ticket-real origin/main` instead. Then `npm ci`. When B-T07 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T07 merged`. If B-T07 is not merged at 21:30, ask Sachin in the team chat to review it at once. Open this PR only after B-T07 has merged, by 22:10; it should merge by 22:30 (B-C03 accepts it still open at the call). Y-T08 posts "Real hero.json on main, ref `<ref>`" at about 21:00; if it has not by 21:30, do every checkpoint and the mock check first; the live check waits for it (If stuck).

**Files (touch only these):**
- `apps/web/src/ticket/TicketPage.tsx` (new: v0, then the real data), `apps/web/src/App.tsx` (the `/ticket/:id` route)
- `apps/web/src/ticket/view.ts` (add helpers), `apps/web/test/view.test.ts` (add rows)
- `apps/web/src/copy.ts` (new keys)

**Interfaces:**
- Consumes: CONTRACTS 3.1 `Item`, `TraceId`; 3.3 `Episode` and `Step`; 3.5 `Capsule`, `DbTapeEntry`, `DbOutcome`, `ShadowProbe`, `ProbeOperator`; 3.7.2 rule 7 (operator labels); 3.9 `Ticket` (`otherCapsules`, `reported`); 3.12 `ERROR_MESSAGES`; 4.1 `isTraceId` and `stepText`; 5.1 (`/ticket/:id`); 5.3.8. From B-T07, on this branch: `getTicket` in `api.ts`; `sha7`, `whereItFailed`, `requestLine`, `fingerprintLines`, `standInRows` in `ticket/view.ts`. `messageOf` from `api.ts`.
- Produces: the `TicketPage` component (one prop, `id`). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), `ticket/view.ts`:

  ```ts
  export function keyText(key: Item): string;
  export function tapeLine(entry: DbTapeEntry): string;
  export function probeText(probe: ShadowProbe): string;
  export function replayCommands(id: TraceId): string[];
  export function otherCapsulesNote(count: number): string | null;
  export function capturedAtText(createdAt: string): string;
  ```

**Behaviour:**
1. **TicketPage v0 and its route** (`ticket/TicketPage.tsx`; one prop, `id`):
   - **App.tsx (the BTM Shell from B-T02):** in the Shell's `#/ticket/:id` branch (that hash never reaches Darwaza's App), render `<TicketPage key={id} id={id} />` in place of the B-T02 placeholder (`This screen is not built yet.`), where `id` is the `id` route parameter. Change nothing else in the Shell and nothing under `darwaza/`.
   - The page's outer element is a `main` with an empty `data-btm-ignore` attribute (the SDK records no click or input inside an element that has it).
   - `id` fails `isTraceId`: a paragraph with `role` `alert` holding `ERROR_MESSAGES.BAD_ID` (`That id is not valid`), and a link to `#/` whose text is the existing `COPY.goToStart` (`Go to the start`, the key B-T02 adds to BTM's `apps/web/src/copy.ts`; reuse it, do not add another key; never import Darwaza's copy: `@darwaza/web` does not export it); no request.
   - Otherwise call `getTicket(id)`. While waiting: a paragraph with `role` `status`: `Loading ticket…`. Not ok with status 404: a paragraph with `role` `alert` holding `messageOf(error)` (`No such ticket. It may have been deleted.`) and the same `Go to the start` link. Any other error: `messageOf(error)` and a button `Try again`, which fetches again.
   - Loaded, in this order (sections 1 to 5; rule 8 adds sections 6 to 8):
     1. a level-1 heading `Developer ticket`; a paragraph holding the `id` in a `code` element; a paragraph with the class `banner`: `Demo: anyone with this link can see and delete this ticket. In real use it sits behind developer sign-in.`
     2. a level-2 heading `Failure`; a paragraph holding `capsule.signature` in a `code` element; a paragraph made of `Where it failed: `, `whereItFailed(capsule)`, ` · commit ` and `sha7(capsule.gitSha)` (B-T12 turns the commit into a link); a paragraph made of `Request: ` and `requestLine(capsule)`.
     3. a level-2 heading `Steps`; an ordered list with one item per step of `episode.steps`, its `stepText(step)`; `episode` null → `No steps were sent.`
     4. a level-2 heading `Input fingerprints`; a list with one item per `fingerprintLines` entry: its `path` in a `code` element, then `: ` and its `text`; none → `No typed values were fingerprinted.` (the existing `COPY.noFingerprints` from B-T07; reuse it).
     5. a level-2 heading `Stand-ins`; a table with the header cells `Where`, `Role` and `Value`, and one row per `standInRows` entry (`where` and `value` in `code` elements); none → `No stand-ins.`
   - Its new `COPY` keys: `ticketTitle`, `demoNote`, `ticketLoading`, `tryAgain`, `failureHeading`, `wherePrefix`, `commitWord`, `requestPrefix`, `ticketSteps`, `noStepsSent`, `ticketFingerprints`, `ticketStandIns`, `noStandIns`, `colWhere`, `colRole`, `colValue`.
2. `keyText(key)`: `<name>=<value>` for each own key in object order, joined with `, `. A string value is shown as is; a number or boolean with `String(v)`; anything else (null, array, object) with `JSON.stringify(v)`.
3. `tapeLine(e)`: `` `${e.i}. ${e.op} ${e.table} ${what} → ${outcome}` ``, where:
   - `what` is `keyText(input.Key)` when `input.Key` is a plain object (not null, not an array); else, when `input.Item` is a plain object, `keyText` of only its `pk` and `sk` attributes (those present); else, when `input.ExpressionAttributeValues` is a plain object, `keyText` of it; else nothing (and no extra space);
   - `outcome`: `found` → `found`; `not-found` → `not found`; `written` → `written`; `items` → `1 item` or `<n> items`; `error` → `error <name>`.
4. `probeText(p)`: `` `${label}: ${keyText(p.key)} → ${p.found ? 'found' : 'not found'}` `` with labels `lower` → `lowercase`, `trim` → `trimmed`, `nfc` → `NFC`, `canonical` → `lowercase and trimmed` (3.7.2 rule 7).
5. `replayCommands(id)`: two lines, in this order: `npm run btm -- pull ` followed by the id, then `npm run btm -- replay ` followed by the id (the two lines of the 4.7 issue body).
6. `otherCapsulesNote(n)`: 0 → `null`; 1 → `This trace has 1 other capture. The newest one is shown.`; n → `This trace has <n> other captures. The newest one is shown.`
7. `capturedAtText(createdAt)`: when it matches `/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/`, `Captured <yyyy-mm-dd> <hh:mm:ss> UTC` (the date part, a space, the time part without milliseconds); else `Captured <createdAt>`.
8. **TicketPage, the real data**, added to the v0 sections (they stay as rule 1 wrote them):
   - in the Failure section, after the request line: a paragraph with `capturedAtText(capsule.createdAt)`; then a paragraph with `otherCapsulesNote(otherCapsules)` when it is not null; then, when `reported` is true, a paragraph `The user also pressed "Report a problem".` (internal choice; used on Saturday);
   - section 6: a level-2 heading `Database tape`; an ordered list with one item per `dbTape` entry, its `tapeLine` in a `code` element; none → `No database calls.`
   - section 7: a level-2 heading `Shadow probes`; a paragraph `At crash time we also looked up other spellings of the key. Read-only.`; a list with one item per probe, its `probeText` in a `code` element; none → `No probes ran.`
   - section 8: a level-2 heading `For developers`; a preformatted block (a `pre` element holding a `code` element) with the two `replayCommands` lines, one per line, always shown.
9. **Copy button** (last checkpoint; cut first if late): in section 8, after the commands, a button with `data-testid` `ticket-copy-replay` (internal-choice marker) and `aria-label` `Copy commands` (no `data-btm-label`), text `Copy commands`. A click copies the two lines, joined by newlines, to the clipboard through the browser's clipboard API. When the copy succeeds: a `span` with `role` `status`: `Copied.`; when it fails, or the browser has no clipboard API: `Could not copy. Select the text instead.`
10. New `COPY` keys: for rule 8, `reportedNote`, `tapeHeading`, `noTape`, `probesHeading`, `probesIntro`, `noProbes`, `devHeading`; for rule 9, `copyCommands`, `copied`, `copyFailed`.

**Tests:** add to `apps/web/test/view.test.ts` (it already starts with `/// <reference types="node" />` and imports from `../src/ticket/view.ts`). `S` is the 8.1 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `Capsule` (CONTRACTS 2.4); never at module top level. `HERO` is the string `'4bf92f3577b34da6a3ce929d0e0e4736'`. `tape` is a local function in this test file (not in `test/fixtures/`), with the signature `tape(i: number, op: string, input: DbTapeEntry['input'], outcome: DbOutcome): DbTapeEntry` (type-only imports from `@btm/shared`); it returns an entry with those four fields and `table` `'AppTable'`. Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only), and a helper the card names may live in the test file. Rule 1 has no test rows: its checks are the mock checks in Done when.

| Test | Input | Exact expected output |
|---|---|---|
| VT1 | `keyText({ pk: 'ACCT#Ashok.Bhadra@Example.com', sk: 'ACCOUNT' })` | `'pk=ACCT#Ashok.Bhadra@Example.com, sk=ACCOUNT'` |
| VT2 | `keyText({ pk: 'DUES#u_7c1e4a9b2d5f8036', n: 3, ok: true, tags: ['a'], x: null })` | `'pk=DUES#u_7c1e4a9b2d5f8036, n=3, ok=true, tags=["a"], x=null'` |
| VT3 | `tapeLine(S.dbTape[0]!)` | `'0. GetItem AppTable pk=ACCT#Ashok.Bhadra@Example.com, sk=ACCOUNT → not found'` |
| VT4 | `tapeLine(tape(1, 'GetItem', { Key: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT' } }, { kind: 'found', item: { pk: 'ACCT#ashok.bhadra@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' } }))` | `'1. GetItem AppTable pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → found'` |
| VT5 | `tapeLine(tape(2, 'PutItem', { Item: { pk: 'PAY#pay_0123456789abcdef', sk: 'PAY', amountPaise: 1234500 }, ConditionExpression: 'attribute_not_exists(pk)' }, { kind: 'written' }))` | `'2. PutItem AppTable pk=PAY#pay_0123456789abcdef, sk=PAY → written'` |
| VT6 | `tapeLine(tape(3, 'Query', { KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'USER#u_7c1e4a9b2d5f8036' } }, { kind: 'items', items: [{ pk: 'a' }, { pk: 'b' }] }))` | `'3. Query AppTable :pk=USER#u_7c1e4a9b2d5f8036 → 2 items'` |
| VT7 | VT6 with `items: [{ pk: 'a' }]`, then with `items: []` | `'… → 1 item'`, `'… → 0 items'` (full lines as VT6 with that ending) |
| VT8 | `tapeLine(tape(4, 'UpdateItem', { Key: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' } }, { kind: 'error', name: 'ConditionalCheckFailedException' }))` | `'4. UpdateItem AppTable pk=USER#u_7c1e4a9b2d5f8036, sk=PROFILE → error ConditionalCheckFailedException'` |
| VT9 | `tapeLine(tape(5, 'Scan', {}, { kind: 'items', items: [] }))` | `'5. Scan AppTable → 0 items'` |
| VT10 | `probeText(S.probes[0]!)` | `'lowercase: pk=ACCT#ashok.bhadra@example.com, sk=ACCOUNT → found'` |
| VT11 | `S.probes[0]!` with `operator` `'trim'`, `'nfc'`, `'canonical'` and `found: false` | `'trimmed: … → not found'`, `'NFC: … → not found'`, `'lowercase and trimmed: … → not found'` (key text as VT10) |
| VT12 | `replayCommands(HERO)` | `['npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736', 'npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736']` |
| VT13 | `[0, 1, 2].map(otherCapsulesNote)` | `[null, 'This trace has 1 other capture. The newest one is shown.', 'This trace has 2 other captures. The newest one is shown.']` |
| VT14 | `capturedAtText('2026-12-17T14:30:00.000Z')`; `capturedAtText('2026-12-17T14:30:00Z')`; `capturedAtText('yesterday')` | `'Captured 2026-12-17 14:30:00 UTC'`; `'Captured 2026-12-17 14:30:00 UTC'`; `'Captured yesterday'` |

**Steps:**
- [ ] Rule 1: the ticket page v0, its route and its keys. This card's first commit is this `feat` commit, not a `test` commit: rule 1 has no unit rows (its checks are the mock checks), so it is not a conflict (AGENTS R25 item 1, REVIEW-CHECKLIST 6). Rule 1 is one slice of about 100 lines (the page about 85, the route 2, the 16 keys one line each), at AGENTS R25's limit; this card sets the slice, so it is not a conflict. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T08: ticket page v0
Changed:
- apps/web/src/ticket/TicketPage.tsx: ticket page v0, sections 1 to 5 (rule 1)
- apps/web/src/App.tsx: the /ticket/:id route (rule 1)
- apps/web/src/copy.ts: the rule 1 keys
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/TicketPage.tsx apps/web/src/App.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T08 ticket page v0"
  git push -u origin b/B-T08-ticket-real
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] VT rows and stubs for the six helpers of rules 2 to 7 (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; the VT rows fail with `not implemented`. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T08: tape, probe and note tests and stubs
Changed:
- apps/web/test/view.test.ts: VT rows added
- apps/web/src/ticket/view.ts: stubs for the six new helpers
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> the VT rows fail with not implemented only; the VW rows still pass
Please run:
  git add apps/web/src/ticket/view.ts apps/web/test/view.test.ts
  git status
  git commit -m "test(web): B-T08 pin tape, probe and note texts"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 to 7: VT rows pass. These six small pure helpers are one slice of about 60 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T08: tape, probe and note helpers
Changed:
- apps/web/src/ticket/view.ts: keyText, tapeLine, probeText, replayCommands, otherCapsulesNote, capturedAtText (rules 2 to 7)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> VT rows pass
Please run:
  git add apps/web/src/ticket/view.ts
  git status
  git commit -m "feat(web): B-T08 tape, probe and note helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 8 (the Failure-section notes and sections 6 to 8) and its rule 10 keys. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T08: database tape, shadow probes and replay commands
Changed:
- apps/web/src/ticket/TicketPage.tsx: the Failure-section notes and sections 6 to 8 (rule 8)
- apps/web/src/copy.ts: the rule 10 keys of rule 8
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T08 database tape, probes and replay commands"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 9, the copy button, and its rule 10 keys. **Cut first if late:** if checkpoint 4 is not committed by 21:55, skip this checkpoint (the commands stay on the page, selectable by hand), write `cut checkpoint 5` to the AI and go to the PR step. **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of B-T08: copy button
Changed:
- apps/web/src/ticket/TicketPage.tsx: the Copy commands button (rule 9)
- apps/web/src/copy.ts: the rule 10 keys of rule 9
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T08 copy replay commands"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: do the live check below (or note why not), then open the PR "B-T08 ticket page real data" by 22:10 (`gh pr create --base main --web`), only after B-T07 has merged (see Before you start), with the mock check and what the live check showed (no account id, no ApiUrl; say so if checkpoint 5 was cut); it should merge by 22:30.

**Done when:**
- `npm run check` exits 0; VW1 to VW14 and VT1 to VT14 pass.
- Mock check (you run these, never the AI: a freshly restarted `npm run mock` in one terminal; in a second terminal `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`; for check 3 also `npm run local -w @darwaza/api` in a third terminal (the mock forwards `/api/app/signin` to it); an InPrivate window; DevTools Network with Preserve log):
  1. Open `http://localhost:5173/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736`: the Steps list is exactly the 7 EF5 lines (`Opened /` … `App flagged NO_SUCH_ID`); the fingerprint line is `request.body.email: email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+`; 4 stand-in rows; `Where it failed: signIn, apps/darwaza-api/src/auth/signin.ts:14 · commit 3f9c2e1`; then `Captured 2026-12-17 14:30:00 UTC`, tape line VT3, probe line VT10 and the two commands.
  2. `#/ticket/XYZ` → `That id is not valid`, and no request in Network; `#/ticket/ffffffffffffffffffffffffffffffff` → `No such ticket. It may have been deleted.`
  3. Open `http://localhost:5173/`, click **Sign in**, type `Test.User@Example.com`, click **Sign in**, then **Send to developers** and **Open the developer's ticket**: the ticket shows your 7 steps.
  4. Only if checkpoint 5 was done: **Copy commands** → `Copied.`; pasting into Notepad gives the two lines.
- Live, on `btm-yuvraj` (you, never the AI): read its `ApiUrl` yourself (describe-stacks, "Running things on your machine"); stop the mock check's dev server with Ctrl+C, then in that second terminal run `$env:BTM_API_URL = "<ApiUrl>"` and `npm run dev` (it must print `http://localhost:5173/`), open `http://localhost:5173/#/ticket/<ref from Y-T08>`. You see the episode's steps, a tape line `0. GetItem AppTable pk=ACCT#<stand-in>, sk=ACCOUNT → not found`, a probe line `lowercase: … → found`, and the signature `NO_SUCH_ID @ unknown` with `Where it failed: unknown` (the real site arrives with A-T10 on Friday; that is expected tonight). No page error in the console.

**Do NOT:** show `outcome.item` or `probe.item` attributes beyond the key (keep lines short; stand-ins are already in their own table); reorder `dbTape`; change the v0 sections of rule 1 when rule 8 adds its sections; record clicks inside the ticket page; use `dangerouslySetInnerHTML`; add a clipboard library.

**If stuck (after 2 failed attempts):** the live page shows a blank section: compare the real ticket with the sample. You run this, never the AI: `curl.exe -s "<ApiUrl>/api/btm/tickets/<ref>" -o "$env:TEMP\t.json"`, then open `$env:TEMP\t.json` and `fixtures/tickets/hero.sample.json` side by side; a field the sample does not have is the cause; post it to Yuvraj with the field name only. The v0 page stays on `Loading ticket…` with the mock: check Network for the `tickets/<id>` request and the mock terminal's line (CONTRACTS 9.2). Live check not possible by 22:05: open the PR with the mock check only and say so; the live check moves to B-C03.

**Prompt for your AI (paste as is):**

```text
Task B-T08 from docs/PLAN-B-frontend.md (card "B-T08: ticket page with the real capture: tape, probes, replay commands").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.1, 3.3, 3.5, 3.7.2 (rule 7), 3.9, 3.12 (ERROR_MESSAGES), 4.1 (ids.ts and describe.ts), 4.7 (the api.ts helper names and ApiResult), 5.1, 5.3.8, 8.1 and 8.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/view.ts and apps/web/test/view.test.ts (sha7, whereItFailed, requestLine, fingerprintLines, standInRows and the VW rows), apps/web/src/api.ts (getTicket and messageOf), apps/web/src/App.tsx, and apps/web/src/copy.ts (goToStart and noFingerprints already exist), and on isTraceId, stepText and ERROR_MESSAGES from @btm/shared.
Touch only the files in the card's "Files" list. Copy every UI string, attribute and element order exactly from the card.
Checkpoint 1 is the ticket page v0 (rule 1): a feat commit with no new test rows, as the card says.
Then write the VT tests and the six view.ts stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
If I write "cut checkpoint 5", skip it and go straight to the end.
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals.
At the end list the mock and live checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C03: T2 handoff call, gate part (3) (Thu 22:30–23:00 · ~30 min · no PR)

- [ ] Before the call: B-T06a, B-T06b and B-T07 merged; B-T08 merged or its PR open.
- [ ] **Gate T2 (3), live on `btm-yuvraj`** (share your screen; you run every command in this card, no AI): first stop any dev server still running from B-T08's live check (Ctrl+C in its terminal; Vite's `strictPort` makes a second one fail instead of moving to 5174), then in that terminal `$env:BTM_API_URL = "<btm-yuvraj ApiUrl>"`, then `npm run dev` (it keeps running until you close it), a new InPrivate window at `http://localhost:5173/`.
  1. Sign up as `test.user@example.com`, name `Test User` (409 `This email is already registered` is fine: it exists from earlier runs).
  2. Close that window and open a new InPrivate window at `http://localhost:5173/` (or, in the same window, go to `http://localhost:5173/` and press F5), so the SDK's step ring is empty and the start screen shows; then click **Sign in**.
  3. Sign in as `Test.User@Example.com` → `No account with this email` and the consent preview opens with 7 steps.
  4. **Send to developers** → Network shows `episodes` 201.
  5. `curl.exe -s "<ApiUrl>/api/btm/tickets/<ref>"` (the ref is in the dialog's ticket link) → the body contains `"episode":{"v":1` and `"kind":"flag"`.
  6. Also show the Y-T08 ref's ticket page (its episode came from the 19:45 curl).
- [ ] Post in the team chat: `T2 (3): pass` or `T2 (3): fail: <one line>`. **If fail:** the fallback is fixed now, not debated: Friday 09:15–10:30 goes to `b/B-T07-fix-send` before B-T09a, and Sachin hears it at the 09:00 standup. If the fix runs past 09:45, tell Sachin at once (Yuvraj is offline on Friday): B-T09a and B-T09b may merge by about 12:45 instead of 12:30; F1 itself stays at 13:00.
- [ ] Confirm Friday's review pairing: Sachin reviews your PRs, you review his (REPO-SETUP 6.5). Only Yuvraj merges (ruleset `main` lets only him update `main`); on Friday he merges in the evening or on a break. Note Sachin's Friday hours.
- [ ] Close the dev server; `Remove-Item Env:BTM_API_URL` (so a new terminal does not point at `btm-yuvraj`). Sleep by 00:00: Friday starts 09:00.

**Done when:** the T2 (3) line is in the chat with pass or fail and, for a fail, the fallback.

### B-C04: Friday standup (Fri 09:00–09:15 · ~15 min · no PR)

- [ ] `git switch main`, `git pull`, `npm ci`, `npm run check` → exit 0. If `main` is red, say which check in the chat before anything else.
- [ ] Read `docs/HANDOFF-FRI.md` (Yuvraj, Y-T09): the status table, the "who to call" lines and anything marked for Samarth. Yuvraj is at his day job and offline most of the day: no reviews, no deploys from him. He merges Friday's PRs in the evening or on a break, so a merge time in today's cards is only a guide. Until your PR merges, start your next card stacked on your own unmerged branch (AGENTS R23 stacking rules); when it merges, run `git fetch origin`, `git merge --no-edit origin/main`, `npm ci` and `git push` on the stacked branch.
- [ ] Post in the team chat, three lines: `Done: <merged task IDs>`; `Today: B-T09a, B-T09b (F1 12:30), B-T10, B-T11a, B-T11b, B-T13, B-T14, B-T12, B-T15, web build + F2`; `Blocked: <none or what>`.
- [ ] Ask Sachin when the analyze route will be on `btm-a` (A-T09b, Fri 10:30–11:30), and agree a time to test "Find causes" together before 13:00.

**Done when:** the three lines are posted and `main` is green on your machine.

### B-C05: Friday reviews of Sachin's PRs (Fri, all day · ~10 min each · no PR)

REPO-SETUP 6.5: on Friday you approve Sachin's PRs and he approves yours. An approval does not merge: only Yuvraj can merge to `main` (ruleset `main`), and he merges Friday's PRs in the evening or on a break. Expected from him: A-T09a (~10:30), A-T09b (~11:30), A-T10 (~13:00), A-T11a (~15:30), A-T11b (~17:00), A-T12 (~18:00), and A-T13b (~22:30, only if docs need fixes).

**Friday review rule (REPO-SETUP 6.6/6.9 and REVIEW-CHECKLIST 2):** you review by reading the diff on GitHub and by relying on CI. You never check out, install or run Sachin's branch anywhere: no `gh pr checkout`, no `git switch` to his branch, no `npm ci` or `npm run` of his code. CI's green `check` is the test run. Sachin reviews your PRs the same way.

- [ ] When a review request arrives, finish your current checkpoint first. Your own branch stays checked out. Open the PR on GitHub, or run `gh pr view <N>` and `gh pr diff <N>` in PowerShell (you run `gh`, never your AI, AGENTS R28).
- [ ] Walk REVIEW-CHECKLIST §9 checks 1 to 7 exactly; read the whole diff on the **Files changed** tab. For check 6 (UI work), use the screenshot or the Done-when output pasted in the PR; do not run the branch. CI `check` and `guard` must be green. Your own AI may help you read diff text you paste into the chat; the decision is yours, and only you click Approve (`gh pr review <N> --approve --body "<one line>"`). Never click "Update branch", "Commit suggestion" or "Resolve conflicts" (REPO-SETUP 6.6).
- [ ] For a gate PR (F1, F2) with only small issues: approve with `Yuvraj please re-check: <item>` (§9 check 8).
- [ ] Never approve a PR that touches a protected path or holds a secret (§9 check 9). Phone Yuvraj and Sachin about a secret (REPO-SETUP 8.3).
- [ ] Never approve a PR whose Files changed tab shows `darwaza` (the submodule pointer; GitHub shows "Subproject commit <old sha>" → "Subproject commit <new sha>"), any path under `darwaza/`, or any file under a BTM-root `apps/darwaza-api/` or `apps/darwaza-web/`. `darwaza/` is read-only for everyone and pinned at commit `619c1d8`; BTM's Darwaza wiring lives only in `apps/darwaza-btm`. Request changes with the one line "darwaza/ is read-only". The same rule holds for your own PRs.
- [ ] Your own PRs: request Sachin by hand (`gh pr edit <N> --add-reviewer Sachin78278`, no `@`). After his approval and a green `check` and `guard`, the PR waits for Yuvraj, who merges it in the evening or on a break. Never merge it yourself: the Merge button is blocked for you by design. Do not wait: start your next card stacked on this branch (AGENTS R23). A PR that touches a protected path waits for Saturday.
- [ ] **A required check (`check` or `guard`) is broken (REPO-SETUP 2):** do not look for a way around it, and never ask for a second owner or a bypass. A Merge button you cannot use is not broken: only Yuvraj can merge. For a broken check, tell Sachin; Sachin phones Yuvraj, who fixes it at a break from a browser (laptop, or a phone browser in desktop mode; never the GitHub mobile app, which may not show ruleset screens, UNVERIFIED; REPO-SETUP 8.1 step 5). Until then you both keep committing and pushing on your branches, and merges wait.

**Done when:** no PR of Sachin's waits on you for more than 30 minutes during your working hours.

### B-T09a: "Find causes" button and the causes table (Fri 09:15–10:30 · ~75 min · PR title "B-T09a causes table")

**Why:** plan §2.1 step 5 and the hero table of plan §5. The table is the proof that capitals, not the person, cause the failure. Gate F1 (13:00) needs it on the page.

**Before you start:** B-T08 merged (it was due Thu 22:30). `fixtures/reports/hero.sample.json` already holds A-T08's identity rows (CONTRACTS 8.3). The analyze route (A-T09b) is not needed: the mock answers it (1.5 s on the first call). Branch: `git fetch origin`, then `git switch -c b/B-T09a-causes-table origin/main` (AGENTS R23), then `npm ci`. If B-T08's PR is still open at 09:15: **Stack on `b/B-T08-ticket-real`** instead (`git switch -c b/B-T09a-causes-table b/B-T08-ticket-real`, then `npm ci`) and ask Sachin in the team chat to review B-T08 first. When B-T08 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T08 merged`. Open this PR only after B-T08 has merged, by 10:10; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 10:30 (B-T09b stacks on it; F1 needs both merged by 12:30).

**Files (touch only these):**
- `apps/web/src/ticket/causes.ts` (new, CONTRACTS 1.2: pure helpers), `apps/web/test/causes.test.ts` (new)
- `apps/web/src/ticket/CausesTable.tsx` (new), `apps/web/src/ticket/TicketPage.tsx`
- `apps/web/src/api.ts` (add `analyzeTicket`), `apps/web/src/copy.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.1 `TraceId`; 3.7 `CauseRow`, `CauseReport`; 3.7.1 (labels and the grouped identity row); 3.12 `VERDICT_TEXT`; 4.7 (`ApiResult`, the `analyzeTicket` helper name); 5.1 `ticket-analyze`; 5.3.10; 8.3. From the repo: `TicketPage.tsx` (B-T08); `messageOf` and `apiRequest` in `api.ts` (B-T05: `apiRequest<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>>`; it sends no `x-darwaza-user` header).
- Produces: `api.ts`: `export function analyzeTicket(id: TraceId): Promise<ApiResult<CauseReport>>;` (POST, no body), exactly `return apiRequest<CauseReport>('POST', '/api/btm/tickets/' + id + '/analyze');`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), `ticket/causes.ts`:

  ```ts
  export interface CauseDisplayRow { key: string; label: string; failed: string; note: string; strong: boolean }
  export const IDENTITY_SHORT_LABELS: Readonly<Record<string, string>>;
  export function failedText(row: CauseRow): string;
  export function causeRowsForDisplay(rows: readonly CauseRow[]): CauseDisplayRow[];
  export function failedHeader(namesPerFlip: number): string;
  ```

**Behaviour:**
1. `IDENTITY_SHORT_LABELS` holds exactly `{ 'shorter-local': 'shorter local part', 'other-domain': 'other domain', 'plus-tag': '+tag', 'digits': 'digits' }` (3.7.1).
2. `failedText(row)`: when `outcome` is `'n/a'`, the text `n/a`. Else `` `${failed}/${runs}` ``, then `` ` · ${differentFailure} failed differently` `` when `differentFailure > 0`, then `` ` · ${inconclusive} inconclusive` `` when `inconclusive > 0`.
3. `causeRowsForDisplay(rows)`, never retyping a number:
   - A plain display row: its `key` is the row's `flip`, a colon, its `casing` (empty when null), a colon and its `param` (empty when null); its `label` is `row.label`; `failed` is `failedText(row)`; `note` is `row.note`; `strong` is true exactly when the note is `fixes it`.
   - **Grouped identity row** (3.7.1): when there is at least one row with `group` `'identity'` and every such row has the note `no effect`, all identity rows become one row with `key` `identity-group`, `failed` `COPY.groupedFailed` (`same as the casing they had`; this checkpoint adds that key to `copy.ts`), `note` `no effect` and `strong` false. Its `label` is the short labels of the identity flips present, in first-appearance order, joined with ` / `, first letter uppercased, then ` (both linked copies, each casing)`. It takes the place of the first identity row. Otherwise every identity row is a plain row.
   - **Order** (plan §5 table): first every row whose outcome is not `'n/a'`, in `rows` order (with the grouped row in its place); then the `'n/a'` rows, in `rows` order.
4. `failedHeader(n)`: `Failed (<n> stand-in names each)`; for 1, `Failed (1 stand-in name each)`.
5. **CausesTable** (`ticket/CausesTable.tsx`; props: `rows`, a `readonly CauseRow[]`, and `namesPerFlip`, a number): a `table` with `data-testid` `causes-table` (internal-choice marker); header cells `What we changed`, `failedHeader(namesPerFlip)` and `Note`; one table row per display row, keyed by its `key`: the label, the failed text and the note, the note in a `strong` element when `strong` is true.
6. **TicketPage**, a new section after Stand-ins and before Database tape: a level-2 heading `Possible causes`.
   - When `analysis` (the ticket's, or the one a click returned) is null: a paragraph `Not analysed yet.` and a button with `data-testid` `ticket-analyze` and `aria-label` `Find causes` (no `data-btm-label`), text `Find causes`.
   - A click calls `analyzeTicket(id)`; while waiting, the button is disabled and a paragraph with `role` `status` shows `Re-running the request with stand-ins… this can take a few seconds.` Never retry by itself (5.3.10).
   - Ok → keep the report in state; the button goes; show a paragraph holding `report.verdictText` in a `strong` element and, when the report has at least one row, the CausesTable. Not ok → a paragraph with `role` `alert` holding `messageOf(error)` (429 gives `Demo quota reached, try tomorrow`), and the button is enabled again.
7. New `COPY` keys for rules 5 and 6: `causesHeading`, `notAnalysed`, `findCauses`, `analysing`, `colChange`, `colNote`. (`groupedFailed` comes with rule 3.)

**Tests:** `apps/web/test/causes.test.ts` (first line `/// <reference types="node" />`); it imports from `../src/ticket/causes.ts`. `R` is the 8.3 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/reports/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `CauseReport` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. A row that changes the report builds its own copy; never change `R`. `labels` is a local function in this test file (not in `test/fixtures/`) that takes display rows and returns their `label`s, in order. Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only), and a helper the card names may live in the test file.

| Test | Input | Exact expected output |
|---|---|---|
| CV1 | `labels(causeRowsForDisplay(R.rows))` | `['As reported (3 capitals)', 'All lowercase', 'ALL UPPERCASE', 'Capital on first letter only', 'Capital in domain only', 'Lowercase + trailing space', 'Lowercase + leading space', 'Shorter local part / other domain / +tag / digits (both linked copies, each casing)', 'Decomposed accents (NFD)']` |
| CV2 | `causeRowsForDisplay(R.rows).map((r) => [r.failed, r.note, r.strong])` | `[['8/8', '', false], ['0/8', 'fixes it', true], ['8/8', '', false], ['8/8', '', false], ['8/8', '', false], ['8/8', 'also breaks it', false], ['8/8', 'also breaks it', false], ['same as the casing they had', 'no effect', false], ['n/a', 'no accents in this value', false]]` |
| CV3 | a copy of `R.rows` whose row at index 9 (`rows[9]`) has the note `''` | 16 rows; `[7].label` `'Shorter local part, recorded casing'`; `[14].label` `'Digits, lowercase'`; `[15].label` `'Decomposed accents (NFD)'` |
| CV4 | `R.rows.filter((r) => r.group !== 'identity')` (Thursday report) | 8 rows; `labels` = CV1 without its 8th entry |
| CV5 | `failedText({ ...R.rows[0]!, failed: 6, differentFailure: 2 })` | `'6/8 · 2 failed differently'` |
| CV6 | `failedText({ ...R.rows[1]!, passed: 0, inconclusive: 8 })`; `failedText({ ...R.rows[0]!, failed: 4, differentFailure: 2, inconclusive: 2 })` | `'0/8 · 8 inconclusive'`; `'4/8 · 2 failed differently · 2 inconclusive'` |
| CV7 | `failedHeader(8)`; `failedHeader(1)` | `'Failed (8 stand-in names each)'`; `'Failed (1 stand-in name each)'` |
| CV8 | `R.rows` without the `plus-tag` and `digits` rows | 9 rows (7 shape rows, the grouped row, the NFD row); `[7].label` `'Shorter local part / other domain (both linked copies, each casing)'` |

**Steps:**
- [ ] Tests and stubs (the stubs keep the parameter names and import only the types their signatures use; `IDENTITY_SHORT_LABELS` is an empty object until rule 1). `npm run typecheck` and `npm run lint` pass; the CV rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T09a: cause display tests and stubs
Changed:
- apps/web/test/causes.test.ts: CV1–CV8
- apps/web/src/ticket/causes.ts: stubs with the card's signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> CV1 to CV8 fail with not implemented only
Please run:
  git add apps/web/src/ticket/causes.ts apps/web/test/causes.test.ts
  git status
  git commit -m "test(web): B-T09a pin cause rows for display"
  git push -u origin b/B-T09a-causes-table
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 4, with the `groupedFailed` key that rule 3 uses: CV1 to CV8 pass. These four small pure rules are one slice of about 50 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T09a: cause display rows
Changed:
- apps/web/src/ticket/causes.ts: IDENTITY_SHORT_LABELS, failedText, causeRowsForDisplay, failedHeader (rules 1 to 4)
- apps/web/src/copy.ts: groupedFailed (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> CV1–CV8 pass
Please run:
  git add apps/web/src/ticket/causes.ts apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T09a cause display rows"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 to 7 (needs B-T08's `TicketPage.tsx` on this branch; see Before you start). These three rules are one slice of about 70 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T09a: find causes button and table
Changed:
- apps/web/src/api.ts: analyzeTicket
- apps/web/src/ticket/CausesTable.tsx: rule 5
- apps/web/src/ticket/TicketPage.tsx: the Possible causes section (rule 6)
- apps/web/src/copy.ts: the rule 7 keys
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/api.ts apps/web/src/ticket/CausesTable.tsx apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T09a find causes button and table"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T09a causes table" by 10:10 (`gh pr create --base main --web`), only after B-T08 has merged if you stacked, with the mock check; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 10:30 (B-T09b stacks on it).

**Done when:** `npm run check` exits 0; CV1 to CV8 pass; mock check (you run these, never the AI: a freshly restarted `npm run mock` in one terminal; in a second terminal `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`): `http://localhost:5173/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736` → **Find causes** → the waiting text for about 1.5 s → `Reproduced with stand-ins.` and the 9-row table of CV1 and CV2, `fixes it` in bold; reload → the table shows at once (the mock now serves `analysis`).

**Do NOT:** compute, round or re-add any count; hide a row the report contains (except inside the grouped row); retry the analyze call; write the hero labels as constants (they come from the report).

**If stuck (after 2 failed attempts):** CV3 order is wrong: the n/a rows move to the end **after** grouping is decided; group first, then order. The table shows nothing after the click: check that the mock answers `POST /api/btm/tickets/<id>/analyze` (CONTRACTS 9.2) and that `analyzeTicket` uses `POST`. Checkpoint 3 not committed by 10:10: open the PR with what is committed, tell Sachin, and finish checkpoint 3 on this branch before 10:30; B-T09b stacks on this branch either way.

**Prompt for your AI (paste as is):**

```text
Task B-T09a from docs/PLAN-B-frontend.md (card "B-T09a: "Find causes" button and the causes table").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.1, 3.7, 3.7.1, 3.12 (VERDICT_TEXT), 4.7 (ApiResult and the api.ts helper names), 5.1 (ticket-analyze), 5.3.10 and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/TicketPage.tsx (its Stand-ins and Database tape sections), apps/web/src/api.ts (messageOf and apiRequest) and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. Copy every UI string, attribute and element order exactly from the card. Never compute a number the report already holds.
First write the CV1 to CV8 tests and the causes.ts stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Checkpoint 3 needs src/ticket/TicketPage.tsx from B-T08. If it is missing, stop after checkpoint 2, write 'waiting for B-T08 merged' and wait for my message.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list the mock check for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T09b: verdict, control, headline, link diff, probe and limits (Fri 10:30–11:30 · ~60 min · PR title "B-T09b causes summary")

**Why:** the table alone does not say what to fix. The headline sentences, the link diff and the probe line are the engine's own words (3.7.2); the page shows them without retyping, plus what was not tested, so nobody reads more into the result than the replays show.

**Before you start:** **Stack on `b/B-T09a-causes-table`** while B-T09a's PR is open (it is due merged at 10:30; this card adds to its `causes.ts`, `causes.test.ts` and Possible causes section): `git fetch origin`, then `git switch -c b/B-T09b-causes-summary b/B-T09a-causes-table` (AGENTS R23); if B-T09a is already merged, `git switch -c b/B-T09b-causes-summary origin/main` instead. Then `npm ci`. When B-T09a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T09a merged`. If B-T09a is not merged at 10:45, ask Sachin in the team chat to review it at once. Open this PR only after B-T09a has merged, by 11:30; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 12:30 (F1 is at 13:00).

**Files (touch only these):**
- `apps/web/src/ticket/causes.ts` (add helpers), `apps/web/test/causes.test.ts` (add rows)
- `apps/web/src/ticket/TicketPage.tsx`, `apps/web/src/copy.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.7 `CauseReport` (`control`, `sha`, `headline`, `linkDiff`, `probeLine`, `notTested`, `totalReplays`); 3.7.2 (the sentences are shown as the report holds them); 8.3. From the repo: `sha7` in `ticket/view.ts`; the CausesTable component in `ticket/CausesTable.tsx`; the Possible causes section of `TicketPage.tsx`.
- Produces: internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), `ticket/causes.ts`:

  ```ts
  export function controlLine(report: CauseReport): string;
  export function shaNote(report: CauseReport): string | null;
  export function replaysLine(report: CauseReport): string;
  export function labelled(prefix: string, text: string | null): string | null;
  ```

**Behaviour:**
1. `controlLine(r)`: `` `Control: ${r.control.sameFailure}/${r.control.runs} same failure, ${r.control.signature}` ``.
2. `shaNote(r)`: `null` when `r.sha.same`; else `` `Captured at commit ${sha7(r.sha.capsule)}; analysed at commit ${sha7(r.sha.analyzer)}.` ``
3. `replaysLine(r)`: when `totalReplays` equals `control.runs`, `` `Replays run: ${totalReplays} (control only).` ``; else `` `Replays run: ${totalReplays} (${control.runs} control + ${totalReplays - control.runs} with one change each).` `` (the one subtraction on the page; it is a difference of two report numbers, both shown).
4. `labelled(prefix, text)`: `null` when `text` is null, else the prefix, `: ` and the text.
5. **TicketPage**, the Possible causes block when a report is present (it replaces the verdict paragraph and table the section shows today), in this order:
   1. a paragraph: `verdictText` in a `strong` element, then a space, `controlLine`, `, commit ` and `sha7(report.sha.capsule)` (B-T12 turns the commit into a link). Then a paragraph with `shaNote` when it is not null.
   2. The CausesTable when the report has at least one row.
   3. a list with `data-testid` `causes-headline` (internal-choice marker) and one item per `headline` sentence, when the headline is not empty.
   4. `labelled('Link diff', linkDiff)` and `labelled('Shadow probe', probeLine)`, each in a paragraph when not null.
   5. When `notTested` is not empty: a paragraph `Not tested:`, then a list with one item per line.
   6. a paragraph with `replaysLine`.
   The For-the-product-team block (B-T16) and the honest card (B-T17) come later.
6. New `COPY` keys: `commitPrefix` (`, commit `), `linkDiff` (`Link diff`), `shadowProbe` (`Shadow probe`), `notTested` (`Not tested:`).

**Tests:** add to `apps/web/test/causes.test.ts` (it already starts with `/// <reference types="node" />` and imports from `../src/ticket/causes.ts`). `R` is the 8.3 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/reports/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `CauseReport` (CONTRACTS 2.4); never at module top level. A row that changes the report builds its own copy; never change `R`.

| Test | Input | Exact expected output |
|---|---|---|
| CV9 | `controlLine(R)` | `'Control: 3/3 same failure, NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14'` |
| CV10 | `controlLine({ ...R, control: { runs: 3, sameFailure: 1, signature: 'HTTP_500 @ unknown' } })` | `'Control: 1/3 same failure, HTTP_500 @ unknown'` |
| CV11 | `replaysLine(R)`; `replaysLine({ ...R, totalReplays: 3 })` | `'Replays run: 123 (3 control + 120 with one change each).'`; `'Replays run: 3 (control only).'` |
| CV12 | `shaNote(R)`; `shaNote({ ...R, sha: { capsule: '3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b', analyzer: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', same: false } })` | `null`; `'Captured at commit 3f9c2e1; analysed at commit aaaaaaa.'` |
| CV13 | `labelled('Link diff', R.linkDiff)`; `labelled('Link diff', null)` | `'Link diff: sign-up stored the email in lowercase; sign-in looked it up with 3 capitals.'`; `null` |
| CV14 | `labelled('Shadow probe', R.probeLine)` | `'Shadow probe: At crash time we checked 2 spellings: as typed (not found), lowercase (found).'` |

**Steps:**
- [ ] Rows CV9 to CV14 and stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; CV9 to CV14 fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T09b: control, replays and labelled-line tests and stubs
Changed:
- apps/web/test/causes.test.ts: CV9–CV14 added
- apps/web/src/ticket/causes.ts: stubs for controlLine, shaNote, replaysLine, labelled
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> CV9 to CV14 fail with not implemented only; CV1–CV8 still pass
Please run:
  git add apps/web/src/ticket/causes.ts apps/web/test/causes.test.ts
  git status
  git commit -m "test(web): B-T09b pin control, replays and labelled lines"
  git push -u origin b/B-T09b-causes-summary
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 4: CV9 to CV14 pass. These four one-line helpers are one slice of about 25 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T09b: summary helpers
Changed:
- apps/web/src/ticket/causes.ts: controlLine, shaNote, replaysLine, labelled (rules 1 to 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> CV1–CV14 pass
Please run:
  git add apps/web/src/ticket/causes.ts
  git status
  git commit -m "feat(web): B-T09b summary helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 and 6. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T09b: verdict, headline and limits on the ticket
Changed:
- apps/web/src/ticket/TicketPage.tsx: the Possible causes block (rule 5)
- apps/web/src/copy.ts: the rule 6 keys
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T09b verdict, headline and limits on the ticket"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T09b causes summary" by 11:30 (`gh pr create --base main --web`), only after B-T09a has merged (see Before you start), with the mock check; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 12:30 (F1). If B-T09a is not merged by 11:30, push your branch, keep working on your next card (B-T10 stacks on this branch), and open this PR as soon as B-T09a merges (AGENTS R23).

**Done when:**
- `npm run check` exits 0; CV9 to CV14 pass.
- Mock check (you run these, never the AI: a freshly restarted `npm run mock` in one terminal; in a second terminal `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`): on `http://localhost:5173/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736`, after **Find causes**, the page shows, in order: `Reproduced with stand-ins. Control: 3/3 same failure, NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14, commit 3f9c2e1`; the 9-row table; the 4 headline sentences of 8.3 word for word; the link diff and shadow probe lines; `Not tested:` with the 2 lines; `Replays run: 123 (3 control + 120 with one change each).`
- **F1 with Sachin (by 13:00; you, never the AI):** once A-T09b is on `btm-a`, stop the mock check's dev server with Ctrl+C, then in that second terminal run `$env:BTM_API_URL = "<btm-a ApiUrl>"` and `npm run dev` (it must print `http://localhost:5173/`), capture a fresh hero ticket (sign in with capitals), Send, open the ticket, **Find causes** → a table appears (Thursday-style 8 rows if identity flips are off there). Post `F1: pass` or `F1: fail` with the fallback (keep building against the mock; Sachin works only on AnalyzeFn).

**Do NOT:** join or reword the headline sentences; show `sentence` and `headline` both; write "proven", "the buggy line" or "fails whenever" anywhere (3.7.2 wording rules).

**If stuck (after 2 failed attempts):** text differs from the report by a character: copy from the JSON, not from the plan (the plan's examples are older). The live analyze call returns 500 after 8 s: that is AnalyzeFn's timeout; tell Sachin with the time and the ref only. Checkpoint 3 not committed by 11:30: open the PR with what is committed and say so; finish checkpoint 3 on this branch so the PR can merge by 12:30.

**Prompt for your AI (paste as is):**

```text
Task B-T09b from docs/PLAN-B-frontend.md (card "B-T09b: verdict, control, headline, link diff, probe and limits").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.7, 3.7.2 and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/causes.ts and apps/web/test/causes.test.ts (the CV1 to CV8 rows), apps/web/src/ticket/CausesTable.tsx, the Possible causes section of apps/web/src/ticket/TicketPage.tsx, sha7 in apps/web/src/ticket/view.ts, and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. Show report text as it is; never rebuild a sentence. Copy every UI string, attribute and element order exactly from the card.
First add the CV9 to CV14 tests and the four stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list the mock and F1 checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T10: Delete in the consent preview, "Delete now" on the ticket (Fri 11:30–13:00 · ~90 min · PR title "B-T10 delete flows")

**Why:** plan §2.1 steps 3 and 7: the user can remove the saved copy at once, and the developer view can delete the whole ticket. A pinned playground sample must survive (AP13).

**Before you start:** **Stack on `b/B-T09b-causes-summary`** while B-T09b's PR is open (it is due merged at 12:30; both cards edit `TicketPage.tsx` and `copy.ts`): `git fetch origin`, then `git switch -c b/B-T10-delete b/B-T09b-causes-summary` (AGENTS R23); if B-T09b is already merged, `git switch -c b/B-T10-delete origin/main` instead. Then `npm ci`. When B-T09b merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T09b merged`. If B-T09b is not merged at 12:30, ask Sachin in the team chat to review it at once. Open this PR only after B-T09b has merged, by 12:40; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 13:00.

**Files (touch only these):**
- `apps/web/src/ticket/delete.ts` (new, CONTRACTS 1.2: pure helpers), `apps/web/test/delete.test.ts` (new)
- `apps/web/src/consent/ConsentPreview.tsx`, `apps/web/src/ticket/TicketPage.tsx`
- `apps/web/src/api.ts` (add `deleteTicket`), `apps/web/src/copy.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.1 `TraceId`; 3.9 `Deleted`; 4.7 B11 (`discard`), `ApiResult` and the `api.ts` helper names; 5.1 `consent-delete` and `ticket-delete`; 5.3.9. From the repo: `ConsentPreview.tsx`; `TicketPage.tsx` (its header section and its not-found view); `btm` from `src/btm.ts`; `messageOf` and `apiRequest` in `api.ts` (B-T05: `apiRequest<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>>`; it sends no `x-darwaza-user` header).
- Produces: `api.ts`: `export function deleteTicket(id: TraceId): Promise<ApiResult<Deleted>>;`, exactly `return apiRequest<Deleted>('DELETE', '/api/btm/tickets/' + id);`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), `ticket/delete.ts`:

  ```ts
  export type AfterDelete = 'gone' | 'pinned' | 'refreshed' | 'error';
  export function afterDelete(deleted: number, refetchStatus: number): AfterDelete;
  export function consentDeleteText(result: Deleted | null): string;
  ```

**Behaviour:**
1. `afterDelete(deleted, status)`: status 404 → `'gone'`; status 200 and `deleted === 0` → `'pinned'`; status 200 → `'refreshed'`; anything else → `'error'`.
2. `consentDeleteText(result)`: `null` → `Could not delete. Try again.`; `deleted > 0` → `Deleted.`; `deleted === 0` → `Nothing was deleted. It is pinned for the playground or already gone.`
3. **ConsentPreview:** next to Send, a button with `data-testid` `consent-delete` and `aria-label` `Delete` (no `data-btm-label`), text `Delete` (text `Deleting…`, and both buttons disabled, while waiting). A click calls `btm.discard(capture.ref)` (B11), then shows `consentDeleteText(result)` in a paragraph with `role` `status` (role `alert` for the error text). After `Deleted.` or the `Nothing was deleted` text, Send and Delete go away; Close stays. After an error, both come back. After a successful Send, Delete stays (the user may still remove everything).
4. **TicketPage:** in the header section, a button with `data-testid` `ticket-delete` and `aria-label` `Delete now` (no `data-btm-label`), text `Delete now` (`Deleting…` while waiting). A click calls `deleteTicket(id)`. Not ok → a paragraph with `role` `alert` holding `messageOf(error)`. Ok → fetch the ticket again, and pass the response's `deleted` and the status of that fetch to `afterDelete`:
   - `'gone'` → the page shows its not-found view (`No such ticket. It may have been deleted.` and `Go to the start`);
   - `'pinned'` → a paragraph with `role` `status`: `This ticket is pinned for the playground and cannot be deleted.`, and the ticket stays;
   - `'refreshed'` → the refreshed ticket (a newer capture of the same trace);
   - `'error'` → `messageOf` of the fetch error and `Try again`.
5. **The send rate limit is visible:** a second Send from the same tab within 60 s shows `You can send one report per minute. Try again shortly.` (`TOO_SOON` from B10 through `messageOf`). Nothing new to build: check it by hand.
6. New `COPY` keys: for rule 2, `deleted`, `deleteFailed`, `nothingDeleted` (added with rule 2, because `consentDeleteText` reads them); for rule 3, `deleteButton`, `deleting`; for rule 4, `deleteNow`, `pinnedNoDelete`.

**Tests:** `apps/web/test/delete.test.ts` (first line `/// <reference types="node" />`); it imports from `../src/ticket/delete.ts`. The rows need no fixture.

| Test | Input | Exact expected output |
|---|---|---|
| DL1 | `afterDelete(3, 404)` | `'gone'` |
| DL2 | `afterDelete(0, 200)` | `'pinned'` |
| DL3 | `afterDelete(2, 200)` | `'refreshed'` |
| DL4 | `afterDelete(0, 404)` | `'gone'` |
| DL5 | `afterDelete(3, 500)` | `'error'` |
| DL6 | `consentDeleteText({ deleted: 3 })` | `'Deleted.'` |
| DL7 | `consentDeleteText({ deleted: 0 })` | `'Nothing was deleted. It is pinned for the playground or already gone.'` |
| DL8 | `consentDeleteText(null)` | `'Could not delete. Try again.'` |

**Steps:**
- [ ] Tests and stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; DL1 to DL8 fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T10: delete outcome tests and stubs
Changed:
- apps/web/test/delete.test.ts: DL1–DL8
- apps/web/src/ticket/delete.ts: afterDelete and consentDeleteText stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> DL1 to DL8 fail with not implemented only
Please run:
  git add apps/web/src/ticket/delete.ts apps/web/test/delete.test.ts
  git status
  git commit -m "test(web): B-T10 pin delete outcomes"
  git push -u origin b/B-T10-delete
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2, with the three rule 2 keys of rule 6: DL1 to DL8 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T10: delete outcome helpers
Changed:
- apps/web/src/ticket/delete.ts: afterDelete, consentDeleteText (rules 1 and 2)
- apps/web/src/copy.ts: deleted, deleteFailed, nothingDeleted (rule 6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> DL1–DL8 pass
Please run:
  git add apps/web/src/ticket/delete.ts apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T10 delete outcome helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3, with its rule 6 keys. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T10: delete in the consent preview
Changed:
- apps/web/src/consent/ConsentPreview.tsx: the Delete button (rule 3)
- apps/web/src/copy.ts: deleteButton, deleting (rule 6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; the hand check is listed for you
Please run:
  git add apps/web/src/consent/ConsentPreview.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T10 delete in the consent preview"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4, with its rule 6 keys. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T10: delete now on the ticket page
Changed:
- apps/web/src/api.ts: deleteTicket
- apps/web/src/ticket/TicketPage.tsx: the Delete now button (rule 4)
- apps/web/src/copy.ts: deleteNow, pinnedNoDelete (rule 6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/api.ts apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T10 delete now on the ticket page"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T10 delete flows" by 12:40 (`gh pr create --base main --web`), only after B-T09b has merged (see Before you start), with the mock checks; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 13:00. If B-T09b is not merged by 12:40, push your branch, keep working on your next card, and open this PR as soon as B-T09b merges (AGENTS R23).

**Done when:**
- `npm run check` exits 0; DL1 to DL8 pass.
- Mock check (you run these, never the AI; three terminals: `npm run local -w @darwaza/api` (start it once; the mock forwards `/api/app/*` to it), `npm run mock` (restart it before each numbered check), and in the third `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`; an InPrivate window; DevTools Network with Preserve log):
  1. Capitals sign-in → dialog → **Delete** → `Deleted.`; Network: one `DELETE …/tickets/4bf9…` with 200 and **no** `episodes` request.
  2. Capitals sign-in → **Close** → Network shows no `episodes` and no `DELETE` request (nothing is sent without a click).
  3. `#/ticket/4bf92f3577b34da6a3ce929d0e0e4736` → **Delete now** → `No such ticket. It may have been deleted.`
  4. Capitals sign-in → **Send** → 201; sign in with capitals again after more than 10 s but within 60 s (a second trigger within 10 s opens no dialog) → **Send** → `You can send one report per minute. Try again shortly.`
- On `btm-b` (your stack; you run this check and the deploy, never the AI; after `npm run deploy` of `main` with B-T06b): one capitals sign-in → **Delete now** on its ticket → the not-found view; `curl.exe -s "<ApiUrl>/api/btm/tickets/<ref>"` → `{"code":"NO_SUCH_TICKET",…}`.

**Do NOT:** ask "Are you sure?" (plan: deletes immediately); delete from anywhere but these two buttons; treat `deleted: 0` as success on the ticket page.

**If stuck (after 2 failed attempts):** the consent Delete does nothing: `discard` returns `null` on any error (CONTRACTS 4.7 B11); check Network for the `DELETE` and its status. The pinned case cannot be tried before Saturday (no pins yet): DL2 covers it; the live check is in B-C11. Checkpoint 4 not committed by 12:40: open the PR with what is committed and say so; finish checkpoint 4 on this branch so the PR can merge by 13:00.

**Prompt for your AI (paste as is):**

```text
Task B-T10 from docs/PLAN-B-frontend.md (card "B-T10: Delete in the consent preview, "Delete now" on the ticket").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.1, 3.9, 4.7 (B10, B11, ApiResult and the api.ts helper names), 5.1 and 5.3.9. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/consent/ConsentPreview.tsx, apps/web/src/ticket/TicketPage.tsx (its header section and its not-found view), apps/web/src/api.ts (messageOf and apiRequest), apps/web/src/btm.ts and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. Copy every UI string, attribute and element order exactly from the card.
First write the DL1 to DL8 tests and the delete.ts stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview, npm run local -w @darwaza/api or npm run deploy; I run them.
At the end list the mock and btm-b checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T11a: CloudFront and the web bucket in the template (Fri 14:00–15:00 · ~60 min · PR title "B-T11a CDN block")

**Why:** judges open one `*.cloudfront.net` URL that serves the page and `/api/*` from the same origin, so there is no CORS and the SDK's same-origin rule (B2) holds (CONTRACTS 5.0 rule 2). Only `btm-live` and `btm-fixed` get it (`WithCdn=true`).

**Before you start:** no card dependency (this card touches only the CDN markers of `template.yaml`). Branch: `git fetch origin`, then `git switch -c b/B-T11a-cdn origin/main` (AGENTS R23; CONTRACTS 10.2 scope `cdn`), then `npm ci`. Y-T02's `template.yaml` already has the `WithCdn` parameter, the `UseCdn` condition and the two empty marker pairs. Open the PR by 14:40; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 15:00 (B-T11b and A-T13a use it).

**Files (touch only these):** `template.yaml`, **only** between `# --- CDN (owner B) start ---` and `# --- CDN (owner B) end ---` (both pairs). Nothing else in the file: not the markers, not `Conditions`, not `Parameters`.

**Interfaces:**
- Consumes: CONTRACTS 1.4, 5.0 rule 2, 7.1 (`UseCdn`), 7.3, the "B-T11a and B-T11b" part of 10.4 (slices 1 to 5); the logical id `HttpApi` in `template.yaml` (Y-T02).
- Produces (7.3, exact output names): `WebBucketName`, `DistributionId`, `WebUrl`, all with `Condition: UseCdn`. Consumers: B-T11b, A-T13a, A-T14b, the README.

**Behaviour (settings; every resource and output below has `Condition: UseCdn`; the logical ids `WebBucket`, `WebBucketPolicy`, `WebOac` and `WebDistribution` are an internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it)):**
1. **`WebBucket`** (`AWS::S3::Bucket`): no `BucketName` (CloudFormation names it); `PublicAccessBlockConfiguration` with all four flags `true`; `OwnershipControls` rule `ObjectOwnership: BucketOwnerEnforced`; no `WebsiteConfiguration`; no versioning; no lifecycle rules.
2. **`WebOac`** (`AWS::CloudFront::OriginAccessControl`): `Name` = `!Sub "${AWS::StackName}-web"`; `OriginAccessControlOriginType: s3`; `SigningBehavior: always`; `SigningProtocol: sigv4`.
3. **`WebBucketPolicy`** (`AWS::S3::BucketPolicy`): `Bucket` = the bucket; one statement: `Effect: Allow`, `Principal: { Service: cloudfront.amazonaws.com }`, `Action: s3:GetObject`, `Resource` = `!Sub "${WebBucket.Arn}/*"`, `Condition: { StringEquals: { "AWS:SourceArn": !Sub "arn:aws:cloudfront::${AWS::AccountId}:distribution/${WebDistribution}" } }`. Nothing else is allowed (no `s3:ListBucket`, no `*` principal).
4. **`WebDistribution`** (`AWS::CloudFront::Distribution`), `DistributionConfig`:
   - `Enabled: true`; `DefaultRootObject: index.html`; `Comment` = `!Sub "${AWS::StackName} web"`; no `Aliases`, no `ViewerCertificate`, no `WebACLId`, no `Logging`, `PriceClass` left out (default);
   - origin `web`: `DomainName` = `!GetAtt WebBucket.RegionalDomainName`; `S3OriginConfig: { OriginAccessIdentity: "" }`; `OriginAccessControlId` = `!GetAtt WebOac.Id`;
   - origin `api`: `DomainName` = `!Sub "${HttpApi}.execute-api.${AWS::Region}.amazonaws.com"`; `CustomOriginConfig: { OriginProtocolPolicy: https-only, OriginSSLProtocols: [TLSv1.2] }`; no `OriginPath` (the API uses the `$default` stage, 7.3 `ApiUrl` has no stage path);
   - `DefaultCacheBehavior`: `TargetOriginId: web`; `ViewerProtocolPolicy: redirect-to-https`; `AllowedMethods: [GET, HEAD]`; `CachedMethods: [GET, HEAD]`; `Compress: true`; `CachePolicyId: 658327ea-f89d-4fab-a63d-7e88639e58f6` (managed `CachingOptimized`);
   - `CacheBehaviors`, one entry: `PathPattern: /api/*`; `TargetOriginId: api`; `ViewerProtocolPolicy: redirect-to-https`; `AllowedMethods: [GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE]`; `CachedMethods: [GET, HEAD]`; `Compress: false`; `CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad` (managed `CachingDisabled`); `OriginRequestPolicyId: b689b0a8-53d0-40ab-baf2-68738e2966ac` (managed `AllViewerExceptHostHeader`);
   - no custom error responses (hash routes need none, 10.4).
   The three managed policy ids are AWS's published ids (UNVERIFIED here; you checked them in pre-event item 20; compare with the "Managed cache policies" and "Managed origin request policies" pages of the CloudFront docs before you commit).
5. **Outputs** (second marker pair): `WebBucketName` = `!Ref WebBucket`; `DistributionId` = `!Ref WebDistribution`; `WebUrl` = `!Sub "https://${WebDistribution.DomainName}"`. Each with `Condition: UseCdn` and a one-line `Description`.

**Tests** (by hand in PowerShell; there is no unit test for a template):

| Check | Input | Exact expected output |
|---|---|---|
| CDN1 | `sam validate --lint --profile btm --region ap-southeast-2` | `…template.yaml is a valid SAM Template` and no lint error lines |
| CDN2 | `git diff origin/main -- template.yaml` | every `+` and `-` line sits between a start and an end marker |
| CDN3 | `Select-String -Path template.yaml -Pattern "CDN \(owner B\)"` | exactly 4 lines (2 start, 2 end), unchanged |
| CDN4 | after merge (you, never the AI): `git switch main`, `git pull`, `npm ci`, `npm run deploy` (your `btm-b`, `WithCdn=false`) | `Deployed btm-b at <sha>`; `aws cloudformation describe-stacks --profile btm --stack-name btm-b --query "Stacks[0].Outputs[].OutputKey"` lists no `WebUrl` |
| CDN5 | in B-C06, after Sachin's A-T13a deploy of `btm-live`: `aws cloudformation describe-stacks --profile btm --stack-name btm-live --query "Stacks[0].Outputs[].OutputKey"` | lists `WebBucketName`, `DistributionId` and `WebUrl` |

**Steps:**
- [ ] Rules 1 and 2 (bucket, OAC). The AI runs `npm run typecheck` and `npm run lint` (this card changes no TypeScript; both must still pass); you run CDN1, and it passes. No test-first commit: this card has no unit tests, so its first commit is `feat`; that is not a conflict (AGENTS R25 item 1, REVIEW-CHECKLIST 6); say so in the PR. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T11a: private web bucket and origin access control
Changed:
- template.yaml (inside the CDN markers only): WebBucket, WebOac (rules 1 and 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; you ran CDN1 (sam validate --lint --profile btm --region ap-southeast-2) -> valid SAM Template, no lint error lines
Please run:
  git add template.yaml
  git status
  git commit -m "feat(cdn): B-T11a private web bucket and origin access control"
  git push -u origin b/B-T11a-cdn
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 3 and 4 (the bucket policy names the distribution, so they go in together). You run CDN1; it passes. This card sets the checkpoints: the five items of the 10.4 part are the settings list, grouped here as rules 1–2, 3–4 and 5 because the bucket policy cannot validate without the distribution; that is not a conflict with 10.4. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T11a: bucket policy and CloudFront distribution with the api behaviour
Changed:
- template.yaml (inside the CDN markers only): WebBucketPolicy, WebDistribution (rules 3 and 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; you ran CDN1 -> valid SAM Template, no lint error lines
Please run:
  git add template.yaml
  git status
  git commit -m "feat(cdn): B-T11a bucket policy and CloudFront distribution"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 5. CDN1 to CDN3 pass (you run CDN1; the AI may run CDN2 and CDN3). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T11a: web outputs
Changed:
- template.yaml (second CDN marker pair only): WebBucketName, DistributionId, WebUrl outputs (rule 5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; you ran CDN1 -> valid SAM Template, no lint error lines; CDN2 git diff origin/main -- template.yaml -> every changed line is between markers; CDN3 -> exactly 4 marker lines
Please run:
  git add template.yaml
  git status
  git commit -m "feat(cdn): B-T11a web outputs"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T11a CDN block" by 14:40 (`gh pr create --base main --web`) with the CDN1 to CDN3 output; Sachin approves (it is not a protected path). Yuvraj merges it on a break or in the evening (Friday, B-C05), target 15:00.

**Done when:** CDN1 to CDN4 pass (you run CDN1 and CDN4, never the AI). If T1 failed and you cannot deploy `btm-b` from Windows, ask Sachin to run CDN4's deploy of `main` to `btm-b` and post the output-key list. CDN5 is not part of this PR: CloudFront is first created on `btm-live`, the first `WithCdn=true` stack, which Sachin deploys in A-T13a (Fri 19:00–20:30); you check CDN5 in B-C06.

**Do NOT:** make the bucket public or add website hosting; add a custom domain, certificate, WAF or logging bucket (cost and plan §13.3); add `CustomErrorResponses`; edit anything outside the markers (Yuvraj's review will flag it; `guard` does not check `template.yaml`); run `sam deploy` (R32).

**If stuck (after 2 failed attempts):** CDN1 complains about `HttpApi`: read the API's logical id in `template.yaml` (`Type: AWS::Serverless::HttpApi`) and use that name; if it is not `HttpApi`, post it to Sachin (CONTRACTS 7.3 says `HttpApi`). Sachin's `btm-live` deploy (A-T13a) fails with `CREATE_FAILED` on the distribution: you run `aws cloudformation describe-stack-events --profile btm --stack-name btm-live --max-items 30` (read-only; never the AI) and post the first reason. CloudFront blocked on the account: the fallback is Amplify Hosting on the Basic plan, with auto-build off, at most about 15 builds, and CORS `*` on the API (no cookies); tell Sachin at once.

**Prompt for your AI (paste as is):**

```text
Task B-T11a from docs/PLAN-B-frontend.md (card "B-T11a: CloudFront and the web bucket in the template").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers template.yaml). Then read docs/CONTRACTS.md section 0 and sections 1.4, 2.4, 5.0 (rule 2), 7.1, 7.3 and the "B-T11a and B-T11b" part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on template.yaml from Y-T02: the WithCdn parameter, the UseCdn condition, the HttpApi resource and the two CDN marker pairs.
Edit template.yaml ONLY between the "# --- CDN (owner B) start ---" and "# --- CDN (owner B) end ---" lines, both pairs.
Write exactly the resources, properties and outputs the card lists, with Condition: UseCdn on each; nothing more.
Do one checkpoint at a time, in the order of the card's Steps. This card has no unit tests; its first commit is a feat commit, as the card says. When a checkpoint's edits are done, print the CDN1 command, stop, and wait until I paste its output; then post the CHECKPOINT block with that result on the Checked line.
Before each checkpoint, run npm run typecheck and npm run lint, show the output, and put each result and my CDN1 result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run deploy; I run CDN1 and CDN4.
At the end draft the PR description with my CDN1 to CDN3 output.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T11b: `npm run deploy-web` (Fri 15:00–16:00 · ~60 min · PR title "B-T11b deploy-web script")

**Why:** one command builds the web app with the right commit id and puts it behind CloudFront. Sachin's A-T13a and the judging redeploys depend on it.

**Before you start:** branch from `main`: `git fetch origin`, then `git switch -c b/B-T11b-deploy-web origin/main` (AGENTS R23), then `npm ci`. Only the live run (DW6) needs B-T11a's template deployed; the script itself needs only `scripts/guard.ts` (Y-T01b, Thu 10:00), which is on `main`. Open the PR by 15:40; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 16:00 (A-T13a uses it).

**Files (touch only these):** `scripts/deploy-web.ts` (new). Y-T01a added the root `deploy-web` script (CONTRACTS 2.7); check it is there; if not, stop and tell Sachin (Yuvraj is offline on Friday).

**Interfaces:**
- Consumes: `scripts/guard.ts` (`loadEnvLocal`, `stackFrom`, `accountGuard`, `run`, `stackOutputs`, `fail`), CONTRACTS 2.7, 7.3, 7.4 ("Web build variable" and the `deploy-web.ts` paragraph), the "B-T11a and B-T11b" part of 10.4 (step 6).
- Produces: `npm run deploy-web -- [--stack <name>]`, ending with `Web deployed: <WebUrl>`.

**Behaviour** (`scripts/deploy-web.ts`, Node built-ins and `./guard.ts` only; `console` allowed; every failure goes through `fail` with the prefix `deploy-web`, which prints `deploy-web: <message>` and exits 1):
1. Load `.env.local` with `loadEnvLocal`; read the stack name with `stackFrom`, passing the process arguments.
2. Read `git status --porcelain` through `run`; when the output is not empty, fail with `the working tree is not clean; commit or stash your changes first` (the build must match a commit).
3. Call `accountGuard`.
4. Read the stack's outputs with `stackOutputs`. When `WebBucketName`, `DistributionId` or `WebUrl` is missing, fail with `the stack has no web bucket; deploy-web works only on btm-live and btm-fixed (WithCdn=true)` (CONTRACTS 7.4, exact). This check comes **before** the build, so a wrong stack wastes no time.
5. Read the commit sha with `git rev-parse HEAD` through `run`. (This is the BTM repo's commit: `VITE_GIT_SHA` becomes the episode's `release`, CONTRACTS 3.3, 7.4. The Lambda functions' `GitSha` parameter, `git -C darwaza rev-parse HEAD`, is a different value and does not apply to this script.)
6. **Build:** run `npm run build -w @btm/web` through `execFileSync` with an argument array (R40), with inherited stdio and with the parent's environment plus `VITE_GIT_SHA` set to the sha (in the child's environment only). On Windows `npm` is `npm.cmd`, which Node cannot start directly: when the platform is `win32`, start `cmd.exe` with the fixed arguments `/d`, `/s`, `/c`, `npm`, `run`, `build`, `-w`, `@btm/web` (the same pattern `guard.ts` uses for `sam`); elsewhere start `npm` with `run`, `build`, `-w`, `@btm/web`. A throw → fail with `web build failed (see the output above)`.
7. **Upload:** the dist folder is `apps/web/dist`, found from the script's own URL (`../apps/web/dist`, turned into a path with `fileURLToPath`, W10). Through `run` with inherited output, run `aws` with the arguments `s3`, `sync`, the dist folder, `s3://` followed by the bucket name, `--delete`, `--profile`, `btm` (10.4 step 6.2). Then, as an internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), copy `index.html` again: `aws` with the arguments `s3`, `cp`, the dist folder's `index.html` (joined with `join`), `s3://` followed by the bucket name and `/index.html`, `--cache-control`, `no-cache`, `--content-type`, `text/html; charset=utf-8`, `--profile`, `btm`, also with inherited output. So browsers always re-check `index.html` and never ask for deleted asset files.
8. **Invalidate:** through `run`, `aws` with the arguments `cloudfront`, `create-invalidation`, `--distribution-id`, the `DistributionId` output, `--paths`, `/*`, `--profile`, `btm`.
9. Print `Web deployed: <WebUrl>`.
10. A throw from step 7 or 8 → fail with `upload failed (see the output above)` or `invalidation failed (see the output above)`. Never print the account id, the bucket policy or credentials (R37).

**Tests** (by hand in PowerShell, like Y-T02's DP rows; `scripts/` has no unit tests):

| Check | Input | Exact expected output |
|---|---|---|
| DW1 | `npm run deploy-web -- --stack btm-x` | `deploy-web: unknown stack "btm-x"; use btm-yuvraj, btm-a, btm-b, btm-live or btm-fixed`; `$LASTEXITCODE` 1 |
| DW2 | `New-Item scratch.txt -ItemType File`; `npm run deploy-web -- --stack btm-b`; `Remove-Item scratch.txt` | `deploy-web: the working tree is not clean; commit or stash your changes first` |
| DW3 | `$env:AWS_REGION = "us-east-1"`; `npm run deploy-web -- --stack btm-b`; `Remove-Item Env:AWS_REGION` | `deploy-web: unset these variables first: AWS_REGION` |
| DW4 | (clean tree) `npm run deploy-web -- --stack btm-b` | `deploy-web: the stack has no web bucket; deploy-web works only on btm-live and btm-fixed (WithCdn=true)`; no Vite output before it |
| DW5 | `npm run typecheck`, `npm run lint` | exit 0 (the root `tsconfig.json` checks `scripts/`) |
| DW6 | on `btm-live` in B-C06 (the first `WithCdn=true` stack; Sachin deploys it in A-T13a): `npm run deploy-web -- --stack btm-live` | Vite build output, the sync lines, then `Web deployed: https://<id>.cloudfront.net` |

**Steps:**
- [ ] Rules 1 to 4. DW5 passes. No test-first commit: `scripts/` has no unit tests, so this card's first commit is `feat`; that is not a conflict (AGENTS R25 item 1, REVIEW-CHECKLIST 6). These four short rules are one slice of about 30 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T11b: deploy-web guards and stack outputs
Changed:
- scripts/deploy-web.ts: env, stack, clean-tree, account and web-output checks (rules 1 to 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (DW5)
Please run:
  git add scripts/deploy-web.ts
  git status
  git commit -m "feat(scripts): B-T11b deploy-web guards and stack outputs"
  git push -u origin b/B-T11b-deploy-web
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, on the committed (clean) tree, before you reply `committed`: run DW1 to DW4 in PowerShell, then reply `committed` with their output pasted in the same message (the AI changes no file until then; an edited file makes DW3 and DW4 stop at the clean-tree check). The AI never runs `npm run deploy-web` (R31). If the arguments after `--` do not reach the script (DW1 then complains about a missing or other stack instead of `btm-x`), run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.
- [ ] Rules 5 to 10. DW5 passes. These six short rules are one slice of about 50 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T11b: build, upload and invalidate
Changed:
- scripts/deploy-web.ts: sha, build, upload, invalidation and the final line (rules 5 to 10)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (DW5)
Please run:
  git add scripts/deploy-web.ts
  git status
  git commit -m "feat(scripts): B-T11b build, upload and invalidate"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T11b deploy-web script" by 15:40 (`gh pr create --base main --web`) with the DW1 to DW5 output; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 16:00 (A-T13a).

**Done when:** DW1 to DW5 pass (this PR; you run DW1 to DW4, the AI may run DW5). DW6 is checked later, in B-C06 (or by Sachin in A-T13a step 5 if he runs it). After DW6 (you, not the AI): open `WebUrl` in an InPrivate window → the Darwaza landing page; DevTools Console has no errors; `curl.exe -sI "<WebUrl>/"` shows `HTTP/1.1 200` (or `HTTP/2 200`) and `content-type: text/html`; one `.js` file under `/assets/` shows `content-type: text/javascript` or `application/javascript`.

**Do NOT:** use `shell: true` or a command string (R40); build from a dirty tree; print the account id; make the AI run this script (R31: you run it).

**If stuck (after 2 failed attempts):**
- The page is blank and the console says "Expected a JavaScript module script but the server responded with a MIME type of text/plain": the AWS CLI on Windows took the type of `.js` from the Windows registry (UNVERIFIED but a known Windows effect). You fix the registry value `HKEY_CLASSES_ROOT\.js` → `Content Type` = `text/javascript` (PowerShell as administrator: `Set-ItemProperty -Path "Registry::HKEY_CLASSES_ROOT\.js" -Name "Content Type" -Value "text/javascript"`), then run `npm run deploy-web` again. Tell Sachin; his Mac does not have this problem.
- `npm` cannot be found by `execFileSync` on Windows: check that rule 6 uses the `cmd.exe` route.
- 403 on `WebUrl/`: the bucket policy's `AWS:SourceArn` must be the distribution ARN (the CDN block of `template.yaml`); tell Sachin with the stack name only.
- npm prints `Unknown cli config "--stack"` (and the output does not match the stack you typed): PowerShell dropped the `--` before npm saw it. Run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether `npm.ps1` keeps `--` in Samarth's PowerShell (npm 11.19.1's `npm.ps1` re-reads the typed line to keep it); `npm.cmd` is the fallback.
- deploy-web: the working tree is not clean, but your own files are committed: run `git status --porcelain`. If the only line names `darwaza`, the submodule is not at its pinned commit or has local changes. Run `git submodule status`: a leading `+` means another commit is checked out; you run `git submodule update --init darwaza` and try again. If `git -C darwaza status --short` lists files, stop and tell Sachin (Yuvraj is offline on Friday): nobody edits Darwaza. Never commit a changed `darwaza` pointer. The AI may run only `git submodule status`.

**Prompt for your AI (paste as is):**

```text
Task B-T11b from docs/PLAN-B-frontend.md (card "B-T11b: npm run deploy-web").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers scripts/). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.7, 7.3, 7.4 and the "B-T11a and B-T11b" part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on scripts/guard.ts (read it before you write) and on the root deploy-web script in package.json.
Create only scripts/deploy-web.ts. Use guard.ts helpers and Node built-ins only. execFileSync with argument arrays only, never shell: true.
Print exactly the card's messages. Follow the card's Behaviour rules in order.
This card has no unit tests; its first commit is a feat commit, as the card says. Do one checkpoint at a time, in the order of the card's Steps. After checkpoint 1, change no file until my "committed" message with the DW1 to DW4 output arrives.
Before each checkpoint, run npm run typecheck and npm run lint, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run deploy-web: print the DW commands for me.
At the end draft the PR description with my DW1 to DW5 output.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T13: CLI `pull` (Fri 16:00–17:15 · ~75 min · PR title "B-T13 CLI pull")

**Why:** plan §2.1 step 6 starts here: a developer turns a ticket into a replayable Lambda event with one command. Sachin's Finch smoke test (A-T13b, Fri 20:30–22:30) uses it.

**Before you start:** A-T01b (`eventFromCapsule`, `replayBlockOf`, merged Thu 12:15) and Y-T05a (the Darwaza wiring package `apps/darwaza-btm`, package `@btm/darwaza-btm`, merged Thu 15:15; `@btm/cli` uses `@btm/darwaza-btm`, which loads Darwaza's `@darwaza/api` from the read-only `darwaza/` submodule) are on `main`. Branch: `git fetch origin`, then `git switch -c b/B-T13-cli-pull origin/main` (AGENTS R23), then `npm ci`. Open the PR by 16:55; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 17:15 (B-T14 stacks on it; A-T13b uses it).

**Files (touch only these):** (Y-T01a added the `typecheck` and `test` scripts to `tools/cli/package.json`; check they are there; if not, stop and tell Sachin, because Yuvraj is offline on Friday. Never edit that file.)
- `tools/cli/src/main.ts`, `tools/cli/src/api-url.ts`, `tools/cli/src/pull.ts` (new)
- `tools/cli/test/api-url.test.ts`, `tools/cli/test/main.test.ts`, `tools/cli/test/pull.test.ts` (new)

**Interfaces:**
- Consumes: CONTRACTS 4.8; 4.3 `eventFromCapsule`, `replayBlockOf`; 3.1 `Ref`; 3.5 `Capsule`; 3.9 `Ticket`; 3.12 `TRACE_ID_RE`; 7.4 (`.env.local`); 8.4; 8.5.
- Produces (4.8, exact): `main(argv)`, `apiUrl(flag, env, envLocalText)`, `pull(ref, api, repoRoot)`. Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): `pull` takes an optional 4th parameter `fetchFn` of type `typeof fetch`, which defaults to the global `fetch` (tests pass a fake; no network in tests, 2.5).

**Behaviour:**
1. **`apiUrl(flag, env, envLocalText)`**: the first non-empty of `flag`, `env.BTM_API_URL`, and the value of the first line of `envLocalText` that starts with `BTM_API_URL=` (lines split on `\n`; a trailing `\r` is removed, for `.env.local` files saved with CRLF on Windows). Remove one trailing `/`. Accept only values starting with `https://`, `http://127.0.0.1` or `http://localhost`; otherwise `null`. Nothing found → `null`.
2. **`main(argv)`** (argv without `node` and the script):
   - `[]` or `['help']` → print the four command lines of 4.8 (`npm run btm -- pull <ref> [--api <url>]`, `npm run btm -- replay <ref>`, `npm run btm -- replay --browser <ref>            (stretch 5)`, `npm run btm -- help`), return `0` for `help` and `2` for `[]`.
   - `['pull', ref, ...]`: `ref` failing `TRACE_ID_RE` → stderr `pull: <ref> is not a ticket id (32 lowercase hex characters)`, return 2 (before anything else). Then resolve the API URL with `apiUrl`, passing the value after `--api` (if any), `process.env`, and the text of `<repoRoot>/.env.local` (null when it cannot be read). Null → stderr `pull: no API URL. Set BTM_API_URL in .env.local or pass --api <url>`, return 2. Else return what `pull(ref, api, repoRoot)` resolves.
   - `['replay', ...]` → B-T14 (until then: stderr `replay: not built yet`, return 2).
   - anything else → stderr `btm: unknown command "<cmd>". Run: npm run btm -- help` (internal choice), return 2.
   - `repoRoot` is the repo root, found from the module's own URL (`../../../`, turned into a path with `fileURLToPath`).
   - **Entry guard (internal choice):** only when the module is the entry point, its last statement runs `main` with the process arguments after the script path and exits the process with the resolved code, so tests can import the module. Use `import.meta.main` (Node 24); if `tsc` does not know it, compare the real path of the script argument (`realpathSync`) with the module's own file path (`fileURLToPath`), lower-cased on Windows.
3. **`pull(ref, api, repoRoot, fetchFn)`**:
   - The URL is `` `${api}/api/btm/tickets/${ref}` ``; call `fetchFn` with it. A rejection → stderr `` `pull: could not reach ${url} (${err.name})` `` (the name only, e.g. `TypeError`), return 3.
   - Status not 200: the code is the body's `code` when the body is JSON with a string `code`, else `HTTP_<status>`; stderr `` `pull: GET ${url} returned ${status} ${code}` ``, return 3.
   - 200 whose body does not parse or has no `capsule` object → stderr `` `pull: GET ${url} returned 200 BAD_TICKET` `` (internal choice), return 3.
   - Else write `<repoRoot>/events/<ref>.json` (create `events/` if missing): one object with every field of `eventFromCapsule(capsule)` plus `__btm`, which holds `replayBlockOf(capsule)`, written as JSON with a 2-space indent and one final newline (8.5). Then print exactly four lines and return 0:
     - `` `Pulled ${ref} (${routeKey}, ${statusCode}${code ? ' ' + code : ''})` ``
     - `` `Wrote events/${ref}.json: ${n} DB call${n === 1 ? '' : 's'}, ${p} probe${p === 1 ? '' : 's'}, instant ${new Date(instant.timeEpoch).toISOString()}, TZ ${instant.tz}` `` (the path is always written with `/`)
     - `` `Replay in plain Node:   npm run btm -- replay ${ref}` `` (three spaces after the colon)
     - `` `Replay in Lambda (Mac): sam build --build-in-source && sam local invoke AppFn -e events/${ref}.json --env-vars replay.env.json` ``

**Tests:** in `tools/cli/test/`. `HERO` is the string `'4bf92f3577b34da6a3ce929d0e0e4736'`. `T` is the 8.4 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/tickets/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `tools/cli/test/`) and parses it with a type assertion to `Ticket` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. `S` is that test's `T.capsule`. A row that changes the ticket builds its own copy. `URL1` is `` `https://api.example.com/api/btm/tickets/${HERO}` ``. `fake` is a local function in `pull.test.ts` (not in `test/fixtures/`), with the signature `fake(status: number, body: string): typeof fetch`; the fetch stand-in it returns records its argument and resolves a `Response` with that body and status. Output is captured with `t.mock.method(console, 'log')` and `t.mock.method(console, 'error')`. Each pull test uses its own `mkdtempSync(join(tmpdir(), 'btm-cli-'))` folder (`tmp` in the rows) and removes it afterwards. Not a conflict: `node:fs`, `node:os`, `node:path` and `node:url` are allowed in these tests (AGENTS R4: the card names them), and a helper the card names may live in its test file.

| Test | Input | Exact expected output |
|---|---|---|
| CL1 | `apiUrl('https://x.example.com/', {}, null)` | `'https://x.example.com'` |
| CL2 | `apiUrl(undefined, {}, 'TEAM_ACCOUNT_ID=1\nBTM_API_URL=https://abc.execute-api.ap-southeast-2.amazonaws.com\n')` | `'https://abc.execute-api.ap-southeast-2.amazonaws.com'` |
| CL3 | `apiUrl('ftp://x', {}, null)` | `null` |
| CL4 | `main(['pull', 'XYZ'])` | resolves `2`; one error line `pull: XYZ is not a ticket id (32 lowercase hex characters)` |
| AU1 | `apiUrl(undefined, { BTM_API_URL: 'http://127.0.0.1:8787/' }, null)` | `'http://127.0.0.1:8787'` |
| AU2 | `apiUrl('https://a.example.com', { BTM_API_URL: 'https://b.example.com' }, 'BTM_API_URL=https://c.example.com\n')` | `'https://a.example.com'` |
| AU3 | `apiUrl(undefined, { BTM_API_URL: 'https://b.example.com' }, 'BTM_API_URL=https://c.example.com\n')` | `'https://b.example.com'` |
| AU4 | `apiUrl(undefined, { BTM_API_URL: '' }, 'BTM_API_URL=https://c.example.com\r\n')` | `'https://c.example.com'` |
| AU5 | `apiUrl(undefined, {}, 'BTM_API_URL=\n')`; `apiUrl(undefined, {}, null)` | `null`; `null` |
| AU6 | `apiUrl('http://example.com', {}, null)` | `null` |
| MN1 | `main(['help'])`; `main(['frob'])` | `0` with 4 log lines; `2` with the error `btm: unknown command "frob". Run: npm run btm -- help` |
| PU1 | `pull(HERO, 'https://api.example.com', tmp, fake(200, JSON.stringify(T)))` | resolves `0`; fetch called once with `URL1`; log lines exactly: `Pulled 4bf92f3577b34da6a3ce929d0e0e4736 (POST /api/app/signin, 404 NO_SUCH_ID)`, `Wrote events/4bf92f3577b34da6a3ce929d0e0e4736.json: 1 DB call, 1 probe, instant 2026-12-17T14:30:00.000Z, TZ :UTC`, `Replay in plain Node:   npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736`, `Replay in Lambda (Mac): sam build --build-in-source && sam local invoke AppFn -e events/4bf92f3577b34da6a3ce929d0e0e4736.json --env-vars replay.env.json` |
| PU2 | PU1's file `tmp/events/<HERO>.json` | text ends with `}\n`; `JSON.parse(text)` deep-equals `{ ...eventFromCapsule(S), __btm: replayBlockOf(S) }` |
| PU3 | `fake(404, '{"code":"NO_SUCH_TICKET","message":"No such ticket. It may have been deleted."}')` | resolves `3`; error `pull: GET https://api.example.com/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736 returned 404 NO_SUCH_TICKET`; no `events` folder |
| PU4 | a fetch that rejects with `new TypeError('fetch failed')` | resolves `3`; error `pull: could not reach https://api.example.com/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736 (TypeError)` |
| PU5 | `fake(502, '{"message":"Internal Server Error"}')`; `fake(200, 'oops')` | `3` with `… returned 502 HTTP_502`; `3` with `… returned 200 BAD_TICKET` |
| PU6 | T with `capsule.dbTape` = `[]`, `capsule.probes` = 2 copies of the probe, `response.code` = `null`, `response.statusCode` = 500 | log lines 1 and 2: `Pulled 4bf92f3577b34da6a3ce929d0e0e4736 (POST /api/app/signin, 500)`, `Wrote events/4bf92f3577b34da6a3ce929d0e0e4736.json: 0 DB calls, 2 probes, instant 2026-12-17T14:30:00.000Z, TZ :UTC` |

**Steps:**
- [ ] The three test files and stubs (the stubs keep the parameter names and import only the types their signatures use; `main.ts` has no entry guard yet). `npm run typecheck` and `npm run lint` pass; the new rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T13: apiUrl, main and pull tests and stubs
Changed:
- tools/cli/test/api-url.test.ts, main.test.ts, pull.test.ts: CL1–CL4, AU1–AU6, MN1, PU1–PU6
- tools/cli/src/main.ts, api-url.ts, pull.ts: stubs with the 4.8 signatures
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> the new rows fail with not implemented only
Please run:
  git add tools/cli/src/main.ts tools/cli/src/api-url.ts tools/cli/src/pull.ts tools/cli/test/api-url.test.ts tools/cli/test/main.test.ts tools/cli/test/pull.test.ts
  git status
  git commit -m "test(cli): B-T13 pin apiUrl, main and pull"
  git push -u origin b/B-T13-cli-pull
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 1: CL1 to CL3, AU rows pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T13: api url precedence
Changed:
- tools/cli/src/api-url.ts: apiUrl (rule 1)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> CL1–CL3 and AU1–AU6 pass
Please run:
  git add tools/cli/src/api-url.ts
  git status
  git commit -m "feat(cli): B-T13 api url precedence"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3: PU rows pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T13: pull writes the replay event
Changed:
- tools/cli/src/pull.ts: pull (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> PU1–PU6 pass
Please run:
  git add tools/cli/src/pull.ts
  git status
  git commit -m "feat(cli): B-T13 pull writes the replay event"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 2: CL4, MN1 pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T13: command parsing and exit codes
Changed:
- tools/cli/src/main.ts: main, help, pull branch and the entry guard (rule 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> CL4 and MN1 pass; npm run check -> exit 0, ℹ fail 0
Please run:
  git add tools/cli/src/main.ts
  git status
  git commit -m "feat(cli): B-T13 command parsing and exit codes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T13 CLI pull" by 16:55 (`gh pr create --base main --web`) with the real and mock pull output; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 17:15. Tell Sachin when it merges (his A-T13b Finch smoke test needs it).

**Done when:**
- `npm run check` exits 0; CL1 to CL4, AU1 to AU6, MN1, PU1 to PU6 pass.
- Real (you run these two checks, never the AI): `npm run btm -- pull <a live hero ref on btm-b or btm-a>` → the four lines; `Get-Content events\<ref>.json -TotalCount 3` shows `{`, `  "version": "2.0",`, `  "routeKey": "POST /api/app/signin",`. `git status` shows nothing new (`events/*.json` is git-ignored).
- Mock (you run this, never the AI; `npm run mock` running in a second terminal): `npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736 --api http://127.0.0.1:8787` → the four hero lines of PU1.
- If the arguments after `--` do not reach the CLI (it prints the help or `no API URL` although you passed `pull` and `--api`), run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.

**Do NOT:** print the ticket body or a stand-in; write anywhere but `events/`; use `npx btm`; exit the process anywhere but the guarded last statement.

**If stuck (after 2 failed attempts):** a test run ends early with no summary: something exited the process on import; check the entry guard. `import.meta.main` is a type error: use the `realpathSync` fallback of rule 2. PU2 differs: compare with the 8.5 JSON in CONTRACTS; the usual cause is a missing `__btm` or `body` written as an object instead of a string. npm prints `Unknown cli config "--api"` (the pull ignored your `--api`): PowerShell dropped the `--` before npm saw it; run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether `npm.ps1` keeps `--` in Samarth's PowerShell (npm 11.19.1's `npm.ps1` re-reads the typed line to keep it); `npm.cmd` is the fallback.

**Prompt for your AI (paste as is):**

```text
Task B-T13 from docs/PLAN-B-frontend.md (card "B-T13: CLI pull").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers tools/cli). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.5, 2.4, 2.5, 3.1, 3.5, 3.9, 3.12 (TRACE_ID_RE), 4.3 (event.ts), 4.8, 7.4 (.env.local), 8.4 and 8.5. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on tools/cli/package.json (its typecheck and test scripts; never edit it), eventFromCapsule and replayBlockOf from @btm/replay, and TRACE_ID_RE from @btm/shared.
Touch only the files in the card's "Files" list. Print exactly the card's lines; errors go to console.error.
First write the test files and stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/cli and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. No network in tests: use the fake fetch. No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/cli, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run btm: print it for me.
Never run npm run dev or npm run mock; I run them in a second terminal.
At the end list the real and mock pull checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T14: CLI `replay` in plain Node (Fri 17:15–18:00 and 19:00–19:45 · ~90 min · PR title "B-T14 CLI replay")

**Why:** the Windows-friendly half of plan §2.1 step 6: `npm run btm -- replay <ref>` reproduces the bug in plain Node on any OS, no containers. The video's laptop scene and the README's "Replay on your laptop" depend on it.

**Before you start:** A-T01b (`runReplay`, `formatReplayLine`, merged Thu 12:15) and Y-T05a (`app` and `btmOptions`, exported by `apps/darwaza-btm/src/handler.ts`, package `@btm/darwaza-btm`, merged Thu 15:15) are on `main`; A-T10 (the real `siteFromStack` body in `site.ts`) is due merged Fri 13:00. **Stack on `b/B-T13-cli-pull`** while B-T13's PR is open (it is due merged at 17:15; this card adds the `replay` branch to its `main.ts`): `git fetch origin`, then `git switch -c b/B-T14-cli-replay b/B-T13-cli-pull` (AGENTS R23); if B-T13 is already merged, `git switch -c b/B-T14-cli-replay origin/main` instead. Then `npm ci`. When B-T13 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T13 merged`. If B-T13 is not merged at 17:30, ask Sachin in the team chat to review it at once. Part 1 before dinner: checkpoints 1 and 2. Part 2 after dinner: checkpoints 3 and 4. Open this PR only after B-T13 has merged, by 19:25; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 19:45.
- **CL5 always asserts `0`.** Never write another value, and never mark it `skip`, `only` or `todo` (R15). If A-T10 is not on `main` when you start, CL5 fails with `1` (the stub gives `@ unknown`): that is expected. Do everything else. If A-T10 is still not on `main` at 19:25, open the PR as a **draft** whose first line is `BLOCKED: CL5 waits on A-T10`, and tell Sachin. When A-T10 merges: `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push` (if the AI is waiting at a checkpoint, reply in one message: `committed. A-T10 merged`); CL5 passes; mark the PR ready for review.

**Files (touch only these):**
- `tools/cli/src/replay.ts` (new), `tools/cli/src/main.ts` (the `replay` branch)
- `tools/cli/test/replay.test.ts` (new)

**Interfaces:**
- Consumes: CONTRACTS 4.8 (replay rules, exit codes, output), 4.3 `runReplay`, `formatReplayLine`, `eventFromCapsule`, `replayBlockOf`; 3.1 `HttpApiEvent`; 3.6 `ReplayBlock`, `ReplayOutcome`; 3.12 `TRACE_ID_RE`; 4.9 AppFn `app`, `btmOptions` (from `@btm/darwaza-btm`; `app` is Darwaza's raw router from `@darwaza/api`, which throws `AppError` for 4xx); 7.4 ("Set in-process by tools"); 8.1. From the repo: `tools/cli/src/main.ts` (its `pull` branch and entry guard).
- Produces (4.8, exact): `replay(ref, repoRoot): Promise<number>`.

**Behaviour:**
1. `ref` failing `TRACE_ID_RE` → stderr `replay: <ref> is not a ticket id (32 lowercase hex characters)` (internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), the same text as pull's), return 2.
2. **The event file:** when `<repoRoot>/events/<ref>.json` does not exist → stderr `` `replay: events/${ref}.json not found. Run: npm run btm -- pull ${ref}` ``, return 2. At checkpoint 2 the function stops here with `not implemented` and keeps no file text or parsed value: a value nothing reads fails `noUnusedLocals` (CONTRACTS 2.3).
3. **Before importing the app**, set these five `process.env` values (CONTRACTS 4.8 and 7.4): `BTM_REPLAY_ALLOWED` to `'true'`, `AWS_ENDPOINT_URL_DYNAMODB` to `'http://127.0.0.1:9'`, `AWS_REGION` to `'ap-southeast-2'`, `AWS_ACCESS_KEY_ID` to `'replay'`, `AWS_SECRET_ACCESS_KEY` to `'replay'`. Then load the app with one dynamic import of the BTM wiring package and take `app` and `btmOptions` from it, exactly: `const { app, btmOptions } = await import('@btm/darwaza-btm');`. Loading `@btm/darwaza-btm` (its entry `apps/darwaza-btm/src/handler.ts`) attaches BTM's DynamoDB middleware (replay and recorder) to Darwaza's `ddb` from `@darwaza/api/db`. Never import `app` from `@darwaza/api` directly in `replay.ts`: without the wiring module no replay middleware is attached, so Darwaza's `doc.get` goes to `http://127.0.0.1:9` and fails.
   **Written exception: AGENTS R36's carve-out** (R36 says "no `AWS_*` variables in code or scripts"; the carve-out is the same sentence as CONTRACTS 4.8, with the values of CONTRACTS 7.4 "Set in-process by tools"): these four `AWS_*` values are dummies, set only inside this replay process, in this file; they point DynamoDB at `127.0.0.1:9`, where nothing listens, and they are never real credentials. This is not a card-versus-AGENTS conflict: do not stop for it. Nowhere else in `tools/cli` sets an `AWS_*` variable, except B-T22b's `run.ts`, which reuses this rule.
4. Read and parse `<repoRoot>/events/<ref>.json`, with a type assertion so the `no-unsafe-*` lint rules pass; its `__btm` field is the block (the `ReplayBlock`) and the other fields are the event (the `HttpApiEvent`). Print `` `Replaying ${ref}: ${event.routeKey} at ${new Date(block.instant.timeEpoch).toISOString()} (TZ ${block.instant.tz})` ``.
5. Run `runReplay` with `{ app, btmOptions }`, the event and the block, and keep its outcome.
6. For `failure` and `pass`: print `` `Response: ${outcome.response.statusCode} ${outcome.response.body ?? ''}` ``, then one `` `Assumed: ${a}` `` line per assumption. For `unknown-key` and `unsupported`: no Response line.
7. Print `formatReplayLine(outcome, block.signature)` as the last line.
8. Return: L1 (failure with the recorded signature) → 0; failure with another signature, or pass → 1; `unknown-key`, `unsupported` → 4.
9. `main(['replay', ref])` → `replay(ref, repoRoot)`; `main(['replay', '--browser', ref])` → stderr `replay --browser: not built yet` and 2 until B-T22b.

**Tests:** `tools/cli/test/replay.test.ts`. Before each test save `BTM_REPLAY_ALLOWED`, `AWS_ENDPOINT_URL_DYNAMODB`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`; restore them after (delete the key when it was unset). `HERO` is the string `'4bf92f3577b34da6a3ce929d0e0e4736'`. `S` is the 8.1 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `tools/cli/test/`) and parses it with a type assertion to `Capsule` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. A row that changes the capsule builds its own copy. `tmp` and `emptyTmp` are fresh folders that each test makes with `mkdtempSync(join(tmpdir(), 'btm-'))` and removes afterwards; `emptyTmp` never gets an `events/` folder. `writeEvent` is a local function in this test file (not in `test/fixtures/`), with the signature `writeEvent(root: string, capsule: Capsule): void`; it creates `root/events/` and writes to `<ref>.json` there one object with every field of `eventFromCapsule(capsule)` plus `__btm`, which holds `replayBlockOf(capsule)`, as JSON. Not a conflict: `node:fs`, `node:os`, `node:path` and `node:url` are allowed in these tests (AGENTS R4: the card names them), and a helper the card names may live in its test file.

| Test | Input | Exact expected output |
|---|---|---|
| CL5 | `writeEvent(tmp, S)`; `replay(HERO, tmp)` | resolves `0` (assert `0`; it passes once A-T10 is on `main`, see "Before you start"); log lines: `Replaying 4bf92f3577b34da6a3ce929d0e0e4736: POST /api/app/signin at 2026-12-17T14:30:00.000Z (TZ :UTC)`, `Response: 404 {"code":"NO_SUCH_ID","message":"No account with this email"}`, `Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)` |
| CL6 | `replay(HERO, emptyTmp)` | resolves `2`; error `replay: events/4bf92f3577b34da6a3ce929d0e0e4736.json not found. Run: npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736` |
| RP1 | `writeEvent(tmp, S with request.body.email = 'ashok.bhadra@example.com')`; `replay(HERO, tmp)` | resolves `1`; last line starts `Not reproduced: the request passed with status 200` |
| RP2 | `replay('XYZ', tmp)` | `2`; error `replay: XYZ is not a ticket id (32 lowercase hex characters)` |
| RP3 | `writeEvent(tmp, S with request.body.email = 'kiran.rao@example.com')`; `replay(HERO, tmp)` | resolves `4`; no `Response:` line; last line starts `Inconclusive: the app read a key the capture never saw (AppTable ACCT#` (RR4) |

**Steps:**
- [ ] Test file and stub (the stub keeps the parameter names and imports only the types its signature uses). `npm run typecheck` and `npm run lint` pass; the new rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T14: replay output and exit-code tests and stub
Changed:
- tools/cli/test/replay.test.ts: CL5, CL6, RP1–RP3
- tools/cli/src/replay.ts: replay stub with the 4.8 signature
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> the new rows fail with not implemented only; the earlier CLI rows still pass
Please run:
  git add tools/cli/src/replay.ts tools/cli/test/replay.test.ts
  git status
  git commit -m "test(cli): B-T14 pin replay output and exit codes"
  git push -u origin b/B-T14-cli-replay
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: CL6 and RP2 pass. Then dinner. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T14: replay checks the ref and the event file
Changed:
- tools/cli/src/replay.ts: ref check and the missing-file error (rules 1 and 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> CL6 and RP2 pass
Please run:
  git add tools/cli/src/replay.ts
  git status
  git commit -m "feat(cli): B-T14 replay checks the ref and the event file"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 3, 4, 5, 7 and 8: RP1 and RP3 pass (CL5 still fails until rule 6). These five short rules are one slice of about 35 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T14: run the replay and print the result
Changed:
- tools/cli/src/replay.ts: the five in-process values, app import, event file, runReplay call, last line, exit codes (rules 3, 4, 5, 7 and 8)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> RP1 and RP3 pass; CL5 still fails (no Response line yet)
Please run:
  git add tools/cli/src/replay.ts
  git status
  git commit -m "feat(cli): B-T14 run the replay and print the result"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 6 and 9: CL5 passes when A-T10 is on `main` (else CL5 fails with `1` only; see Before you start). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T14: response lines and the replay command
Changed:
- tools/cli/src/replay.ts: the Response and Assumed lines (rule 6)
- tools/cli/src/main.ts: the replay branch (rule 9)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> CL5 passes with A-T10 on main (else fails with 1 only); npm run check -> exit 0 (with A-T10 on main), ℹ fail 0
Please run:
  git add tools/cli/src/replay.ts tools/cli/src/main.ts
  git status
  git commit -m "feat(cli): B-T14 response lines and the replay command"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T14 CLI replay" by 19:25 (`gh pr create --base main --web`), only after B-T13 has merged, with the Windows replay line; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 19:45 (a draft if A-T10 is still missing; see Before you start). If B-T13 is not merged by 19:25, push your branch, keep working on your next card, and open this PR as soon as B-T13 merges (AGENTS R23).

**Done when:** `npm run check` exits 0 with A-T10 on `main`; CL5, CL6, RP1 to RP3 pass; on Windows (you run these, never the AI), after `npm run btm -- pull <ref>`, `npm run btm -- replay <ref>` ends with `Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)` and `$LASTEXITCODE` is 0. Use a ref captured after A-T10 was deployed, on `btm-live` or on your `btm-b` after you deploy `main` with A-T10 (its ticket page shows `signin.ts:14`); an older ref ends with a different signature and exit 1. Post that line in the chat (Sachin compares it with his Finch run in A-T13b step 7). If the arguments after `--` do not reach the CLI, run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.

**Do NOT:** set these variables in your PowerShell profile, your shell or `.env.local`; set any other `AWS_*` variable or a real credential; import `@btm/darwaza-btm` or `@darwaza/api` (or any `@darwaza/api/*` subpath) with a static `import` anywhere in `tools/cli/src/replay.ts` (the only app import is the one dynamic `await import('@btm/darwaza-btm')`, after rule 3); edit anything under `darwaza/`; catch and hide a failure (`formatReplayLine` decides the text); change CL5's expected `0` or mark it `todo` or `skip`.

**If stuck (after 2 failed attempts):** the replay talks to the real DynamoDB, hangs, or ends with a 500: either the import happened before rule 3 (look for a static import of `@btm/darwaza-btm` or `@darwaza/api`), or `replay.ts` took `app` from `@darwaza/api` instead of `@btm/darwaza-btm`, so BTM's replay middleware was never attached to Darwaza's `ddb`. Extra output lines: Darwaza itself never writes to stdout or stderr; lines from BTM code are hidden by A-T10's `silenceLogs`, and before A-T10 they may appear, which is fine. `Cannot find package '@btm/darwaza-btm'` or `Cannot find package '@darwaza/api'`: you (not the AI) run `git submodule status`. A line starting with `-` means `darwaza/` is not checked out: run `git submodule update --init`, then `npm ci` at the root, and try again. Otherwise run `npm ci` at the root and try again. CL5 prints `Response: 500 ...` or ends with `Not reproduced: different failure (AppError/NO_SUCH_ID @ ...`: BTM's `runReplay` (A-T01b) or `codeOfError` (Y-T01b) uses `instanceof AppError` against BTM's own class, so Darwaza's `AppError` is not recognised (BTM must check `AppError` structurally: `name`, `code` and `status`, never `instanceof`). Do not change CL5. Post that line to Sachin and Yuvraj.

**Prompt for your AI (paste as is):**

```text
Task B-T14 from docs/PLAN-B-frontend.md (card "B-T14: CLI replay in plain Node").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers tools/cli). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.5, 2.3, 2.4, 2.5, 3.1 (HttpApiEvent), 3.5, 3.6, 3.12 (TRACE_ID_RE), 4.3 (run-replay.ts, event.ts), 4.8, 4.9 (AppFn), 7.4 ("Set in-process by tools") and 8.1. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on tools/cli/src/main.ts (its pull branch and entry guard), tools/cli/package.json (never edit it), runReplay, formatReplayLine, eventFromCapsule and replayBlockOf from @btm/replay, and app and btmOptions from @btm/darwaza-btm (apps/darwaza-btm/src/handler.ts), loaded with const { app, btmOptions } = await import('@btm/darwaza-btm'); after the five environment variables are set. Never import @darwaza/api directly in replay.ts, and never edit anything under darwaza/.
Touch only the files in the card's "Files" list. Print exactly the card's lines.
The app import must be a dynamic import after the five environment variables are set.
Rule 3's four AWS_* dummy values are covered by AGENTS R36's carve-out (CONTRACTS 4.8 and 7.4): set them only in tools/cli/src/replay.ts, as the card says, and do not stop to ask about R36 for them.
CL5 asserts 0. If A-T10 is not on main yet, CL5 fails with 1: leave it failing and tell me; never change it to 1, skip or todo.
First write the test file and the replay.ts stub (it keeps the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/cli and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/cli, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run btm: print it for me.
At the end list the Windows replay check for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T12: "File GitHub issue" and the commit permalink (Fri 19:45–20:30 · ~45 min · PR title "B-T12 GitHub issue button")

**Why:** plan §2.1 step 10 (gate S1): a developer files the ticket as a GitHub issue in one click, and the failing line opens at the deployed commit. Issues are public and permanent, so the body carries fingerprints and counts only (plan §3.4, W6).

**Before you start:** B-T09b and B-T10 merged (due by 12:30 and 13:00; the Delete now button sits beside the issue link). A-T12 (`permalink`) is due merged at 18:00. Branch: `git fetch origin`, then `git switch -c b/B-T12-issue-button origin/main` (AGENTS R23), then `npm ci`. Open the PR by 20:10; Yuvraj merges it on a break or in the evening (Friday, B-C05), target 20:30 (F2 needs it).
- **If A-T12 is not merged at 19:45:** swap this card with B-T15: do B-T15 now and this card at 21:30 (the same 45 minutes; then the PR opens by 22:10 and Yuvraj merges it, target 22:30, F2). If A-T12 is still not merged at 21:30: do checkpoint 1 (it does not need `permalink`) and ask Sachin in the team chat; when A-T12 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. A-T12 merged`.

**Files (touch only these):**
- `apps/web/src/issue-url.ts` (new), `apps/web/test/issue-url.test.ts` (new; the cut step below may delete row UX4 and its `Step` type import)
- `apps/web/src/ticket/TicketPage.tsx`, `apps/web/src/copy.ts`

**Interfaces:**
- Consumes: CONTRACTS 4.7 `issueUrl` (exact); 4.1 `permalink`, `describe`, `stepText`; 3.3 `Step`; 3.5 `Capsule` (`signature`, `site`, `gitSha`, `fingerprints`); 3.7 `CauseReport` (`verdictText`, `headline`); 3.9 `Ticket`; 3.12 `GITHUB_REPO`; 5.1 `ticket-issue`; 8.4. From the repo: `sha7` in `ticket/view.ts`; the header (with **Delete now**), the Failure section and the Possible causes control line of `TicketPage.tsx`.
- Produces (4.7, exact): `export function issueUrl(ticket: Ticket, pageUrl: string, repo?: string): string;`. It passes `repo` on to `permalink(site, sha, repo)`, so one repo is used for both links (CONTRACTS 4.7).

**Behaviour:**
1. The title is `BTM: ` followed by `capsule.signature`. The URL is `` `https://github.com/${repo ?? GITHUB_REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}` ``.
2. The body is the lines of the 4.7 block, joined with `\n`, in this order: the intro line; empty; `**Signature:** ` + the signature in backticks; `**Where it failed:** ` + `permalink(site, gitSha, repo)` or `unknown`; `**Ticket:** ` + `pageUrl` + `#/ticket/` + id; empty; `**Input fingerprints**`; one `` - `<path>`: <describe(fp)> `` per fingerprint; empty; `**Steps (oldest first)**`; the step lines; empty; `**Possible causes:** ` + `analysis.verdictText` or `Not analysed yet.`; one `- <sentence>` per `analysis.headline` entry (none when `analysis` is null); empty; `**Replay on a laptop**`; `npm run btm -- pull <id>`; `npm run btm -- replay <id>`.
3. Step lines: `episode` null → one line `No steps were sent.`. Else `` `${k + i + 1}. ${stepText(step)}` `` for each kept step, where `i` is the kept step's index and `k` is the number of dropped steps (0 until rule 4).
4. **Length limit** (the last checkpoint; cut first if late): count the dropped steps from zero. While the whole URL is longer than 7,500 characters and steps remain, drop the oldest step (the count goes up by one) and rebuild. When the count is above zero, the line `(<count> older steps omitted)` comes right after `**Steps (oldest first)**`.
5. The body never contains a stand-in value, a canonical, `dbTape`, `probes` or anything from them (W6).
6. **TicketPage:**
   - In the header, next to **Delete now**: a link with `data-testid` `ticket-issue`, `aria-label` `File GitHub issue` (write no `data-btm-label` attribute), `target` `_blank` and `rel` `noopener noreferrer`, text `File GitHub issue`. Its `href` is `issueUrl` of the ticket with `analysis` set to the report on screen (else `ticket.analysis`), with the page's origin followed by its path (`location.origin` and `location.pathname`) as `pageUrl`.
   - The two `commit <sha7>` texts (in the Failure section, and in the control line of the Possible causes block) become links when `permalink(capsule.site, <that sha>)` is not null: a link with `target` `_blank` and `rel` `noopener noreferrer`, whose `href` is that permalink, holding `sha7` followed by ` ↗`. When it is null they stay plain text.
7. New `COPY` key: `fileIssue`.

**Tests:** `apps/web/test/issue-url.test.ts` (first line `/// <reference types="node" />`); it imports from `../src/issue-url.ts`. `T` is the 8.4 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/tickets/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `Ticket` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. A row that changes the ticket builds its own copy. `PAGE` is the string `'https://d111111abcdef8.cloudfront.net/'`. `body` is a local function in this test file (not in `test/fixtures/`), `body(u: string): string`: it takes the part of `u` after `&body=` (the empty string when there is none) and decodes it with `decodeURIComponent`. `U1` in the rows is the URL of row U1. Every call passes `'ORG/REPO'` as `repo` (Y-T01a sets `GITHUB_REPO` to the real slug, so the default would break U1). `BODY1` is the 27 lines below. Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only), and a helper the card names may live in the test file.

```text
Captured by Bug Time Machine. Fingerprints and counts only, no personal data.

**Signature:** `NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14`
**Where it failed:** https://github.com/ORG/REPO/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/apps/darwaza-api/src/auth/signin.ts#L14
**Ticket:** https://d111111abcdef8.cloudfront.net/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736

**Input fingerprints**
- `request.body.email`: email · 24 chars · 3 capitals (at word starts) · no edge spaces · Latin script · shape Xx+.Xx+@Xx+.x+

**Steps (oldest first)**
1. Opened /
2. Clicked "Sign in" (link)
3. Opened /signin
4. Entered "Email" (email: 24 chars · 3 capitals)
5. Clicked "Sign in" (button)
6. POST /api/app/signin → 404 in 187 ms
7. App flagged NO_SUCH_ID

**Possible causes:** Reproduced with stand-ins.
- Every replay with a capital letter in the email failed (8 kinds of change × 8 names = 64/64).
- Every replay with a space at either end failed (16/16).
- Every all-lowercase replay with no edge spaces passed (40/40).
- Length, domain, +tag and digits made no difference.

**Replay on a laptop**
npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736
npm run btm -- replay 4bf92f3577b34da6a3ce929d0e0e4736
```

| Test | Input | Exact expected output |
|---|---|---|
| U1 | `issueUrl(T, PAGE, 'ORG/REPO')` | starts with `https://github.com/ORG/REPO/issues/new?title=BTM%3A%20NO_SUCH_ID%20%40%20signIn` |
| U2 | `body(U1)` | contains none of `Ashok`, `ashok`, `Bhadra`, `bhadra` |
| U3 | `body(U1)` | contains `email · 24 chars · 3 capitals (at word starts)` and `npm run btm -- pull 4bf92f3577b34da6a3ce929d0e0e4736` |
| UX1 | `body(U1)`; `U1.length` | `=== BODY1` (27 lines, no final newline); `1844` |
| UX2 | `body(issueUrl({ ...T, episode: null }, PAGE, 'ORG/REPO'))` | contains `**Steps (oldest first)**\nNo steps were sent.\n\n**Possible causes:**` |
| UX3 | `body(issueUrl({ ...T, analysis: null }, PAGE, 'ORG/REPO'))` | contains `**Possible causes:** Not analysed yet.\n\n**Replay on a laptop**`; contains no line starting `- Every` |
| UX4 | `T` whose `episode` is a copy of `T.episode!` with `steps` = 50 × `{ kind: 'click', t: i, target: { role: 'button', label: 'A'.repeat(100), name: null, testId: null } }` (i = 0..49; the test declares this array with the type `Step[]`, a type-only import from `@btm/shared`) | URL length `7407`; the body has the line `(7 older steps omitted)` right after `**Steps (oldest first)**`; 43 lines start with a number and `. Clicked`; the first is `8. Clicked "` + 100 `A` + `" (button)` |
| UX5 | `T` with `capsule.site` = `null`, `capsule.signature` = `'NO_SUCH_ID @ unknown'` | URL starts with `https://github.com/ORG/REPO/issues/new?title=BTM%3A%20NO_SUCH_ID%20%40%20unknown&body=`; body contains `**Where it failed:** unknown` |
| UX6 | `issueUrl(T, PAGE, 'acme/btm')` | starts with `https://github.com/acme/btm/issues/new?`; body contains `https://github.com/acme/btm/blob/3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b/` |
| UX7 | `body(U1)` | contains none of `ACCT#`, `dbTape`, `probes`, `canonical`, `[DROPPED]` |

**Steps:**
- [ ] Tests and the stub (the stub keeps the parameter names and imports only the types its signature uses). `npm run typecheck` and `npm run lint` pass; the U and UX rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T12: GitHub issue url tests and stub
Changed:
- apps/web/test/issue-url.test.ts: U1–U3, UX1–UX7
- apps/web/src/issue-url.ts: issueUrl stub with the 4.7 signature
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> the U and UX rows fail with not implemented only
Please run:
  git add apps/web/src/issue-url.ts apps/web/test/issue-url.test.ts
  git status
  git commit -m "test(web): B-T12 pin the GitHub issue url"
  git push -u origin b/B-T12-issue-button
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1, 2, 3 and 5: every row passes except UX4 (the length limit comes last). These four rules are one slice of about 60 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T12: issue url title and body
Changed:
- apps/web/src/issue-url.ts: title, body, step lines, no stand-ins (rules 1, 2, 3 and 5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> U1–U3, UX1–UX3 and UX5–UX7 pass; UX4 still fails
Please run:
  git add apps/web/src/issue-url.ts
  git status
  git commit -m "feat(web): B-T12 issue url title and body"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 6 and 7. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T12: issue link and commit permalinks
Changed:
- apps/web/src/ticket/TicketPage.tsx: the File GitHub issue link and the permalinks (rule 6)
- apps/web/src/copy.ts: fileIssue (rule 7)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> every row passes except UX4; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T12 issue link and commit permalinks"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4, the length limit: UX4 passes. **Cut first if late:** if this checkpoint is not green by 20:00 (22:00 if this card was swapped with B-T15), do the cut step below instead. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T12: issue url length limit
Changed:
- apps/web/src/issue-url.ts: the length limit (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> U1–U3 and UX1–UX7 pass; npm run check -> exit 0, ℹ fail 0
Please run:
  git add apps/web/src/issue-url.ts
  git status
  git commit -m "feat(web): B-T12 issue url length limit"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Cut step, only if checkpoint 4 is not green by 20:00 (22:00 if swapped with B-T15), in its place. Card-directed test change:** you run `git restore apps/web/src/issue-url.ts` to drop the unfinished rule 4 edits and write `cut UX4` to the AI; the AI deletes row UX4, and only that row, from `apps/web/test/issue-url.test.ts`, together with `Step` in that file's type-only import from `@btm/shared` (only UX4 uses it; an unused import fails `npm run typecheck` and `npm run lint`), runs the same checks (`npm run check` must exit 0), and posts CHECKPOINT 4 with the title `UX4 cut until the length limit lands`, `Changed: - apps/web/test/issue-url.test.ts: UX4 deleted (card-directed test change)`, the Checked line filled in, and `git add apps/web/test/issue-url.test.ts`; the commit message is `test(web): B-T12 drop UX4 until the length limit lands`. Then you open the PR and say in it that rule 4 and UX4 follow in `b/B-T12-fix-issue-length`, in Saturday's 10:30–11:00 fix slot (B-C08): rule 4 plus row UX4 exactly as this card writes them.
- [ ] You, not the AI: open the PR "B-T12 GitHub issue button" by 20:10, or 22:10 if swapped with B-T15 (`gh pr create --base main --web`), with the browser check; request Sachin. Yuvraj merges it on a break or in the evening (Friday, B-C05), target 20:30, or 22:30 if swapped (F2).

**Done when:** `npm run check` exits 0; U1 to U3 and UX1 to UX7 pass (UX4 only if checkpoint 4 was done). Mock check (you run these, never the AI: a freshly restarted `npm run mock` in one terminal; in a second terminal `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`): on `http://localhost:5173/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736`, **File GitHub issue** opens GitHub's "New issue" form in a new tab with the title `BTM: NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14` and the BODY1 text (with the repo `Yuvii2109/darwaza`, because `GITHUB_REPO` is `Yuvii2109/darwaza`, so the form is `https://github.com/Yuvii2109/darwaza/issues/new?...`; and with `http://localhost:5173/` as the page). If GitHub says issues are turned off for that repo, tell Yuvraj (he turns on Issues in the Settings of `Yuvii2109/darwaza`). **Close that tab without submitting.** `3f9c2e1 ↗` opens `https://github.com/Yuvii2109/darwaza/blob/3f9c2e1…/apps/darwaza-api/src/auth/signin.ts#L14` (404 on GitHub is expected for the sample sha; a real ticket on `btm-a` after A-T10 opens line 14 of Darwaza's `signin.ts`).

**Do NOT:** submit a real issue during testing; add the stand-ins table or tape "for context"; shorten the body by cutting anything but steps; call `window.open` (a plain link is enough).

**If stuck (after 2 failed attempts):** UX1 differs only in the repo: a call forgot the `'ORG/REPO'` argument, or `permalink` was not given `repo`. (`'ORG/REPO'` is a test value only, on purpose different from `GITHUB_REPO` (`'Yuvii2109/darwaza'`); keep it exactly, because the lengths in UX1 and UX4 depend on it.) UX4 length differs: measure the length of the **encoded** URL, not the body.

**Prompt for your AI (paste as is):**

```text
Task B-T12 from docs/PLAN-B-frontend.md (card "B-T12: "File GitHub issue" and the commit permalink").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.2, 2.4, 3.3, 3.5, 3.7, 3.9, 3.12 (GITHUB_REPO), 4.1 (permalink.ts and describe.ts), 4.7 (issue-url.ts), 5.1 and 8.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/TicketPage.tsx (its header with Delete now, the Failure section and the control line of the Possible causes block), sha7 in apps/web/src/ticket/view.ts, and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. The body must match BODY1 character for character. Copy every UI string and attribute exactly from the card.
First write the U and UX tests and the issue-url.ts stub (it keeps the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
If I write "cut UX4", do the card's cut step instead of checkpoint 4: delete row UX4 only, plus the Step type import that only UX4 uses, as the card says.
If I write "restore UX4, then rule 4 only" (the Saturday fix branch), do only this instead of the card's Steps: add row UX4 back exactly as the card's table gives it, with Step back in the type-only import from @btm/shared, and post CHECKPOINT 1 titled "restore UX4" (Changed: apps/web/test/issue-url.test.ts; Checked: npm run typecheck -> exit 0, npm run lint -> exit 0, npm test -w @btm/web -> UX4 fails until rule 4; git add apps/web/test/issue-url.test.ts; commit message test(web): B-T12 restore UX4; first push git push -u origin b/B-T12-fix-issue-length); then do rule 4 and post the card's CHECKPOINT 4 block as CHECKPOINT 2.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list the browser check for me (I close the GitHub tab without submitting) and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C06: web build on `btm-live` and gate F2 (Fri 20:30–21:30, F2 by 22:30 · no PR)

Plan §8 Friday gives you the web build on `btm-live`. Sachin deploys the stack itself (A-T13a); you never run `npm run deploy` on `btm-live` (R32).

- [ ] Wait for Sachin's `Deployed btm-live at <sha>` in the chat (A-T13a step 3; due by 20:30). A line that ends in `(no CDN yet)` is not the signal: Sachin posts it when B-T11a or B-T11b is not merged yet. Wait for the plain `Deployed btm-live at <sha>` line, which he posts after he redeploys with the CDN block. Meanwhile start B-T15 (the README needs no deploy). Not posted at 20:45: ask Sachin in the team chat and keep working on B-T15. Still not posted at 21:45: post `F2 (web): waiting for btm-live` and go on with B-T15; with no deploy by 22:30, F2 counts as failed (the Post step below).
- [ ] In your normal clone (if you started B-T15 while waiting, commit at its next checkpoint first, so the tree is clean): `git switch main`, `git pull`, `npm ci`; `git status` clean; `git rev-parse HEAD` = Sachin's `<sha>` (if not, `git pull` and `npm ci` again, or ask which commit he deployed). If you started B-T15, switch back to `b/B-T15-readme` afterwards and run `npm ci` before you go on with it.
- [ ] `npm run deploy-web -- --stack btm-live` → `Web deployed: https://<id>.cloudfront.net`. If it fails for 30 minutes, Sachin runs it from his fresh clone (A-T13a step 5); you send him the error line. If the arguments after `--` do not reach the script (it complains about a missing or other stack instead of `btm-live`), run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.
- [ ] The `deploy-web` line above is DW6 (B-T11b). Run CDN5 (B-T11a): its `describe-stacks` command on `btm-live` lists `WebBucketName`, `DistributionId` and `WebUrl`. Then B-T11b's Done-when checks on `WebUrl` (200 and `text/html` on `/`, a JavaScript type on one asset, no console error). Invalidation can take a few minutes: retry before calling it a failure.
- [ ] **F2, with Sachin on a call, twice, each in a new signed-out InPrivate window on `WebUrl`** (A-T13b step 6): sign up `test.user@example.com` (409 is fine on the second run); sign in `Test.User@Example.com` → `No account with this email`; the consent preview has no real email; **Send to developers**; **Open the developer's ticket** shows steps, fingerprint, stand-ins, tape, probe and `signin.ts:14`; **Find causes** fills the table; **Delete now** → the 404 view. Make a third, undeleted ticket and give Sachin its ref (A-T13b step 7).
- [ ] Post: `Web deployed: <WebUrl>` and `F2 (web): pass` or `F2 (web): fail: <one line>`. If F2 fails at 22:30, plan §8: all three work on MVP-core Sat 09:00–11:00, S1 moves to 13:00, stretch items 4 to 7 are cut.

**Done when:** the web build is live from the same commit as the stack, and the F2 line is in the chat.

### B-T15: README skeleton and bug provenance (Fri 21:30–22:30 · ~60 min · PR title "B-T15 README skeleton")

**Why:** plan §8 Friday and §11. Judges read the README first; every later section (B-T23, A-T25a, A-T25b) fills a heading that exists from tonight. The provenance table shows that each of Darwaza's six deliberate bugs (listed in Darwaza's own `docs/BUGS.md`) copies a mistake real users reported in public. Never write in README.md or docs/bug-provenance.md that the bugs are "not planted" or accidental.

**Before you start:** B-C06 done, or waiting on Sachin (B-C06 says to start this card while you wait). Branch: `git fetch origin`, then `git switch -c b/B-T15-readme origin/main` (AGENTS R23), then `npm ci`. This is a docs-only card: no tests, two `docs(...)` commits; a card whose own COMMIT 1 is `docs` starts with that commit (AGENTS R25 item 1, REVIEW-CHECKLIST 6), so this is not a conflict. Open the PR by 22:30; it must merge by Sat 09:00.
- **If F2 needs a fix** (B-C06): do the fix first. Then write `rule 1 only` to the AI: it does rule 1 and stops after CHECKPOINT 1; you check RM1 and RM3 on `README.md` and open the PR by 22:30 with the line `Rule 2 (docs/bug-provenance.md) follows in b/B-T15-fix-provenance.` Rule 2 then goes on `b/B-T15-fix-provenance` (`git fetch origin`, `git switch -c b/B-T15-fix-provenance origin/main`, `npm ci`) in Saturday's 10:30–11:00 fix slot (B-C08): paste this card's prompt and write `rule 2 only`; its first push is `git push -u origin b/B-T15-fix-provenance`. Open its PR "B-T15 fix provenance" (`gh pr create --base main --web`) as soon as CHECKPOINT 2 is committed; it does not gate S1 and must merge before B-T23 starts (20:00, or 21:10 if B-T22b is kept).
- **If the `WebUrl` is not known yet** (B-C06 still waiting, or this card swapped with B-T12 to 19:45): the AI writes the line as `Live: <WebUrl>` exactly. Give it the URL as soon as B-C06 posts it; it fills the line in at its next checkpoint, and `README.md` then joins that checkpoint's Changed and `git add` lines. If no checkpoint is left, B-T23 fills it in.

**Files (touch only these):** `README.md` (root), `docs/bug-provenance.md` (new).

**Interfaces:** consumes the facts copied into rules 1 and 2 (the judge steps of plan §11 item 2 and the report links of plan §6.3); CONTRACTS 1.4 (README: each person edits only their own sections), the BTM repo slug `Yuvii2109/bug-time-machine` for the badge (it is NOT `GITHUB_REPO`, which is `Yuvii2109/darwaza`), 4.8 (commands), 5.3.11 (bug titles); the `WebUrl` from B-C06.

**Behaviour:**
1. **`README.md` skeleton**, these headings in this order (plan §11), each followed by the content named here (if a root `README.md` already exists, this replaces its content):
   1. `# Bug Time Machine`, then the line `Re-run your users' bugs, with fake values that still break the same way. Built on AWS.`, then `Live: <WebUrl>` (the real `https://<id>.cloudfront.net` from B-C06; see Before you start if it is not known yet), `Video:` (added Sunday by Yuvraj) and the CI badge `![ci](https://github.com/Yuvii2109/bug-time-machine/actions/workflows/ci.yml/badge.svg)` (the BTM repo). Never use `GITHUB_REPO` here: it is `Yuvii2109/darwaza`, and that badge would silently show Darwaza's CI.
   2. `## Judge this in 90 seconds`: these five numbered steps, word for word (plan §11 item 2), as a Markdown numbered list in README.md (the fence below only shows the exact text; do not copy the fence):
      ```text
      1. Open the live URL. Sign up with a made-up lowercase email, e.g. `test.user@example.com`. "Already registered" is fine.
      2. Sign in as `Test.User@Example.com`. You get "No account".
      3. The consent preview shows what developers get: no real email anywhere. Click **Send to developers**, then "Open the developer's ticket".
      4. Click "Find causes" to see the table.
      5. Optional: the "Crash it yourself" playground (one card per built bug).
      ```
   3. `## The problem`, `## Architecture`, `## Privacy design`, `## How "possible causes" works`: each with one HTML comment line naming its writer: `<!-- B-T23 (Samarth): problem and comparison -->`, `<!-- B-T23 (Samarth): diagram; A-T25a (Sachin): service table -->`, `<!-- A-T25a (Sachin) -->`, `<!-- A-T25b (Sachin) -->`.
   4. `## Bug provenance`: one sentence `Each bug is the same line or the same class of mistake as a public report. Details: [docs/bug-provenance.md](docs/bug-provenance.md).` and the short table `| # | Bug | Reports | How close |` with row 1 now: `1`; `#1 Capital letters in the email: 'No account'` (its 5.3.11 title); the three #1 links of rule 2 as Markdown links named `supabase/auth-js#435`, `danilop/LambdAuth#31` and `Reactive-Resume#1740`; `same class`. Rows for other bugs are added by B-T23 once BTM shows them live and they pass S2 (all six bugs already exist in Darwaza).
   5. `## Replay on your laptop`: exactly three commands, each on its own line, with `<ref>` (the commands of the 4.8 hero example; no other line): `npm run btm -- pull <ref>`, `npm run btm -- replay <ref>` (any OS, plain Node), and `sam build --build-in-source && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json` (Mac or Linux with Finch).
   6. `## Add it to your app`: `<!-- B-T23 (Samarth): the three install lines -->`.
   7. `## Honesty / Known limits`: `<!-- A-T25a (Sachin) -->`. `## Cost so far`: `<!-- A-T25b (Sachin) -->`. (These are the section names of plan §11 and CONTRACTS 10.2, so A-T25a and A-T25b find them.)
   8. `## AI tools used`: only the comment line `<!-- JOB-README (Yuvraj, Sun 17:00): AI tools table (plan §11 item 12) and the research line (item 13) -->`. Yuvraj writes that table and the Darwaza disclosure line (Darwaza built Dec 9–16 by Yuvraj with Claude Code in its own repo, tag `pre-event-2026-12-16`; all BTM code and every integration line written Dec 17–20; `demo/fixed` made at the event) on Sunday (PLAN-Y JOB-README), so you do not write them here. Your row there names Gemini 4 Hydrogen (very high reasoning) in Google Antigravity and GPT Luna 6.x in GitHub Copilot, on Pro plans we already own; you check it when he asks.
   9. `## Who built what`: a table `| Who | Built |` with three rows: `Yuvraj` → `capture (withTimeMachine), AWS plumbing, deploy scripts, CloudWatch privacy proof; the Darwaza demo app, built Dec 9–16 before the event with Claude Code in its own repo (tag pre-event-2026-12-16)`; `Sachin` → `stand-in engine, causes engine, AnalyzeFn, Bedrock wording, the live stack`; `Samarth` → `browser SDK, BTM web shell around the Darwaza UI, consent preview, ticket page, CloudFront hosting, CLI`. PR links are added in B-C15.
   10. Last line: `License: MIT`.
2. **`docs/bug-provenance.md`**: title `# Bug provenance`, one table with the columns `| # | Our bug | Upstream reports | Upstream code or behaviour | Upstream fix | How close |` and six rows, with exactly these links (from plan §6.3; each as a Markdown link named as here); `Our bug` is the bug's 5.3.11 title:
   - #1 → reports supabase/auth-js#435 `https://github.com/supabase/auth-js/issues/435`, danilop/LambdAuth#31 `https://github.com/danilop/LambdAuth/issues/31`, Reactive-Resume#1740 `https://github.com/reactive-resume/reactive-resume/issues/1740`; behaviour "email compared with different casing on two paths"; how close `same class`.
   - #2 → actualbudget/actual#6794 `https://github.com/actualbudget/actual/issues/6794` (fix: PR #6795 `https://github.com/actualbudget/actual/pull/6795`), CiviCRM CRM-17647 `https://issues.civicrm.org/jira/browse/CRM-17647`; behaviour "`parseFloat` of a grouped number"; `same class`.
   - #3 → react-big-scheduler#268 `https://github.com/StephenChou1017/react-big-scheduler/issues/268`, SO 10830357 `https://stackoverflow.com/questions/10830357/javascript-toisostring-ignores-timezone-offset`, react-datepicker#1018 `https://github.com/Hacker0x01/react-datepicker/issues/1018`; behaviour "`toISOString()` date used as the local date"; `same class`.
   - #4 → Rocket.Chat#26365 `https://github.com/RocketChat/Rocket.Chat/issues/26365` (fixed by #26652; no link given), wekan#1703 `https://github.com/wekan/wekan/issues/1703`; behaviour "imported rows lack a field new code assumes"; `same line`.
   - #5 → stenciljs/core#6643 `https://github.com/stenciljs/core/issues/6643`, medplum#5160 `https://github.com/medplum/medplum/issues/5160`, SO 23223718 `https://stackoverflow.com/questions/23223718/failed-to-execute-btoa-on-window-the-string-to-be-encoded-contains-characte`, backstage#4276 `https://github.com/backstage/backstage/issues/4276`; behaviour "`btoa(JSON.stringify(...))` on text above U+00FF"; `same line`.
   - #6 → disposable-email-domains#980 `https://github.com/ivolo/disposable-email-domains/issues/980` and #993 `https://github.com/ivolo/disposable-email-domains/issues/993`, the Figma forum thread `https://forum.figma.com/report-a-problem-6/false-positive-domain-block-signups-from-this-email-domain-are-forbidden-for-zamana-com-legitimate-corporate-domain-56448`; behaviour "`disposable.includes(domain)` on a stale list"; `same line`.
   - **Upstream fix column:** fill it only from what you read in each linked thread tonight. Where the thread links no fix, write `no fix linked in the report`. Never guess.
   - The table has exactly these six columns and keeps all six rows; it has no `Built` column. After S2, B-T23 adds one line below the table, `Shown live with BTM: #1, #<n>, …`, and B-C15 keeps that line correct. B-T23 and B-C15 use this exact text.
   - Right below the table, one line: `Where each bug lives in Darwaza: https://github.com/Yuvii2109/darwaza/blob/619c1d80cf2df67ee763d3699155ec40bcad1699/docs/BUGS.md` (Darwaza's own list of its six bugs, at the pinned commit).
3. No real person's data, no employer, no account id, and no email address except the two of the judge steps, `test.user@example.com` and `Test.User@Example.com` (none of the fictional persona's).

**Checks** (by hand):

| Check | Input | Exact expected output |
|---|---|---|
| RM1 | GitHub's rendered `README.md` on your branch | 13 headings (1 `#`, 12 `##`) in the order of rule 1; the badge renders (after merge) |
| RM2 | every link in `docs/bug-provenance.md` | opens the named report (click each once) |
| RM3 | `Select-String -Path README.md, docs/bug-provenance.md -Pattern "@"` | only `@example.com` and `@Example.com` addresses |

**Steps:**
- [ ] Rule 1 (a `docs` first commit; see Before you start). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T15: README skeleton with the judge path
Changed:
- README.md: the rule 1 headings, lines and placeholder comments, in order
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed); checked by reading against rule 1; you check RM1 on GitHub after the push
Please run:
  git add README.md
  git status
  git commit -m "docs(readme): B-T15 README skeleton with the judge path"
  git push -u origin b/B-T15-readme
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 and 3; RM1 to RM3. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T15: bug provenance table
Changed:
- docs/bug-provenance.md: the rule 2 table with six rows (Upstream fix cells left for you)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed); RM3 Select-String -Path README.md, docs/bug-provenance.md -Pattern "@" -> only @example.com and @Example.com addresses; you check RM1 and RM2 by hand
Please run:
  git add docs/bug-provenance.md
  git status
  git commit -m "docs(docs): B-T15 bug provenance table"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T15 README skeleton" by 22:30 (`gh pr create --base main --web`); request Sachin. He approves tomorrow morning if he is busy with F2; it must merge by Sat 09:00.

**Done when:** RM1 to RM3 pass; the PR is open by 22:30 and merged by Sat 09:00.

**Do NOT:** invent an upstream fix, a star count or a quote; write marketing words ("revolutionary", "seamless"); describe features that are not built yet as if they work.

**If stuck (after 2 failed attempts):** a link is dead: keep the row, write `(link no longer opens on Dec 18)` after it, and tell Yuvraj on Saturday.

**Prompt for your AI (paste as is):**

```text
Task B-T15 from docs/PLAN-B-frontend.md (card "B-T15: README skeleton and bug provenance").
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers README.md or docs/). Then read docs/CONTRACTS.md section 0 and sections 1.4 (README.md row), 2.4, 4.8 (the pull and replay commands) and 5.3.11 (the bug titles). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on the root README.md if one exists. For the CI badge use only the BTM repo slug Yuvii2109/bug-time-machine, as the card gives it; never use GITHUB_REPO (it is Yuvii2109/darwaza, the Darwaza repo). Never write that the bugs are "not planted" or accidental: Darwaza carries its six bugs on purpose.
plan.md is not in the repo: every step, fact and link you need is written in the card. Use only those; never add a link, a fix, a star count or a quote the card does not give, and leave the "Upstream fix" cells for me to fill from the threads.
Touch only README.md and docs/bug-provenance.md. Write exactly the headings, lines and table columns the card gives, in its order. Plain, short sentences; no marketing words.
If I write "rule 1 only", do rule 1 and stop after CHECKPOINT 1. If I write "rule 2 only", do only rule 2 and post CHECKPOINT 2.
Before each checkpoint, run npm run typecheck and npm run lint (this card changes no code; both must still exit 0) and, before CHECKPOINT 2, the RM3 Select-String line; show the output and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
At the end draft the PR description.
```

### B-C07: Saturday standup and Yuvraj's audit (Sat 08:30–09:00 · ~30 min · no PR)

- [ ] `git switch main`, `git pull`, `npm ci`, `npm run check` → exit 0. `npm run deploy` (your `btm-b` now matches Saturday's `main`).
- [ ] Read Yuvraj's post-merge review of Friday's PRs (REVIEW-CHECKLIST §10). For each finding on your PRs: blockers first, each as its own small PR on `b/<ID>-fix-<slug>` (`git fetch origin`, `git switch -c b/<ID>-fix-<slug> origin/main`, `npm ci`; commit `fix(<scope>): <ID> <what>`), before any STRETCH work.
- [ ] Post: `Done Fri: <IDs>`; `Today: fixes, B-T16, phone check, S1; then STRETCH B-T17 to B-T22b in card order, the pin script (B-T21c) and the README draft (B-T23)`; `Blocked: <none or what>`. From today Yuvraj or Sachin approves your PRs (REPO-SETUP 6.5); Yuvraj merges them. In that STRETCH range, B-T19 and B-T20 no longer build anything (Darwaza already has the Pay dues and guest screens): each is a short hand check with no branch and no PR, the rest of its slot is buffer, and every other card keeps its written time.
- [ ] Note the S1 time (11:00) and who checks what: you post the web part (B-C09).

**Done when:** `main` is green on your machine, `btm-b` is deployed from it, and the three lines are posted.

### B-T16: Bedrock wording chip (Sat 09:00–10:00 · ~60 min · PR title "B-T16 Bedrock chip")

**Why:** plan §2.1 step 8 (gate S1): Bedrock rewords the table for the product team, and the page shows the exact input it was given, so nobody has to trust the model. A rejected or missing wording hides the block: the headline sentences already on the page are the template text.

**Before you start:** B-C07 done. A-T11b (`wording` in reports, merged Fri 17:00) on `main`; Sachin posted an analysed `btm-a` ticket ref (A-T11b step 7). Branch: `git fetch origin`, then `git switch -c b/B-T16-bedrock-chip origin/main` (AGENTS R23), then `npm ci`. Open the PR by 09:40; it must merge by 10:00 (B-C08 checks it on `btm-live`).

**Files (touch only these):**
- `apps/web/src/ticket/BedrockChip.tsx` (new), `apps/web/src/ticket/causes.ts` (add helpers), `apps/web/test/causes.test.ts` (add rows)
- `apps/web/src/ticket/TicketPage.tsx`, `apps/web/src/copy.ts`

**Interfaces:**
- Consumes: CONTRACTS 3.7 `CauseReport` (`wording`, `totalReplays`, `sentence`), `BedrockWording`, `BedrockInput`; 4.6; 8.3. From the repo: `replaysLine` in `ticket/causes.ts` and the Possible causes block of `TicketPage.tsx`.
- Produces (Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), in `ticket/causes.ts`): `showWording(report: CauseReport): boolean`, `bedrockChipText(report: CauseReport): string`, `bedrockInputText(report: CauseReport): string | null`.

**Behaviour:**
1. `showWording(r)` is true exactly when `r.wording` is not null, its `accepted` is `true` and its `reply` is not null; else false.
2. `bedrockChipText(r)` returns `Worded by Amazon Bedrock · checked against <totalReplays> replays`, with `r.totalReplays` in place of `<totalReplays>`.
3. `bedrockInputText(r)` returns the JSON text of `r.wording.input` with a 2-space indent (what `JSON.stringify(input, null, 2)` gives) when `wording` is not null, else `null`.
4. **TicketPage**, inside Possible causes, right after the paragraph with `replaysLine`, only when `showWording(report)` is true (`BedrockChip.tsx` holds the button and the toggled part):
   - a level-3 heading `For the product team`;
   - a blockquote holding `wording.shown`;
   - a button with `data-testid` `ticket-bedrock-chip` (internal choice, following the `<screen>-<field>` pattern of CONTRACTS 5.1) and the text `bedrockChipText(report)`; its `aria-expanded` is `true` while the input is shown, else `false`;
   - clicking it toggles a preformatted block (`pre`) with `data-testid` `ticket-bedrock-input` (internal choice) holding `bedrockInputText(report)` and, under it, a paragraph `Model: <modelId> · <ms> ms` (the `modelPrefix` text, then `wording.modelId`, ` · `, `wording.ms` and ` ms`).
   When `showWording` is false the whole block is absent (plan §8 S1 fallback).
5. New `COPY` keys:

   | Key | Text |
   |---|---|
   | `productTeamHeading` | `For the product team` |
   | `modelPrefix` | `Model: ` (with the trailing space) |

**Tests:** add to `apps/web/test/causes.test.ts` (it already starts with `/// <reference types="node" />` and imports from `../src/ticket/causes.ts`). `R` is the 8.3 sample (its `wording.accepted` is `true`): each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/reports/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `CauseReport` (CONTRACTS 2.4); never at module top level. `W` is that test's `R.wording` with a type assertion to `BedrockWording` (a type-only import from `@btm/shared`; the 8.3 `wording` is not null), so a copy made from `W` keeps every field required. A row that changes the report builds its own copy; never change `R`.

| Test | Input | Exact expected output |
|---|---|---|
| BC1 | `showWording(R)` | `true` |
| BC2 | `showWording({ ...R, wording: null })`; `showWording({ ...R, wording: { ...W, accepted: false, rejectedBecause: 'number 12 is not in the table', shown: R.sentence } })`; `showWording({ ...R, wording: { ...W, reply: null, accepted: false, rejectedBecause: 'timeout after 4000 ms', shown: R.sentence } })` | `false`; `false`; `false` |
| BC3 | `bedrockChipText(R)` | `'Worded by Amazon Bedrock · checked against 123 replays'` |
| BC4 | `bedrockInputText(R)?.split('\n').slice(0, 3)`; `bedrockInputText({ ...R, wording: null })` | deep-equals `['{', '  "field": "email",', '  "verdict": "reproduced",']`; `null` |

**Steps:**
- [ ] Tests and the stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; the BC rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T16: Bedrock chip tests and stubs
Changed:
- apps/web/test/causes.test.ts: BC1–BC4 added
- apps/web/src/ticket/causes.ts: stubs for showWording, bedrockChipText, bedrockInputText
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> BC1 to BC4 fail with not implemented only; the CV rows still pass
Please run:
  git add apps/web/src/ticket/causes.ts apps/web/test/causes.test.ts
  git status
  git commit -m "test(web): B-T16 pin the Bedrock chip rules"
  git push -u origin b/B-T16-bedrock-chip
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: BC1 to BC3 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T16: when to show the wording, and the chip text
Changed:
- apps/web/src/ticket/causes.ts: showWording, bedrockChipText (rules 1 and 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> BC1–BC3 pass; BC4 still fails with not implemented
Please run:
  git add apps/web/src/ticket/causes.ts
  git status
  git commit -m "feat(web): B-T16 when to show the wording, and the chip text"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3: BC4 passes. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T16: the Bedrock input text
Changed:
- apps/web/src/ticket/causes.ts: bedrockInputText (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> BC1–BC4 pass
Please run:
  git add apps/web/src/ticket/causes.ts
  git status
  git commit -m "feat(web): B-T16 the Bedrock input text"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4 and 5. `npm run check`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T16: for-the-product-team block with the input
Changed:
- apps/web/src/ticket/BedrockChip.tsx: the chip and the input toggle (rule 4)
- apps/web/src/ticket/TicketPage.tsx: the For the product team block (rule 4)
- apps/web/src/copy.ts: productTeamHeading, modelPrefix (rule 5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> BC1–BC4 pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/BedrockChip.tsx apps/web/src/ticket/TicketPage.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T16 for-the-product-team block with the input"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T16 Bedrock chip" by 09:40 (`gh pr create --base main --web`), with the mock check; request Yuvraj or Sachin. It must merge by 10:00.

**Done when:**
- `npm run check` exits 0; BC1 to BC4 pass.
- Mock (you run these, never the AI: `npm run mock` in one terminal; in a second terminal `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`): on `http://localhost:5173/#/ticket/4bf92f3577b34da6a3ce929d0e0e4736`, after **Find causes**, `For the product team`, the quoted 8.3 reply, the chip `Worded by Amazon Bedrock · checked against 123 replays`; clicking it shows the JSON input and `Model: apac.amazon.nova-micro-v1:0 · 812 ms`.
- Live on `btm-a` (you): stop `npm run dev`, set `$env:BTM_API_URL = "<btm-a ApiUrl>"`, run `npm run dev` again and open `http://localhost:5173/#/ticket/<Sachin's ref>` → the chip appears, or the block is absent with `"accepted":false` (both are correct; say which in the PR).
- After the merge (you, never the AI): `git switch main`, `git pull`, `npm ci`, `npm run deploy-web -- --stack btm-live` → `Web deployed: …` (the web half of S1). If the arguments after `--` do not reach the script, run the same line with `npm.cmd` (START-HERE 4).

**Do NOT:** show `reply` when `accepted` is false; show `rejectedBecause` to users; edit the wording text; call Bedrock from the browser.

**If stuck (after 2 failed attempts):** the chip never shows live: check the analyze response in Network for `"wording":null` (Bedrock not called: verdict not `reproduced` or Sachin's stack has no model id); tell Sachin with the ref only.

**Prompt for your AI (paste as is):**

```text
Task B-T16 from docs/PLAN-B-frontend.md (card "B-T16: Bedrock wording chip").
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.7 (CauseReport, BedrockInput, BedrockWording), 4.6 and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/causes.ts (replaysLine), apps/web/test/causes.test.ts, apps/web/src/ticket/TicketPage.tsx (the Possible causes block) and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. Copy every UI string and attribute exactly from the card.
First add the BC1 to BC4 tests and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list the mock and live checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C08: judge path on a phone (Sat 10:00–10:30 · ~30 min · no PR; fixes 10:30–11:00)

- [ ] Your own phone (Chrome on Android or Safari on iOS), a private tab, `WebUrl` of `btm-live` (after B-T16's `deploy-web`). Type the emails by hand; a keyboard that capitalises the first letter still gives a hero capture.
- [ ] Walk README steps 1 to 5. Check each, and note fails as `<screen>: <what>`. A fail on a Darwaza screen (Landing, Sign up, Sign in, Home, Pay society dues, Pre-approve a guest, Guest pass: everything inside `.darwaza` except BTM's own Report a problem footer) is posted as `<screen>: <what> (Darwaza, frozen)` and goes to Sachin for Honesty / Known limits. It is never fixed: `darwaza/` is read-only, and Darwaza's own buttons and inputs are already 44 to 48 px tall.
  1. Text is readable without zooming; no sideways scroll of the whole page.
  2. Every button and link is easy to tap (about 44 px tall).
  3. The consent dialog fits the screen and scrolls inside itself; Send and Delete are reachable.
  4. The causes table scrolls sideways inside its own box, not the page.
  5. **File GitHub issue** opens GitHub (close it without submitting).
- [ ] No screenshot that shows notifications, contacts or anything personal.
- [ ] **10:30–11:00 fixes:** branch: `git fetch origin`, then `git switch -c b/B-C08-fix-mobile origin/main` (AGENTS R23), then `npm ci`. Touch only `apps/web/src/styles.css`, and only with selectors that match BTM's own elements. For example: `[data-testid="causes-table"]` made a horizontally scrollable block; BTM's own buttons and links (ticket page, playground, consent dialog, `[data-testid="app-report"]`) at least 44 px tall; the consent dialog at most 90% of the screen height, scrolling inside itself. Never use a bare `button`, `a`, `input` or `select` selector, a `.darwaza ...` selector, or a selector for a Darwaza test id (the list in `darwaza/docs/SEAMS.md`, for example `landing-signin`, `signin-submit`). One commit per fix, `fix(web): B-C08 <what>`, each after `npm run check` exits 0. Open the PR "B-C08 mobile fixes" by 10:40 (`gh pr create --base main --web`); Yuvraj or Sachin approves; it must merge by 11:00 (S1). After the merge: `git switch main`, `git pull`, `npm ci`, `npm run deploy-web -- --stack btm-live` again (if the arguments after `--` do not reach the script, use `npm.cmd`, START-HERE 4).
- [ ] **Only if B-T12's length limit was cut on Friday:** in the same slot, right after the mobile-fixes PR is open, run `git fetch origin`, then `git switch -c b/B-T12-fix-issue-length origin/main` (AGENTS R23), then `npm ci`. Paste B-T12's prompt and write `restore UX4, then rule 4 only`. The AI restores row UX4 (commit `test(web): B-T12 restore UX4`; its first push is `git push -u origin b/B-T12-fix-issue-length`), then writes rule 4 of B-T12, the length limit (commit `feat(web): B-T12 issue url length limit`), both exactly as B-T12 writes them. Open the PR "B-T12 fix issue length" by 10:50 (`gh pr create --base main --web`); Yuvraj or Sachin approves. It does not gate S1 (the hero issue link works without the length limit, UX1), so it must merge by 11:45, during B-T17. After the merge: `git switch main`, `git pull`, `npm ci`, `npm run deploy-web -- --stack btm-live` again.
- [ ] The same slot also takes B-T15's rule 2 (only if it was deferred), on its own branch, as B-T15 says. Order: the mobile fixes first, then B-T12's length limit, then B-T15's rule 2.

**Done when:** the five checks pass on the phone, or the fixes are merged and re-checked.

### B-C09: gate S1, web part (Sat 11:00 · ~15 min · no PR)

- [ ] On `btm-live`, signed-out InPrivate window: a fresh hero capture → Send → ticket → **Find causes** → table; the Bedrock block with its input (or absent, the accepted fallback); **File GitHub issue** opens the pre-filled form (do not submit); `<sha7> ↗` opens `https://github.com/Yuvii2109/darwaza/blob/<sha>/apps/darwaza-api/src/auth/signin.ts#L14` at line 14. `<sha>` is the Darwaza submodule commit the stack runs (GitSha is `git -C darwaza rev-parse HEAD`), not the BTM commit in Sachin's `Deployed btm-live at <sha>` line. Its first 7 characters equal the sha that `git submodule status` prints for `darwaza` (`619c1d8`, the pinned Darwaza commit).
- [ ] B-C08 passed.
- [ ] Post `S1 (web): pass` or `S1 (web): fail: <one line>`. **Nothing marked STRETCH starts before this line is posted and the team calls S1.**

**Done when:** the S1 line is posted.

### B-T17: honest card (Sat 11:00–11:45 · ~45 min · PR title "B-T17 honest card")

**STRETCH: start only after gate S1.**

**Why:** bug #6 (plan §6.3): when no change of fake values explains the failure, the page says it needs the real value instead of guessing. It is the video's end card (2:32–2:44).

**Before you start:** S1 called. B-T16 merged (due 10:00; it edits the same `causes.ts`, `causes.test.ts` and `TicketPage.tsx`). Branch: `git fetch origin`, then `git switch -c b/B-T17-honest-card origin/main` (AGENTS R23), then `npm ci`. If B-T16's PR is still open at 11:00, **Stack on `b/B-T16-bedrock-chip`** instead: `git switch -c b/B-T17-honest-card b/B-T16-bedrock-chip`, then `npm ci`; when B-T16 merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T16 merged`; open this PR only after B-T16 has merged. A-T15 (`report.honest`) is due merged at 11:45: the unit work does not need it, and the live check in Done when waits for it. Open the PR by 11:25; it must merge by 11:45.

**Files (touch only these):**
- `apps/web/src/ticket/HonestCard.tsx` (new), `apps/web/src/ticket/causes.ts` (add helpers), `apps/web/test/causes.test.ts` (add rows)
- `apps/web/src/ticket/TicketPage.tsx`

**Interfaces:**
- Consumes: CONTRACTS 3.7 `CauseReport` (`verdict`, `honest`), `HonestCard`; 3.7.2 rule 9; 8.3. From the repo: `ticket/causes.ts` and the verdict and control lines of the Possible causes block in `TicketPage.tsx`.
- Produces (Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it), in `ticket/causes.ts`): `showHonest(report: CauseReport): boolean`, `factLines(card: HonestCard): string[]`.

**Behaviour:**
1. `showHonest(r)` is true exactly when `r.verdict` is `'needs-real-value'` and `r.honest` is not null; else false.
2. `factLines(card)` returns one string per `card.facts` entry, in order: its `label`, then `: `, then its `value`.
3. **HonestCard** (`HonestCard.tsx`, props `{ card: HonestCard }`): a section with `data-testid` `honest-card` (internal choice) holding a level-3 heading with `card.title`; one paragraph per `card.lines` entry; a bulleted list of `factLines(card)` (absent when it is empty); a paragraph with `card.nextStep`. Nothing else (the `kept` and `notKept` arrays are already in `lines`).
4. **TicketPage:** when `showHonest(report)`, render HonestCard right after the verdict and control line, before the table. Everything else in the block stays.

**Tests:** add to `apps/web/test/causes.test.ts` (it already starts with `/// <reference types="node" />` and imports from `../src/ticket/causes.ts`). `R` is the 8.3 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/reports/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `apps/web/test/`) and parses it with a type assertion to `CauseReport` (CONTRACTS 2.4); never at module top level. A row that changes the report builds its own copy; never change `R`. `H` is the object below, declared with the type `HonestCard` (a type-only import from `@btm/shared`) so that each `value` keeps the type `'yes' | 'no'`: `{ title: 'Not reproduced with stand-ins (0/8). No flip changes anything.', lines: ['A value-based rule is likely. Checking it needs the real email domain, which we never stored.', 'Kept: length, capitals, dots, script. Not kept: the actual domain.'], facts: [{ label: 'public webmail', value: 'no' }, { label: 'reserved/test domain', value: 'no' }, { label: 'matched a value list the app registered', value: 'yes' }], kept: ['length', 'capitals', 'dots', 'script'], notKept: ['the actual domain'], nextStep: 'Next step: check value-based rules on this path (blocklists, allowlists).' }` (3.7.2 rule 9). Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only).

| Test | Input | Exact expected output |
|---|---|---|
| HC1 | `factLines(H)` | `['public webmail: no', 'reserved/test domain: no', 'matched a value list the app registered: yes']` |
| HC2 | `factLines({ ...H, facts: [] })` | `[]` |
| HC3 | `showHonest(R)`; `showHonest({ ...R, verdict: 'needs-real-value', honest: H })`; `showHonest({ ...R, verdict: 'needs-real-value', honest: null })` | `false`; `true`; `false` |

**Steps:**
- [ ] Tests and the stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; the HC rows fail with `not implemented`. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T17: honest card tests and stubs
Changed:
- apps/web/test/causes.test.ts: HC1–HC3 added
- apps/web/src/ticket/causes.ts: showHonest and factLines stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> HC1 to HC3 fail with not implemented only; earlier rows still pass
Please run:
  git add apps/web/src/ticket/causes.ts apps/web/test/causes.test.ts
  git status
  git commit -m "test(web): B-T17 pin honest card rules"
  git push -u origin b/B-T17-honest-card
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: HC1 to HC3 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T17: honest card helpers
Changed:
- apps/web/src/ticket/causes.ts: showHonest, factLines (rules 1 and 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> HC1–HC3 pass
Please run:
  git add apps/web/src/ticket/causes.ts
  git status
  git commit -m "feat(web): B-T17 honest card helpers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 3 and 4; `npm run check`. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T17: honest card on the ticket
Changed:
- apps/web/src/ticket/HonestCard.tsx: the card (rule 3)
- apps/web/src/ticket/TicketPage.tsx: shows the card when showHonest is true (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> HC1–HC3 pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/ticket/HonestCard.tsx apps/web/src/ticket/TicketPage.tsx
  git status
  git commit -m "feat(web): B-T17 honest card on the ticket"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T17 honest card" by 11:25 (`gh pr create --base main --web`); request Yuvraj or Sachin. It must merge by 11:45.

**Done when:** `npm run check` exits 0; HC1 to HC3 pass. Live (you, after Y-T12 and A-T15 are on `btm-a`, about 13:30; else in B-C10; `$env:BTM_API_URL = "<btm-a ApiUrl>"`, then `npm run dev`, on `http://localhost:5173/`): sign up `someone@mailinator.com` → `Disposable email addresses are not allowed` and the consent preview → Send → ticket → **Find causes** → the honest card with the title and lines of A-T15.

**Do NOT:** add facts that are not in the report; show the real domain (it is never stored); reword the lines.

**If stuck (after 2 failed attempts):** the card does not show: check the analyze body for `"verdict":"needs-real-value"` and `"honest":{`; if `honest` is null, tell Sachin (A-T15).

**Prompt for your AI (paste as is):**

```text
Task B-T17 from docs/PLAN-B-frontend.md (card "B-T17: honest card"). STRETCH, gate S1 is passed.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.7 (CauseReport, HonestCard), 3.7.2 (rule 9) and 8.3. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/ticket/causes.ts, apps/web/test/causes.test.ts and apps/web/src/ticket/TicketPage.tsx (the verdict and control lines of the Possible causes block).
Touch only the files in the card's "Files" list. Render report text as it is.
First add the HC1 to HC3 tests and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list the live check for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T18: "Report a problem" (Sat 11:45–12:45 · ~60 min · PR title "B-T18 report a problem")

**STRETCH: start only after gate S1.**

**Why:** stretch 2 (plan §2.3): silent bugs (#2, #3) return 201, so nothing is captured unless the user says something is wrong. The button turns the last request's pending capsule into a ticket and opens the same consent preview.

**Before you start:** S1 called. This card shares no file with B-T17, so it does not wait for it. Branch: `git fetch origin`, then `git switch -c b/B-T18-report origin/main` (AGENTS R23), then `npm ci`. Y-T13's reports route lands ~15:45: the unit and mock work does not need it, and the live check in Done when waits for it. Open the PR by 12:25; it must merge by 12:45 (timeline unchanged; B-T19 no longer builds a Darwaza screen on it, it is only a hand check).

**Files (touch only these):**
- `packages/browser/src/transport.ts` (add `postReport`), `packages/browser/src/episode.ts` (`findTrigger` fallback), `packages/browser/src/index.ts` (`report()`)
- `packages/browser/test/transport.test.ts`, `packages/browser/test/episode.test.ts` (add rows)
- `apps/web/mock/routes.ts` (reports route), `apps/web/test/mock.test.ts` (add rows)
- `apps/web/src/App.tsx`, `apps/web/src/consent/ConsentPreview.tsx`, `apps/web/src/copy.ts`

`apps/web/src/App.tsx` is BTM's Shell, the BTM root component. It sends `#/ticket/:id` and `#/playground` to BTM pages and renders `<App/>` from `@darwaza/web/app` for every other hash. Create or edit no Darwaza screen; touch nothing under `darwaza/`.

**Interfaces:**
- Consumes: CONTRACTS 4.7 B10 (trigger rule), B13; 3.3 `ReportStep`, `RequestStep`; 3.9 `ReportRequest`, `ReportAccepted`; 3.12 `TRACE_ID_RE`, `ERROR_MESSAGES`; 4.1 `isTraceId`; 5.1 `app-report`; 5.3.12; 5.4; 8.2; 9.2 (the mock's reports rows). From the repo: `packages/browser/src/transport.ts`, `episode.ts` (`findTrigger`), `index.ts` (the `report()` stub and the `onRequest` callback that `init` passes); `apps/web/mock/routes.ts`; `App.tsx` (the consent state); `consent/ConsentPreview.tsx`.
- Produces: `report()` behaviour (4.7). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): `postReport(endpoint: string, traceId: TraceId, fetchFn: typeof fetch): Promise<ReportAccepted | null>` in `transport.ts`; `findTrigger(steps: readonly Step[], ref: Ref): RequestStep | ReportStep | null` in `episode.ts`; in `App.tsx`, `type ConsentTarget = { ref: Ref; mode: 'capture' | 'report' }`.

**Behaviour:**
1. `postReport`: one `POST` to `<endpoint>/reports` through `fetchFn`, with the header `content-type: application/json` and the body `{"traceId":"<traceId>"}` (the JSON text of `{ traceId }`). Status 201 with a body whose `ref` passes `isTraceId` → that body. Anything else, or a rejection → `null`.
2. `report()` in `index.ts`: `lastTraceId` is new in this card: a module-level value in `index.ts`, null at first; the `onRequest` callback that `init` passes now also keeps its second argument, the trace id, as `lastTraceId` after pushing the step. No traced request yet (`lastTraceId` null) → `null` with no network call. Else `postReport(endpoint, lastTraceId, fetch)`; on a body, push the report step `{ kind: 'report', t }` onto the ring, with `t` from the same clock as the other steps (`Math.round(performance.now())`), and return the body.
3. `findTrigger(steps, ref)`: the newest request step whose `ref` equals `ref`; else the newest report step; else `null` (B10 "or the newest ReportStep in the report flow").
4. **Mock** `POST /api/btm/reports` (CONTRACTS 9.2): body not JSON → 400 `BAD_JSON` (9.2); `traceId` failing `TRACE_ID_RE` → 400 `BAD_ID`; otherwise 201 `{"ref":"4bf92f3577b34da6a3ce929d0e0e4736"}` (`HERO_REF`) for **any** valid `traceId`. Why: the SDK's `lastTraceId` is a random id, and the mock's ticket and episodes routes know only `HERO_REF` (9.2: "every ref points at the hero ticket"). Answering the random id would make the consent preview load a 404 ticket and **Send** get 404. CONTRACTS 9.2's reports rows say the same. The live route (Y-T13) answers the real ref.
5. **Shell (`apps/web/src/App.tsx`):** the consent state becomes `ConsentTarget | null`; each capture from `onCapture` is stored as `{ ref, mode: 'capture' }`. Give the Darwaza `<App/>` (imported from `@darwaza/web/app`) a `signedInExtra` prop: a `<footer>` holding a button with `data-testid` `app-report` and `aria-label` `Report a problem`, text `Report a problem` (`Reporting…` and disabled while waiting). Darwaza renders `signedInExtra` at the bottom of exactly its four signed-in screens (`#/home`, `#/dues`, `#/guests/new`, `#/guests/:id/pass`), and only while a user is signed in, so add no route or session check of your own. If you need the user id, use `getUserId` from `@darwaza/web/session`; never read `sessionStorage` yourself. Keep any existing `landingExtra` prop as it is. A click calls `btm.report()`. `null` → a paragraph inside that footer with `role` `alert` and `data-testid` `report-error` (internal choice) holding `ERROR_MESSAGES.NOT_REPORTABLE` from `@btm/shared` (`Nothing to report for this page yet`). A body → the consent state becomes `{ ref: <the body's ref>, mode: 'report' }`. Write no `data-btm-label` attribute, and edit nothing under `darwaza/`.
6. **ConsentPreview:** its capture prop becomes a `ConsentTarget` (it reads `ref` as before, and now `mode`). With `mode` `'report'` it shows one extra first paragraph, `Thanks for reporting a problem.` (internal choice); everything else is the same (load, steps, Send, Delete).
7. New `COPY` keys:

   | Key | Text |
   |---|---|
   | `reportButton` | `Report a problem` |
   | `reporting` | `Reporting…` |
   | `reportThanks` | `Thanks for reporting a problem.` |

**Tests:** RE1 to RE3 go in `packages/browser/test/transport.test.ts`, RE4 to RE6 in `packages/browser/test/episode.test.ts`, MK19 and MK20 in `apps/web/test/mock.test.ts`. In `transport.test.ts`, `fake(status, body)` (already in that file) returns a `fetchFn` that records `{ input, init }` and resolves `new Response(body, { status })`; `rejecting()` returns one that rejects with `new TypeError('Failed to fetch')`. `E` is the 8.2 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/episodes/hero.sample.json', import.meta.url)), 'utf8')` and parses it with a type assertion to `Episode` (CONTRACTS 2.4); never at module top level. `HERO` is the string `'4bf92f3577b34da6a3ce929d0e0e4736'`. `RS` is `{ kind: 'report', t: 7000 }`, declared with the type `ReportStep` (a type-only import from `@btm/shared`) so that `kind` keeps its literal type. In `mock.test.ts`, as in its MK11 to MK18 rows (B-T02M deleted MK1 to MK10): `F` holds the three sample fixtures (read inside each test by that file's helper), `state` is a fresh `createMockState(F)`, and `NOW` is 1797517800000. Not a conflict: helpers used by one test file live in that file (AGENTS R14); `node:fs` and `node:url` are allowed in tests (AGENTS R4; W1 covers `src` only).

| Test | Input | Exact expected output |
|---|---|---|
| RE1 | `postReport('/api/btm', HERO, fake(201, '{"ref":"4bf92f3577b34da6a3ce929d0e0e4736"}'))` | `{ ref: '4bf92f3577b34da6a3ce929d0e0e4736' }`; one call: `input` `'/api/btm/reports'`, `init.method` `'POST'`, content-type (`new Headers(init.headers).get('content-type')`) `'application/json'`, `init.body` `'{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}'` |
| RE2 | `postReport('/api/btm', HERO, fake(404, '{"code":"NOT_REPORTABLE","message":"Nothing to report for this page yet"}'))`; `postReport('/api/btm', HERO, fake(201, '{"ref":"XYZ"}'))` | `null`; `null` |
| RE3 | `postReport('/api/btm', HERO, rejecting())` | `null` |
| RE4 | `findTrigger([...E.steps.slice(0, 5), RS], HERO)` | deep-equals `RS` |
| RE5 | `findTrigger([...E.steps, RS], HERO)` | deep-equals `E.steps[5]` (the request wins) |
| RE6 | `findTrigger(E.steps.slice(0, 5), HERO)` | `null` |
| MK19 | `mockAnswer(state, F, { method: 'POST', path: '/api/btm/reports', headers: {}, body: '{"traceId":"4bf92f3577b34da6a3ce929d0e0e4736"}' }, NOW)`; then the same with body `'{"traceId":"0af7651916cd43dd8448eb211c80319c"}'` (a non-hero id, like the SDK's random `lastTraceId`) | both: `status` 201, `body` `{ ref: '4bf92f3577b34da6a3ce929d0e0e4736' }` |
| MK20 | as MK19 with body `'{"traceId":"XYZ"}'`; then with body `'{bad'` | 400 `BAD_ID`; 400 `BAD_JSON` |

**Steps:**
- [ ] Tests and the stub (`postReport` throws `not implemented`; the stub keeps the parameter names and imports only the types its signature uses). `npm run typecheck` and `npm run lint` pass; the new rows fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T18: report, trigger fallback and mock route tests and stub
Changed:
- packages/browser/test/transport.test.ts: RE1–RE3 added
- packages/browser/test/episode.test.ts: RE4–RE6 added
- apps/web/test/mock.test.ts: MK19, MK20 added
- packages/browser/src/transport.ts: postReport stub
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> RE1–RE3 fail with not implemented, RE4 fails; npm test -w @btm/web -> MK19, MK20 fail; earlier rows still pass
Please run:
  git add packages/browser/src/transport.ts packages/browser/test/transport.test.ts packages/browser/test/episode.test.ts apps/web/test/mock.test.ts
  git status
  git commit -m "test(browser): B-T18 pin report, trigger fallback and mock route"
  git push -u origin b/B-T18-report
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: RE1 to RE3 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T18: postReport and report()
Changed:
- packages/browser/src/transport.ts: postReport (rule 1)
- packages/browser/src/index.ts: lastTraceId and report() (rule 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> RE1–RE3 pass; RE4 still fails
Please run:
  git add packages/browser/src/transport.ts packages/browser/src/index.ts
  git status
  git commit -m "feat(browser): B-T18 postReport and report()"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3: RE4 to RE6 pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T18: the report trigger
Changed:
- packages/browser/src/episode.ts: findTrigger fallback to the newest report step (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser -> RE1–RE6 pass
Please run:
  git add packages/browser/src/episode.ts
  git status
  git commit -m "feat(browser): B-T18 the report trigger"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4: MK19, MK20 pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T18: mock reports route
Changed:
- apps/web/mock/routes.ts: POST /api/btm/reports (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> MK19 and MK20 pass
Please run:
  git add apps/web/mock/routes.ts
  git status
  git commit -m "feat(web): B-T18 mock reports route"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 to 7; `npm run check`. **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of B-T18: report button and report mode
Changed:
- apps/web/src/App.tsx: consent target state and the Report a problem footer (rule 5)
- apps/web/src/consent/ConsentPreview.tsx: report mode first line (rule 6)
- apps/web/src/copy.ts: reportButton, reporting, reportThanks (rule 7)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/browser and -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/App.tsx apps/web/src/consent/ConsentPreview.tsx apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T18 report button and report mode"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T18 report a problem" by 12:25 (`gh pr create --base main --web`), with the mock check; request Yuvraj or Sachin, and tell Yuvraj (Y-T13 uses it at 15:45). It must merge by 12:45.

**Done when:** `npm run check` exits 0; RE1 to RE6, MK19, MK20 pass. Mock (you run these, never the AI). Terminal 1: `npm run local -w @darwaza/api` (Darwaza's real API with an in-memory table on 127.0.0.1:8780; the mock forwards `/api/app/*` there). Terminal 2: a freshly restarted `npm run mock`, so its state is fresh. Terminal 3: `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`. Open `http://localhost:5173/`. Sign up with name `Test User` and email `test.user@example.com`; the 201 opens Home. If it says `This email is already registered`, sign in as `test.user@example.com` (lowercase, 200) instead. Darwaza's local table starts with no accounts, so a sign-in before any sign-up gives `No account with this email`. The last `/api/app` request's random trace id becomes `lastTraceId`. On Home → **Report a problem** → `reports` answers 201 with the hero ref → the dialog with `Thanks for reporting a problem.` → **Send** → `episodes` 201 (the trigger is the report step, RE4). Network shows `reports`, the ticket `GET`, then `episodes`, and no `/api/btm` call before the click. Live after Y-T13 is on `btm-a` (~16:00; you: `$env:BTM_API_URL = "<btm-a ApiUrl>"`, then `npm run dev`): on Darwaza's Pay dues screen (Home → **Pay dues**, `#/dues`) choose Corpus fund, type `100000` (the box shows `1,00,000`), press **Pay** (`Payment saved: ₹1`) → **Report a problem** → ticket opens with status `reported`.

**Do NOT:** report automatically; send the episode without the Send click; show the button on the ticket page or the playground.

**If stuck (after 2 failed attempts):** `report()` returns null on the mock: Network shows no `reports` call means `lastTraceId` is null (no `/api/app` request was traced in this tab yet). Live 404 `NOT_REPORTABLE`: the route only reports pending captures of `keepRecent` routes (dues, guests); sign-in is not one. On the mock, `/api/app/...` requests fail (5xx or no response): Darwaza's local API is not running. Start `npm run local -w @darwaza/api` in a third terminal. The Report a problem button never shows: check that the footer is passed as `signedInExtra` to Darwaza's `<App/>` and that you are signed in. Darwaza shows `signedInExtra` only on Home, Pay dues, Pre-approve and Guest pass.

**Prompt for your AI (paste as is):**

```text
Task B-T18 from docs/PLAN-B-frontend.md (card "B-T18: "Report a problem""). STRETCH, gate S1 is passed.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.3, 3.9, 3.12 (TRACE_ID_RE, ERROR_MESSAGES), 4.1 (isTraceId), 4.7 (B10, B13), 5.1, 5.3.12, 5.4, 8.2 and 9.2. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on packages/browser/src/transport.ts, episode.ts (findTrigger) and index.ts (the report() stub and the onRequest callback), their tests in packages/browser/test/, apps/web/mock/routes.ts, apps/web/test/mock.test.ts, apps/web/src/App.tsx (BTM's Shell: the consent state and the <App/> from @darwaza/web/app), apps/web/src/consent/ConsentPreview.tsx and apps/web/src/copy.ts.
Touch only the files in the card's "Files" list. Copy every UI string and attribute exactly from the card.
The Report a problem footer goes into the signedInExtra prop of the App component imported from @darwaza/web/app; use aria-label, never data-btm-label. Never edit anything under darwaza/.
First add the RE and MK rows and the postReport stub (it keeps the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/browser and npm test -w @btm/web and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. Nothing is sent before the user clicks. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint, npm test -w @btm/browser and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals.
At the end list the mock and live checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T19: bug #2 check on Darwaza's Pay dues screen (Sat 12:45–13:30 · ~15 min check, the rest is buffer · no branch, no PR)

**STRETCH: start only after gate S1.**

**Shrunk card (Darwaza was built before the event):** this card no longer builds anything. Darwaza (pre-built, read-only at `darwaza/`) already has the Pay dues screen (`darwaza/apps/darwaza-web/src/screens/PayDues.tsx`), the amount formatting (`darwaza/apps/darwaza-web/src/dues.ts`), the `home-dues` link on its Home, the `#/dues` route and `payDues` in `@darwaza/web/api`. The BTM mock forwards `POST /api/app/dues/pay` to Darwaza's local API. Do not create or edit `apps/web/src/dues.ts`, `apps/web/test/dues.test.ts`, `apps/web/src/screens/PayDues.tsx`, `apps/web/src/screens/Home.tsx`, a `/dues` route in the Shell, `Payment` or `payDues` in `apps/web/src/api.ts`, the PayDues `COPY` keys, a dues route in `apps/web/mock/routes.ts`, or rows FA1–FA11, PT1, MK21–MK24. Edit nothing under `darwaza/`. Unused time is buffer. The next card keeps its time.

Where Darwaza as built differs from the old card, Darwaza wins:
- The amount box's visible label is `Amount`. The `₹` is a separate prefix outside the label, so the label is not `Amount (₹)`.
- Controls carry `aria-label`, which is what the BTM SDK reads. They do not carry `data-btm-label`.
- The amount input has `inputmode="decimal"` and no `data-btm-kind`.

**Check (you, never the AI). Run it after B-T18 has merged; first run `git switch main`, `git pull`, `npm ci`:**
1. Terminal 1: `npm run local -w @darwaza/api`. This is Darwaza's real API on 127.0.0.1:8780, with an in-memory table.
2. Terminal 2: a freshly restarted `npm run mock`.
3. Terminal 3: `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`.
4. Open `http://localhost:5173/`. **Sign up** with email `test.user@example.com` and name `Test User`. This signs you in and opens Home.
5. **Pay dues** → choose **Corpus fund** → type `100000` in **Amount** → the box shows `1,00,000` → **Pay** → `Payment saved: ₹1`.
6. **Report a problem** → **Send**. In DevTools Network, the `POST /api/btm/episodes` payload has an input step whose `target.label` is `Amount` and whose `fp.kind` is `'number-like'`. It holds no raw value.
7. Post `B-T19 check ok`, or the failing line, in the team chat.

If `fp.kind` is `'text'`, tell Yuvraj. The SDK's kind rule (CONTRACTS 4.7: `inputmode="decimal"` → `'number-like'`) is not being applied. Never change Darwaza. The live run of this check (btm-a, after A-T16a) happens at B-C10.

### B-T20: bugs #3 and #5 check on Darwaza's guest screens (Sat 14:15–15:30 · ~15 min check, the rest is buffer · no branch, no PR)

**STRETCH: start only after gate S1.**

**Shrunk card (Darwaza was built before the event):** this card no longer builds anything. Darwaza already has:
- the Pre-approve and Guest pass screens (`darwaza/apps/darwaza-web/src/screens/PreapproveGuest.tsx`, `darwaza/apps/darwaza-web/src/screens/GuestPass.tsx`);
- the `home-guest` link;
- the `#/guests/new` and `#/guests/:id/pass` routes;
- the last-pass state in its `App`;
- `preapproveGuest`, `getGuestPass`, `GuestPassCreated` and `GuestPassView` in `@darwaza/web/api`.

The BTM mock forwards both guest routes to Darwaza's local API. Do not create or edit `apps/web/src/screens/PreapproveGuest.tsx`, `apps/web/src/screens/GuestPass.tsx`, `apps/web/src/screens/Home.tsx`, guest routes or a `lastPass` state in the Shell, guest helpers in `apps/web/src/api.ts`, the guest `COPY` keys, guest routes in `apps/web/mock/routes.ts`, or rows MK25–MK34. Edit nothing under `darwaza/`. Unused time is buffer. The next card keeps its time.

Where Darwaza as built differs from the old card, Darwaza wins:
- A 500 shows `Something went wrong.`, Darwaza's own text. It never shows `Reference: <ref>`.
- Controls carry `aria-label`, not `data-btm-label`.
- `validOn` comes from the API's wall clock (`new Date()`, `darwaza/apps/darwaza-api/src/guests/preapprove.ts` line 21), not from the request time.
- Pass ids are random (`p_` + 16 hex), not a counter.
- The token's `f` is the pass's stored flat, not `'D-449'`.

**Check (you, never the AI):**
1. Start the same three terminals as B-T19's check: `npm run local -w @darwaza/api`; a freshly restarted `npm run mock`; `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`.
2. Open `http://localhost:5173/`. Sign up with `test.user@example.com`, name `Test User`.
3. **Pre-approve a guest** → Guest name `José Mañas`, Phone `+91 98765 43210`, When **Tomorrow** → **Pre-approve**. The Guest pass page shows `Guest: José Mañas` and `Valid on <YYYY-MM-DD>`.
4. **Show QR** → a token appears.
5. **Back to home** → **Pre-approve a guest** with Guest name `राहुल शर्मा` (same phone, Tomorrow) → **Pre-approve** → **Show QR**. The page shows `Something went wrong.` and the consent preview opens.
6. Post `B-T20 check ok`, or the failing line, in the team chat.

The live run (btm-a, after A-T18 and Y-T15, about 18:00) happens at B-C10.

### B-T21a: playground route (Sat 15:30–16:15 · ~45 min · PR title "B-T21a playground route")

**STRETCH: start only after gate S1.**

**Why:** judges "crash it yourself" from one page; each card links a pinned ticket that cannot be deleted and outlives the 7-day TTL (6.2 rules 3 and 4). This card serves the pinned cards; the pin script that writes them is B-T21c, and B-C11 (you) pins on `btm-live` tonight with it.

**Before you start:** S1 called. This card works only in `services/btm-api`, so it does not wait for B-T20. Branch: `git fetch origin`, then `git switch -c b/B-T21a-playground-route origin/main` (AGENTS R23), then `npm ci`. Open the PR by 15:55; it must merge by 16:15 (B-T21b's live check, B-T21c and B-C11 need it).
- Y-T13 also adds a `ROUTES` line to `services/btm-api/src/handler.ts` (~15:45). If your PR then shows a conflict, you run `git fetch origin` and `git merge --no-edit origin/main` on this branch; on a conflict in `handler.ts` keep both lines (REPO-SETUP 6.8), then `npm ci` and `npm run check`, then `git push`. If the AI is waiting at a checkpoint, reply in one message: `committed. Y-T13 merged`.

**Files (touch only these):**
- `services/btm-api/src/routes/playground.ts` (new), `services/btm-api/src/store.ts` (`listPins`), `services/btm-api/src/handler.ts` (one route line)
- `services/btm-api/test/playground.test.ts` (new), `services/btm-api/test/fixtures/events.ts` (`fakeStore` default `listPins: []`)

**Interfaces:**
- Consumes: CONTRACTS 3.9 `PlaygroundCard`, `Playground`; 4.1 `isTraceId`; 4.9 (BtmApiFn); 5.3.11 (the body); 6.2 BT6; 6.4 AP16. From the repo: `services/btm-api/src/store.ts` (`BtmStore`, `makeStore`, `defaultStore`), `handler.ts` (`ROUTES`), `test/store.test.ts` (how `doc` is built), `test/fixtures/fake-dynamo.ts` (`attachFakeDynamo`, which adds the `testFakeDynamo` middleware) and `test/fixtures/events.ts` (`ev`, `fakeStore`).
- Produces: `listPins(): Promise<PlaygroundCard[]>` (4.9 exact) and the `BtmStore` method `listPins(): Promise<PlaygroundCard[]>`; Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): `getPlayground(event: HttpApiEvent, store?: BtmStore): Promise<HttpResult>` in `routes/playground.ts`; the `ROUTES` key `GET /api/btm/playground`.

**Behaviour:**
1. **`listPins` in `makeStore(doc, table)`** (AP16): `QueryCommand` `{ TableName, KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'PLAYGROUND' } }`, following `LastEvaluatedKey` with `ExclusiveStartKey` until it is absent. Keep the items whose `type` is `'CARD'`, whose `bug` is a number, whose `title` and `tryIt` are strings and whose `ticketId` passes `isTraceId`; turn each into `{ bug, title, ticketId, tryIt }` (that key order); sort by `bug`, ascending. The module function `listPins()` calls the same method on `defaultStore()`.
2. **`getPlayground`** returns `statusCode` 200, `headers` `{ 'content-type': 'application/json; charset=utf-8' }` and `body` the JSON text of `{ v: 1, cards }`, where `cards` is what the store's `listPins()` returns. It uses the `store` argument, or `defaultStore()` when it is not given, only at the first store call; never as a default parameter value. A throw becomes the 500 `ApiCrash` through `safeHandler`.
3. **`handler.ts`:** `ROUTES` gains the key `'GET /api/btm/playground'`, mapped to a function that calls `getPlayground` with the event.

**Tests:** `services/btm-api/test/playground.test.ts` (new); it imports from `../src/store.ts`, `../src/routes/playground.ts` and `../src/handler.ts`, and the helpers from `./fixtures/`. `doc` is built as in `store.test.ts`: a base `DynamoDBClient` (region `ap-southeast-2`, credentials `test` and `test`) with `attachFakeDynamo` of `./fixtures/fake-dynamo.ts` attached (it adds the `testFakeDynamo` middleware), and `doc` is `DynamoDBDocumentClient.from` that client; the fake records each call as `{ op, input }` in `fake.calls` and returns the row's answer, which the test sets as `fake.answer`. `ev` and `fakeStore` come from `./fixtures/events.ts`; this card adds `listPins` (default `[]`) to `fakeStore`. `C1` is the item `{ pk: 'PLAYGROUND', sk: 'BUG#1', type: 'CARD', bug: 1, title: "#1 Capital letters in the email: 'No account'", ticketId: '4bf92f3577b34da6a3ce929d0e0e4736', tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.', expiresAt: 1814313600 }`. Not a conflict: helpers used by two test files live in `test/fixtures/` (AGENTS R14).

| Test | Input | Exact expected output |
|---|---|---|
| PL1 | `makeStore(doc, 'btm-b-btm').listPins()`, answer `{ Items: [<C1 with bug 2, sk BUG#2>, C1] }` | `[<card of C1>, <card with bug 2>]` (sorted); each card has exactly the keys `bug, title, ticketId, tryIt`; one call, `op` `'Query'`, `input` deep-equals `{ TableName: 'btm-b-btm', KeyConditionExpression: 'pk = :pk', ExpressionAttributeValues: { ':pk': 'PLAYGROUND' } }` |
| PL2 | the same store as PL1 (a fresh one in this test), answer `{ Items: [{ ...C1, title: undefined }, { ...C1, ticketId: 'XYZ' }] }` | `[]` |
| PL3 | `getPlayground(ev('GET /api/btm/playground'), fakeStore({ listPins: [<card of C1>] }))` | `statusCode` 200; `body` `'{"v":1,"cards":[{"bug":1,"title":"#1 Capital letters in the email: \'No account\'","ticketId":"4bf92f3577b34da6a3ce929d0e0e4736","tryIt":"Sign up as test.user@example.com, then sign in as Test.User@Example.com."}]}'` (the 5.3.11 body) |
| PL4 | `getPlayground(ev('GET /api/btm/playground'), fakeStore({ listPins: [] }))` | `body` `'{"v":1,"cards":[]}'` |
| PL5 | `Object.keys(ROUTES)` | includes `'GET /api/btm/playground'` |

**Steps:**
- [ ] Tests, the stubs and the `fakeStore` default (the stubs keep the parameter names and import only the types their signatures use; the `listPins` method stub in `makeStore` throws `not implemented`). `npm run typecheck` and `npm run lint` pass; PL1 to PL5 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T21a: playground route tests and stubs
Changed:
- services/btm-api/test/playground.test.ts: PL1–PL5 added
- services/btm-api/test/fixtures/events.ts: fakeStore default listPins: []
- services/btm-api/src/routes/playground.ts: getPlayground stub
- services/btm-api/src/store.ts: listPins stubs (the BtmStore method and the module function)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/btm-api -> PL1–PL5 fail; earlier rows still pass
Please run:
  git add services/btm-api/test/playground.test.ts services/btm-api/test/fixtures/events.ts services/btm-api/src/routes/playground.ts services/btm-api/src/store.ts
  git status
  git commit -m "test(btm-api): B-T21a pin the playground route"
  git push -u origin b/B-T21a-playground-route
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 3: PL rows pass. These three short rules are one slice of about 40 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T21a: playground route
Changed:
- services/btm-api/src/store.ts: listPins (rule 1)
- services/btm-api/src/routes/playground.ts: getPlayground (rule 2)
- services/btm-api/src/handler.ts: the GET /api/btm/playground route key (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/btm-api -> PL1–PL5 pass; npm run check -> exit 0, ℹ fail 0
Please run:
  git add services/btm-api/src/store.ts services/btm-api/src/routes/playground.ts services/btm-api/src/handler.ts
  git status
  git commit -m "feat(btm-api): B-T21a playground route"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T21a playground route" by 15:55 (`gh pr create --base main --web`); request Yuvraj or Sachin. It must merge by 16:15. After the merge: `git switch main`, `git pull`, `npm ci`, `npm run deploy` (`btm-b`), then `curl.exe -s "<btm-b ApiUrl>/api/btm/playground"` → `{"v":1,"cards":[]}` (nothing is pinned yet; B-T21c writes the pins).

**Done when:** `npm run check` exits 0; PL1 to PL5 pass; after the merge and the `btm-b` deploy, `GET /api/btm/playground` on `btm-b` answers 200 with `{"v":1,"cards":[]}` (you run it, never the AI).

**Do NOT:** use `Scan`; print item contents; hard-code titles or `tryIt` texts (they come from the items); write the pin script here (B-T21c).

**If stuck (after 2 failed attempts):** PL1 sees no `Query` call or throws `BTM_TABLE is not set`: the test called the module function `listPins()` (it uses `defaultStore()`) instead of `makeStore(doc, 'btm-b-btm').listPins()`. A merge conflict in `handler.ts` with Y-T13: keep both `ROUTES` lines (REPO-SETUP 6.8).

**Prompt for your AI (paste as is):**

```text
Task B-T21a from docs/PLAN-B-frontend.md (card "B-T21a: playground route"). STRETCH, gate S1 is passed.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers services/btm-api). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.1 (HttpApiEvent), 3.9 (PlaygroundCard, Playground), 4.1 (isTraceId), 4.9 (BtmApiFn), 5.3.11, 6.2 (BT6) and 6.4 (AP16). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on services/btm-api/src/store.ts (BtmStore, makeStore, defaultStore), services/btm-api/src/handler.ts (ROUTES), services/btm-api/test/store.test.ts (how doc is built), services/btm-api/test/fixtures/fake-dynamo.ts (attachFakeDynamo) and services/btm-api/test/fixtures/events.ts (ev, fakeStore).
Touch only the files in the card's "Files" list. Titles and tryIt texts come from the stored items; never hard-code them.
First write the PL tests, the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4) and the fakeStore default; run npm test -w @btm/btm-api and show the failures.
PL1 and PL2 call makeStore(doc, 'btm-b-btm').listPins() with doc built as in store.test.ts, never the module function listPins() (it needs BTM_TABLE).
Then do one checkpoint at a time, in the order of the card's Steps. No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/btm-api, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run deploy.
At the end list the btm-b check for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T21b: playground page (Sat 16:15–17:00 · ~30 min, the rest is buffer · PR title "B-T21b playground page")

**STRETCH: start only after gate S1.**

**Why:** the playground is the judges' "crash it yourself" grid (video 2:44–2:55), and bug #4 starts from its imported-resident button. Darwaza's own Home (inside `<App />` from `@darwaza/web/app`) already loads `GET /api/app/me` and crashes for that resident (`darwaza/apps/darwaza-api/src/me.ts` line 23), so this card adds no Home code.

**Before you start:** S1 called. B-T21a is not needed: the mock serves the playground, and only the live check waits for B-T21a and Y-T14. B-T19 and B-T20 no longer change code (Darwaza already has their screens), so there is nothing to stack on. Run `git fetch origin`, then `git switch -c b/B-T21b-playground-page origin/main` (AGENTS R23), then `npm ci`. Open the PR by 16:40; it must merge by 17:00. Y-T14 (~17:00) gates only the live check, so build against the mock.

**Files (touch only these):**
- `apps/web/src/playground/Playground.tsx` (new)
- `apps/web/src/App.tsx` (the Shell: the `#/playground` route and the `landingExtra` Playground link), `apps/web/src/api.ts` (`getPlayground`), `apps/web/src/copy.ts`
- `apps/web/mock/routes.ts`, `apps/web/test/mock.test.ts` (the playground row)

Never create `apps/web/src/screens/Landing.tsx` or `apps/web/src/screens/Home.tsx`, never use a BTM `session.ts`, and never edit anything under `darwaza/`.

**Interfaces:**
- Consumes: CONTRACTS 3.9 `Playground`; 5.1 (the Landing playground link, now passed as `landingExtra`; `playground-imported`: below the intro, always shown); 5.3.11; 9.2 playground row.
- From Darwaza (read-only):
  - `App` from `@darwaza/web/app`. Its optional prop `landingExtra` is rendered at the bottom of Darwaza's landing screen.
  - `setUserId` and `DEMO_IMPORTED_USER_ID` (value `'u_00000000000000a4'`) from `@darwaza/web/session`.
- From the repo: `api.ts` (`ApiResult`, `messageOf` and `apiRequest`), `App.tsx` (the Shell), `copy.ts`, `mock/routes.ts` (`HERO_REF`).
- Produces (`api.ts`): `getPlayground(): Promise<ApiResult<Playground>>` only, exactly `return apiRequest<Playground>('GET', '/api/btm/playground');`. Do not add `Me` or `getMe`: Darwaza's `@darwaza/web/api` has them, and Darwaza's Home uses them.

**Behaviour:**
1. **Landing link (in the Shell, not in a Landing file):** where `apps/web/src/App.tsx` renders `<App />` from `@darwaza/web/app`, pass the prop `landingExtra={<a href="#/playground" data-testid="landing-playground" aria-label={COPY.landingPlayground}>{COPY.landingPlayground}</a>}` (text `Playground`). Keep every prop the Shell already passes, for example `signedInExtra` from B-T18. Darwaza shows the link below its Sign in and Sign up links.
2. **Playground** (`/playground`, no session needed):
   - a level-1 heading `Crash it yourself`, then the intro paragraph `Each card is a bug we built on purpose: the same mistake as a real public report. Try it, then open the pinned ticket.`;
   - right below the intro, **always** (with no cards, while loading and after an error too; never only inside card 4; CONTRACTS 5.1): a button with `data-testid` `playground-imported` and `aria-label` `Sign in as an imported resident (demo)`, text `Sign in as an imported resident (demo)`. A click calls `setUserId(DEMO_IMPORTED_USER_ID)`, then sets the location hash to `#/home`. Import both names with: `import { DEMO_IMPORTED_USER_ID, setUserId } from '@darwaza/web/session';` (Darwaza's App then shows its Home for that resident);
   - the cards come from `getPlayground()` (from an effect, started with `void`, CONTRACTS 2.4): while it loads, a paragraph `Loading the playground…`; on an error, the `form-error` paragraph (`role` `alert`, class `error`, `data-testid` `form-error`) with `messageOf(error)` and a button `Try again` that loads again; with no cards, a paragraph `No bugs are pinned yet.`;
   - each card: an `article` with `data-testid` `playground-card-<bug>` (Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it)) holding a level-2 heading with `title`, a paragraph with `tryIt`, and a link to `#/ticket/<ticketId>` with the text `Open the pinned ticket`. Card 6 also has a paragraph with the `bug6Note` text (plan §6.3 #6);
   - in the Shell (`apps/web/src/App.tsx`), the hash `#/playground` renders `<Playground />`. If the Shell shows a placeholder for `#/playground`, replace the placeholder. Every other non-BTM hash still renders Darwaza's `<App />`.
3. Home: none. Darwaza's Home already calls `getMe()` once on mount. On `NO_SESSION` it calls `clearUserId()` and shows its signed-out view. On any other error it shows its form-error paragraph with Darwaza's `messageOf`, so a 500 shows `Something went wrong.` It has no 404 `NOT_FOUND` special case. Write no Home code.
4. **Mock** (9.2): `GET /api/btm/playground` → 200 `{ v: 1, cards: [<the bug 1 card of 5.3.11 with ticketId HERO_REF>] }`. Do not add `GET /api/app/me`. The mock forwards every `/api/app/*` request to Darwaza's local API on 127.0.0.1:8780. That API's seeded resident `u_00000000000000a4` gives the real bug #4 500.
5. New `COPY` keys:

   | Key | Text |
   |---|---|
   | `landingPlayground` | `Playground` |
   | `playgroundTitle` | `Crash it yourself` |
   | `playgroundIntro` | `Each card is a bug we built on purpose: the same mistake as a real public report. Try it, then open the pinned ticket.` |
   | `playgroundLoading` | `Loading the playground…` |
   | `noPins` | `No bugs are pinned yet.` |
   | `openPinned` | `Open the pinned ticket` |
   | `importedButton` | `Sign in as an imported resident (demo)` |
   | `bug6Note` | `Here the rule is right (it really is disposable), but BTM can't judge a value-based rule without the real domain. The reported false positives (#980, #993) look exactly like this to BTM.` |
   | `tryAgain` | `Try again` |

**Tests:** new rows in `apps/web/test/mock.test.ts`, as in its earlier rows: `F` holds the sample fixtures (read inside each test by that file's helper); each row starts from a fresh `createMockState(F)` and calls `mockAnswer(state, F, <request>, NOW)` with the method, path and headers shown and body `''`; "no headers" is `{}`; `NOW` is 1797517800000. (Rows MK35 to MK37, the old `GET /api/app/me` rows, are deleted: the mock no longer answers `/api/app/*` itself.)

| Test | Input | Exact expected output |
|---|---|---|
| MK38 | `GET /api/btm/playground` | 200 `{ v: 1, cards: [{ bug: 1, title: "#1 Capital letters in the email: 'No account'", ticketId: '4bf92f3577b34da6a3ce929d0e0e4736', tryIt: 'Sign up as test.user@example.com, then sign in as Test.User@Example.com.' }] }` |

**Steps:** (the old CHECKPOINT 4, Home, is deleted)
- [ ] Mock row (no stub: the mock answers the new route 404 until rule 4). `npm run typecheck` and `npm run lint` pass; MK38 fails. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T21b: playground mock route test
Changed:
- apps/web/test/mock.test.ts: MK38 added
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> MK38 fails; earlier rows still pass
Please run:
  git add apps/web/test/mock.test.ts
  git status
  git commit -m "test(web): B-T21b pin the playground mock route"
  git push -u origin b/B-T21b-playground-page
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4: MK38 passes. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T21b: mock playground
Changed:
- apps/web/mock/routes.ts: GET /api/btm/playground (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> MK38 passes
Please run:
  git add apps/web/mock/routes.ts
  git status
  git commit -m "feat(web): B-T21b mock playground"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1, 2 and 5; `npm run check`. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T21b: playground page
Changed:
- apps/web/src/playground/Playground.tsx: the Playground page (rule 2)
- apps/web/src/App.tsx: the #/playground route and the landingExtra Playground link (rules 1 and 2)
- apps/web/src/api.ts: getPlayground
- apps/web/src/copy.ts: the keys of rule 5
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/web -> all rows pass; npm run check -> exit 0, ℹ fail 0; the hand checks are listed for you
Please run:
  git add apps/web/src/playground/Playground.tsx apps/web/src/App.tsx apps/web/src/api.ts apps/web/src/copy.ts
  git status
  git commit -m "feat(web): B-T21b playground page"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T21b playground page" by 16:40 (`gh pr create --base main --web`), with the mock check; request Yuvraj or Sachin. It must merge by 17:00.

**Done when:** `npm run check` exits 0 and MK38 passes. You run these checks, never the AI:

- **Mock check.**
  1. Terminal 1: `npm run local -w @darwaza/api`. This is Darwaza's real API on 127.0.0.1:8780; its in-memory table starts with the seeded resident `u_00000000000000a4`.
  2. Terminal 2: a freshly restarted `npm run mock`.
  3. Terminal 3: `$env:BTM_API_URL = "http://127.0.0.1:8787"`, then `npm run dev`.
  4. Open `http://localhost:5173/`. On Landing, click **Playground** (below Darwaza's Sign in and Sign up links). The page shows the **Sign in as an imported resident (demo)** button below the intro, and one card.
  5. **Open the pinned ticket** opens the hero ticket.
  6. Back on the Playground, click **Sign in as an imported resident (demo)**. Darwaza's Home shows the heading `Home` and `Something went wrong.` (Darwaza's text, with no reference), and the consent preview opens.
- **Live check, after Y-T14, on `btm-a`.** `npm run seed -- --stack btm-a` is Sachin's to run. Then `$env:BTM_API_URL = "<btm-a ApiUrl>"` and `npm run dev`. The imported button → Home → `Something went wrong.` and the consent preview.

(The old `btm-b` check is deleted: it checked the deleted Home rule 3.)

**Do NOT:** show cards for bugs that are not pinned (the list comes only from the API); write the bug titles in `apps/web/src` (they come from the API; the mock's bug-1 card in rule 4 is test data); put the imported-resident button inside a card; edit, copy or re-create Darwaza's Landing or Home (use `landingExtra`); add `GET /api/app/me` to the mock; import from a file path inside `darwaza/` (import only the package names `@darwaza/web/app` and `@darwaza/web/session`).

**If stuck (after 2 failed attempts):** if the Playground link is missing on Landing, the Shell must pass it as `landingExtra` to Darwaza's `<App />`; never edit Darwaza. If the imported button opens Darwaza's signed-out view, `setUserId` must be the one from `@darwaza/web/session`. It ignores anything that is not `u_` + 16 hex; `DEMO_IMPORTED_USER_ID` from the same module passes.

**Prompt for your AI (paste as is):**

```text
Task B-T21b from docs/PLAN-B-frontend.md (card "B-T21b: playground page"). STRETCH, gate S1 is passed.
Read AGENTS.md, the "Global constraints" section of docs/PLAN-B-frontend.md and .github/instructions/browser-web.instructions.md (the same rules as .agents/rules/browser-web.md, W1 to W10). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.9 (Playground, PlaygroundCard), 4.7 (the api.ts helper names), 5.1 (the Landing playground link and the Playground row), 5.3.11 and 9.2 (the GET /api/btm/playground row). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on apps/web/src/api.ts (ApiResult, messageOf and apiRequest), apps/web/src/App.tsx (the Shell: it renders <App /> from @darwaza/web/app for Darwaza hashes), apps/web/src/copy.ts, apps/web/mock/routes.ts (HERO_REF) and apps/web/test/mock.test.ts. It imports setUserId and DEMO_IMPORTED_USER_ID from @darwaza/web/session.
darwaza/ is read-only: never edit a file there, never create apps/web/src/screens/Landing.tsx or apps/web/src/screens/Home.tsx, and never add GET /api/app/me to the mock (the mock forwards /api/app/* to Darwaza's local API).
Touch only the files in the card's "Files" list. Copy every UI string and attribute exactly. The imported-resident button is always shown below the intro, never only inside a card.
First write the MK38 row; run npm test -w @btm/web and show the failure.
Then do one checkpoint at a time, in the order of the card's Steps. React function components only, no new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/web, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
Never run npm run dev, npm run mock, npm run preview or npm run local -w @darwaza/api; I run them in other terminals.
At the end list the mock and live checks for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T22a: browser replay, part 1: the spec generator (Sat 17:00–18:00 · ~60 min · PR title "B-T22a browser spec generator")

**STRETCH: start only after gate S1.** Stretch 5, the lowest priority: cut first.

**Why:** `npm run btm -- replay --browser <ref>` re-runs the user's steps in a real browser with the stand-in values, so a judge sees the same 404 on screen. This part turns an episode into Playwright lines; part 2 runs them.

**Before you start:** S1 called. This card does not depend on B-T21b (it works only in `tools/cli`), so it does not wait for it. Branch: `git fetch origin`, then `git switch -c b/B-T22a-spec-generator origin/main` (AGENTS R23), then `npm ci`. Open the PR by 17:40; it must merge by 18:00 (S2 decides B-T22b on it).

**Files (touch only these):**
- `tools/cli/src/browser/generate.ts` (new), `tools/cli/test/generate.test.ts` (new)
- `tools/cli/src/pull.ts` (also save the ticket for the browser replay: Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it)), `tools/cli/test/pull.test.ts` (one row)

**Interfaces:**
- Consumes: CONTRACTS 3.3 (steps, `Target`), 3.5 (`Capsule`, `request.body`), 3.9 `Ticket`, 4.1 (`fingerprint`, `fingerprintsMatch`, `stepText`), 4.8 (`replay --browser`), 5.1 markers, 8.1, 8.2, 8.4. From the repo: `tools/cli/src/pull.ts` and `tools/cli/test/pull.test.ts` (PU1 and its helpers).
- Produces (internal choice, `browser/generate.ts`):

  ```ts
  export function standInValues(capsule: Capsule): Record<string, string>;
  export function lineForStep(step: Step, index: number, episode: Episode, values: Record<string, string>): string[];
  export function specLines(episode: Episode, capsule: Capsule): string[];
  ```

**Behaviour:**
1. `standInValues(c)`: when `c.request.body` is a plain object, every string-valued top-level field (name → value); else `{}`. These are stand-ins, never real values.
2. `lineForStep(step, i, episode, values)` returns lines, each starting with two spaces. Below, `L(x)` stands for the text `JSON.stringify(x)` gives (a quoted JSON string). Locators follow plan §14 (Playwright row: `getByLabel` / `getByRole`): `loc(target)` is the text `page.getByRole(L(role), { name: L(label), exact: true })` when `role` is not `'generic'`; else `page.getByTestId(L(testId))` when `testId` is not null; else the step becomes `  // cannot find "<label>" on the page`. Inputs use `page.getByLabel(L(label), { exact: true })`:
   - `nav`: the first nav step of the episode → `  await page.goto(L('http://localhost:5173/#' + route));` (a route containing `:` uses `'/'`); any later nav → `  // opened <route>`.
   - `click`: let `next` be `episode.steps[index + 1]` (it may be missing). The click **leads to the trigger** when all of these hold: `next` exists, `next.kind` is `'request'`, `episode.trigger.kind` is `'request'`, and `next.spanId` equals `episode.trigger.spanId` (compare the two `spanId` strings). Never compare the step objects themselves with `===`: after `JSON.parse` the trigger and `steps[5]` hold equal values but are different objects, so `===` is always false. When the click leads to the trigger, with `route` and `method` taken from `episode.trigger`, the step becomes 3 lines: first a line that names `responsePromise` the `page.waitForResponse` wait for a response whose URL pathname is `L(route)` and whose request method is `L(method)`; then the click line, `  await <loc>.click();`; then a line that names `response` the awaited `responsePromise`. GN7 pins the exact text of all 3 lines. Otherwise just `  await <loc>.click();`.
   - `input`: `secret` not null → `  // skipped a secret field (<label>)`; `values[target.name]` is a string and `fingerprintsMatch(fingerprint(value, step.fp.kind), step.fp)` (plan §14: matched by field path and code-point fingerprint) → `  await page.getByLabel(L(label), { exact: true }).fill(L(value));`; a value that does not match → `  // stand-in for "<label>" does not match the typed shape`; no value → `  // no stand-in for "<label>"`.
   - `request`, `flag`, `report`: `  // <stepText(step)>`.
3. `specLines(episode, capsule)` returns the header lines, then the step lines, then the footer lines:
   - header, 4 lines: import `test` and `expect` from `@playwright/test`; import `writeFileSync` from `node:fs`; `test.use` with `launchOptions` `slowMo` 500; then the opening line of one `test` titled `L('replay ' + capsule.ref)`, whose callback is async and takes `page`.
   - footer, 2 lines: one line that writes `JSON.stringify({ status: response.status() })` with `writeFileSync` to the path `L('.btm/' + capsule.ref + '.result.json')`, then the closing line `});`. The spec records the status instead of asserting it, so a different status is reported by part 2, not thrown (the path is relative: part 2 starts Playwright with the repo root as its working folder).
   - When the trigger is not a request step, or no click precedes it: the footer is `  // no request trigger: nothing to compare` and `});`, and the run (part 2) reports exit 1.
4. `pull` also writes `<repoRoot>/.btm/<ref>.ticket.json`: the JSON text of the ticket with a 2-space indent and a final newline (`.btm/` is git-ignored, 1.2). It prints no extra line.

**Tests:** `tools/cli/test/generate.test.ts` (new); it imports from `../src/browser/generate.ts`. `E` is the 8.2 sample and `S` the 8.1 sample: each test that uses one reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/<folder>/hero.sample.json', import.meta.url)), 'utf8')` (folders `episodes` and `capsules`; the path is relative to `tools/cli/test/`) and parses it with a type assertion to `Episode` or `Capsule` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. PU7 goes in `tools/cli/test/pull.test.ts` and uses that file's `HERO`, `T`, `fake` and `tmp` folder as its PU1 row does. Not a conflict: `node:fs`, `node:os`, `node:path` and `node:url` are allowed in these tests (AGENTS R4).

| Test | Input | Exact expected output |
|---|---|---|
| GN1 | `standInValues(S)` | `{ email: 'Ashok.Bhadra@Example.com' }` |
| GN2 | `standInValues({ ...S, request: { ...S.request, body: null } })` | `{}` |
| GN3 | `lineForStep(E.steps[0], 0, E, {})` | `["  await page.goto(\"http://localhost:5173/#/\");"]` |
| GN4 | `lineForStep(E.steps[2], 2, E, {})` | `['  // opened /signin']` |
| GN5 | `lineForStep(E.steps[1], 1, E, {})` | `["  await page.getByRole(\"link\", { name: \"Sign in\", exact: true }).click();"]` |
| GN6 | `lineForStep(E.steps[3], 3, E, standInValues(S))` | `["  await page.getByLabel(\"Email\", { exact: true }).fill(\"Ashok.Bhadra@Example.com\");"]` |
| GN7 | `lineForStep(E.steps[4], 4, E, {})` | 3 lines: `"  const responsePromise = page.waitForResponse((r) => new URL(r.url()).pathname === \"/api/app/signin\" && r.request().method() === \"POST\");"`, `"  await page.getByRole(\"button\", { name: \"Sign in\", exact: true }).click();"`, `'  const response = await responsePromise;'` |
| GN8 | `lineForStep(E.steps[6], 6, E, {})` | `['  // App flagged NO_SUCH_ID']` |
| GN9 | `lineForStep({ kind: 'input', t: 1, target: { role: 'textbox', label: 'Password', name: 'password', testId: null }, fp: null, secret: 'filled', pasted: 0, edits: 1 }, 0, E, {})` | `['  // skipped a secret field (Password)']` |
| GN11 | `lineForStep(E.steps[3], 3, E, { email: 'a@example.com' })` | `['  // stand-in for "Email" does not match the typed shape']` |
| GN10 | `specLines(E, S).length`; its last line | `15` (4 header lines, 9 step lines: 1+1+1+1+3+1+1, 2 footer lines); `'});'` |
| GN12 | `lineForStep(E.steps[4], 4, { ...E, trigger: { ...E.trigger } }, {})` (the trigger is a copy, a different object) | the same 3 lines as GN7 |
| GN13 | `lineForStep(E.steps[4], 4, { ...E, trigger: { ...E.trigger, spanId: '0000000000000001' } }, {})` | `["  await page.getByRole(\"button\", { name: \"Sign in\", exact: true }).click();"]` (the next step's `spanId` is not the trigger's) |
| PU7 | `pull(HERO, 'https://api.example.com', tmp, fake(200, JSON.stringify(T)))` (the PU1 call) | `tmp/.btm/4bf92f3577b34da6a3ce929d0e0e4736.ticket.json`, read with `readFileSync` and parsed with a type assertion to `Ticket` (CONTRACTS 2.4), deep-equals `T` |

**Steps:**
- [ ] Tests and the stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; GN1 to GN13 and PU7 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T22a: browser spec line tests and stubs
Changed:
- tools/cli/test/generate.test.ts: GN1–GN13 added
- tools/cli/test/pull.test.ts: PU7 added
- tools/cli/src/browser/generate.ts: standInValues, lineForStep, specLines stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> GN1–GN13 and PU7 fail; earlier rows still pass
Please run:
  git add tools/cli/src/browser/generate.ts tools/cli/test/generate.test.ts tools/cli/test/pull.test.ts
  git status
  git commit -m "test(cli): B-T22a pin the browser spec lines"
  git push -u origin b/B-T22a-spec-generator
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: GN1 to GN9 and GN11 to GN13 pass. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T22a: stand-in values and step lines
Changed:
- tools/cli/src/browser/generate.ts: standInValues (rule 1), lineForStep (rule 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> GN1–GN9 and GN11–GN13 pass; GN10 still fails with not implemented
Please run:
  git add tools/cli/src/browser/generate.ts
  git status
  git commit -m "feat(cli): B-T22a stand-in values and step lines"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3: GN10 passes. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T22a: the whole spec
Changed:
- tools/cli/src/browser/generate.ts: specLines with its header and footer (rule 3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> GN1–GN13 pass
Please run:
  git add tools/cli/src/browser/generate.ts
  git status
  git commit -m "feat(cli): B-T22a the whole spec"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4: PU7 passes; `npm run check`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T22a: pull keeps the ticket for browser replay
Changed:
- tools/cli/src/pull.ts: also writes .btm/<ref>.ticket.json (rule 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> GN1–GN13 and PU7 pass; npm run check -> exit 0, ℹ fail 0
Please run:
  git add tools/cli/src/pull.ts
  git status
  git commit -m "feat(cli): B-T22a pull keeps the ticket for browser replay"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T22a browser spec generator" by 17:40 (`gh pr create --base main --web`); request Yuvraj or Sachin. It must merge by 18:00. At S2 (18:00) say whether it is green; B-T22b runs only if it is, and only with Yuvraj's OK there.

**Done when:** `npm run check` exits 0; GN1 to GN13 and PU7 pass.

**Do NOT:** put a real value in a spec (only `standInValues`); import `@playwright/test` in `generate.ts` (it only writes text); add the Playwright package in this card.

**If stuck (after 2 failed attempts):** escaped quotes in the expected strings: compare with `JSON.stringify` of the expected line, not by eye. At 17:50 not green: stop; S2 cuts stretch 5 (plan §8).

**Prompt for your AI (paste as is):**

```text
Task B-T22a from docs/PLAN-B-frontend.md (card "B-T22a: browser replay, part 1: the spec generator"). STRETCH, gate S1 is passed.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers tools/cli). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 3.3, 3.5, 3.9 (Ticket), 4.1 (fingerprint, fingerprintsMatch, stepText), 4.8, 5.1, 8.1, 8.2 and 8.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on tools/cli/src/pull.ts, tools/cli/test/pull.test.ts (the PU1 row and its helpers), and fingerprint, fingerprintsMatch and stepText from @btm/shared.
Touch only the files in the card's "Files" list. generate.ts returns text lines only; it imports nothing from Playwright.
In rule 2's click case, decide "leads to the trigger" by comparing spanId strings exactly as the card says, never step objects with ===.
First write the GN rows (GN1 to GN13), PU7 and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/cli and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/cli, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T22b: browser replay, part 2: replay server and the headed run (Sat 18:20–19:00 and 19:20–20:30 · ~110 min · PR title "B-T22b browser replay run")

**STRETCH: start only after gate S1, and only if B-T22a was green at S2 (18:00) and Yuvraj said OK there to the Playwright install.**

**Why:** the last line of 4.8: `Browser replay: saw <status> on <METHOD> <route> (recorded <status>).` with the browser visibly filling in the stand-in and getting the same 404.

**Before you start:** B-T22a green at S2. **The Playwright package changes `package-lock.json`, a protected path:** ask Yuvraj for his OK in the S2 call (18:00); the PR needs his approval (REPO-SETUP 6.5). No OK: this card is cut, and B-T21c runs 19:20–20:00. The card has two parts: **18:20–19:00** the install and COMMIT 1; 19:00–19:20 the storyboard call; **from 19:20** COMMIT 2 onwards.
- Branch at 18:20 (if bug #4 was cut at S2, first open B-C10's cut-bugs PR, by 18:40, then branch; cuts of #2, #3, #5 or #6 need no PR). If B-T22a is merged: `git fetch origin`, then `git switch -c b/B-T22b-browser-run origin/main` (AGENTS R23), then `npm ci`. If its PR is still open, **Stack on `b/B-T22a-spec-generator`**: `git fetch origin`, then `git switch -c b/B-T22b-browser-run b/B-T22a-spec-generator`, then `npm ci`; when B-T22a merges, you run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on this branch, then `git push`; if the AI is waiting at a checkpoint, reply in one message: `committed. B-T22a merged`. Open this PR only after B-T22a has merged.
- The install (you, not the AI): `npm install -D -w @btm/cli @playwright/test@1.65.2 --save-exact`, then `npx playwright install chromium` (free download, about 150 MB).
- Open the PR by 20:10; it must merge by 20:30. Stop at 20:30 whatever the state: B-T21c starts.

**Files (touch only these):**
- `tools/cli/src/browser/replay-server.ts`, `tools/cli/src/browser/run.ts` (new), `tools/cli/src/main.ts` (the `--browser` branch)
- `tools/cli/test/replay-server.test.ts` (new)
- `tools/cli/package.json`, `package-lock.json` (only the lines the install changed)

**Interfaces:**
- Consumes: CONTRACTS 4.8 (`replayInBrowser`, exit codes 0, 1, 2, 5, the last line), 4.3 `runReplay`, `eventFromCapsule`, `replayBlockOf`; 3.5 `Capsule`; 3.6 `ReplayOutcome`; 2.6 (Vite proxy reads `BTM_API_URL` from the shell first); 7.4 ("Set in-process by tools"); 8.1; the "B-T22b and Vite" note of 10.2. From the repo: `tools/cli/src/main.ts` (its `replay` branch and `repoRoot`), `tools/cli/src/replay.ts` (the same five in-process values), `tools/cli/src/browser/generate.ts` (`specLines`), `apps/web/vite.config.ts` (`strictPort`).
- Produces: `replayInBrowser(ref, repoRoot): Promise<number>` (4.8 exact). Internal choice (Samarth's; not in CONTRACTS: a choice made inside this card, not a missing contract item, so do not stop to ask about it): `answerReplay(capsule: Capsule, req: { method: string; path: string; headers: Record<string, string>; body: string }, target: ReplayTarget): Promise<{ status: number; headers: Record<string, string>; body: string }>`; `startReplayServer(capsule: Capsule, target: ReplayTarget, port: number): Promise<{ close(): Promise<void> }>`.

**Behaviour:**
1. `answerReplay`: when the request's method and path equal the capsule's `request.method` and `request.rawPath`: the event is `eventFromCapsule(capsule)` with its `body` replaced by `req.body` (what the browser actually sent); run `runReplay(target, event, replayBlockOf(capsule))` and await the outcome; `failure` or `pass` → its `response` (status, headers, body); `unknown-key` or `unsupported` → 500 `{"message":"Something went wrong"}`. Any other request → 404 `{"code":"NOT_FOUND","message":"No such route"}` (CONTRACTS 4.8: `@btm/cli` cannot import the web mock; the hero spec needs only its own route). Every reply has `content-type: application/json; charset=utf-8`.
2. `startReplayServer`: `node:http` on `127.0.0.1` only, the given port (8788); reads the body as UTF-8; calls `answerReplay`.
3. `replayInBrowser(ref, root)`, in order. `root` is the `repoRoot` that `main.ts` already computes and passes to `pull` and `replay`. Every file path below is built with `join(root, '.btm', <file name>)`, never as a relative path. Every child process is started with `spawn` or `execFile`, an argument array and the option **`cwd: root`**: the spec writes `.btm/<ref>.result.json` relative to its working folder, so any other folder makes step 8 print `saw no response` and exit 1. On Windows, `npm` is started as the program `cmd.exe` with the fixed arguments `/d`, `/s`, `/c`, then `npm` and npm's own arguments (step 5).
   1. `ref` check (exit 2, as replay). `.btm/<ref>.ticket.json` missing → stderr `` `replay --browser: .btm/${ref}.ticket.json not found. Run: npm run btm -- pull ${ref}` ``, exit 2.
   2. `await import('@playwright/test')` fails → stderr `replay --browser: Playwright is not installed. Run: npm install -D -w @btm/cli @playwright/test@1.65.2 --save-exact, then npx playwright install chromium`, exit 5.
   3. Write `.btm/<ref>.spec.ts`: the lines of `specLines(episode, capsule)` (both from the saved ticket) joined with `\n`, plus a final `\n`; delete an old `.btm/<ref>.result.json`.
   4. Set these five values in this process, as `tools/cli/src/replay.ts` does: `BTM_REPLAY_ALLOWED` to `'true'`, `AWS_ENDPOINT_URL_DYNAMODB` to `'http://127.0.0.1:9'`, `AWS_REGION` to `'ap-southeast-2'`, `AWS_ACCESS_KEY_ID` to `'replay'`, `AWS_SECRET_ACCESS_KEY` to `'replay'` (AGENTS R36's carve-out, CONTRACTS 4.8 and 7.4 "Set in-process by tools": dummies, never real credentials). Then load the app with `const { app, btmOptions } = await import('@btm/darwaza-btm');` then start `startReplayServer(capsule, { app, btmOptions }, 8788)`. The package is BTM's wiring package `apps/darwaza-btm`. Importing it attaches BTM's DynamoDB recorder to Darwaza's `ddb`, so the replay's DynamoDB calls reach FakeTable. Never import `@darwaza/api` or `@darwaza/api/lambda` here: Darwaza alone has no BTM recorder. Never import `@btm/darwaza-api`: that package does not exist any more. The five in-process values must still be set before this import.
   5. Start Vite with `spawn`: on Windows the program `cmd.exe` with the arguments `/d`, `/s`, `/c`, `npm`, `run`, `dev`; elsewhere the program `npm` with `run`, `dev`. Options: `cwd: root`, and as `env` a copy of `process.env` plus `BTM_API_URL` set to `http://127.0.0.1:8788` (only the child gets it, CONTRACTS 10.2 note "B-T22b and Vite"). Wait until `http://localhost:5173/` answers (poll every 500 ms, at most 30 s; else stderr `replay --browser: the dev server did not start`, exit 5).
   6. Run Playwright and wait for it to exit, with `cwd: root`: the program `process.execPath` (the Node that runs the CLI) with the arguments `<cli.js path>`, `test`, `--config`, `join(root, '.btm')`, `<ref>`, `--headed`, `--workers=1`, `--reporter=line`. `--config` with a folder makes that folder the test folder, and `<ref>` is the file filter, so Playwright finds `<ref>.spec.ts` although `.btm/` is git-ignored (with no config that sets a test folder, Playwright may skip git-ignored files; UNVERIFIED, checked in pre-event item 25). `<cli.js path>` is what `createRequire(import.meta.url).resolve('@playwright/test/cli')` returns (UNVERIFIED export name; fallback `join(root, 'node_modules', '@playwright', 'test', 'cli.js')`). A start failure → exit 5.
   7. Stop the replay server and Vite, always, in `finally`. Vite on Windows: `execFile` the program `taskkill` with the arguments `/pid`, `String(child.pid)`, `/T`, `/F`. `/T` ends the whole tree (`cmd.exe`, `npm` and the Vite `node` process); `child.kill()` alone ends only `cmd.exe` and leaves Vite holding port 5173, so the next run fails because the port is busy (`strictPort` in `apps/web/vite.config.ts`). Elsewhere: `child.kill('SIGTERM')`.
   8. Read `.btm/<ref>.result.json`. Missing → `Browser replay: saw no response on <METHOD> <route> (recorded <status>).`, exit 1. Else print `` `Browser replay: saw ${status} on ${method} ${route} (recorded ${recorded}).` `` with `method` and `route` from the episode trigger and `recorded` being `capsule.response.statusCode`; exit 0 when equal, else 1.

**Tests:** `tools/cli/test/replay-server.test.ts` (new; no browser, no network: it calls `answerReplay` directly). Before each test, save `BTM_REPLAY_ALLOWED` and set it to `'true'`; restore it afterwards (delete the key when it was unset), as `tools/cli/test/replay.test.ts` does. The test sets no `AWS_*` value (CONTRACTS 7.4: only the CLI's replay files do). `S` is the 8.1 sample: each test that uses it reads it inside the test with `readFileSync(fileURLToPath(new URL('../../../fixtures/capsules/hero.sample.json', import.meta.url)), 'utf8')` (the path is relative to `tools/cli/test/`) and parses it with a type assertion to `Capsule` (a type-only import from `@btm/shared`, CONTRACTS 2.4); never at module top level. `target` is `{ app, btmOptions }`, taken inside each RS test from `await import('@btm/darwaza-btm')` made after `BTM_REPLAY_ALLOWED` is set. Never use a static import at the top of the file, and never import `@darwaza/api` directly. RS1's body `{"code":"NO_SUCH_ID","message":"No account with this email"}` and RS3's `No such route` match Darwaza's `ERROR_MESSAGES`; keep them as written. Not a conflict: `node:fs` and `node:url` are allowed in tests (AGENTS R4).

| Test | Input | Exact expected output |
|---|---|---|
| RS1 | `answerReplay(S, { method: 'POST', path: '/api/app/signin', headers: {}, body: '{"email":"Ashok.Bhadra@Example.com"}' }, target)` | `status` 404; `body` `'{"code":"NO_SUCH_ID","message":"No account with this email"}'` |
| RS2 | the same with body `'{"email":"ashok.bhadra@example.com"}'` | `status` 200 |
| RS3 | `answerReplay(S, { method: 'GET', path: '/api/btm/tickets/4bf92f3577b34da6a3ce929d0e0e4736', headers: {}, body: '' }, target)` | `status` 404; `body` `'{"code":"NOT_FOUND","message":"No such route"}'` |
| BRW1 | by hand: `npm run btm -- pull <ref> --api <btm-a or btm-live ApiUrl>` (a hero ref captured on that stack), then `npm run btm -- replay --browser <ref>` | a Chromium window opens on the sign-in screen, fills the stand-in email into the Email box in one step (Playwright `fill` sets the whole value at once; `slowMo` 500 ms adds a pause between actions, not between keys), pauses, clicks **Sign in**, and shows `No account with this email`; last line `Browser replay: saw 404 on POST /api/app/signin (recorded 404).`; `$LASTEXITCODE` 0 |

**Steps:**
- [ ] **18:20–19:00, you, not the AI:** the install of "Before you start", after Yuvraj's OK at S2. Then start the AI with the prompt below; it checks `git status` and `git diff --stat` (only `tools/cli/package.json` and `package-lock.json` changed). This first commit is a `chore` commit with no tests: a dependency card's own COMMIT 1 may be `chore` (AGENTS R25 item 1, REVIEW-CHECKLIST 6), so it is not a conflict. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T22b: add @playwright/test 1.65.2
Changed:
- tools/cli/package.json: devDependency @playwright/test 1.65.2 (exact)
- package-lock.json: only the lines the install changed
Checked: git diff --stat -> only these two files; npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0
Please run:
  git add tools/cli/package.json package-lock.json
  git status
  git commit -m "chore(cli): B-T22b add @playwright/test 1.65.2"
  git push -u origin b/B-T22b-browser-run
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Sat 19:00–19:20, you, not the AI: the storyboard call** with Sachin and Yuvraj (PLAN-Y JOB-STORY; PLAN-A A-T24a step 1). Yuvraj walks plan §10 row by row and pins the final storyboard in the team chat. Rows whose bug was cut at S2 are dropped. The AI waits; the work below starts at 19:20.
- [ ] From 19:20: RS rows and the stubs (the stubs keep the parameter names and import only the types their signatures use). `npm run typecheck` and `npm run lint` pass; RS1 to RS3 fail. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T22b: replay server answer tests and stubs
Changed:
- tools/cli/test/replay-server.test.ts: RS1–RS3 added
- tools/cli/src/browser/replay-server.ts: answerReplay and startReplayServer stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> RS1–RS3 fail; earlier rows still pass
Please run:
  git add tools/cli/src/browser/replay-server.ts tools/cli/test/replay-server.test.ts
  git status
  git commit -m "test(cli): B-T22b pin the replay server answers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2: RS rows pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of B-T22b: local replay server
Changed:
- tools/cli/src/browser/replay-server.ts: answerReplay (rule 1) and startReplayServer (rule 2)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> RS1–RS3 pass
Please run:
  git add tools/cli/src/browser/replay-server.ts
  git status
  git commit -m "feat(cli): B-T22b local replay server"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 and the `main.ts` branch; `npm run check`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of B-T22b: headed browser replay
Changed:
- tools/cli/src/browser/run.ts: replayInBrowser (rule 3)
- tools/cli/src/main.ts: the replay --browser branch
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/cli -> RS1–RS3 pass; npm run check -> exit 0, ℹ fail 0; BRW1 is listed for you to run
Please run:
  git add tools/cli/src/browser/run.ts tools/cli/src/main.ts
  git status
  git commit -m "feat(cli): B-T22b headed browser replay"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI, on the committed (clean) tree: run BRW1 on your Windows machine. If the arguments after `--` do not reach the CLI, run the same lines with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.
- [ ] You, not the AI: open the PR "B-T22b browser replay run" by 20:10, only after B-T22a has merged (`gh pr create --base main --web`), with the BRW1 output; request Yuvraj (lock file). It must merge by 20:30. Stop at 20:30 whatever the state: B-T21c starts.

**Done when:** `npm run check` exits 0; RS1 to RS3 pass; BRW1 passes on your Windows machine. If BRW1 is not green at 20:30, the run is cut from the video (plan §8 S2); merge only what is green.

**Do NOT:** let the AI run `npm install`, `npx` or the browser replay; bind either server to `0.0.0.0`; point the run at a real stack (the replay server is the only API); add a Playwright job to CI. Playwright runs only on your machine; CI stays exactly the two jobs `check` and `guard` (REPO-SETUP 3.6 and 3.7). If a job is ever added, only Yuvraj adds it, by hand, in his own PR.

**If stuck (after 2 failed attempts):**
- Port 5173 or 8788 busy: close other `npm run dev` and `npm run mock` windows (Vite's `strictPort` makes it fail loudly). Busy only on the **second** run: the first run's Vite is still alive, so step 7 is not using `taskkill /T /F` on Windows. Free the port by hand: `Get-NetTCPConnection -LocalPort 5173` shows the owning process id; `Stop-Process -Id <that id>`.
- `No tests found`: check that step 6 passes `--config` with the absolute `.btm` folder and the ref as the filter, and that `cwd` is `root`. Run the same command by hand from the repo root with `--list` added and compare with your pre-event item 25 notes. Still nothing: stop and tell Yuvraj. Never add a Playwright config file to the repo or change `.gitignore` (a protected path).
- `saw no response` although the browser showed the 404: the spec ran in another working folder; check `cwd: root` on both children.
- The spec cannot find `@playwright/test`: the install was not in `@btm/cli`'s workspace. Chromium does not open on Windows: `npx playwright install chromium` again (you).

**Prompt for your AI (paste as is):**

```text
Task B-T22b from docs/PLAN-B-frontend.md (card "B-T22b: browser replay, part 2: replay server and the headed run"). STRETCH; B-T22a was green at S2.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers tools/cli). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.5, 2.4, 2.6, 3.5, 3.6 (ReplayOutcome), 4.3 (run-replay.ts, event.ts), 4.8, 7.4 ("Set in-process by tools"), 8.1 and the "B-T22b and Vite" note in 10.2. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on tools/cli/src/main.ts (its replay branch and repoRoot), tools/cli/src/replay.ts (the five in-process values), tools/cli/src/browser/generate.ts (specLines) and tools/cli/test/replay.test.ts (how it saves and restores environment values). I have already installed @playwright/test myself.
Touch only the files in the card's "Files" list (never package-lock.json yourself). Child processes: argument arrays only, and cwd set to the repo root for every child.
On Windows stop Vite with taskkill /pid <pid> /T /F exactly as rule 3.7 says; child.kill() alone is not enough there.
Rule 3.4's AWS_* dummy values are covered by AGENTS R36's carve-out (CONTRACTS 4.8 and 7.4), the same values tools/cli/src/replay.ts sets: set them only in tools/cli/src/browser/run.ts, and do not stop to ask about R36 for them. The RS tests set only BTM_REPLAY_ALLOWED.
After CHECKPOINT 1, wait for my "go" at 19:20 (I am in a call until then).
Then write the RS tests and the stubs (they keep the parameter names; unused parameters pass lint, CONTRACTS 2.4); run npm test -w @btm/cli and show the failures.
Then do one checkpoint at a time, in the order of the card's Steps. Print exactly the card's lines. No new packages.
Before each checkpoint, run npm run typecheck, npm run lint and npm test -w @btm/cli, show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run btm: print BRW1 for me.
Never run npm run dev, npm run mock or npm run preview; I run them in a second terminal.
At the end list BRW1 for me and draft the PR description.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C10: gate S2, keep only correct bugs (Sat 18:00 · ~20 min · no PR, or one small PR)

- [ ] With Sachin and Yuvraj: for each bug #2 to #6, open a ticket captured on `btm-a` (or `btm-live`) and compare its causes table and headline with plan §6.3. Call each `keep` or `cut`.
- [ ] Live checks still open from today's cards. Run each on `btm-a` now, with `$env:BTM_API_URL = "<btm-a ApiUrl>"`, then `npm run dev` (no `npm run local`, no `npm run mock`). The checks:
  - B-T17 honest card;
  - B-T18 report;
  - B-T19's bug #2 check;
  - B-T20's bugs #3 and #5 check;
  - B-T21b's imported resident (its live bullet).

  B-T19's and B-T20's checks are the hand checks written in those cards, run against `btm-a` instead of the mock. Sign up first: btm-a has no account for you yet. A failing check makes its bug `cut`.
- [ ] If bug #4 is `cut`, hide the Playground's imported-resident button (`playground-imported` in `apps/web/src/playground/Playground.tsx`):
  1. Branch: `git fetch origin`, then `git switch -c b/B-C10-cut-bugs origin/main` (AGENTS R23), then `npm ci`.
  2. Make one commit, `fix(web): B-C10 hide Playground imported button (bug 4 cut at S2)`, after `npm run check` exits 0.
  3. Open one PR, "B-C10 cut bugs", by 18:40 (`gh pr create --base main --web`). Yuvraj or Sachin approves; Yuvraj merges; it must merge by 19:00. If B-T22b is kept, do this before its install.

  Bugs #2, #3, #5 and #6 start on Darwaza screens (`home-dues`, `home-guest`, sign-up). Those live in read-only `darwaza/` and are never hidden or edited. For them, `cut` means: not pinned (B-C11), no README provenance row (B-T23), and not in the video. No PR is needed for them. The playground cards need no change: they show only pinned bugs.
- [ ] B-T22a green, and Yuvraj OK with the Playwright install? Then B-T22b's install starts at 18:20. If not, stretch 5 is cut: you join the 19:00–19:20 storyboard call, then do B-T21c (the pin script) 19:20–20:00 and B-T23 20:00–22:00.
- [ ] Post `S2: keep <list>, cut <list>, browser replay <kept|cut>`.

**Done when:** the S2 line is posted and, if #4 was cut, its Playground button is hidden on `main`.

### B-T21c: the pin script (Sat 20:30–21:10, or 19:20–20:00 if B-T22b is cut · ~40 min · PR title "B-T21c pin script")

**STRETCH: start only after gate S1.**

**Why:** each playground card links a pinned ticket that cannot be deleted and outlives the 7-day TTL (CONTRACTS 6.2 rules 3 and 4). This script writes the pins that B-T21a's route serves; B-C11 (you) runs it on `btm-live` tonight at 22:30.

**Before you start:** B-T21a merged (due 16:15). This card works only in `scripts/`, so it waits for nothing else. Branch: `git fetch origin`, then `git switch -c b/B-T21c-pin-script origin/main` (AGENTS R23), then `npm ci`. Open the PR by 21:10 (20:00 if B-T22b is cut); it must merge by 21:40 (20:30), before the 22:00 freeze. B-T23 starts when the PR is open (21:10, or 20:00).
- No test-first commit: `scripts/` has no unit tests, so this card's first commit is `feat`; that is not a conflict (AGENTS R25 item 1, REVIEW-CHECKLIST 6). Its checks PG1 to PG3 are yours, by hand.

**Files (touch only these):** `scripts/pin-playground.ts` (new). The root `pin` script in `package.json` already exists (CONTRACTS 2.7); never edit `package.json`.

**Interfaces:**
- Consumes: CONTRACTS 2.7 (`npm run pin`), 5.3.11 (the `title` and `tryIt` table), 6.1 (BtmTable), 6.2 BT1 (capsule items), BT6, BT7 and rule 3, 6.4 AP11 and AP17, 7.3 (`BtmTableName`), 7.4 (`guard.ts`; the `pin-playground.ts` row). From the repo: `scripts/guard.ts` (`fail`, `loadEnvLocal`, `stackFrom`, `run`, `accountGuard`, `stackOutputs`).
- Produces: `npm run pin -- <bug> <traceId> [--stack <name>]` (CONTRACTS 6.2 rule 3 and 7.4; no other option), last line `Pinned bug <n>`.

**Behaviour** (`scripts/pin-playground.ts`: Node built-ins and `./guard.ts` only, CONTRACTS 1.5; prefix `pin`):
1. Load `.env.local` with `loadEnvLocal('pin')`; the stack is `stackFrom(process.argv, 'pin')`. `bug` is the first plain argument of `process.argv.slice(2)` (not `--stack` or its value), an integer 1 to 6; `traceId` is the second, 32 lowercase hex characters and not all zeros. Anything else → `fail('pin', 'usage: npm run pin -- <bug 1..6> <traceId> [--stack <name>]')`.
2. `accountGuard('pin')`; the table is the `BtmTableName` output of `stackOutputs(stack)`.
3. Call `aws` only through `run('aws', [...], false)` from `guard.ts` (it uses `execFileSync` with an argument array, AGENTS R40), with `--profile btm` among the arguments; give `JSON.parse` of its output a type assertion (CONTRACTS 2.4). Every value passed to `aws dynamodb` as JSON goes through a temp file in `os.tmpdir()` (`file://<path>`, deleted in `finally`), never inline JSON (PowerShell and `cmd.exe` quoting).
4. Query (AP11, low-level JSON): `aws dynamodb query --profile btm --table-name <table> --key-condition-expression "pk = :pk" --expression-attribute-values file://<tmp> --consistent-read --output json` (the CLI follows pages itself). No item whose `type.S` is `CAP` → `fail('pin', 'no capsule for this trace; nothing pinned')`. At checkpoint 1 the script stops here with `new Error('not implemented')` when a capsule is found.
5. For every item: `expiresAt` becomes `{ "N": "1814313600" }`. When it has a `json` string whose parsed object has an `expiresAt` key, set that key to 1814313600. For a CAP item with `status` `pending`: remove the `hiddenAfter` attribute, set `status` to `reported`, and inside `json` set `status` to `'reported'` and `hiddenAfter` to `null`. When `json` changed, set `bytes` to its new UTF-8 length. Re-put each with `aws dynamodb put-item --profile btm --table-name <table> --item file://<tmp>`.
6. Put BT6 `{ pk: PLAYGROUND, sk: BUG#<n>, type: CARD, bug: <n>, title, ticketId: <traceId>, tryIt, expiresAt: 1814313600 }` (low-level JSON, through a temp file) with `title` and `tryIt` copied exactly from the 5.3.11 table for that bug. There is no other text and no other option (CONTRACTS 6.2 rule 3).
7. Put BT7 `{ pk: TRACE#<traceId>, sk: PIN, type: PIN, bug: <n>, expiresAt: 1814313600 }`.
8. Print `Pinned bug <n>`.

**Checks** (by hand; you run these, never the AI):

| Check | Input | Exact expected output |
|---|---|---|
| PG1 | `npm run pin -- 7 4bf92f3577b34da6a3ce929d0e0e4736 --stack btm-b` | `pin: usage: npm run pin -- <bug 1..6> <traceId> [--stack <name>]`; exit 1 |
| PG2 | `npm run pin -- 1 ffffffffffffffffffffffffffffffff --stack btm-b` | `pin: no capsule for this trace; nothing pinned`; exit 1 |
| PG3 | on `btm-b` (it has B-T21a's route since its deploy after that merge): a fresh hero ref (`$env:BTM_API_URL = "<btm-b ApiUrl>"`, `npm run dev`; sign up as `test.user@example.com` if that account is not on `btm-b` yet, then sign in as `Test.User@Example.com`, **Send to developers**); then `npm run pin -- 1 <ref> --stack btm-b` | `Pinned bug 1`; `curl.exe -s "<btm-b ApiUrl>/api/btm/playground"` lists it; on its ticket page **Delete now** → `This ticket is pinned for the playground and cannot be deleted.`, and the ticket stays |

**Steps:**
- [ ] Rules 1 to 4. No test-first commit (see Before you start). These four short rules are one slice of about 50 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T21c: pin script arguments, guards and the trace query
Changed:
- scripts/pin-playground.ts: arguments, guards, the aws temp-file calls and the query (rules 1 to 4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0
Please run:
  git add scripts/pin-playground.ts
  git status
  git commit -m "feat(scripts): B-T21c pin script arguments and the trace query"
  git push -u origin b/B-T21c-pin-script
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI, on the committed (clean) tree: run PG1 and PG2 in PowerShell and paste the output into the chat. If the arguments after `--` do not reach the script (PG1 then prints the usage line for another reason, or complains about the stack), run the same line with `npm.cmd` instead of `npm` (START-HERE 4). Unverified: whether PowerShell's `npm` passes the arguments after `--` on every npm version; `npm.cmd` is the fallback.
- [ ] Rules 5 to 8. These four short rules are one slice of about 50 lines, under AGENTS R25's 100-line limit; this card sets the slice, so it is not a conflict. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T21c: pin script writes the pins
Changed:
- scripts/pin-playground.ts: the re-puts, BT6, BT7 and the last line (rules 5 to 8)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0, ℹ fail 0; PG1 to PG3 are listed for you
Please run:
  git add scripts/pin-playground.ts
  git status
  git commit -m "feat(scripts): B-T21c pin script writes the pins"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI, on the committed (clean) tree: run PG1 to PG3 and paste the output into the chat.
- [ ] You, not the AI: open the PR "B-T21c pin script" by 21:10, or 20:00 if B-T22b is cut (`gh pr create --base main --web`), with the PG1 to PG3 output; request Yuvraj or Sachin. It must merge by 21:40 (20:30). Then start B-T23.

**Done when:** `npm run check` exits 0; PG1 to PG3 pass (you run them, never the AI); the PR is merged by 21:40 (20:30 if B-T22b is cut).

**Do NOT:** pin on `btm-live` from this card (B-C11 does it); add any option other than `--stack` (there is no clock option: a #3 ticket that was not captured at night is never pinned, CONTRACTS 10.2 A-T22); start `aws` other than through `run`; inline JSON in `aws` arguments; print item contents; make the AI run the script.

**If stuck (after 2 failed attempts):** `aws` says "Error parsing parameter '--item'": the argument must be `file://` followed by the plain temp-file path (what the AWS CLI reads; not `pathToFileURL`), and the file must be written as UTF-8 without a byte-order mark. Still failing: post the error line (never the item) to Yuvraj. Not green at 21:10 (20:00): open the PR with what is green and ask for a quick review; not merged at 21:40 (20:30): tell Yuvraj in the team chat; B-C11 then pins nothing (the playground shows `No bugs are pinned yet.`).

**Prompt for your AI (paste as is):**

```text
Task B-T21c from docs/PLAN-B-frontend.md (card "B-T21c: the pin script"). STRETCH, gate S1 is passed.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers scripts/). Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.5, 2.4, 5.3.11, 6.1, 6.2 (BT1, BT6, BT7, rule 3), 6.4 (AP11, AP17), 7.3 and 7.4 (guard.ts and the pin-playground.ts row). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on scripts/guard.ts (fail, loadEnvLocal, stackFrom, run, accountGuard, stackOutputs); read it before you write, and never edit it.
Create only scripts/pin-playground.ts. Use guard.ts helpers and Node built-ins only. Titles and tryIt texts are copied from CONTRACTS 5.3.11 exactly; the script takes no option other than --stack.
Call aws only through run('aws', [...], false) from guard.ts, with --profile btm among the arguments; JSON for aws goes through temp files; give JSON.parse of its output a type assertion (CONTRACTS 2.4).
Print exactly the card's messages. Follow the card's Behaviour rules in order.
This card has no unit tests; its first commit is a feat commit, as the card says. Do one checkpoint at a time, in the order of the card's Steps. No new packages.
Before each checkpoint, run npm run typecheck and npm run lint (before CHECKPOINT 2 also npm run check), show the output, and put each result on the Checked line.
At each COMMIT step post the card's CHECKPOINT block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command, and never npm run pin: print the PG commands for me.
At the end draft the PR description with my PG1 to PG3 output.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-T23: architecture diagram and README draft (Sat 21:10–22:00, or 20:00–22:00 if B-T22b is cut · ~50 min, or ~120 min if B-T22b is cut · PR title "B-T23 diagram and README draft")

**Why:** the README needs the draw.io diagram with AWS icons (also 3 seconds of the video), the problem and the comparison with similar tools, the install lines and the provenance rows of the bugs kept at S2. Every fact the README needs is written in this card (plan.md is not in the repo).

**Before you start:** B-T15 merged (and `b/B-T15-fix-provenance`, if F2 needed a fix); S2 called. Start when B-T21c's PR is open: 21:10, or 20:00 if B-T22b is cut (then the order is the 19:00–19:20 storyboard call, B-T21c, this card). draw.io with the AWS Architecture Icons library (pre-event item 28). Branch: `git fetch origin`, then `git switch -c b/B-T23-readme-draft origin/main` (AGENTS R23), then `npm ci`. Open the PR by 22:00.
- No test-first commit: this is a docs card, so its first commit is `docs`; that is not a conflict (AGENTS R25 item 1, REVIEW-CHECKLIST 6).

**Files (touch only these):** `docs/architecture.drawio`, `docs/architecture.png` (new), `README.md` (your sections only), `docs/bug-provenance.md`.

**Behaviour:**
1. **Diagram** (`docs/architecture.drawio`, exported to `docs/architecture.png` at 2x, white background): the boxes and arrows of plan §3.2 exactly, with AWS icons: Browser (Darwaza + BTM SDK, ticket page) → CloudFront → S3 (web build) and → API Gateway HTTP API (per-route limits) → AppFn, BtmApiFn, AnalyzeFn; AppFn → AppTable ("real app data") and → BtmTable ("capsule: stand-ins only"); BtmApiFn and AnalyzeFn → BtmTable; AnalyzeFn → Bedrock Nova ("causes table, no values"); the three functions → CloudWatch Logs + data protection; a dashed arrow BtmTable → Laptop (`npm run btm -- pull`, `sam local invoke` + Finch, or `btm replay`). One label on AnalyzeFn: `no access to AppTable`. No account id, no real URLs, no names.
2. **README sections you write** (replace the `<!-- B-T23 … -->` comments only):
   - `## The problem`: 4 to 6 short sentences built only from these facts:
     - A developer on hotfix duty gets a support ticket with nothing but a phone screenshot: "No account with this email."
     - He types the user's email into sign-in and it works, so the ticket closes as "cannot reproduce", while the user is still locked out.
     - To debug it, he had to look at the user's real email and phone number, which he never needed.
     - The user signed up on a phone in lowercase; the laptop's autofill typed the same address with capitals, and sign-in looks the email up exactly as typed. The clue, the capitals, is the one thing nobody records.
   - `## The problem`, continued: then one comparison table with the columns `Tool`, `Records` and `What it misses for this bug`, one row per group below, using only these facts (no other claims about these tools):
     - Sentry Session Replay, LogRocket, Jam and OpenReplay: record the browser and mask text (Sentry Session Replay masks all text by default, so the capitals are gone). Their AI suggests causes from telemetry and code. As far as their docs say, none of them re-runs the failing input with controlled changes, and a recording of the screen cannot be re-run against the server.
     - Keploy: records API and database calls and replays them as mocks. Its `[REDACTED]` masking would erase this clue.
     - Replay.io: re-runs the browser runtime deterministically, but it records raw values.
   - `## Architecture`: `![Architecture](docs/architecture.png)` and one sentence: `One SAM template deploys everything; CloudFront serves the page and /api/* from one origin.` (Sachin adds the service table, A-T25a.)
   - `## Add it to your app`: three lines in one `ts` code block, then one sentence each saying where it goes:
     - browser (same origin): a call to `init` with `endpoint: '/api/btm'` and `app: 'darwaza'` (CONTRACTS 4.7);
     - Lambda: the exported `handler` is `withTimeMachine(app, { captureCodes: ['NO_SUCH_ID'] })`; its sentence says this is the short form, and that real calls also pass `app` and `tables` (CONTRACTS 4.2 notes) and attach BTM's DynamoDB recorder to the app's DynamoDB client, as `apps/darwaza-btm/src/handler.ts` does for Darwaza;
     - logs: a Powertools `Logger` created with the `logFormatter` option set to a new `BtmFormatter` (CONTRACTS 4.2); its sentence adds `(the logs line needs stretch 0; without it, app code does not log)` when Y-T11b (the log formatter) was cut.
   - `## Bug provenance`: add one row per bug kept at S2, other than #1, to the README table, in the form of row 1: the number; its CONTRACTS 5.3.11 title; the links from that bug's `Upstream reports` cell in `docs/bug-provenance.md`; its `How close` value. Below the table in `docs/bug-provenance.md`, add one line `Shown live with BTM: #1, #<n>, …` listing the bugs kept at S2. Never write `Built`: all six bugs were built into Darwaza before the event (`darwaza/docs/BUGS.md`). That file keeps its six rows and has no `Built` column.
   - `## Replay on your laptop`: add one line above the three commands: `Clone with: git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git` (the `darwaza/` submodule must be there before `npm ci`). Keep the three commands exactly as they are.
   - If the README still has the line `Live: <WebUrl>` (B-T15's placeholder), replace `<WebUrl>` with the `btm-live` `WebUrl` from B-C06 (you give it to the AI).
3. Screenshots are not taken now (B-C14 takes the final ones on Sunday).

**Checks:**

| Check | Input | Exact expected output |
|---|---|---|
| AR1 | `docs/architecture.png` opened in the GitHub preview of your branch | every box of plan §3.2 present; text readable at 100% |
| AR2 | `Select-String -Path README.md -Pattern "B-T23"`, then `Select-String -Path README.md -SimpleMatch "<WebUrl>"` | no lines from either (all placeholders replaced) |
| AR3 | the rendered README | no marketing words ("revolutionary", "seamless", "magic"); every bug row has a link |

**Steps:**
- [ ] Rule 1 (you, in draw.io; no AI for the diagram, so you fill in this block yourself). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-T23: architecture diagram
Changed:
- docs/architecture.drawio: the plan §3.2 diagram with AWS icons (rule 1)
- docs/architecture.png: its 2x export, white background
Checked: AR1 -> every box of plan §3.2 present; text readable at 100%
Please run:
  git add docs/architecture.drawio docs/architecture.png
  git status
  git commit -m "docs(docs): B-T23 architecture diagram"
  git push -u origin b/B-T23-readme-draft
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 2. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of B-T23: problem, architecture, install and provenance
Changed:
- README.md: The problem, Architecture, Add it to your app, Bug provenance rows, the clone line in Replay on your laptop, the Live line if it was a placeholder (rule 2)
- docs/bug-provenance.md: the Shown live with BTM line for the bugs kept at S2
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed); AR2 Select-String lines -> no lines; AR3 is listed for you
Please run:
  git add README.md docs/bug-provenance.md
  git status
  git commit -m "docs(readme): B-T23 problem, architecture, install and provenance"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-T23 diagram and README draft" by 22:00 (`gh pr create --base main --web`); request Yuvraj or Sachin. Docs may merge after the 22:00 freeze (the freeze allows only bug fixes for code, plan §8); it must merge before B-C14 starts (Sun 16:00), because both edit `README.md`.

**Done when:** AR1 to AR3 pass and the PR is open by 22:00.

**Do NOT:** edit sections owned by Sachin or Yuvraj; claim a bug works that was cut at S2; use a paid icon set or a paid diagram tool.

**If stuck (after 2 failed attempts):** draw.io export looks blurry: File → Export as → PNG, zoom 200%, border 10. Running late at 21:40: commit the diagram and the install lines; the comparison table moves to B-C15.

**Prompt for your AI (paste as is; only for the README text):**

```text
Task B-T23 from docs/PLAN-B-frontend.md (card "B-T23: architecture diagram and README draft"), rule 2 only.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers README.md or docs/). Then read docs/CONTRACTS.md section 0 and sections 1.4 (README.md row), 2.4, 4.2 (withTimeMachine and BtmFormatter), 4.7 (init) and 5.3.11 (the bug titles). Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on README.md (B-T15's sections and the B-T23 placeholder comments) and docs/bug-provenance.md (its six rows).
Before you write, I give you the S2 line from the team chat (which bugs were kept), whether Y-T11b (the log formatter) was cut, and the btm-live WebUrl. If I have not, ask me for them; never guess them.
Edit only README.md and docs/bug-provenance.md, only the parts rule 2 names.
plan.md is not in the repo: every fact you need is written in the card. Use only those facts; never add a claim about a tool, a feature or a number the card does not give. Plain, short sentences; no marketing words.
Before the checkpoint, run npm run typecheck and npm run lint (this card changes no code; both must still exit 0) and the AR2 Select-String lines; show the output and put each result on the Checked line.
At the card's COMMIT 2 step post its CHECKPOINT 2 block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C11: playground pins on `btm-live`, night backup, Sunday pin (Sat 22:30–23:00; Sun 00:30–00:50 only if asked; Sun 08:15–08:30 · no PR)

`btm-live` is final after Sachin's 22:00–22:30 deploy (A-T22). Only you or Yuvraj run the pin script (B-T21c), against `btm-live` (CONTRACTS 6.2 rule 3). It needs B-T21c merged (21:40; 20:30 if B-T22b was cut); if it is not, pin nothing, tell Yuvraj, and the playground shows `No bugs are pinned yet.`

- [ ] After `Deployed btm-live at <sha>` and Yuvraj's `npm run seed -- --stack btm-live` (for #4): `git switch main`, `git pull`, `npm ci`, `npm run deploy-web -- --stack btm-live` (the frozen web build). If the arguments after `--` do not reach a script here or below, run the same line with `npm.cmd` instead of `npm` (START-HERE 4).
- [ ] For each bug kept at S2 except #3 (it is pinned only from a night capture, below), in a signed-out InPrivate window on `WebUrl`: follow its `tryIt` text (CONTRACTS 5.3.11; for #4 the **Sign in as an imported resident (demo)** button is always on the Playground) to make a fresh capture; **Send to developers**; open the ticket; **Find causes** (so the analysis is stored). Then `npm run pin -- <bug> <ref> --stack btm-live` → `Pinned bug <n>`.
- [ ] `curl.exe -s "<btm-live ApiUrl>/api/btm/playground"` lists one card per pinned bug; the Playground page shows them; **Delete now** on one pinned ticket shows `This ticket is pinned for the playground and cannot be deleted.`
- [ ] **Sun 00:30–00:50, backup only:** if Sachin asks (A-T22 part 2), join the call and run the #3 night capture yourself if his laptop fails: sign in on `WebUrl`, **Pre-approve a guest** for Tomorrow between 00:00 and 05:29 IST, then **Report a problem**, Send. Post the ref. Then sleep.
- [ ] **Sun 08:15:** if a #3 night ref was posted (captured between 00:00 and 05:29 IST): open it, **Find causes**, then `npm run pin -- 3 <night ref> --stack btm-live` → `Pinned bug 3`. No night capture: #3 is not pinned. A daytime #3 ticket never is, and the script has no clock option (CONTRACTS 6.2 rule 3 and the 10.2 A-T22 row); "clock set by replay" is only a video fallback (plan §10).
- [ ] Post `Pinned: <bug list>` with no refs needed (the playground shows them).

**Done when:** every kept bug (#3 only with a night capture) has a pinned, analysed ticket on `btm-live` and the playground lists exactly those.

### B-C12: your video takes and voice lines (Sun 08:30–11:30 · no PR)

Your segments (plan §10): **0:35–0:55** live Darwaza and the consent preview; **0:55–1:15** the ticket page; **2:44–2:55** diagram, playground grid, team, URL.

- [ ] Setup (plan §10 recording rules): OBS at 1920×1080, 30 fps; the browser at 125% zoom; the **fresh browser profile** that holds only the fictional saved address `Tanvi.Rathod@Outlook.com`; notifications off; no other tabs, bookmarks bar hidden; never the AWS Billing page.
- [ ] Before the 0:35 take, sign up once on `WebUrl` as `tanvi.rathod@outlook.com`, name `Tanvi Rathod` (the plan's fictional persona; the hero needs the lowercase account to exist).
- [ ] **0:35–0:55:** open `WebUrl` → **Sign in** → let autofill put `Tanvi.Rathod@Outlook.com` → **Sign in** → `No account with this email` → the consent preview (steps, fingerprint, stand-ins, **Send / Delete**). Do not click either button in this take.
- [ ] **0:55–1:15:** click **Send to developers**, then **Open the developer's ticket**; scroll slowly over steps, fingerprint and the stand-ins table. Write down the take's real stand-in values (for example `Typed: <value>` and `Stored: <value>`) for the on-screen text: every value on screen must come from this take, not from the plan.
- [ ] **2:44–2:55:** `docs/architecture.png` for 3 seconds; the Playground page with the pinned cards; the team slide (names and roles only); `WebUrl` and the repo URL.
- [ ] Voice lines, word for word (plan §10), recorded in a quiet room, 3 takes each:
  - 0:35: "Here's that bug, rebuilt. Tanvi's laptop fills in capitals. Before anything reaches a developer, Tanvi sees exactly what they'll get, and can delete it."
  - 0:55: "The developer never sees Tanvi's email. They see its shape, and a fake that breaks the same way: same capitals, still linked to the lowercase copy in the database."
  - 2:44: "One SAM template, three lines to install. Crash it yourself; the link is below."
- [ ] 3 takes per segment; name files `B-0035-take1.mp4`, `B-0055-take1.mp4`, `B-0244-take1.mp4` and voice files `B-0035-voice1.wav` and so on; put them in the folder Yuvraj shares for the edit. Delete the tickets you made for the takes afterwards (**Delete now**), except pinned ones.

**Done when:** at least one clean take and one clean voice line per segment are in the shared folder by 11:30.

### B-C13: edit the video with Yuvraj (Sun 11:30–16:00 · no PR)

- [ ] Clipchamp or DaVinci Resolve (free), 1080p timeline. Follow the plan §10 table row by row; total 2:55 or less.
- [ ] On-screen text from plan §10, except values that must match the take (stand-ins, counts): copy those from your B-C12 notes and from the app.
- [ ] Captions for every voice line.
- [ ] **15:00 trigger (plan §8):** if the edit is not nearly done, ship the short cut: hero, honest card, architecture.
- [ ] Export at 16:00: 1080p MP4. Check it once end to end for a real email, a real company domain, an employer name, an account id or a notification. Any hit: cut or blur it before Yuvraj uploads.

**Done when:** the video file is exported by 16:00 and handed to Yuvraj.

### B-C14: final README screenshots (Sun 16:00–17:00 · ~60 min · PR title "B-C14 README screenshots")

**Before you start:** B-T23 merged (it edits `README.md` too). Branch: `git fetch origin`, then `git switch -c b/B-C14-screenshots origin/main` (AGENTS R23), then `npm ci`. Open the PR by 16:40; it must merge by 17:00. No test-first commit: this is a docs card, so its first commit is `docs` (AGENTS R25 item 1, REVIEW-CHECKLIST 6).

- [ ] On `WebUrl`, fresh InPrivate window, 125% zoom, 1280-wide window: the consent preview, the ticket page (steps to stand-ins), the causes table with the Bedrock chip, the playground. Use `test.user@example.com` / `Test.User@Example.com` only.
- [ ] Save as PNG under `docs/img/` (CONTRACTS 1.2): `consent.png`, `ticket.png`, `causes.png`, `playground.png`. Check each image for anything personal (address bar profile icon, other tabs, notifications).
- [ ] Insert them under `## Judge this in 90 seconds` (one image line each, with alt text): you, or your AI with the prompt below.
- [ ] If your AI drafts the README lines, it stops here; otherwise you fill in this block yourself. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of B-C14: final screenshots
Changed:
- docs/img/consent.png, docs/img/ticket.png, docs/img/causes.png, docs/img/playground.png: new screenshots
- README.md: one image line each under "Judge this in 90 seconds"
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed); each image checked for anything personal -> none (you)
Please run:
  git add docs/img/consent.png docs/img/ticket.png docs/img/causes.png docs/img/playground.png README.md
  git status
  git commit -m "docs(readme): B-C14 final screenshots"
  git push -u origin b/B-C14-screenshots
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You, not the AI: open the PR "B-C14 README screenshots" by 16:40 (`gh pr create --base main --web`); Yuvraj or Sachin approves; Yuvraj merges it as soon as it is approved, by 17:00 (only he can merge to `main`). Still open at 17:00: it follows the Sunday README order of B-C15 (bring in `main` before merging: `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push`).

**Done when:** the four screenshots show on GitHub's rendered README.

**Prompt for your AI (paste as is; only for the README lines):**

```text
Task B-C14 from docs/PLAN-B-frontend.md (card "B-C14: final README screenshots"), the README image lines only.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers README.md or docs/). Then read docs/CONTRACTS.md section 0 and sections 1.2 (docs/img), 1.4 (README.md row) and 2.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on README.md (its "Judge this in 90 seconds" section) and the four PNG files I saved under docs/img/.
Edit only README.md: under "Judge this in 90 seconds", add one image line with short alt text for each of docs/img/consent.png, docs/img/ticket.png, docs/img/causes.png and docs/img/playground.png. Never open, change, rename or create an image, and change no other line.
Before the checkpoint, run npm run typecheck and npm run lint (this card changes no code; both must still exit 0), show the output, and put each result on the Checked line.
At the card's COMMIT 1 step post its CHECKPOINT 1 block filled in (AGENTS R27), then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
If the same error survives 2 attempts, stop and post the R44 summary.
```

### B-C15: fix README issues (Sun 17:00–19:30 · PR title "B-C15 README fixes")

**Sunday README order.** Three people edit `README.md` between 17:00 and 19:30 (plan §8 Sunday): Yuvraj's JOB-README (video link, AI tools table, research line), Sachin's A-T27 (teardown dates) and this checklist. The order:
1. JOB-README merges by 17:45.
2. A-T27 and B-C15 then each bring in `main` (`git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push`) before opening their PR, and again just before Yuvraj merges it if `main` moved (only Yuvraj merges to `main`).
3. Each person edits only their own lines (CONTRACTS 1.4). A merge conflict in `README.md`: REPO-SETUP 6.8, keep both sides' lines, commit the merge, push, and ask for a new approval.

- [ ] 17:00–17:45: read the whole rendered README as a judge: follow "Judge this in 90 seconds" exactly once on a laptop (Sachin does the phone, A-T26). Write down every wrong or unclear step. Reading needs no branch.
- [ ] After JOB-README merges (17:45; if it is late, start at 17:50 and merge `main` in when it lands: `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`; if the AI is waiting at a checkpoint, reply in one message: `committed. JOB-README merged`): `git fetch origin`, then `git switch -c b/B-C15-readme-fixes origin/main` (AGENTS R23), then `npm ci`.
- [ ] Fix one item at a time. Items: each wrong or unclear step you wrote down; the PR links in `## Who built what` (one or two per person, the biggest PRs); removing README provenance rows of bugs that were cut at S2 or whose BTM ticket is wrong on the live site (all six bugs always happen in Darwaza, so "the bug happens" is not the test); keeping the `Shown live with BTM:` line in `docs/bug-provenance.md` correct; the Darwaza disclosure sentence (if JOB-README's README does not contain `Darwaza was built Dec 9–16 by Yuvraj with Claude Code in its own repo (tag pre-event-2026-12-16); all BTM code and every integration line were written Dec 17–20; demo/fixed was made at the event.` exactly, tell Yuvraj; do not write it yourself); the comparison table under `## The problem`, if B-T23 moved it here (give your AI the three comparison bullets of B-T23 rule 2 as its facts). One checkpoint per fix; `n` counts up from 1. If your AI drafts a fix, it stops here; otherwise you fill in this block yourself. **COMMIT n. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT n of B-C15: <what>
Changed:
- README.md: <what changed> (only if this fix changed it)
- docs/bug-provenance.md: <what changed> (only if this fix changed it)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed); the changed lines read right in the rendered README and every changed link opens (you)
Please run:
  git add <only the files this fix changed>
  git status
  git commit -m "docs(readme): B-C15 <what>"
  git push            (first push: git push -u origin b/B-C15-readme-fixes)
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Check every link in `README.md` and `docs/bug-provenance.md` opens.
- [ ] `git fetch origin`, `git merge --no-edit origin/main`, `npm ci`, `git push` (A-T27 may have merged meanwhile). You, not the AI: open the PR "B-C15 README fixes" by 18:55 (`gh pr create --base main --web`); Sachin or Yuvraj approves; Yuvraj merges it by 19:15, before he submits at 19:30. After submission, nothing merges (plan §8).

**Done when:** the README on `main` matches the live site, and the PR is merged by 19:15.

**Prompt for your AI (paste as is; only if your AI drafts fixes):**

```text
Task B-C15 from docs/PLAN-B-frontend.md (card "B-C15: fix README issues"), one fix at a time.
Read AGENTS.md and the "Global constraints" section of docs/PLAN-B-frontend.md (no .github/instructions file covers README.md or docs/). Then read docs/CONTRACTS.md section 0 and sections 1.4 (README.md row: who owns which lines) and 2.4. Open another section of docs/CONTRACTS.md only if this card names it.
The card builds on README.md and docs/bug-provenance.md as they are on my branch.
I give you one fix per message. Change only the lines that fix names, only in README.md or docs/bug-provenance.md, and never Sachin's or Yuvraj's lines. Use only facts I give you or that are already in those files; never add a link, a claim or a number. Plain, short sentences; no marketing words.
Before each checkpoint, run npm run typecheck and npm run lint (this card changes no code; both must still exit 0), show the output, and put each result on the Checked line.
After each fix post the card's CHECKPOINT n block filled in (AGENTS R27), n counting up from 1, then stop and wait for "committed".
Run only git status, diff, log, show, grep and ls-files, Select-String, and the npm scripts this card lists. Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28). Never run any other network, account or AWS command.
If the same error survives 2 attempts, stop and post the R44 summary.
```

