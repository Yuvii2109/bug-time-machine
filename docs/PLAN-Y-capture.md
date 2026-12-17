# Capture, privacy and AWS plumbing implementation plan

> For the AI assistant: read AGENTS.md first, then docs/CONTRACTS.md section 0 and the sections your card's prompt names. Do one task at a time. Write the tests from the task's table first, run them and see them fail, then implement, then run the Done-when commands and paste their output into the PR description.

- **Owner and machine:** Yuvraj (Y), Mac (macOS 27.2.1, arm64), Claude Code. GitHub `@Yuvii2109` (placeholder until commit 2 of `docs/REPO-SETUP.md` 3.3). Branch prefix `y/`. Own stack `btm-yuvraj`. **Offline all of Friday Dec 18** (at work).
- **Teammates:** Sachin (A, Mac), engine, `@Sachin78278`; Samarth (B, Windows), front end, `@Samarth-254`. Below they are just Sachin and Samarth. Their task IDs stay `A-Txx` and `B-Txx`.
- **Goal:** when a Darwaza request fails, store one capsule that holds stand-ins only and hand the browser its ref, on AWS plumbing that cannot cost money or leak a raw value.
- **What you own:**
  - the repo bootstrap, CI, CODEOWNERS and the rulesets (`docs/REPO-SETUP.md`);
  - `packages/shared` except `fingerprint.ts`, `describe.ts`, `ticket.ts` (Samarth) and `site.ts` after A-T10, `permalink.ts` (Sachin);
  - all of `packages/node`;
  - `apps/darwaza-api` except `dues/pay.ts`, `guests/preapprove.ts`, `expectations.ts` (Sachin);
  - `services/btm-api/src/routes/reports.ts` and its one handler line (cross-owner, CONTRACTS 1.4);
  - `template.yaml` except the CDN block (Samarth), `samconfig.toml`, `replay.env.json`, `.env.local.example`;
  - `scripts/guard.ts`, `deploy.ts`, `kill-switch.ts`, `canary.ts`, `seed.ts`;
  - `fixtures/*` (Sachin regenerates `fixtures/reports/hero.json` in A-T07);
  - `docs/DEPLOY.md`, `docs/HANDOFF-FRI.md`, `docs/RECOVERY.md`; the README writeup links; the video's Y takes; the submission.
- **What you must not touch:** `packages/replay`, `packages/causes`, `services/analyze` (Sachin); `packages/browser`, `apps/web`, `tools/cli`, `services/btm-api` other than `routes/reports.ts` and one handler line, `scripts/deploy-web.ts`, `scripts/pin-playground.ts`, the CDN block of `template.yaml` (Samarth); `plan.md`, `research/`, `bugs/`. `docs/CONTRACTS.md` changes only through a `contract:` PR (AGENTS R30). Your AI never edits `AGENTS.md`, `.github/**`, `.agents/**` or `docs/CONTRACTS.md` (R42); where a task needs a `.github/` change, you make it by hand.
- **Depends on** (CONTRACTS 10.3; "merged" times, IST):

  | What you need | From | Merged by | Used in | If late |
  |---|---|---|---|---|
  | `fingerprint`, `describeShort` | B-T01a, B-T01b | Thu 11:00, 12:00 | Y-T04b (slice 4) | Y-T04a needs neither; slice 4 waits for both |
  | `attachReplay`, `runReplay`, `formatReplayLine` | A-T01b | Thu 12:15 | Y-T04b (slice 5), then Y-T05a (`db.ts` needs `instrumentDynamo`) | Y-T04b and Y-T05a wait; at 14:15 do Y-T06a first (Y-T04b "Before you start") |
  | `fakeCapsule` | A-T03b | Thu 13:30 | Y-T06b | Keep the stub; T2 gate (1) fails; plan §8 "If T2 fails" |
  | Darwaza screens and SDK | B-T04, B-T05 | Thu 16:30, 18:00 | Y-T07, Y-T08 | Capture with the DEPLOY.md `curl` instead of FC2 (Y-T07 If stuck, last bullet; body `{"email":"Test.User@Example.com"}`; read `x-btm-ref` from `curl -i`) |
  | Episodes and tickets routes | B-T06b | Thu 19:15 | Y-T08 | Export the capsule only; the episode and ticket stay samples |
  | Real `siteFromStack` | A-T10 | Fri 13:00 | Saturday signatures | Signatures stay `@ unknown` |
  | `btm-live` stack | A-T13a | Fri 20:30 | Y-T10a alarms, ControlFn | Y-T10a tests on `btm-yuvraj`; alarms wait for the next `btm-live` deploy |
  | `btm-live` redeployed from `main` with Y-T10a | A-T14b (first step) | Sat about 10:00, right after you post "Y-T10a merged" | LV1 to LV7 (by 10:45) | Phone Sachin; S1 at 11:00 is the hard limit |
  | Report modal | B-T18 | Sat 12:45 | Y-T13 end to end | Test the route with `curl` |
  | `payDues`, `preapproveGuest` | A-T16a, A-T18 | Sat 13:45, 16:45 | Y-T13, Y-T15 deployed checks | Unit tests only; deployed check later |
  | Text stand-ins | A-T17 | Sat 15:45 | Y-T14, Y-T15 captures | Text leaves show `[DROPPED]`; still no raw value |

- **Gates** (plan §8). What must be true for your part:
  - **T1, Thu 11:00:** Y-T01a, Y-T01b, Y-T02 and Y-T03 merged; `btm-yuvraj` answers `POST /api/app/signin` with 404 `{"code":"NOT_FOUND","message":"No such route"}`; Sachin and Samarth deploy their own stacks with `docs/DEPLOY.md`.
  - **T2, Thu 22:30:** gate (1) is yours: a sign-in with capitals on `btm-yuvraj` writes a BT1 item with stand-ins only (Y-T06b, Y-T07). Also merged: real `fixtures/*/hero.json` (Y-T08), `docs/HANDOFF-FRI.md` and `docs/RECOVERY.md` (Y-T09).
  - **F1, Fri 13:00 and F2, Fri 22:30:** you are offline. Nothing new is due from you. `HANDOFF-FRI.md` answers their questions; the capture path works on `btm-a` and on `btm-live` as Sachin deploys them.
  - **S1, Sat 11:00:** Y-T10a and Y-T10b merged; data protection on every log group; alarms and ControlFn on `btm-live`; `npm run canary` prints `Canary: 0 hits`; the kill switch was tested on `btm-yuvraj`.
  - **S2, Sat 18:00:** each stretch task (Y-T11a, Y-T11b and Y-T12 to Y-T15) is merged with its tables passing, or its bug is not shown (the playground lists built bugs only).

## Global constraints

- Region `ap-southeast-2`; AWS profile `btm` only; no default profile; no `AWS_*` variables in your shell (AGENTS R36).
- Stacks: you deploy only `btm-yuvraj` with `npm run deploy` (R32). `btm-live` and `btm-fixed` are Sachin's deploys; you run read-only commands and the ControlFn invoke there.
- Node 24.12.0 or later 24.x (`node -v` on your Mac prints v24.22.0); TypeScript 6.0.3; typescript-eslint 8.74.0; esbuild 0.28.2; fast-check 4.11.x; AWS SDK v3 3.1185.0; `@aws-lambda-powertools/logger` 2.37.0 (Y-T11a); `disposable-email-domains` 1.0.62 (Y-T12). Add no other dependency (CONTRACTS 2.1).
- Lambda: `nodejs24.x`, arm64, 512 MB; timeouts AppFn 10 s, BtmApiFn 10 s, AnalyzeFn 8 s, ControlFn 10 s.
- Caps: capsule 16,384 UTF-8 bytes; daily 2,000 capsules, 2,000 episodes, 300 analyses per UTC day; `PROBES_MAX` 6; body caps 2,048 (Darwaza POST), 8,192 (episodes), 256 (reports).
- TTLs (seconds): capsule 604,800; pending 86,400 and visible 900; account 86,400; counter 259,200 after the UTC day start.
- Every log group: `RetentionInDays: 1`, JSON log format; data protection added in Y-T10a.
- Throttle totals: event 5.75 req/s, judging 2.0 req/s, paused 0 (CONTRACTS 5.2).
- Response headers: `x-btm-ref: <traceId>` when stored; `x-btm-status: quota` on the daily cap; `x-btm-status: not-stored` on too-large or write-failed.
- The hero `throw` is on line 14 of `apps/darwaza-api/src/auth/signin.ts`.
- Test data: `test.user@example.com` / `Test.User@Example.com` on dev stacks; the fictional `Tanvi.Rathod@Outlook.com`, and its case and spacing variants as test inputs (CONTRACTS 0), only where CONTRACTS or a card's table uses it (video take, TM1, SC tests). Never a real address. Never name or hint at your employer; tell the hero bug generically.
- Zero rupees: plan §13.6, 12 rules, word for word in START-HERE 12. Anything above ₹0: stop and phone Sachin (account owner).
- Git: branch `y/<TASK-ID>-<slug>`; checkpoints per AGENTS R25 to R27. A step that ends with **COMMIT n. AI stops here: summary + commit message; you commit and push; reply committed.** is followed by its `CHECKPOINT n of <ID>` block. Your Claude Code posts that block and stops. It never commits or pushes: you run the block's `git add`, `git status`, `git commit` and `git push` lines yourself, then reply "committed". If a PR merges while the AI waits at a checkpoint, commit first, merge it in (`git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`), then reply in one message, for example `committed. Y-T01a merged`. Never `git add .` or `-A`; `git push` after every commit; no amend, rebase or force-push; merge commits only (`gh pr merge <N> --merge`).
- Your AI runs no `aws`, `sam`, `npm run deploy|deploy-web|kill-switch|canary|seed|pin`, `npm install|ci` and no git command that writes (R28, R31, R39). It prints the command; you run it. It never runs a script that keeps running (`npm run dev`, the mock server, watch, serve, `sam local`): you run those in a second terminal (R28).
- Commit pattern for every coded task here: the `test(...)` commit adds the card's test files **plus stub exports with the exact signatures whose bodies throw `new Error('not implemented')`**, so `npm run typecheck` passes from the first commit and the tests fail for the right reason. A stub keeps the CONTRACTS parameter names and declares nothing else: it imports only the types its signature uses, and each value import, constant or variable arrives with the rule that first reads it (`noUnusedLocals`, CONTRACTS 2.3). Unused parameters pass lint (CONTRACTS 2.4: `no-unused-vars` with `args: none`); never rename, `void` or `eslint-disable` them (R45).
- From Thu 09:30 the AI runs `npm run typecheck`, `npm run lint` and the card's tests at every checkpoint, and puts each result on the Checked line (AGENTS 6). Typecheck and lint exit 0 at every checkpoint after COMMIT 1. Tests may fail only where the checkpoint's Checked line says so: a test commit's new rows, and rows of later slices that still throw "not implemented" (AGENTS 6, R25).
- To call the original `process.stdout.write` inside a mock, keep a copy bound to `process.stdout` (lint `unbound-method`, CONTRACTS 2.4).
- An item marked **Internal choice (Yuvraj's; not in CONTRACTS)** is your own choice: a name, value, label or sentence inside your own files. No type in CONTRACTS section 3 changes, and no card of Sachin's or Samarth's depends on it. It is not a missing contract item, so the AI uses it as written and does not stop to ask (AGENTS R46); name it in the PR description. Each card explains the label the first time it uses it, because cards are pasted without this section.

## Review focus

The five failure modes most likely to hurt a real user, and the tests that pin them:

1. **A raw value escapes** into a log line, a response, a header or a stored item. Pinned by TM8 (Y-T04b), TM10 (Y-T06b) and the BT1 canary (Y-T07 FC5), the fixture grep (Y-T08), `npm run canary` (Y-T10b), SC1 to SC7 (Y-T11a) and BF1 to BF3 (Y-T11b).
2. **The wrapper throws or rethrows**, so the Lambda runtime writes its "Invoke Error" line with the raw message, stack and DynamoDB `Item`, or the app's own answer is lost. Pinned by TM3, TM9, TM11 (Y-T04b) and CW6, CW7 (Y-T06a).
3. **A capitals sign-in gives no usable ticket**: line 14 moved, the probe missed, or the key was normalised. Pinned by DZ8, DZ9 (Y-T05a), PR1, PR2 (Y-T06b).
4. **Cost runaway**: the size check runs after the slot, the counter input is wrong, or a cap error is swallowed. Pinned by CT4 to CT6 and CW3 to CW5 (Y-T06a); throttles checked in Y-T02 step "throttle table".
5. **A deploy goes to the wrong account or from a dirty tree**, or a pending ticket stays visible after 15 minutes. Pinned by DP1 to DP7 (Y-T02) and RP2 (Y-T13).

Also watch: no test in `packages/node` may assert the signature of a **thrown** error. A-T10 replaces `siteFromStack` on Friday while you are offline; a test that expects `@ unknown` for a thrown error would turn `main` red. Assert only `HTTP_<status> @ unknown` signatures.

## Timeline

| Day | Slot (IST) | Task | Gate |
|---|---|---|---|
| Thu Dec 17 | 07:30–08:00 | BOOT prep (no files) | |
| | 08:00–08:50 | BOOT: repo, commits 1 to 3, rulesets, section 5 tests | "rules on" |
| | 08:50–09:30 | Y-T01a skeleton (Sachin and Samarth run tests from 09:30, CONTRACTS 10.1 rule 5) | |
| | 09:30–10:00 | Y-T01b shared helpers, fixtures, script guard (starts about 09:20, stacked on Y-T01a) | |
| | 10:00–10:30 | Y-T02 SAM v0 and deploy script (no reviews 10:00–11:00: Samarth approves A-T01a; Sachin approves B-T01a and B-T01b) | |
| | 10:30–11:00 | Y-T03 first deploy, `DEPLOY.md` | **T1 11:00** |
| | 11:00–12:15 | Y-T04a wrapper core and recorder; Y-T02's DP3 to DP6 posted by 11:30; reviews as PRs arrive | |
| | 12:15–13:30 | Y-T04b capture line, `instrumentDynamo`, replay branch | |
| | 14:15–15:15 | Y-T05a Darwaza helpers and sign-in (hero line 14) | |
| | 15:15–16:00 | Y-T05b Darwaza sign-up | |
| | 16:00–17:00 | Y-T06a counter and capsule writer | |
| | 17:00–18:00 | Y-T06b probes and real deps | |
| | 18:00–19:00 | Y-T07 deploy and first real capsule | |
| | 19:45–21:00 | Y-T08 hero export | |
| | 21:00–22:30 | Y-T09 handoff docs; capture fixes only; reviews | |
| | 22:30–23:00 | JOB-T2 handoff call | **T2 22:30** |
| | until 01:00 | only if T2 gate (1) failed: capture fixes | |
| Fri Dec 18 | all day | offline (work). No reviews, no deploys | F1 13:00, F2 22:30 |
| Sat Dec 19 | 08:30–09:00 | JOB-AUDIT: standup, review Friday's merged PRs | |
| | 09:00–10:00 | Y-T10a data protection, ControlFn, alarms | |
| | 10:00–11:00 | Y-T10b canary, kill switch; LV1 to LV7 on `btm-live` by 10:45, after A-T14b's redeploy | **S1 11:00** |
| | 11:00–12:00 | Y-T11a scrubber (STRETCH 0) | |
| | 12:00–13:00 | Y-T11b `BtmFormatter` (STRETCH 0) | |
| | 13:00–13:30 | Y-T12 disposable check and scene facts (STRETCH 1) | |
| | 14:15–15:45 | Y-T13 pending capsules and reports route (STRETCH 2) | |
| | 15:45–17:00 | Y-T14 bug #4 and seed (STRETCH 6) | |
| | 17:00–18:00 | Y-T15 bug #5 (STRETCH 7) | **S2 18:00** |
| | 19:00–22:00 | JOB-STORY storyboard, voice lines, hero B-roll | **Freeze 22:00** |
| | after 22:30 | Y-T14 final step: seed `btm-live` | |
| Sun Dec 20 | 08:30–11:30 | JOB-TAKES | |
| | 11:30–16:00 | JOB-EDIT with Samarth (15:00 trigger) | **Video 16:00** |
| | 16:00–17:00 | JOB-UPLOAD | |
| | 17:00–17:45 | JOB-README | |
| | 17:45–19:30 | JOB-WRITEUP (Sachin and Samarth read it by 19:15) | |
| | 19:00–19:30 | Sunday audit: REPO-SETUP 6.10 steps 2 to 4 with `-sun` files, and every PR merged since Saturday 08:30 (JOB-SUBMIT step 1) | |
| | 19:30–21:00 | JOB-SUBMIT, then the tag | **Submit** |
| | 23:59 | JOB-FREEZE (team to Read) | |

Reviews of Sachin's and Samarth's PRs run through Thursday and Saturday; see "Reviewing teammates' PRs" at the end.

## Before Dec 17

Setup and learning only. No repo, no project code, no project files (plan §3.5, PRE-EVENT RULE). Drills happen in THROWAWAY folders outside any repo, deleted on Dec 16.

- [ ] **Dec 7.** Plan §9 item 5: confirm Thursday is free and Friday is a full workday.
- [ ] **Dec 8.** Item 6: ask the organisers (contact@wemakedevs.org) when fast-track decisions come out and how long the project must stay live. Item 18: clean up your old AWS account (EC2, volumes, snapshots, Elastic IPs). Never configure it on this Mac.
- [ ] **Dec 9.** Item 3: Builder Center profile. Item 4: create the team on the hackathon page and share the code. Item 7: lead decisions (a) the ₹2 card check, (b) the credits form. Item 7c is settled: Sachin and Samarth use the Pro accounts they already had before the event (Gemini 4 Hydrogen in Antigravity, GPT Luna 6.x in Copilot); you use your existing Claude Code subscription. Nobody buys anything.
- [ ] **Dec 9.** Item 22: Node 24.12+ (you have v24.22.0), Git, VS Code, AWS CLI v2 2.32 or later, SAM CLI 1.174.x, `gh` latest at install time. Post `aws --version`, `sam --version`, `gh --version` in the team chat.
- [ ] **Dec 9.** Item 26 and `docs/REPO-SETUP.md` 2.1 and 2.2: 2FA with two methods, email privacy, `gh auth login`, noreply commit email, `pull.ff only`, $0 budgets with usage stopped; create the Free org, team `btm-devs`, invite both, org settings. No repo yet.
- [ ] **Dec 11.** Item 12: account guard on this Mac. `~/.aws/config` has profile `btm` with region `ap-southeast-2`, no `[default]`; `env | grep '^AWS_'` prints nothing. Item 23: Finch 1.19. SAM prefers Docker when Docker runs, and Docker Desktop is installed here, so quit Docker Desktop or set SAM's Finch preference (AWS SAM docs, "Installing Finch"). Run `sam local invoke` on a hello world under `~`. macOS 27.2.1 is not on Finch's tested list; if it fails, Docker Desktop is the fallback (plan §13.4).
- [ ] **Dec 12 to 13.** Item 19 (with everyone): the practice deploy in the team account, including a LogGroup with a DataProtectionPolicy, then `sam delete` and clean the SAM bucket.
- [ ] **Dec 14.** Item 27: OBS plus iMovie or DaVinci Resolve free; record 30 s, export 1080p, upload unlisted, check it plays signed out, delete it. Create the **fresh browser profile** with only the fictional saved address `Tanvi.Rathod@Outlook.com` for autofill. Item 29: keep the AI tools list (see JOB-README).
- [ ] **Dec 14.** Item 33: contracts call (done through `docs/CONTRACTS.md`).
- [ ] **Dec 15.** Item 30 drills, in a THROWAWAY folder: (1) a data-protection policy on a test log group; log a made-up `@example.com` address; see it masked and `LogEventsWithFindings` count it; (2) a custom Powertools `LogFormatter`: note the real method names in 2.37.0 (CONTRACTS 10.5 item 4); (3) an SDK v3 `middlewareStack.add` that short-circuits at `step: 'initialize'` and returns plain JS through a DocumentClient. Item 34: SAM resources, IAM and storyboard v1 on paper.
- [ ] **Dec 16.** Item 35: delete every THROWAWAY folder. Item 36: dry run; `docs/REPO-SETUP.md` 2.4 checks; `gh api "orgs/$ORG/repos" --jq length` prints 0. Add `setopt interactivecomments` to `~/.zshrc`; in a new terminal, `setopt | grep interactivecomments` prints it (REPO-SETUP 3.1). Without it, zsh passes every pasted `# expect:` note to the command. With no files: run the four read-only `npm view` lines of Y-T01a Step 1 and note `<E>` and `<J>`, so both are known before 08:50; `npm view napi-windows-process-start-time scripts` confirms there is no third `hasInstallScript` entry (no `install`, `preinstall` or `postinstall` script).

## Tasks

The tasks below are in the order you do them. **Split cards.** Cards longer than about 90 minutes are split into lettered parts: each part is its own branch and PR, with its own lettered ID. A line that means both parts names both, for example "Y-T04a and Y-T04b" (CONTRACTS 10.1 rule 1). Each coded task or part follows the same loop: branch from an up-to-date `origin/main` (`git fetch origin`, then `git switch -c <branch> origin/main`, then `npm ci`, except in Y-T01a, which creates the lockfile), start a fresh Claude Code session at the repo root, paste the whole card, let Claude Code stop at each COMMIT n with its CHECKPOINT block, run the block's git lines yourself and reply "committed", open the PR with `gh pr create --base main --web`, and ask Sachin or Samarth to approve (REPO-SETUP 6.5). **Stacked parts** are the only exception (AGENTS R23): the next lettered part of a split card may branch from the previous part's branch while that part's PR is still open (`git switch -c <later branch> <earlier branch>`). So may a card whose Before you start says **Stack on `<branch>`** (your previous card's branch). Its PR still targets `main`; open it only after the earlier PR merges and you have merged `origin/main` in. Once the earlier part or card merges, run `git fetch origin`, `git merge --no-edit origin/main` and `npm ci` on each open later branch, then push. Never rebase. From Thu 09:30 you run `npm ci` right after creating a branch and after every `git merge --no-edit origin/main` (about a minute; it is the only way new dependencies reach a branch). Open each PR at least 20 minutes before the card's due time, which is a merge time (CONTRACTS 10.1 rule 4); each card says when.

### BOOT: repo bootstrap (Thu 08:00–08:50 · ~50 min · no PR)

**Why.** The rules (PR required, checks, no force-push) must exist before anyone opens a PR, and commit 1 must be the handoff folder, so the history shows that all project code came after 08:00.

**Before you start (07:30–08:00, no files, no repo).**
- In both terminals, `setopt | grep interactivecomments` prints `interactivecomments` (set in `~/.zshrc` before Dec 17; if not, run `setopt interactivecomments` in each terminal now). Without it, zsh passes every `# expect:` note in REPO-SETUP to the command.
- Fill the three real logins into the last line of the BOOT prompt below now, in a notes app (no file in any repo).
- Claude Code in the second terminal asks permission before it reads `~/btm-governance/REPO-SETUP-logins.md` and before it writes each draft file, and it drafts nothing while a prompt waits. Approve only those requests (each read or search of `~/btm-governance/REPO-SETUP-logins.md`, which may come in two or three parts, and the three file writes in `~/btm-governance/draft/`), each with a one-time yes, never with an option that skips later prompts (REPO-SETUP 3.5). Refuse anything else: any command, any other path.
- `gh auth status` lists the scopes `admin:org`, `repo` and `workflow`.
- Your Claude Code deny list (REPO-SETUP 3.9b) is in place and passed its Wednesday test.
- The REPO-SETUP 3.1 variables are set in this terminal: `ORG`, `REPO=bug-time-machine`, `TEAM=btm-devs`, `Y_GH`, `SACHIN_GH`, `SAMARTH_GH`.
- `ls -A ~/Downloads/winter_hack/handoff` prints exactly `.agents`, `.github`, `AGENTS.md`, `docs`; `ls ~/Downloads/winter_hack/handoff/docs` lists `CONTRACTS.md`, `PLAN-A-engine.md`, `PLAN-B-frontend.md`, `PLAN-Y-capture.md`, `REPO-SETUP.md`, `REVIEW-CHECKLIST.md`, `START-HERE.md`. If a plan file is missing, stop and fix the folder first: commit 1 must hold all three plans.
- The kickoff call is open. Fallback for any step stuck over 10 minutes: the REPO-SETUP 3.0 triage rule.

**Files (touch only these).**
- Commit 1: the handoff folder as is. Commit 2: placeholder logins replaced (sed in REPO-SETUP 3.3).
- Commit 3: `.github/CODEOWNERS` (REPO-SETUP 4), `.github/workflows/ci.yml` (3.6, the commit-3 version: both `if:` lines, no `cache` key), `.github/workflows/guard.yml` (3.7, real logins).
- Outside the repo: `~/btm-governance/REPO-SETUP-logins.md` and `~/btm-governance/draft/` (the logins copy and the three commit-3 drafts; delete both after the copy), `~/btm-governance/ruleset-*.json` and `snap-*-thu.json` (REPO-SETUP 3.8, 3.9).

**Interfaces.**
- Consumes: REPO-SETUP 3.1 to 3.9 and 4.
- Produces: check-run names `check` and `guard` (app id 15368); ruleset ids `RID_MAIN`, `RID_BRANCHES`, `RID_TAGS`; the team-chat message "rules on". Every PR depends on these.

**Behaviour.**
1. Nothing happens before `TZ=Asia/Kolkata date '+%Y-%m-%d %H:%M %Z'` prints `2026-12-17 08:00 IST` or later.
2. Run REPO-SETUP 3.2 to 3.9 in order. This card does not repeat those commands.
3. The three direct pushes to `main` use exactly these messages: `docs: plans written before the event`, `chore: fill in real GitHub logins`, `ci: CODEOWNERS, check and guard workflows`. They are the only direct pushes to `main`, ever. The only exception is a fix push in REPO-SETUP 3.5, before 3.8, for a wrong check name or a CODEOWNERS error, with the message `ci: fix check name` or `ci: fix CODEOWNERS`.
4. Commit 3's three files are drafted by Claude Code **outside the repo**, in `~/btm-governance/draft/` (a folder outside any git repo), from the settings lists of REPO-SETUP 3.5 to 3.7 and section 4. It reads a copy of REPO-SETUP with the real logins filled in, and the prompt gives it the three logins. It starts in a second terminal right after the 3.2 date check prints 08:00 IST or later, never before, and drafts while you run 3.2 to 3.4 in the first. AGENTS R42 still holds: the AI never writes inside `.github/`. You read every line of each draft, then copy the three files into `.github/` yourself (`mkdir -p .github/workflows`, then `cp` each file), and read `git diff --cached` before you commit.
5. The rulesets are created only after both checks have run once on `main` and the API shows their names.
6. Team access comes only after the rulesets are verified (REPO-SETUP 3.9): first BT5, BT6, three non-empty ruleset IDs and the tags ruleset; then team access; then BT4, because code owners need Write first; then the activity smoke test, the snapshots and "rules on".

**Tests** (REPO-SETUP section 5 is the full list; these are the outputs you must see):

| Name | Input | Exact expected output |
|---|---|---|
| BT1 | `gh api "repos/$ORG/$REPO" --jq '.created_at, .visibility'` | a time at or after `2026-12-17T02:30:00Z`, then `public` (screenshot it for the writeup) |
| BT2 | `gh api "repos/$ORG/$REPO" --jq .default_branch` | `main` |
| BT3 | the BT3 command below the table | two lines, tab-separated: `check`, `success`, `15368` and `guard`, `success`, `15368` |
| BT4 | `gh api "repos/$ORG/$REPO/codeowners/errors" --jq .errors` (run in 3.9, after team access; code owners need Write first) | `[]` |
| BT5 | the BT5 command below the table | exactly `deletion`, `non_fast_forward`, `pull_request`, `required_status_checks` |
| BT6 | `gh api "repos/$ORG/$REPO/rulesets/$RID_MAIN" --jq .current_user_can_bypass` | `never` |
| BT7 | REPO-SETUP 5 (its Timing paragraph), V1 to V24, with Sachin and Samarth. 08:30–08:50: V1 to V18, V20 (Samarth, in B-C01) and V23 (you). 08:50–09:00: V21 and V22 (Sachin, first step of A-T01a), V24 (Samarth, first step of B-T01a, 08:50–08:55). By 09:30: V19 (you, when Y-T01a merges; read-only on `origin/main`, never switch branches) | each test's stated result, posted in the team chat by whoever ran it; all 24 pass before 10:00 and before any teammate PR merges |

BT3:
```sh
gh api "repos/$ORG/$REPO/commits/main/check-runs" --jq '.check_runs[] | [.name, .conclusion, .app.id] | @tsv'
```
BT5:
```sh
gh api "repos/$ORG/$REPO/rules/branches/main" --jq '.[].type' | sort -u
```

**Steps.**
- [ ] 07:30 checks above. Start the kickoff call.
- [ ] 08:00 REPO-SETUP 3.2: the date check first, then create the repo; BT1.
- [ ] Right after the 3.2 date check prints 08:00 IST or later (never before), start the commit-3 draft in a second terminal, in parallel with 3.2 to 3.4. Set the REPO-SETUP 3.1 variables there too. Then make a copy of REPO-SETUP with the real logins filled in (the same sed as commit 2) and go to the draft folder. The `grep` must print `0`:
  ```sh
  mkdir -p ~/btm-governance/draft && cd ~/btm-governance/draft
  sed -e "s/Yuvii2109/$Y_GH/g" -e "s/Sachin78278/$SACHIN_GH/g" -e "s/Samarth-254/$SAMARTH_GH/g" ~/Downloads/winter_hack/handoff/docs/REPO-SETUP.md > ~/btm-governance/REPO-SETUP-logins.md
  grep -cE '(yuvraj|sachin|samarth)-gh' ~/btm-governance/REPO-SETUP-logins.md
  ```
  Start Claude Code there and paste the prompt below with the three logins filled in. It drafts the commit-3 files while you go on in the first terminal. Look at terminal 2 after commit 1, after commit 2 and after 3.4, and approve its reads of `~/btm-governance/REPO-SETUP-logins.md` and its file writes (Before you start); it drafts nothing while a prompt waits.
- [ ] 3.3: commit 1, then commit 2; BT2. Post "repo created: https://github.com/<org>/<repo>" (the real URL) in the team chat.
- [ ] 3.4: repo settings, your own admin grant, security, Actions. No team access yet.
- [ ] 3.5: when the draft session has stopped, `grep -nE '(yuvraj|sachin|samarth)-gh' ~/btm-governance/draft/*` must print nothing. Read every line of the three drafts. In the repo run `mkdir -p .github/workflows`, `cp ~/btm-governance/draft/CODEOWNERS .github/CODEOWNERS`, `cp ~/btm-governance/draft/ci.yml .github/workflows/ci.yml` and `cp ~/btm-governance/draft/guard.yml .github/workflows/guard.yml`. Type `/exit` in terminal 2, then run `rm -r ~/btm-governance/draft ~/btm-governance/REPO-SETUP-logins.md`. Then `git add .github/CODEOWNERS .github/workflows/ci.yml .github/workflows/guard.yml`, read `git diff --cached`, commit, push. Run `gh run list --repo "$ORG/$REPO" --limit 4` every 15 seconds until the ci and guard runs both show completed and success (about 1 minute). Then BT3 and the filtered CODEOWNERS check of REPO-SETUP 3.5; BT4 waits for 3.9, after team access.
- [ ] 3.8: save the three ruleset bodies as REPO-SETUP 3.8 says, then create the three rulesets with the real check names. The 3.8 `echo` line must print three numbers; if one is empty, stop and redo that `POST` (REPO-SETUP 3.0 triage rule).
- [ ] 3.9, in this order. Verify first: BT5, BT6, the three ruleset IDs are non-empty, and the tags ruleset's `current_user_can_bypass` prints `always` (`never` if the 3.8 fallback was used). If any check fails, stop: no team access yet (REPO-SETUP 3.9 stop rule, 3.0 triage rule). Only then team access; then BT4; then the activity smoke test, the six snapshots, `gh auth refresh --hostname github.com --remove-scopes admin:org`.
- [ ] Post "Rules on. Ruleset IDs: main `<RID_MAIN>`, branches `<RID_BRANCHES>`, tags `<RID_TAGS>`." In the same post, paste the two REPO-SETUP 3.1 `export` lines with the real values, plus `export RID_MAIN=<RID_MAIN> RID_BRANCHES=<RID_BRANCHES> RID_TAGS=<RID_TAGS>` (REPO-SETUP 3.9).
- [ ] 08:30–08:50: section 5 tests (BT7): V1 to V18 and V20 with Sachin and Samarth, then V23 yourself (a new Claude Code session on `main`, REPO-SETUP 3.9b). Then start Y-T01a. Sachin's V21 and V22 and Samarth's V24 results arrive in the chat by about 09:00; you run V19 when Y-T01a merges (read-only: `git fetch origin`, then the two `git log ... origin/main` lines; never switch branches). No teammate PR merges before all 24 have passed (deadline 10:00).

**Done when.** BT1 to BT6 show the expected output; V1 to V18, V20 and V23 passed by 08:50, and the rest of BT7 follows as its row says; "rules on" is posted; `gh auth status` no longer lists `admin:org`.

**Do NOT.**
- Create the repo before 08:00 IST, or put any file in it that is not in the handoff folder.
- Use `git add .` or `-A`, even for commit 1 (name the four entries).
- Store any Actions secret or variable, install any GitHub App, turn on auto-merge, or add a bypass actor.
- Type a ruleset check name before it has run on `main`.

**If stuck (after 2 failed attempts).** Use the REPO-SETUP 3.0 minimum: `protect-main` with `deletion`, `non_fast_forward` and `pull_request`, `no-force-push-any-branch`, and only then team access (3.9). If `guard` never attaches to a PR (V8), take it out of `protect-main` (REPO-SETUP 8.1 method) and keep `check`; fix `guard` in a follow-up PR after Y-T01a and put it back by T1.

**Prompt for your AI (paste as is)** (commit 3 only; start Claude Code in `~/btm-governance/draft/`, not in the repo; in the 07:30 prep, replace `<Y_GH>`, `<SACHIN_GH>` and `<SAMARTH_GH>` on the last line with the real logins):
```text
I am the repo owner running docs/REPO-SETUP.md section 3.5 (bootstrap commit 3). You work only in the
current folder, which is outside the repo. Read ~/btm-governance/REPO-SETUP-logins.md (read only; a copy
of docs/REPO-SETUP.md with the real logins filled in): sections 3.5 to 3.7 and 4 only; skip the rest.
Draft three files here, flat in this folder:
- CODEOWNERS: exactly the block in REPO-SETUP section 4 (it already has the real logins);
- ci.yml: from the settings in section 3.6, commit-3 version (both if: lines, no cache key);
- guard.yml: from the settings in section 3.7, LEAD and TEAM_LOGINS set from the logins on the last line.
Write no other file and nothing inside any repo. Run no command at all (no git, no gh).
Then list the three files and stop. I read them and copy them into .github/ myself.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Logins: Yuvraj <Y_GH>, Sachin <SACHIN_GH>, Samarth <SAMARTH_GH>.
```

### Y-T01a: skeleton (Thu 08:50–09:30 · ~40 min · PR title "Y-T01a skeleton")

**Why.** By 09:30 `main` must hold the root `package.json` with workspaces, every workspace with its `typecheck` and `test` scripts, the shared types and constants, and CI, so Sachin and Samarth run real tests from 09:30. They started at 08:50 on branches cut from commit 3; they merge `main` into their branches as soon as this lands (CONTRACTS 10.1 rule 5). It also finishes `ci.yml` (REPO-SETUP 3.10) and is test V19. Everything else (helpers, fixtures, script guard) is Y-T01b.

**Before you start.** BOOT is done ("rules on" posted). `git fetch origin`, then `git switch -c y/Y-T01a-skeleton origin/main` (commit 3). No `npm ci` here: this card creates the lockfile. Open the PR by 09:10, right after COMMIT 2 (Step 6), and push COMMIT 3 to the open PR. The window is 40 minutes (08:50–09:30), right after BOOT, and everything waits on this card: keep it moving and leave polish for later PRs. Fallback: if COMMIT 2 is not committed by 09:15, the `ci.yml` edit (rule 9, COMMIT 3) moves to Y-T01b, so the rest still merges by 09:30. A red PR never merges (If stuck).

**Files (touch only these).**
- Root: `.gitattributes`, `.gitignore`, `.npmrc`, `package.json`, `package-lock.json` (generated by npm), `tsconfig.base.json`, `eslint.config.js`. Not the root `tsconfig.json` (Y-T01b: it would fail with TS18003 while `scripts/` is empty).
- For each of the 10 workspaces in CONTRACTS 1.3 (`packages/shared`, `packages/node`, `packages/replay`, `packages/causes`, `packages/browser`, `apps/darwaza-api`, `apps/web`, `services/btm-api`, `services/analyze`, `tools/cli`): `package.json`, `tsconfig.json`, `README.md`.
- `packages/shared/src/`: `types.ts`, `constants.ts`, `index.ts` (two lines). `packages/shared/test/constants.test.ts`.
- `test/workspace.test.ts` in each of the other nine workspaces.
- By hand, not the AI (R42): `.github/workflows/ci.yml` (it moves to Y-T01b if you are late at 09:15).

**Interfaces.**
- Consumes: CONTRACTS 1.2, 1.3, 1.5, 2.1 to 2.9, all of 3; REPO-SETUP 3.6.
- Produces: every 3.x type and 3.12 constant from `@btm/shared`; the 14 root scripts of 2.7; every workspace's `typecheck` and `test` scripts (2.8); the final `ci.yml` (CONTRACTS 10.3, due 09:30).

**Behaviour.**
1. **Root files.** `.gitattributes` is the one line `* text=auto eol=lf`. `.gitignore` is exactly the CONTRACTS 1.2 list, one entry per line; it includes `.vscode/`, `.claude/` and `.idea/` (your Claude Code deny list lives in your user-level settings, never in the repo). The root `.npmrc` holds one setting: `ignore-scripts` set to `true` (CONTRACTS 1.2). It exists before the first `npm install`, so no package install script runs on your Mac or in CI. `tsconfig.base.json` has every option of 2.3. `eslint.config.js` follows 2.4 exactly, with `parserOptions.projectService: true` and `tsconfigRootDir` set to the folder of the config file (`import.meta.dirname`). Check these 2.4 settings by name: every config object has `files` set to `**/*.ts` and `**/*.tsx`; `@typescript-eslint/no-unused-vars` is `error` with `args: none`, `caughtErrors: none` and `ignoreRestSiblings: true`; `@typescript-eslint/require-await` is `off`; `@typescript-eslint/no-misused-promises` has `checksVoidReturn` set to `attributes: false`; the `no-console` overrides include `packages/replay/src/silence.ts` and its two tests.
2. **Root `package.json`**, as settings: `"name": "bug-time-machine"` (**Internal choice (Yuvraj's; not in CONTRACTS)**: your own choice, not a missing contract item; use it as written and name it in the PR description), `"version": "0.0.0"`, `"private": true`, `"type": "module"`, `"workspaces": ["packages/*", "apps/*", "services/*", "tools/*"]`, `"engines": { "node": ">=24.12.0 <25" }`, the root devDependencies of 2.8 with exact versions (no `^`, no `~`), and the 14 scripts of 2.7 with exactly these values:
   - `typecheck` = `npm run typecheck --workspaces --if-present` (Y-T01b appends ` && tsc -p tsconfig.json`);
   - `lint` = `eslint .`;
   - `test` = `npm run test --workspaces --if-present`;
   - `check` = `npm run typecheck && npm run lint && npm test`;
   - `dev` = `npm run dev -w @btm/web`;
   - `mock` = `npm run mock -w @btm/web`;
   - `deploy` = `node scripts/deploy.ts`;
   - `deploy-web` = `node scripts/deploy-web.ts`;
   - `btm` = `node tools/cli/src/main.ts`;
   - `causes` = `node services/analyze/src/local.ts`;
   - `kill-switch` = `node scripts/kill-switch.ts`;
   - `canary` = `node scripts/canary.ts`;
   - `seed` = `node scripts/seed.ts`;
   - `pin` = `node scripts/pin-playground.ts`.
3. **Workspace `package.json`**, per 1.3 and 2.8: name, `"version": "0.0.0"`, `"private": true`, `"type": "module"`, `exports` (`./src/index.ts` for libraries, `./src/handler.ts` for apps and services, none for `@btm/cli`), the `typecheck` and `test` scripts of 2.5 and 2.8 in **every** workspace (CONTRACTS 10.1 rule 5), and the dependencies of 2.8 **except** the three added later (`@aws-lambda-powertools/logger` in Y-T11a, `disposable-email-domains` in Y-T12, `@playwright/test` in B-T22b). `@btm/*` dependencies are written as `"0.0.0"`. `@btm/web` also gets `dev`, `build`, `preview` and `mock` (2.8). Install everything else now, so `package-lock.json` (a protected path) changes only in your PRs on Thursday.
4. **Workspace `tsconfig.json`**, per the 2.3 table. **`README.md`**: one line.
   - `packages/shared`: `Owner: Y (types, errors, signature), B (fingerprint, describe), A (site, permalink)`.
   - `apps/darwaza-api`: `Owner: Y (#1 #4 #5 #6, wiring), A (#2 #3)`.
   - `packages/node`: `Owner: Y`.
   - `packages/replay`, `packages/causes`, `services/analyze`: `Owner: A`.
   - `packages/browser`, `apps/web`, `services/btm-api`, `tools/cli`: `Owner: B`.
5. **`types.ts`.** Every TypeScript block of CONTRACTS section 3 except 3.12, verbatim and in order, comments included, with one blank line between blocks. Add no import line: no block names a 3.12 export. Never retype, rename or reorder a declaration. You extract it with the Step 3 `awk` command; the AI only checks it by reading.
6. **`constants.ts`.** CONTRACTS 3.12 verbatim, including the `\u` escapes of `NBSP_CHARS` and `ZERO_WIDTH_CHARS` (never raw characters). The only change: `GITHUB_REPO` becomes the real `<org>/<repo>` string. You extract it with the Step 3 `awk` and `sed` commands; the AI only checks it by reading.
7. **`index.ts`** has two lines, one re-export each for `types` and `constants`. Y-T01b adds five more; Sachin and Samarth append their own later (CONTRACTS 1.4).
8. **`test/workspace.test.ts`** (nine workspaces) holds WS1 and WS2 of CONTRACTS 2.8, the same in each file. The `apps/web` copy starts with the line `/// <reference types="node" />`.
9. **`ci.yml`, by hand.** Remove both bootstrap `if: hashFiles('package-lock.json') != ''` lines and add `cache: npm` to the `actions/setup-node@v6` step. Change nothing else (REPO-SETUP 3.6, 3.10).

**Tests.** Copy every row exactly (AGENTS R15).
- `packages/shared/test/constants.test.ts`: CN1, CN2 (CONTRACTS 3.12).
- `<workspace>/test/workspace.test.ts`, nine files: WS1, WS2 (CONTRACTS 2.8). WS1 passing in `packages/node` is the cross-package type-stripping check of CONTRACTS 2.5.

**Steps.**
- [ ] **Step 1.** Your AI writes the root files (`.npmrc` included) and the 10 manifests (fixed versions only), tsconfigs and READMEs (rules 1 to 4). The AI then stops and writes: "Run the install commands of Step 1, then reply installed with the output of the last two." It goes on only after that reply. You install the rest yourself, at the repo root:
  - `npm view typescript-eslint@8.74.0 peerDependencies.eslint` ends in `^10.0.0`. `npm view eslint version` prints the newest ESLint; that is `<E>` if the range allows it. `npm view @eslint/js version` prints `<J>` (10.0.1 on Dec 8; since ESLint 10 it is released on its own, CONTRACTS 2.1). `npm view @eslint/js@<J> peerDependencies.eslint` prints a range that includes `<E>` (`^10.0.0`); if not, stop and ask in the chat. You ran these four read-only lines at the Dec 16 dry run too (no files), so `<E>` and `<J>` are known before 08:50.
  - `npm install`
  - `npm install --save-dev --save-exact eslint@<E> @eslint/js@<J> fast-check@4.11 @types/node@24`
  - `npm view @vitejs/plugin-react@latest peerDependencies.vite` must include Vite 8; then `npm install --save-dev --save-exact -w @btm/web @vitejs/plugin-react@latest @types/react@19 @types/react-dom@19`
  - `node -e "const l=require('./package-lock.json');for(const [k,v] of Object.entries(l.packages))if(v.hasInstallScript)console.log(k)"` prints exactly `node_modules/esbuild` and `node_modules/fsevents`. These are esbuild's postinstall and the node-gyp install of fsevents, Vite's optional macOS file watcher, which ships a prebuilt binary. The root `.npmrc` stops both. Any other path: write it in the PR description and ask in the team chat before merging.
  - `node node_modules/esbuild/bin/esbuild --version` prints `0.28.2` (esbuild works without its install script). If it fails with `SyntaxError: Invalid or unexpected token`, esbuild's install script ran (`bin/esbuild` is now the native binary), so the root `.npmrc` was missing or not read. Run `npm config get ignore-scripts` (expect `true`), check that `.npmrc` is at the repo root, then `rm -rf node_modules` and run the installs again.
- [ ] **Step 2.** After "installed", the AI checks the files against rules 1 to 4 by reading them. This is the one commit with nothing to type-check yet (no workspace has a `.ts` file); `npm run typecheck` first runs at COMMIT 2. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T01a: root config, workspaces and lockfile
Changed:
- .gitattributes, .gitignore, .npmrc, tsconfig.base.json, eslint.config.js: root files (rule 1)
- package.json, package-lock.json: root manifest (rule 2) and the lockfile npm wrote
- package.json, tsconfig.json, README.md in each of the 10 workspaces of CONTRACTS 1.3 (rules 3, 4)
Checked: node node_modules/esbuild/bin/esbuild --version -> 0.28.2; the hasInstallScript list -> node_modules/esbuild, node_modules/fsevents (you ran both)
Please run:
  git add .gitattributes .gitignore .npmrc package.json package-lock.json tsconfig.base.json eslint.config.js packages/shared/package.json packages/shared/tsconfig.json packages/shared/README.md packages/node/package.json packages/node/tsconfig.json packages/node/README.md packages/replay/package.json packages/replay/tsconfig.json packages/replay/README.md packages/causes/package.json packages/causes/tsconfig.json packages/causes/README.md packages/browser/package.json packages/browser/tsconfig.json packages/browser/README.md apps/darwaza-api/package.json apps/darwaza-api/tsconfig.json apps/darwaza-api/README.md apps/web/package.json apps/web/tsconfig.json apps/web/README.md services/btm-api/package.json services/btm-api/tsconfig.json services/btm-api/README.md services/analyze/package.json services/analyze/tsconfig.json services/analyze/README.md tools/cli/package.json tools/cli/tsconfig.json tools/cli/README.md
  git status
  git commit -m "chore(repo): Y-T01a root config, workspaces and lockfile"
  git push -u origin y/Y-T01a-skeleton
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Step 3.** Right after you commit and push COMMIT 1, before you reply "committed", you extract `types.ts` and `constants.ts` at the repo root (rules 5 and 6). The REPO-SETUP 3.1 variables are still set in this terminal. Tested: the two files are byte-identical to the CONTRACTS blocks; only `GITHUB_REPO` changes. The last line must print `1`; `0` means the 3.1 variables are not set in this terminal: set them and run the three extraction lines and the check again:
  ```sh
  mkdir -p packages/shared/src
  awk '/^## 3\. /{s=1} /^### 3\.12 /{s=0} s&&/^```ts$/{p=1;next} p&&/^```$/{p=0;print "";next} p' docs/CONTRACTS.md > packages/shared/src/types.ts
  awk '/^### 3\.12 /{f=1} f&&/^```ts$/{p=1;next} p&&/^```$/{exit} p' docs/CONTRACTS.md > packages/shared/src/constants.ts
  sed -i '' "s|'ORG/REPO'|'$ORG/$REPO'|" packages/shared/src/constants.ts
  grep -cE "^export const GITHUB_REPO = '[A-Za-z0-9-]+/bug-time-machine';" packages/shared/src/constants.ts
  ```
- [ ] **Step 4.** After "committed", the AI checks `types.ts` and `constants.ts` against rules 5 and 6 by reading them (it never edits them), writes the two-line `index.ts`, `constants.test.ts` and the nine `workspace.test.ts` (rules 7 and 8), then runs `npm run typecheck`, `npm run lint` and `npm test`: each exits 0, every workspace prints `ℹ fail 0`. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T01a: section 3 types, constants and workspace tests
Changed:
- packages/shared/src/types.ts: every TypeScript block of CONTRACTS 3 except 3.12, verbatim (your awk extraction; checked by reading)
- packages/shared/src/constants.ts: CONTRACTS 3.12 verbatim; GITHUB_REPO is the real <org>/<repo> (your awk and sed; checked by reading)
- packages/shared/src/index.ts: two re-export lines (types, constants)
- packages/shared/test/constants.test.ts: CN1, CN2
- test/workspace.test.ts in the other nine workspaces: WS1, WS2
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> exit 0, every workspace prints ℹ fail 0
Please run:
  git add packages/shared/src/types.ts packages/shared/src/constants.ts packages/shared/src/index.ts packages/shared/test/constants.test.ts packages/node/test/workspace.test.ts packages/replay/test/workspace.test.ts packages/causes/test/workspace.test.ts packages/browser/test/workspace.test.ts apps/darwaza-api/test/workspace.test.ts apps/web/test/workspace.test.ts services/btm-api/test/workspace.test.ts services/analyze/test/workspace.test.ts tools/cli/test/workspace.test.ts
  git status
  git commit -m "feat(shared): Y-T01a section 3 types, constants and workspace tests"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Step 5.** Right after you commit and push COMMIT 2, open the PR as Step 6 says (by 09:10), then come back here: COMMIT 3 is pushed to the open PR. Skip this step if COMMIT 2 was not committed by 09:15: the `ci.yml` edit then moves to Y-T01b (If stuck). Otherwise you make the two `ci.yml` edits by hand (rule 9; the AI never touches `.github/`, R42). Then the AI reads `git diff .github/workflows/ci.yml` and checks it against rule 9. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T01a: final ci settings
Changed:
- .github/workflows/ci.yml (your hand edit): both bootstrap if: lines removed; cache: npm added to the actions/setup-node@v6 step
Checked: git diff .github/workflows/ci.yml -> two lines removed, one line added, nothing else
Please run:
  git add .github/workflows/ci.yml
  git status
  git commit -m "chore(repo): Y-T01a final ci settings with npm cache"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Step 6.** By 09:10, right after COMMIT 2, open the PR with `gh pr create --base main --web`. Fill in the whole PR description before you click Create: the versions, the esbuild and fsevents note, and the `npm run check` output. Every later edit of the title or body re-runs check and guard (the `edited` trigger), and the merge waits about 3 minutes. Push COMMIT 3 (Step 5) to the open PR; an approval counts only if it comes after your last push (`protect-main` requires approval of the most recent push), so ask for it then. Ask Samarth to approve (Sachin if Samarth does not answer within 2 minutes): green CI plus the versions and the install-script note in the description is enough (REVIEW-CHECKLIST 9, "Skeleton PRs"). While CI and the approval run (about 09:20), start Y-T01b, stacked on this branch (Y-T01b "Before you start"). After the merge (by 09:30): REPO-SETUP V19 (read-only, on `origin/main`: `git fetch origin`, then its two `git log` lines; never switch branches, because Y-T01b is in progress in this working tree), then post "Y-T01a merged: run git fetch origin, git merge --no-edit origin/main, npm ci, then your card's 09:30 step. If your AI waits at a checkpoint, commit first, then reply `committed. Y-T01a merged` in one message. Your tests run for real now."

**Done when.**
- CI `check` is green on the PR and the PR is merged by 09:30.
- CN1, CN2 and, in nine workspaces, WS1 and WS2 pass (paste the `ℹ pass`/`ℹ fail` lines).
- The PR description records the exact installed versions of ESLint, `@eslint/js`, fast-check, `@types/node`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`, and explains the two `hasInstallScript` entries, esbuild and fsevents (the root `.npmrc` stops both).
- `node node_modules/esbuild/bin/esbuild --version` prints `0.28.2`.

**Do NOT.**
- Change any declaration while copying section 3 or 3.12, or "fix" a contract you think is wrong (raise a `contract:` PR later).
- Add the root `tsconfig.json` or the root `tsc` step (Y-T01b); add any dependency not in 2.8; use `^` or `~`.
- Create `src/index.ts` for replay, causes, browser or cli (their owners create them).
- Let the AI touch `.github/` (R42).

**If stuck (after 2 failed attempts).**
- WS1 fails with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`: the CONTRACTS 2.5 fallback is `tsx` through a `contract:` PR. Post the problem to the team at once; until that PR merges, Sachin and Samarth run only their own package's tests, which do not cross the symlink.
- ESLint `projectService` reports "not found in any project": the file is outside every tsconfig `include`; fix the include, never the lint rule. If the file is `eslint.config.js`, a config object lacks the `files` limit of CONTRACTS 2.4 (`**/*.ts`, `**/*.tsx`): add that limit. Never add `eslint.config.js` to an `include` or to `allowDefaultProject`.
- COMMIT 2 not committed by 09:15: skip Step 5. The `ci.yml` edit (rule 9) moves to Y-T01b, as its last checkpoint. This is safe: commit 3's bootstrap `if: hashFiles('package-lock.json') != ''` lines already run `npm ci` and `npm run check` once this card's lockfile is on `main`, so tests still run in CI from 09:30. V19 still runs on this PR.
- Past 09:25 with checks red: you cannot merge a red PR (no bypass). Fix forward with one new commit (never weaken a test, a lint rule or the tsc step), get a fresh approval, and post "Y-T01a at about 09:45" in the chat. Sachin and Samarth keep writing blind (their 09:45 fallbacks). If only COMMIT 3 is red, push a commit that restores the commit-3 `ci.yml`: its bootstrap `if:` lines still run `npm ci` and `npm run check` once the lockfile exists. The `cache: npm` edit then moves to Y-T01b.

**Prompt for your AI (paste as is)**
```text
Task Y-T01a (the card above). Read AGENTS.md, the "Global constraints" section of docs/PLAN-Y-capture.md
and .github/instructions/browser-web.instructions.md (it covers packages/shared). Then read
docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, sections 1.2, 1.3 and 1.5, all of
section 2 (2.1 to 2.9, with the 2.4 lint settings), all of section 3, and rule 5 of 10.1. Open another
section of docs/CONTRACTS.md only if this card names it.
The files build on the commit-3
.github/workflows/ci.yml (read only; docs/REPO-SETUP.md 3.6 holds its settings).
Touch only the files in the card's list. Never touch .github/ (R42); I edit ci.yml myself.
Follow the card's Steps in order. I extract types.ts and constants.ts with shell commands (Step 3);
you only check them by reading and never edit them. Write package.json files with only the fixed
versions; I run every npm install and npm view myself (R39). Every workspace gets the typecheck and test scripts.
After writing the Step 1 files, stop and wait for "installed".
From COMMIT 2 on, run npm run typecheck, npm run lint and npm test before each checkpoint and put
each result on the Checked line.
At each COMMIT n, post the card's CHECKPOINT n block filled in with what you changed and ran, then stop
and wait for "committed" (R3, R27). I run every git add, commit and push myself.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T01b: shared helpers, fixtures and the script guard (Thu 09:30–10:00 · ~30 min · PR title "Y-T01b shared helpers, fixtures and script guard")

**Why.** Y-T02's placeholder handlers need `AppError` and `appErrorResult`; every AWS script needs `scripts/guard.ts`; the engine and the web need the fixture samples. The root `tsc` step comes here because `scripts/` is no longer empty.

**Before you start.** Start at about 09:20, while Y-T01a's PR waits for CI and approval. **Stack on `y/Y-T01a-skeleton`** (AGENTS R23): `git switch -c y/Y-T01b-shared-helpers y/Y-T01a-skeleton`. Its PR still targets `main`. When Y-T01a merges (by 09:30), do this at the next checkpoint, after you commit and push and before you reply: `git fetch origin`, `git merge --no-edit origin/main`, `git push` (or `git push -u origin y/Y-T01b-shared-helpers` if the branch was never pushed), then `npm ci`; then reply in one message `committed. Y-T01a merged`. Never rebase. If Y-T01a has already merged when you start: `git fetch origin`, then `git switch -c y/Y-T01b-shared-helpers origin/main`, then `npm ci`. Open this PR by 09:40, and only after Y-T01a has merged and you merged `origin/main` into this branch.

**Files (touch only these).**
- Root: `tsconfig.json` (new), `package.json` (the `typecheck` script only).
- `scripts/guard.ts`.
- `packages/shared/src/`: `errors.ts`, `http.ts`, `ids.ts`, `signature.ts`, `site.ts`, `index.ts` (five more lines).
- `packages/shared/test/`: `ids.test.ts`, `http.test.ts`, `signature.test.ts`, `fixtures.test.ts`.
- `fixtures/capsules/hero.sample.json`, `fixtures/capsules/hero.json`, `fixtures/episodes/hero.sample.json`, `fixtures/episodes/hero.json`, `fixtures/reports/hero.sample.json`, `fixtures/reports/hero.json`, `fixtures/tickets/hero.sample.json`, `fixtures/tickets/hero.json`; `events/.gitkeep`.
- By hand, not the AI (R42), and only if Y-T01a moved its `ci.yml` edit here (Y-T01a If stuck): `.github/workflows/ci.yml`.

**Interfaces.**
- Consumes: CONTRACTS 2.3, 2.7, 4.1 (`errors.ts`, `http.ts`, `ids.ts`, `signature.ts`, `site.ts` stub), 7.4 (`scripts/guard.ts`), 8.1 to 8.4.
- Produces (CONTRACTS 10.3, due 10:00): `AppError`, `jsonResult`, `appErrorResult`, `crashResult`, `readJsonBody`, `randomHex`, `isTraceId`, `isSpanId`, `parseTraceparent`, `formatTraceparent`, `codeOfError`, `formatSignature`, `signatureOfError`, `siteFromStack` (stub); `scripts/guard.ts` (CONTRACTS 7.4); the fixture samples.

**Behaviour.**
1. **Root `tsconfig.json`** extends `./tsconfig.base.json`, sets `"types": ["node"]` and `"include": ["scripts"]`. The root `typecheck` script gains ` && tsc -p tsconfig.json` (CONTRACTS 2.7).
2. **`errors.ts`, `http.ts`, `ids.ts`, `signature.ts`** exactly as CONTRACTS 4.1 says. All four are browser-safe: no `Buffer`, no `process`, no `node:*` (UTF-8 length with `TextEncoder`, base64 with `atob`). `AppError` uses no constructor parameter properties (2.2 rule 5).
3. **`codeOfError`**, first match wins: an `AppError` gives its `code`; an `Error` whose `code` property is a string matching `/^[A-Z][A-Z0-9_]*$/` and differs from its `name` gives `<name>/<code>`; any other `Error` gives its `name`; anything else gives `'NonError'`. A `DOMException` has a numeric `code`, so it falls under the third rule.
4. **`site.ts`** is the stub: `siteFromStack` always returns `null`. It keeps both CONTRACTS parameter names; unused parameters pass lint (CONTRACTS 2.4), so never rename, `void` or `eslint-disable` them (R45).
5. **`index.ts`** gains five re-export lines, for `errors`, `http`, `ids`, `signature`, `site`, after the two of Y-T01a, in that order.
6. **Fixtures.** The three `hero.sample.json` files hold the JSON blocks of CONTRACTS 8.1, 8.2 and 8.3, verbatim. `fixtures/tickets/hero.sample.json` is built per 8.4: pretty-printed JSON with 2-space indent plus a final newline. Each `hero.json` starts as a byte-identical copy of its sample. `events/.gitkeep` is empty. You create all nine files with the shell commands in Steps, right after COMMIT 2 (tested: FX1 to FX6 pass and each sample matches its block byte for byte). The AI only checks them by reading and runs FX1 to FX6.
7. **`scripts/guard.ts`**: the declarations, behaviour and exact messages of CONTRACTS 7.4 (Node built-ins only; `console` allowed in `scripts/`). In addition:
   - `fail` prints its line with `console.error` and exits with code 1.
   - `loadEnvLocal` fails with the "no .env.local" message when the file is missing.
   - `run` returns the trimmed stdout, or an empty string when `inherit` is true (output goes straight to the terminal). A non-zero exit throws; callers catch it and call `fail`.
   - On Windows (`process.platform` is `win32`) and only for `sam`: check every argument against the CONTRACTS 7.4 pattern first (else the "unsafe argument" message), then start `cmd.exe` with the fixed arguments `/d`, `/s`, `/c`, `sam`, followed by the checked arguments.
   - `accountGuard` runs its three checks in the order of CONTRACTS 7.4 and never prints either account id (R37).

**Tests.** Copy every row exactly (AGENTS R15). Paths and tables:
- `packages/shared/test/ids.test.ts`: I1 to I8 (CONTRACTS 4.1).
- `packages/shared/test/http.test.ts`: H1 to H7 (CONTRACTS 4.1).
- `packages/shared/test/signature.test.ts`: SG1 to SG8 (CONTRACTS 4.1). Do not test `signatureOfError` sites here (they change in A-T10).
- `packages/shared/test/fixtures.test.ts` (reads the four sample files with `node:fs`, paths built from the test file's own URL, `../../../fixtures/...`; `node:fs` for fixtures is allowed, AGENTS R4). Each test reads the files it needs inside the test, never at module top level, and gives the parsed JSON a type assertion to `Capsule`, `Episode`, `CauseReport` or `Ticket`, with a type-only import from `../src/types.ts` (CONTRACTS 2.4):

| Name | Input | Exact expected output |
|---|---|---|
| FX1 | UTF-8 bytes of the compact JSON (no spaces) of the parsed `fixtures/capsules/hero.sample.json` | `2874` |
| FX2 | the same for `fixtures/episodes/hero.sample.json` | `1380` |
| FX3 | the same for `fixtures/reports/hero.sample.json` | `8153` |
| FX4 | the same for `fixtures/tickets/hero.sample.json` | `12523` |
| FX5 | the keys of the parsed ticket sample, in order, and its values | `['v', 'id', 'capsule', 'otherCapsules', 'episode', 'analysis', 'reported']`; `v` 1, `id` `'4bf92f3577b34da6a3ce929d0e0e4736'`, `capsule` deep-equals FX1's object, `otherCapsules` 0, `episode` deep-equals FX2's, `analysis` deep-equals FX3's, `reported` false |
| FX6 | the text of each of the four sample files | contains none of `Tanvi`, `tanvi`, `Rathod`, `rathod`, `Outlook`, `outlook` (CONTRACTS CF9) |

Never test that a `hero.json` equals its sample: Y-T08 replaces them tonight.

**Steps.**
- [ ] The AI writes the root `tsconfig.json`, the `typecheck` change and `scripts/guard.ts` (rules 1, 7), then runs `npm run typecheck` and `npm run lint`: both exit 0 (the root `tsc` now checks `scripts/guard.ts`). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T01b: root tsconfig for scripts and the account guard
Changed:
- tsconfig.json: new root config, extends tsconfig.base.json, types node, include scripts
- package.json: the typecheck script gains && tsc -p tsconfig.json
- scripts/guard.ts: CONTRACTS 7.4 declarations, behaviour and messages
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems
Please run:
  git add tsconfig.json package.json scripts/guard.ts
  git status
  git commit -m "chore(repo): Y-T01b root tsconfig for scripts and the account guard"
  git push -u origin y/Y-T01b-shared-helpers
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes the tests from the tables plus stub modules (the four `src` files and `site.ts` as stubs that keep the CONTRACTS parameter names and only throw `'not implemented'`; `index.ts` complete). `npm run typecheck` and `npm run lint` exit 0; `npm test -w @btm/shared` fails on "not implemented" and on missing fixtures. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T01b: helper and fixture tests with stubs
Changed:
- packages/shared/test/ids.test.ts, http.test.ts, signature.test.ts: I1–I8, H1–H7, SG1–SG8
- packages/shared/test/fixtures.test.ts: FX1–FX6
- packages/shared/src/errors.ts, http.ts, ids.ts, signature.ts, site.ts: stubs with the CONTRACTS 4.1 signatures
- packages/shared/src/index.ts: five more re-export lines
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> the new rows fail with "not implemented" or a missing fixture; CN1, CN2 still pass
Please run:
  git add packages/shared/src/errors.ts packages/shared/src/http.ts packages/shared/src/ids.ts packages/shared/src/signature.ts packages/shared/src/site.ts packages/shared/src/index.ts packages/shared/test/ids.test.ts packages/shared/test/http.test.ts packages/shared/test/signature.test.ts packages/shared/test/fixtures.test.ts
  git status
  git commit -m "test(shared): Y-T01b pin ids, http, signature and fixture tables"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Right after you commit and push COMMIT 2, before you reply "committed", you create the fixtures at the repo root (rule 6). Tested: FX1 2874, FX2 1380, FX3 8153, FX4 12523, FX6 no persona text, and each sample matches its CONTRACTS block byte for byte:
  ```sh
  mkdir -p fixtures/capsules fixtures/episodes fixtures/reports fixtures/tickets events
  awk '/^### 8\.1 /{f=1} f&&/^```json$/{p=1;next} p&&/^```$/{exit} p' docs/CONTRACTS.md > fixtures/capsules/hero.sample.json
  awk '/^### 8\.2 /{f=1} f&&/^```json$/{p=1;next} p&&/^```$/{exit} p' docs/CONTRACTS.md > fixtures/episodes/hero.sample.json
  awk '/^### 8\.3 /{f=1} f&&/^```json$/{p=1;next} p&&/^```$/{exit} p' docs/CONTRACTS.md > fixtures/reports/hero.sample.json
  node -e 'const f=require("fs"),c="fixtures/",s="/hero.sample.json",j=JSON.parse;f.writeFileSync(c+"tickets"+s,JSON.stringify({v:1,id:"4bf92f3577b34da6a3ce929d0e0e4736",capsule:j(f.readFileSync(c+"capsules"+s,"utf8")),otherCapsules:0,episode:j(f.readFileSync(c+"episodes"+s,"utf8")),analysis:j(f.readFileSync(c+"reports"+s,"utf8")),reported:false},null,2)+"\n")'
  for k in capsules episodes reports tickets; do cp fixtures/$k/hero.sample.json fixtures/$k/hero.json; done
  : > events/.gitkeep
  ```
- [ ] After "committed", the AI checks the nine files against rule 6 by reading them (it never edits them) and runs `npm run typecheck`, `npm run lint` and `npm test -w @btm/shared`: typecheck and lint exit 0, FX1 to FX6 pass. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T01b: hero samples
Changed:
- fixtures/capsules, episodes, reports: hero.sample.json from CONTRACTS 8.1 to 8.3, verbatim (your awk extraction; checked by reading)
- fixtures/tickets/hero.sample.json: built per CONTRACTS 8.4 (your node one-liner; checked by reading)
- fixtures/*/hero.json: byte-identical copies of the four samples
- events/.gitkeep: empty
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> FX1–FX6 pass
Please run:
  git add fixtures/capsules/hero.sample.json fixtures/capsules/hero.json fixtures/episodes/hero.sample.json fixtures/episodes/hero.json fixtures/reports/hero.sample.json fixtures/reports/hero.json fixtures/tickets/hero.sample.json fixtures/tickets/hero.json events/.gitkeep
  git status
  git commit -m "test(fixtures): Y-T01b hero samples from CONTRACTS section 8"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes `errors.ts`, `http.ts`, `ids.ts` (rules 2, 3); typecheck and lint exit 0; H1 to H7 and I1 to I8 pass. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T01b: AppError, http helpers and ids
Changed:
- packages/shared/src/errors.ts: AppError
- packages/shared/src/http.ts: jsonResult, appErrorResult, crashResult, readJsonBody
- packages/shared/src/ids.ts: randomHex, isTraceId, isSpanId, parseTraceparent, formatTraceparent
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> H1–H7, I1–I8 pass
Please run:
  git add packages/shared/src/errors.ts packages/shared/src/http.ts packages/shared/src/ids.ts
  git status
  git commit -m "feat(shared): Y-T01b AppError, http helpers and ids"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes `signature.ts` and the `site.ts` stub (rules 3, 4); SG1 to SG8 pass; `npm run check` exits 0. **COMMIT 5. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 5 of Y-T01b: signatures and the site stub
Changed:
- packages/shared/src/signature.ts: formatSignature, codeOfError, signatureOfError
- packages/shared/src/site.ts: siteFromStack stub, always null
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/shared -> ℹ fail 0 (SG1–SG8 pass); npm run check -> exit 0
Please run:
  git add packages/shared/src/signature.ts packages/shared/src/site.ts
  git status
  git commit -m "feat(shared): Y-T01b signatures and the site stub"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] **Only if Y-T01a moved its `ci.yml` edit here** (Y-T01a If stuck): you make the two `ci.yml` edits of Y-T01a rule 9 by hand (the AI never touches `.github/`, R42). Then the AI reads `git diff .github/workflows/ci.yml`, checks that the diff removes both bootstrap `if: hashFiles('package-lock.json') != ''` lines, adds `cache: npm` to the `actions/setup-node@v6` step and changes nothing else (REPO-SETUP 3.6, 3.10), and runs `npm run typecheck` and `npm run lint` (no code changed; both exit 0). **COMMIT 6. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 6 of Y-T01b: final ci settings
Changed:
- .github/workflows/ci.yml (your hand edit): both bootstrap if: lines removed; cache: npm added to the actions/setup-node@v6 step
Checked: git diff .github/workflows/ci.yml -> two lines removed, one line added, nothing else; npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0
Please run:
  git add .github/workflows/ci.yml
  git status
  git commit -m "chore(repo): Y-T01b final ci settings with npm cache"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 09:40, open the PR with `gh pr create --base main --web`, only after Y-T01a has merged and you merged `origin/main` into this branch (Before you start). If the last checkpoints are not done by 09:40, open it after the latest one and push the rest to the open PR; ask for approval only after your last push. Fill in the whole PR description before you click Create: the Done-when lines and the latest `npm run check` output; post any later output as a PR comment, because every edit of the title or body re-runs check and guard (the `edited` trigger) and the merge then waits about 3 minutes. Ask Samarth to approve (Sachin if Samarth does not answer within 2 minutes): green CI is enough (REVIEW-CHECKLIST 9, "Skeleton PRs"). After the merge (by 10:00), post "Y-T01b merged: run git fetch origin, git merge --no-edit origin/main, git push and npm ci; fixtures and AppError are on main. If your AI waits at a checkpoint, commit first, then reply `committed. Y-T01b merged` in one message."

**Done when.**
- CI `check` is green; `npm run check` locally exits 0 with `ℹ fail 0` in every workspace.
- H1 to H7, I1 to I8, SG1 to SG8, FX1 to FX6 pass (paste the `ℹ pass`/`ℹ fail` lines).
- If Y-T01a moved its `ci.yml` edit here, COMMIT 6 is in the PR.
- Merged by 10:00.

**Do NOT.**
- Change a declaration of 4.1 or a byte of a section 8 sample.
- Put `Tanvi`, `Rathod` or `Outlook` in any fixture.
- Print an account id or an `.env.local` value from `guard.ts` (R37); use a shell string in `run` (R40), except the fixed `cmd.exe` route for `sam` on Windows with checked arguments.

**If stuck (after 2 failed attempts).**
- FX1 to FX4 give other byte counts: the copy changed a character (often a non-ASCII one or a line ending). Compare with CONTRACTS 8 character by character; never edit the expected number.
- 09:55 and checks red: no red merge. If only SG rows fail, finish COMMIT 5 and merge by about 10:15; post the time in the chat. Start Y-T02 at 10:00 with **Stack on `y/Y-T01b-shared-helpers`** (Y-T02 Before you start), and merge `origin/main` into it when Y-T01b lands.

**Prompt for your AI (paste as is)**
```text
Task Y-T01b (the card above). Read AGENTS.md, the "Global constraints" section of docs/PLAN-Y-capture.md
and .github/instructions/browser-web.instructions.md (it covers packages/shared). Then read
docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.2, 2.3, 2.4, 2.5,
2.7, 3.1 (HttpResult), 3.3 (Episode), 3.5 (Capsule), 3.7 (CauseReport), 3.9 (Ticket), 3.12, 4.1 (errors.ts,
http.ts, ids.ts, signature.ts, site.ts), 7.4 and 8.1 to 8.4. Open another section of docs/CONTRACTS.md
only if this card names it.
The code builds on packages/shared/src/types.ts, constants.ts and index.ts
(Y-T01a) and the root package.json.
Touch only the files in the card's list. I create the fixtures with shell commands (rule 6); you only
check them by reading and never edit them. Never touch .github/ (R42); if ci.yml changes here, I edit it myself.
scripts/guard.ts follows CONTRACTS 7.4 exactly: execFileSync with argument arrays, never a shell string (R40);
never print account ids or .env.local values (R37).
The test commit adds the tests plus stub exports that keep the CONTRACTS parameter names and whose
bodies only throw new Error('not implemented'); unused parameters pass lint (CONTRACTS 2.4).
Run npm run typecheck, npm run lint and npm test -w @btm/shared before each checkpoint and put each
result on the Checked line. If I reply "committed. Y-T01a merged", I merged main into this branch: go on.
At each COMMIT n, post the card's CHECKPOINT n block filled in with what you changed and ran, then stop
and wait for "committed" (R3, R27). I run every git add, commit and push myself.
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T02: SAM v0 and deploy script (Thu 10:00–10:30 · ~30 min · PR title "Y-T02 SAM v0 and deploy script")

**Why.** At T1 (11:00) Sachin and Samarth deploy their own stacks. They need one template with all 12 routes, both tables, the throttles and the log groups, plus a deploy command that refuses the wrong account.

**Before you start.**
- If Y-T01b has merged: cut `y/Y-T02-sam-v0` from an up-to-date `origin/main`: `git fetch origin`, then `git switch -c y/Y-T02-sam-v0 origin/main`, then `npm ci` (AGENTS R23).
- If Y-T01b is still open at 10:00: **Stack on `y/Y-T01b-shared-helpers`**: `git switch -c y/Y-T02-sam-v0 y/Y-T01b-shared-helpers`, then `npm ci`, so `AppError`, `appErrorResult` and `scripts/guard.ts` are already on this branch. When Y-T01b merges, do this at the next checkpoint, after you commit and push and before you reply: `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`; then reply in one message `committed. Y-T01b merged`. If Y-T01b is not merged by 10:15, ask Sachin or Samarth in the chat to approve it now, and post the new time.
- 10:00 to 11:00 you review no PR: Samarth approves A-T01a; Sachin approves B-T01a and B-T01b (REPO-SETUP 6.5, "the other teammate"; code-owner review is not required).
- Open this PR by 10:10, right after COMMIT 1, once Y-T01b has merged and is merged into this branch; push COMMIT 2, COMMIT 3 and any fix to the open PR.
- The placeholder handlers need `AppError` and `appErrorResult` from `@btm/shared`; `deploy.ts` needs `scripts/guard.ts`. The three workspaces already have their `typecheck` and `test` scripts (Y-T01a).

**Files (touch only these).** `template.yaml`, `samconfig.toml`, `replay.env.json`, `.env.local.example`, `scripts/deploy.ts`, `apps/darwaza-api/src/handler.ts`, `services/btm-api/src/handler.ts`, `services/analyze/src/handler.ts`.

**Interfaces.**
- Consumes: CONTRACTS 2.6, 5.0, 5.2, 6.1, 7.1 to 7.4; `scripts/guard.ts` (Y-T01b).
- Produces: stack outputs `ApiUrl`, `AppTableName`, `BtmTableName` (7.3); function logical ids `AppFn`, `BtmApiFn`, `AnalyzeFn` (and `ControlFn` in Y-T10a); table logical ids `AppTable`, `BtmTable`; HTTP API logical id `HttpApi` (B-T11a uses `${HttpApi}`); both CDN marker pairs (1.4); log groups named `/aws/lambda/<stack>-<LogicalId>` (CONTRACTS 7.1; for example `/aws/lambda/btm-yuvraj-AppFn`); `npm run deploy` (2.7, 7.4).

**Behaviour.**
1. **`template.yaml`, as settings** (you write it from this list and CONTRACTS on Dec 17; it is never pasted from a document):
   - `Transform: AWS::Serverless-2016-10-31`. Parameters `GitSha`, `Mode`, `WithCdn`, `BedrockModelId`, `AlarmEmail1`, `AlarmEmail2`, `AlarmEmail3` exactly as 7.1. Conditions `IsLive` and `UseCdn` as 7.1.
   - `Mappings` → `Throttles` → keys `event`, `judging`, `paused` → for each route `<Name>Rate` and `<Name>Burst`, with `<Name>` one of `Signup`, `Signin`, `Me`, `GuestPass`, `DuesPay`, `Preapprove`, `Episodes`, `TicketGet`, `TicketDelete`, `Analyze`, `Playground`, `Reports` (**Internal choice (Yuvraj's; not in CONTRACTS)**: your own names, not a missing contract item; use them as written and name them in the PR description), values from the 5.2 table.
   - `Globals.Function`: `Runtime: nodejs24.x`, `Architectures: [arm64]`, `MemorySize: 512`, environment `NODE_OPTIONS: --enable-source-maps` and `GIT_SHA: !Ref GitSha`.
   - Three functions, each with `CodeUri: ./` (the repo root, so workspace packages resolve), `Metadata.BuildMethod: esbuild` and `BuildProperties` `Format: esm`, `OutExtension: [".js=.mjs"]`, `Minify: false`, `Sourcemap: true`, `Target: es2022`, `MainFields: module,main` (one string, not a YAML list; CONTRACTS 2.6), `EntryPoints` the file of 2.6, no `External`; `Handler: handler.handler`; `LoggingConfig: { LogFormat: JSON, LogGroup: !Ref <Fn>LogGroup }`; timeouts 10, 10, 8 s; the environment of 7.2 (`AWS_ENDPOINT_URL_DYNAMODB` in AppFn's environment is a CONTRACTS 7.2 template value, not a shell or code variable; writing it in `template.yaml` is not a conflict with AGENTS R36); the IAM statements of 6.1 as inline `Policies` statements on table ARNs (`!GetAtt AppTable.Arn`, `!GetAtt BtmTable.Arn`); AnalyzeFn's Bedrock statement on `!Sub arn:aws:bedrock:${AWS::Region}:${AWS::AccountId}:inference-profile/${BedrockModelId}` and `arn:aws:bedrock:*::foundation-model/amazon.nova-*`.
   - `HttpApi` (`AWS::Serverless::HttpApi`): no CORS, no auth, no `$default` route, detailed metrics off, no access logs; `RouteSettings` with one entry per route key of 5.2 (`ThrottlingRateLimit` and `ThrottlingBurstLimit` from `!FindInMap [Throttles, !Ref Mode, <Name>Rate]` and `...Burst`).
   - Routes as `HttpApi` events with `ApiId: !Ref HttpApi`: AppFn gets routes 1 to 6, BtmApiFn gets 7, 8, 9, 11, 12, AnalyzeFn gets 10 (5.2).
   - `AppTable` and `BtmTable` exactly as 6.1, `TableName: !Sub ${AWS::StackName}-app` and `-btm`.
   - `AppFnLogGroup`, `BtmApiFnLogGroup`, `AnalyzeFnLogGroup`: `AWS::Logs::LogGroup`, `LogGroupName: !Sub /aws/lambda/${AWS::StackName}-<LogicalId>` (CONTRACTS 7.1), `RetentionInDays: 1`.
   - Outputs `ApiUrl` (`!Sub https://${HttpApi}.execute-api.${AWS::Region}.amazonaws.com`), `AppTableName`, `BtmTableName`.
   - The comment pair `# --- CDN (owner B) start ---` / `# --- CDN (owner B) end ---` with nothing between, once at the end of `Resources` and once at the end of `Outputs`.
   - No reserved or provisioned concurrency, no VPC, no layers, no `AutoPublishAlias`.
   - Top-level `Metadata` → `cfn-lint` → `config` → `ignore_checks`: one entry, `W8001` (CONTRACTS 7.1). `IsLive` and `UseCdn` have no user yet, and `sam validate --lint` (TV1) fails on any cfn-lint warning. Y-T10a removes this setting.
2. **`samconfig.toml`**: `version = 0.1`; one section `[default.deploy.parameters]` with `profile = "btm"`, `region = "ap-southeast-2"`, `capabilities = "CAPABILITY_IAM"`, `resolve_s3 = true`, `confirm_changeset = false`. No `stack_name`.
3. **`replay.env.json`**: exactly the 7.4 settings (one key `AppFn`, three variables).
4. **`.env.local.example`**: a first line `# Copy to .env.local (git-ignored). Never paste these values anywhere (AGENTS R37).`, then `TEAM_ACCOUNT_ID=`, `BTM_STACK=`, `BTM_API_URL=`, `BEDROCK_MODEL_ID=`, `ALARM_EMAIL_1=`, `ALARM_EMAIL_2=`, `ALARM_EMAIL_3=`, LF endings. An empty value counts as "not set" everywhere.
5. **Placeholder handlers.** Each file exports `handler: LambdaHandler`. For every event it returns the `appErrorResult` of an `AppError` with code `NOT_FOUND` and status 404, and it never throws. It imports `AppError` and `appErrorResult` from `@btm/shared` and never declares them or any other shared type itself (AGENTS R13). Y-T05a, B-T06b and A-T06 replace them (CONTRACTS 10.2).
6. **`scripts/deploy.ts`**, using `scripts/guard.ts`, prefix `deploy`, the steps and exact messages of CONTRACTS 7.4, in this order:
   1. Load `.env.local` with `loadEnvLocal`; take the stack from `stackFrom`; take the mode from `--mode` (default `event`). Any mode other than `event`, `judging` or `paused` fails with `deploy: unknown mode "<mode>"; use event, judging or paused`.
   2. When `git status --porcelain` prints anything, fail with the dirty-tree message.
   3. and 4. `accountGuard`.
   5. Read the commit sha with `git rev-parse HEAD`. Run `sam build --build-in-source` with its output shown in the terminal; a failure gives `deploy: sam build failed (see the output above)`.
   6. Run `sam deploy` with the stack name, `--no-fail-on-empty-changeset`, and these parameter overrides: `GitSha=<sha>`, `Mode=<mode>`, `WithCdn=true` for `btm-live` and `btm-fixed` (else `false`), `BedrockModelId=<value>` when `BEDROCK_MODEL_ID` is set, and, for `btm-live` only, `AlarmEmail<i>=<value>` for each set `ALARM_EMAIL_<i>`. Output goes to the terminal; a failure gives `deploy: sam deploy failed (see the output above)`. `--no-fail-on-empty-changeset` lets a repeat deploy of the same commit succeed.
   7. Print `Deployed <stack> at <sha>`, for example `Deployed btm-yuvraj at 3f9c2e1a7b4d5e6f8091a2b3c4d5e6f708192a3b`.

**Tests.** `template.yaml` and `scripts/` have no test runner (CONTRACTS 2.5). You run these checks yourself after COMMIT 3, from a clean tree (R31: the AI only prints them). TV1 to TV3, DP1 and DP2 run before you ask for approval; DP3 to DP6 run after T1 (11:00–11:20) and go on the PR as a comment by 11:30:

| Name | Input | Exact expected output |
|---|---|---|
| TV1 | `sam validate --lint` | ends with `is a valid SAM Template`, no lint errors |
| TV2 | `sam build --build-in-source` | `Build Succeeded` |
| TV3 | `ls .aws-sam/build/AppFn` | `handler.mjs` and `handler.mjs.map` (if the name differs, fix `Handler`) |
| DP1 | `npm run deploy -- --stack btm-x` | `deploy: unknown stack "btm-x"; use btm-yuvraj, btm-a, btm-b, btm-live or btm-fixed`; exit code 1 |
| DP2 | `npm run deploy -- --stack btm-yuvraj --mode fast` | `deploy: unknown mode "fast"; use event, judging or paused` |
| DP3 | `touch scratch.txt`, then `npm run deploy -- --stack btm-yuvraj`, then `rm scratch.txt` | `deploy: the working tree is not clean; commit or stash your changes first` |
| DP4 | `mv .env.local /tmp/env.bak`, then `npm run deploy -- --stack btm-yuvraj`, then `mv /tmp/env.bak .env.local` | `deploy: no .env.local; copy .env.local.example and fill it in (docs/DEPLOY.md)` |
| DP5 | `.env.local` with `TEAM_ACCOUNT_ID=000000000000` for one run (restore it after) | `deploy: profile btm is signed in to a different AWS account than TEAM_ACCOUNT_ID` |
| DP6 | `AWS_REGION=us-east-1 npm run deploy -- --stack btm-yuvraj` | `deploy: unset these variables first: AWS_REGION` |
| DP7 | `npm run deploy -- --stack btm-yuvraj` (that is Y-T03) | last line `Deployed btm-yuvraj at <40 hex characters>` |

DP1 to DP6 stop before `sam build`, so they create nothing. DP5 and DP6 call `aws sts` only.

**Steps.**
- [ ] The AI writes `template.yaml`, `samconfig.toml`, `replay.env.json`, `.env.local.example` (rules 1 to 4). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T02: SAM template v0, samconfig and replay env
Changed:
- template.yaml: parameters, conditions, the top-level cfn-lint ignore setting (W8001), Throttles mapping, three functions (BuildProperties with MainFields module,main), HttpApi with 12 RouteSettings, two tables, three log groups, outputs, both CDN marker pairs
- samconfig.toml: one [default.deploy.parameters] section, no stack_name
- replay.env.json: the CONTRACTS 7.4 settings
- .env.local.example: the comment line and seven empty keys, LF endings
Checked: checked by reading against rules 1 to 4; you run TV1 to TV3 after COMMIT 3
Please run:
  git add template.yaml samconfig.toml replay.env.json .env.local.example
  git status
  git commit -m "chore(template): Y-T02 SAM template v0, samconfig and replay env"
  git push -u origin y/Y-T02-sam-v0
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 10:10, right after COMMIT 1 (and once Y-T01b has merged and is merged into this branch, Before you start), you open the PR with `gh pr create --base main --web`. COMMIT 2, COMMIT 3 and any fix are pushed to it; ask for approval only after your last push.
- [ ] The AI writes the three placeholder handlers (rule 5); `npm run typecheck`, `npm run lint` and `npm test` exit 0. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T02: placeholder handlers
Changed:
- apps/darwaza-api/src/handler.ts, services/btm-api/src/handler.ts, services/analyze/src/handler.ts: handler answers appErrorResult of AppError NOT_FOUND 404 and never throws
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> exit 0, ℹ fail 0 in every workspace
Please run:
  git add apps/darwaza-api/src/handler.ts services/btm-api/src/handler.ts services/analyze/src/handler.ts
  git status
  git commit -m "feat(repo): Y-T02 placeholder handlers answer 404 NOT_FOUND"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes `scripts/deploy.ts` (rule 6); `npm run typecheck`, `npm run lint` and `npm test` exit 0. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T02: deploy script
Changed:
- scripts/deploy.ts: steps 1 to 7 of rule 6 with the CONTRACTS 7.4 messages, through scripts/guard.ts
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems; npm test -> exit 0, ℹ fail 0 in every workspace
Please run:
  git add scripts/deploy.ts
  git status
  git commit -m "feat(scripts): Y-T02 deploy script with the account guard"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You create `.env.local`: `cp .env.local.example .env.local`, then fill `TEAM_ACCOUNT_ID` and `BTM_STACK=btm-yuvraj` in a text editor (never through the AI, R37).
- [ ] You run TV1 to TV3, DP1 and DP2. A fix is its own checkpoint, in the same block format, message `fix(template): Y-T02 <what>` or `fix(scripts): Y-T02 <what>`, adding only the changed files.
- [ ] Throttle table: read the 12 `RouteSettings` entries in `template.yaml` against CONTRACTS 5.2 line by line, and the `Throttles` mapping sums: event 5.75, judging 2.0, paused 0 (at 10:20 and not read yet: If stuck).
- [ ] Post the TV1 to TV3, DP1 and DP2 outputs as a PR comment (no account ids; a comment does not re-run CI, an edit of the description does). Ask Sachin or Samarth to approve; merge by 10:30.
- [ ] After T1 (11:00–11:20), on the freshly cut Y-T04a branch before you paste the Y-T04a card, or at a Y-T04a checkpoint right after you commit and push (`git status` clean; DP5 and DP6 reach the account guard only on a clean tree), you run DP3 to DP6 and post their outputs as a comment on this PR by 11:30 (no account ids).

**Done when.** TV1 to TV3, DP1 and DP2 show the expected output before the merge; `npm run check` exits 0; the PR is merged by 10:30; DP3 to DP6 show the expected output and are posted on the PR by 11:30 (DP7 happens in Y-T03).

**Do NOT.**
- Write `template.yaml` from memory of any earlier project, or paste it from a document (PRE-EVENT rule; R22).
- Add `$default`, CORS, an authorizer, reserved concurrency, a VPC, a customer managed KMS key, PITR or streams.
- Print an account id, a key or any `.env.local` value; read `~/.aws` (R37).
- Use `shell: true` or a command string in `execFileSync` (R40), except the fixed `cmd.exe` route for `sam` on Windows with checked arguments.

**If stuck (after 2 failed attempts).**
- `sam validate --lint` complains about `RouteSettings` keys: each key must be the exact route key string (`POST /api/app/signup`); compare with 5.2.
- TV3 shows a different file name: change `Handler` to `<basename>.handler` and note it in the PR.
- TV1 lists `W8001` (`Condition IsLive not used` or `Condition UseCdn not used`): the rule 1 `ignore_checks` setting is missing or misspelt; add it. Never delete a CONTRACTS 7.1 parameter or condition to quiet the linter.
- 10:20 and the throttle table is not read: merge with TV1 to TV3 green and read the throttles in Y-T03.
- Running out of time at 10:25: merge with the template and `deploy.ts`; the throttle mapping can follow in a `fix(template)` PR before 13:00, but the 12 routes must exist at T1.

**Prompt for your AI (paste as is)**
```text
Task Y-T02 (the card above). Read AGENTS.md, the "Global constraints" section of docs/PLAN-Y-capture.md
and .github/instructions/engine.instructions.md (it covers services/analyze). Then read docs/CONTRACTS.md
section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.6, 2.7, 3.1 (LambdaHandler),
3.12 (ERROR_MESSAGES), 4.1 (errors.ts and http.ts), 5.0, 5.2, 5.4, 6.1 and 7.1 to 7.4. Open another
section of docs/CONTRACTS.md only if this card names it.
The code builds on scripts/guard.ts and
packages/shared/src/errors.ts and http.ts (Y-T01b).
Touch only the files in the card's list. Write template.yaml from the card's settings list and CONTRACTS only.
scripts/deploy.ts uses scripts/guard.ts and prints exactly the card's messages. Use execFileSync with argument
arrays; never a shell string (R40). Never print account ids or .env.local values (R37).
Import AppError and appErrorResult from @btm/shared; never declare them or any shared type yourself (R13).
From COMMIT 2 on, run npm run typecheck, npm run lint and npm test before each checkpoint and put each
result on the Checked line. If I reply "committed. Y-T01b merged", I merged main into this branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
You never run sam, aws, npm run deploy or any git command that writes (R28, R31). Print the TV and DP commands
for me to run. After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T03: first deploy and DEPLOY.md (Thu 10:30–11:00 · ~30 min · PR title "Y-T03 first deploy and DEPLOY.md")

**Why.** T1 at 11:00: Sachin (Mac) and Samarth (Windows) deploy their own stacks by following one document. If Samarth's deploy fails for 30 minutes, Sachin deploys `btm-b` (plan §8).

**Before you start.**
- If Y-T02 has merged: `git fetch origin`, then `git switch -c y/Y-T03-deploy-doc origin/main`, then `npm ci`. D1 runs before your first commit, so it deploys `main`'s sha.
- If Y-T02 is still open at 10:30: **Stack on `y/Y-T02-sam-v0`**: `git switch -c y/Y-T03-deploy-doc y/Y-T02-sam-v0`, then `npm ci`. The AI writes `docs/DEPLOY.md` first (COMMIT 1). When Y-T02 merges, you run `git fetch origin`, `git merge --no-edit origin/main`, `git push` and `npm ci`, then D1 to D5 from this branch (a clean tree that holds `main`'s code plus `docs/DEPLOY.md`; D1 prints this branch's sha). If Y-T02 is not merged by 10:40, ask Sachin in the chat to approve it now; at 10:45, post "T1 at about <time>" in the chat.
- `.env.local` exists with `TEAM_ACCOUNT_ID` and `BTM_STACK=btm-yuvraj` (Y-T02).
- Open the PR by 10:40, right after COMMIT 1 (stacked: right after Y-T02 merges and D1 passes).
- Fallback: if your deploy fails and the fix is not obvious in 15 minutes, post the exact `deploy:` line and the last 20 lines of SAM output in the team chat and let Sachin try `btm-a`: two data points beat one.

**Files (touch only these).** `docs/DEPLOY.md`.

**Interfaces.** Consumes CONTRACTS 7.3, 7.4 and `npm run deploy`. Produces `docs/DEPLOY.md` (used by A-T02, B-C02, A-T13a and `docs/RECOVERY.md`) and the first `ApiUrl` for `btm-yuvraj`.

**Behaviour.**
1. `docs/DEPLOY.md` has exactly these sections, each with Mac and PowerShell commands where they differ:
   1. **One-time setup:** clone under `~/code/` (Mac; Finch mounts only folders under `~`) or `C:\code\` (Windows); `npm ci`; copy `.env.local.example` to `.env.local` (Mac `cp`, PowerShell `Copy-Item`); fill `TEAM_ACCOUNT_ID` (from Sachin, privately) and `BTM_STACK` (`btm-a` for Sachin, `btm-b` for Samarth); sign in to profile `btm`: `aws login --profile btm` (or `aws sso login --profile btm` if you set it up with `aws configure sso`; an IAM user access key, kept only in `~/.aws/credentials`, needs no sign-in); check that `aws sts get-caller-identity --profile btm --query Account --output text` matches by eye (never paste it); check that no `AWS_*` variable is set (Mac `env | grep '^AWS_'`, PowerShell `Get-ChildItem Env:AWS_*`).
   2. **Deploy your stack:** `git switch main`, `git pull`, `npm ci`, `git status` (clean), `npm run deploy`; the last line is `Deployed <stack> at <sha>`; the first deploy takes a few minutes.
   3. **Read your outputs:** `aws cloudformation describe-stacks --profile btm --stack-name <stack> --query "Stacks[0].Outputs" --output table`; put `ApiUrl` into `.env.local` as `BTM_API_URL`.
   4. **Smoke test.** Mac: `curl -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" --data '{"email":"a@example.com"}'`. PowerShell: `Set-Content -Path "$env:TEMP\smoke.json" -Value '{"email":"a@example.com"}' -NoNewline -Encoding ascii`, then `curl.exe -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" --data-binary "@$env:TEMP\smoke.json"`. Expected: 404 with `{"code":"NOT_FOUND","message":"No such route"}` until Y-T05a is deployed; after it, 404 `{"code":"NO_SUCH_ID","message":"No account with this email"}` with an `x-btm-status` or `x-btm-ref` header.
   5. **Logs:** `aws logs tail /aws/lambda/<stack>-AppFn --profile btm --since 10m` (never CloudWatch Live Tail: zero-rupee rule 8, docs/START-HERE.md section 12).
   6. **When deploy refuses:** a table with each `deploy:` message of CONTRACTS 7.4 and its fix.
   7. **Rules:** only your own stack; never `sam deploy`, `sam delete` or console changes (R32); `btm-live` and `btm-fixed` only by Sachin per his card; the zero-rupee rules (the 12 rules of docs/START-HERE.md section 12).
   8. **Windows notes:** the script starts `sam` through `cmd.exe` with checked arguments; long paths on; the 30-minute T1 rule.
   9. **Deploying `btm-live`:** Sachin runs `npm run deploy -- --stack btm-live` from a clean `main`, with `ALARM_EMAIL_1..3` and `BEDROCK_MODEL_ID` set in his `.env.local`. Then Samarth runs `npm run deploy-web -- --stack btm-live` once B-T11b exists (B-C06); Sachin runs it only if that fails for 30 minutes (A-T13a). Each person runs only the commands AGENTS R32 gives them.
   10. **Local replay on a Mac:** `sam build --build-in-source`, then `sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json`; SAM uses Docker when Docker runs, so quit Docker Desktop or set the Finch preference; the repo must be under `~`.
2. No account id, URL of a real stack, key or email other than `@example.com` appears in the file.

**Tests** (you run them; R31):

| Name | Input | Exact expected output |
|---|---|---|
| D1 | `npm run deploy -- --stack btm-yuvraj` | last line `Deployed btm-yuvraj at <sha of main>` (stacked: this branch's sha) |
| D2 | the DEPLOY.md Mac smoke test against your `ApiUrl` | status 404 and body `{"code":"NOT_FOUND","message":"No such route"}` |
| D3 | `aws apigatewayv2 get-stage --profile btm --api-id <the id in ApiUrl> --stage-name '$default' --query RouteSettings --output json` | 12 route keys; `POST /api/app/signin` has `ThrottlingRateLimit` 1.0 and `ThrottlingBurstLimit` 5 |
| D4 | `aws logs describe-log-groups --profile btm --log-group-name-prefix /aws/lambda/btm-yuvraj- --query "logGroups[].[logGroupName,retentionInDays]" --output text` | three lines, each ending in `1` |
| D5 | the D5 command below the table | paths that contain `apps/darwaza-api/src/handler.ts` and `packages/shared/src/` (post the exact form for Sachin's A-T10 regex; source-map paths are matched by suffix) |

D5:
```sh
grep -o '"sources":\[[^]]*' .aws-sam/build/AppFn/handler.mjs.map | head -c 400
```

**Steps.**
- [ ] D1, D2, D3, D4, D5 (stacked: after Y-T02 merges, Before you start). Put `ApiUrl` in your `.env.local`. If Y-T02 merged without its throttle read (Y-T02 If stuck), read the 12 `RouteSettings` in D3's output against CONTRACTS 5.2 now.
- [ ] Post in the team chat: "btm-yuvraj up. DEPLOY.md PR coming. Source-map paths look like: <the D5 line>".
- [ ] The AI writes `docs/DEPLOY.md` from rule 1. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T03: deploy steps
Changed:
- docs/DEPLOY.md: the ten sections of rule 1, Mac and PowerShell commands where they differ
Checked: checked by reading against rules 1 and 2 (a doc only; no test runs on it)
Please run:
  git add docs/DEPLOY.md
  git status
  git commit -m "docs(docs): Y-T03 deploy steps for Mac and PowerShell"
  git push -u origin y/Y-T03-deploy-doc
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 10:40, open the PR with `gh pr create --base main --web`; Sachin approves; merge before 11:00. Post "T1: deploy with docs/DEPLOY.md".
- [ ] 11:00–11:30: stay on the chat for Samarth's Windows deploy; at 11:30, if it still fails, Sachin deploys `btm-b`.

**Done when.** D1 to D5 as expected; `DEPLOY.md` merged; Sachin and Samarth post `Deployed btm-a at <sha>` and `Deployed btm-b at <sha>` (or Sachin posts both).

**Do NOT.** Paste `ApiUrl`, account ids or `.env.local` contents into the PR or the doc. Deploy any stack other than `btm-yuvraj`.

**If stuck (after 2 failed attempts).** A CloudFormation rollback: read the first `CREATE_FAILED` reason in `aws cloudformation describe-stack-events --profile btm --stack-name btm-yuvraj --max-items 30`, fix it in a `fix(template): Y-T02 <what>` PR, and deploy again. If the stack is stuck in `ROLLBACK_COMPLETE`, it must be deleted before the next deploy: `sam delete --stack-name btm-yuvraj --profile btm --region ap-southeast-2`, run by you, on your own dev stack only. That is an exception to AGENTS R32; Y-T09 writes it into `docs/RECOVERY.md` section 3 so the rule covers it from then on.

**Prompt for your AI (paste as is)**
```text
Task Y-T03 (the card above). Read AGENTS.md, the "Global constraints" section of docs/PLAN-Y-capture.md
and docs/START-HERE.md section 12 (the 12 zero-rupee rules); no .github/instructions file covers docs/.
Then read docs/CONTRACTS.md section 0 and sections 2.4, 2.7, 5.2, 5.4 and 7.1 to 7.4. Open another section
of docs/CONTRACTS.md only if this card names it.
The doc builds on scripts/deploy.ts, scripts/guard.ts,
template.yaml and .env.local.example (read them; never read .env.local, R37).
Write only docs/DEPLOY.md, with exactly the ten sections of the card's Behaviour rule 1, Mac and PowerShell
commands where they differ. Use <stack>, <ApiUrl> and <sha> as placeholders; no real ids, URLs or emails.
Then post the card's CHECKPOINT 1 block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Run no aws, sam, deploy or git command that writes (R28, R31).
```

### Y-T04a and Y-T04b: wrapper and DynamoDB recorder (Thu 11:00–13:30 · two PRs of ~75 min · PR titles "Y-T04a wrapper core and recorder" and "Y-T04b capture line and replay branch")

**Why.** Every Lambda entry point goes through this code: `withTimeMachine` wraps AppFn (Y-T05a), `safeHandler` wraps BtmApiFn (B-T06b) and AnalyzeFn (A-T06). It decides when to capture, writes the only log lines, and never lets an error escape. B-T06b and A-T06 import it from 13:30 (CONTRACTS 10.3).

**Parts (split card; see "Split cards" under Tasks).**
- **Y-T04a** (11:00–12:15, branch `y/Y-T04a-time-machine-core`): slices 1 to 3, COMMIT 1 to 4. Context, header reduction, log writer, recorder (record mode), `safeHandler`, the wrapper's classification with the Thursday stub deps, `scrubber.ts` (interface only). It needs none of B-T01a, B-T01b, A-T01a and A-T01b. `recorder.ts` does not export `instrumentDynamo` yet. Its PR opens by 11:55.
- **Y-T04b** (12:15–13:30, branch `y/Y-T04b-time-machine-capture`; **Stack on `y/Y-T04a-time-machine-core`** if Y-T04a is still open, Before you start; its PR opens by 13:10, and only after Y-T04a merges): slices 4 and 5, its own COMMIT 1 to 4. The `BTM_CRASH` line, capture headers, `instrumentDynamo` and the replay branch. It needs B-T01a and B-T01b (slice 4) and A-T01a and A-T01b (slice 5) on `main`.

**Before you start.**
- Y-T04a: `git fetch origin`, then `git switch -c y/Y-T04a-time-machine-core origin/main`, then `npm ci`. It shares no file with Y-T03, so it does not wait for Y-T03's merge; answer T1 questions in the chat as they come.
- Y-T04b: if Y-T04a has merged, `git fetch origin`, then `git switch -c y/Y-T04b-time-machine-capture origin/main`, then `npm ci`. If Y-T04a is still open at 12:15: **Stack on `y/Y-T04a-time-machine-core`**: `git switch -c y/Y-T04b-time-machine-capture y/Y-T04a-time-machine-core`, then `npm ci`; when Y-T04a merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T04a merged`. Open the Y-T04b PR by 13:10, only after Y-T04a has merged and is merged into this branch.
- Slice 4 needs B-T01a (`fingerprint`, merged by Thu 11:00) and B-T01b (`describeShort`, merged by Thu 12:00); it waits for both. Slice 5 needs A-T01a (`FakeTable`) and A-T01b (`withFakeTable`, `attachReplay`, `runReplay`, `formatReplayLine`), merged by Thu 12:15. When one merges, you bring it in at the next checkpoint, after you commit and push: `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`; then reply in one message, for example `committed. B-T01b merged`.
- B-T01a or B-T01b late: do slices 1 to 3 first (Y-T04a). At 12:30, ask Samarth when the missing one merges. At 13:10 it is still missing: If stuck, last bullet.
- A-T01b late: Y-T04b waits, and so does Y-T05a, because Darwaza's `db.ts` calls `instrumentDynamo` when it loads. At 14:15 do Y-T06a first (it needs neither Darwaza nor A-T03b). Start Y-T05a from an up-to-date `origin/main` once Y-T04b merges (Y-T05a Before you start).

**Files (touch only these).**
- `packages/node/src/`: `context.ts`, `headers.ts`, `log.ts`, `recorder.ts`, `safe-handler.ts`, `with-time-machine.ts`, `scrubber.ts` (the `Scrubber` interface only), `index.ts`.
- `packages/node/test/`: `headers.test.ts`, `log.test.ts`, `recorder.test.ts`, `safe-handler.test.ts`, `with-time-machine.test.ts`, `instrument.test.ts`, `fixtures/fake-dynamo.ts`, `fixtures/events.ts`.

**Interfaces.**
- Consumes: CONTRACTS 3.1, 3.5, 3.10, 3.11, 3.12; 4.1 `AppError`, `appErrorResult`, `crashResult`, `readJsonBody`, `parseTraceparent`, `randomHex`, `signatureOfError`, `formatSignature`, `fingerprint`, `describeShort`; 4.3 `attachReplay`, `runReplay`, `formatReplayLine` (and `FakeTable`, `withFakeTable` in tests).
- Produces (CONTRACTS 4.2, exact names): `RawDbCall`, `InvocationContext`, `runInContext`, `currentContext`, `reduceEvent`, `writeLogLine`, `TimeMachineDeps`, `createWithTimeMachine`, `withTimeMachine`, `safeHandler`, `attachRecorder`, `instrumentDynamo`, and the type `Scrubber`.
- `index.ts` (Y-T04a): one export-all line (`export * from './<module>.ts';`, the form `packages/shared` uses) each for `context`, `headers`, `log`, `recorder`, `safe-handler`, `scrubber`, `with-time-machine`, in that order, so `instrumentDynamo`, which Y-T04b adds to `recorder.ts`, is exported with no change to `index.ts`. Y-T06a, Y-T06b, Y-T11b, Y-T12 and Y-T13 append theirs.
- **`scrubber.ts` early (CONTRACTS 1.2, 4.2).** `InvocationContext.scrubber` has the type `Scrubber | null`, and `Scrubber` lives in `scrubber.ts`. This task (Y-T04a) creates `scrubber.ts` holding only that interface, copied verbatim from 4.2. Y-T11a adds `createScrubber`.
- **`GIT_SHA` (CONTRACTS 4.2, 7.2 note 4).** `with-time-machine.ts` reads the `GIT_SHA` environment variable for `RawCapture.gitSha`, `'unknown'` when it is not set.
- Test helpers (**Internal choice (Yuvraj's; not in CONTRACTS)**: your own test-only names, not a missing contract item; use them as written and name them in the PR description; no other package may import them):

  ```ts
  // packages/node/test/fixtures/fake-dynamo.ts
  import type { DynamoDBClient } from '@aws-sdk/client-dynamodb';
  import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
  export interface FakeCall { op: string; input: Record<string, unknown> }
  export interface FakeDynamo { calls: FakeCall[]; answer: (call: FakeCall) => Record<string, unknown> }
  export function attachFakeDynamo(client: DynamoDBClient | DynamoDBDocumentClient): FakeDynamo;
  // packages/node/test/fixtures/events.ts
  import type { HttpApiEvent, RouteKey } from '@btm/shared';
  export const HERO_TRACEPARENT: string;   // '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'
  export function appEvent(routeKey: RouteKey, body: string | undefined, headers?: Record<string, string>): HttpApiEvent;
  ```

  - `attachFakeDynamo` adds one middleware `{ step: 'initialize', name: 'testFakeDynamo', priority: 'low' }`. Typing: because the middleware never calls `next`, its result has no `response` key and the SDK's `initialize` handler-output type rejects it (TS2769). Type it with local structural types (args with an `input` record, a result with an `output` record) and pass it to `middlewareStack.add` with one assertion to `never`; no `@smithy/types` import (not a dependency) and no `as any` (AGENTS R45). It runs after `btmReplay` (high) and `btmRecorder` (normal) and before lib-dynamodb marshals the input, so it sees plain JS. It never calls `next`. It appends one call record to `calls` (the command name without `Command` as `op`, and a structured clone of the command input as `input`), then resolves with the fields that `answer` returns for that call plus an empty `$metadata`. If `answer` throws, the call rejects with that error. The default `answer` returns an empty object. Each test empties `fake.calls` and sets `fake.answer` as it needs.
  - `appEvent` builds `version: '2.0'`, the route key, `rawPath` (the path part of the route key), `rawQueryString: ''`, headers `{ 'content-type': 'application/json', traceparent: HERO_TRACEPARENT, ...headers }`, `body`, `isBase64Encoded: false`, `requestContext: { routeKey, requestId: 'test-1', timeEpoch: 1797517800000, http: { method, path: rawPath } }`.

**Behaviour.**
1. **`context.ts`.** One module-level `AsyncLocalStorage<InvocationContext>` (the storage object, not mutable state). `runInContext(ctx, fn)` runs `fn` through the storage's `run` method, with `ctx` as the store; `currentContext()` returns the current store (the storage's `getStore` method).
2. **`headers.ts`.** CONTRACTS 4.2. Start from `structuredClone(event)`, so the input stays untouched (HD2). Header names are compared lowercase. `DEFAULT_ALLOWED_HEADERS` is a readonly tuple of literals (CONTRACTS 3.12): test membership through a `readonly string[]` view of it (`includes` on the tuple with a `string` argument is TS2345). `requestContext` is kept except that `http` becomes `{ method, path }`.
3. **`log.ts`.** CONTRACTS 4.2, inside `try`; a throw from `process.stdout.write` is ignored.
4. **`recorder.ts`, `attachRecorder`.** CONTRACTS 4.2, plus:
   - `next`'s result types `output` as the command's output type: read `Item` and `Items` through an assertion via `unknown` to a record type (a direct assertion to `Record<string, unknown>` is TS2352).
   - `input` is a structured clone of the command input, without `TableName`.
   - `GetItem` → `{ kind: 'found', item: output.Item }` when `output.Item` is an object, else `{ kind: 'not-found' }`. `Query`, `Scan` → `{ kind: 'items', items }` with the output's `Items`, or `[]` when it has none. Any other op that succeeds → `{ kind: 'written' }` (**Internal choice (Yuvraj's; not in CONTRACTS)**; Darwaza uses only `get` and `put`).
   - On a throw: record `{ kind: 'error', name }`, with `name` the error's `name` for an `Error`, else `'NonError'`; then rethrow the same object.
5. **`instrumentDynamo`** (Y-T04b) calls `attachReplay`, then `attachRecorder`, with the same client and tables.
6. **`safeHandler`** returns an async Lambda handler that behaves as CONTRACTS 4.2 says and ignores Lambda's `context` argument. The signature in its `BTM_ERROR` line is the `signature` field of `signatureOfError` of the caught value.
7. **`with-time-machine.ts`** follows CONTRACTS 4.2 steps 1 to 9, with these exact choices. In Y-T04a (slice 3), 4.2 step 6 (the capture) is not built yet: after step 5 classifies a result as a capture trigger, the wrapper returns the response step 5 gives, with no `x-btm-*` header and no `BTM_CRASH` line; Y-T04b adds rules 7.3 to 7.6:
   1. **Thursday deps** (4.2): `runProbes` returns `[]`; `fakeCapsule` throws an `Error` with the message `not wired`; `writeCapsule` returns `'write-failed'`; `randomKey` is `randomBytes(32)` from `node:crypto`; `nowEpochMs` is `Date.now`. The exported `withTimeMachine` is `createWithTimeMachine` with these deps.
   2. **Context:** `{ traceId, spanId, timeEpoch, tz, options, dbCalls: [], logs: [], scrubber: null }`, a new object per invocation.
   3. **`RawCapture` fields** (3.5):
      - `v: 1`, `raw: true`, `ref` and `traceId` hold the trace id, `spanId`, `app` is `options.app`, `status: 'saved'`;
      - `trigger`: `{ kind: 'capture-code', code }` with the error's code, `{ kind: 'exception' }` or `{ kind: 'status-5xx', status }`;
      - `createdAt` is the ISO string of `timeEpoch`; `expiresAt` is `timeEpoch` in whole seconds (rounded down) plus `CAPSULE_TTL_SECONDS`; `hiddenAfter: null`; `gitSha` is the `GIT_SHA` variable, or `'unknown'` when it is not set; `instant` holds `timeEpoch` and `tz`;
      - `request` holds the reduced event's method (from `requestContext.http`), route key, raw path, path parameters (an empty object when absent) and headers, plus `body`: the reduced event's body read with `readJsonBody` at `CAPSULE_MAX_BYTES`, or `null` when that throws;
      - `response` is the error's status and code for a capture code, `{ statusCode: 500, code: null }` for an exception, and the app's status with `code: null` for 5xx;
      - `signature` and `site` per 4.2 step 6.1 (`site: null` for 5xx); `labels` per 4.2 step 6.3;
      - `dbTape` holds one `{ i, op, table, input, outcome }` entry per call in `ctx.dbCalls`, with `i` its index; `probes` from `runProbes`; `sceneFacts: {}`; `expectation: null`; `logs` is `ctx.logs` (always `[]` until Y-T11b).
   4. **`fingerprints` of the `BTM_CRASH` line** (**Internal choice (Yuvraj's; not in CONTRACTS)**): only when `body` is a JSON object. For each top-level key whose value is a string and whose `options.valueKinds[key]` is `email`, `text` or `amount`. FieldKind: `email` → `'email'`, `text` → `'text'`, `amount` → `'number-like'`. Entry: the key is `request.body.` plus the field name; the value is `describeShort` of the field's `fingerprint` (with that FieldKind), between `‹` and `›`. Example: body `{"email":"Test.User@Example.com"}`, `valueKinds: { email: 'email' }` → `{ "request.body.email": "‹email: 21 chars · 3 capitals›" }`.
   5. **Line shape.** Keys in the 3.11 order. The Thursday line for that body is exactly `{"tag":"BTM_CRASH","ref":null,"signature":"NO_SUCH_ID @ unknown","fingerprints":{"request.body.email":"‹email: 21 chars · 3 capitals›"},"stored":false,"reason":"write-failed"}`.
   6. **Headers.** Capture headers are added to the response's own headers; on a name clash the capture header wins.
   7. **Replay branch** (Y-T04b). `eventWithoutBtm` is a shallow copy of the event without the `__btm` key. The line's keys are `tag`, `result`, `line`. In Y-T04a, before this branch exists, an event with `__btm` while `BTM_REPLAY_ALLOWED` is `'true'` gets `crashResult(null)` and no log line; Y-T04b replaces that with 4.2 step 8.
   8. Lambda's `context` argument is ignored.

**Tests.** CONTRACTS rows copied exactly (R15): HD1, HD2 in `headers.test.ts`; RC1 to RC3 in `recorder.test.ts`; TM1 to TM8 in `with-time-machine.test.ts`.
- `recorder.test.ts` setup: one `DynamoDBClient` with an empty config; `attachRecorder` on it with tables `{ AppTable: 'btm-a-app' }`; then `attachFakeDynamo` on it; and a `DynamoDBDocumentClient` made from it with `DynamoDBDocumentClient.from`. RC1, RC3 and the IN rows run inside `runInContext` (RC2 makes its call outside it, as its row says) with a new `InvocationContext` per test: `traceId` `'4bf92f3577b34da6a3ce929d0e0e4736'`, `spanId` `'00f067aa0ba902b7'`, `timeEpoch` `1797517800000`, `tz` `':UTC'`, `options` `{ app: 'darwaza', captureCodes: [], tables: { AppTable: 'btm-a-app' } }`, `dbCalls` `[]`, `logs` `[]`, `scrubber` `null`.
- `with-time-machine.test.ts` setup:
  - `OPTS` is `{ app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'btm-yuvraj-app' }, valueKinds: { email: 'email' } }`.
  - Events from `appEvent('POST /api/app/signin', <body>)`.
  - Deps: `runProbes` → `[]`; `fakeCapsule` records its `raw` argument and returns the parsed 8.1 sample (Y-T06b swaps in the real one). It reads the sample inside the fake, never at module top level: `fixtures/capsules/hero.sample.json`, path built from the test file's URL (`../../../fixtures/capsules/hero.sample.json`), read with `node:fs` (AGENTS R4) and given a type assertion to `Capsule` (CONTRACTS 2.4); `writeCapsule` records the capsule and returns the row's reason; `randomKey` → `new Uint8Array(32)`; `nowEpochMs` → `1797517800000`.
  - Log lines: mock `process.stdout.write` with `t.mock.method`; the mock keeps chunks that start with `{"tag":"BTM_` and passes every other chunk to a copy of the original `write` bound to `process.stdout` (lint `unbound-method`).
  - TM6's `__btm` is TM11's block (the TM11 row below).
  - TM7 (Y-T04b): the event from `appEvent('POST /api/app/signin', '{"email":"Test.User@Example.com"}')` without its `traceparent` header (copy the headers without that key); the app throws `new AppError('NO_SUCH_ID', 404)`; the writer returns `stored`.
  - A test that sets `BTM_REPLAY_ALLOWED` or `GIT_SHA` restores the old value (or deletes the key) in `finally`.
- Rows decided in this plan, not in CONTRACTS (`log.test.ts`, `safe-handler.test.ts`, `instrument.test.ts`, and more in `with-time-machine.test.ts`):

| Name | Input | Exact expected output |
|---|---|---|
| LG1 | `writeLogLine({ tag: 'BTM_ERROR', fn: 'AppFn', signature: 'HTTP_502 @ unknown' })` | stdout gets exactly `{"tag":"BTM_ERROR","fn":"AppFn","signature":"HTTP_502 @ unknown"}` followed by `\n` |
| LG2 | the same, with `process.stdout.write` mocked to throw for chunks that start with `{"tag":"BTM_` and to pass every other chunk to a copy of the original bound to `process.stdout` | returns `undefined`; nothing thrown |
| SA1 | `safeHandler('BtmApiFn', inner)`, `inner` throws `new AppError('BAD_ID', 400)` | 400, body `{"code":"BAD_ID","message":"That id is not valid"}`; no log line |
| SA2 | `inner` throws `new TypeError('secret-marker')` | 500, body `{"message":"Something went wrong"}`; one line with `tag` `'BTM_ERROR'`, `fn` `'BtmApiFn'`, `signature` starting with `'TypeError @ '`; the line does not contain `secret-marker` |
| SA3 | `inner` returns `jsonResult(200, { ok: true })` | `statusCode` 200, body `{"ok":true}`; no log line |
| TM9 | as TM1, but `fakeCapsule` throws `new Error('boom')` | 404, body as H3, header `x-btm-status: not-stored`, no `x-btm-ref`; one `BTM_CRASH` with `ref: null`, `stored: false`, `reason: 'write-failed'`, `fingerprints['request.body.email'] === '‹email: 24 chars · 3 capitals›'`; no line contains `boom`; `writeCapsule` was not called |
| TM12 | as TM1 with body `{"email":"Test.User@Example.com"}` and an extra header `user-agent: test`; writer returns `stored` | the recorded `raw` has `v` 1, `raw` true, `ref` and `traceId` `'4bf92f3577b34da6a3ce929d0e0e4736'`, `spanId` `'00f067aa0ba902b7'`, `app` `'darwaza'`, `status` `'saved'`, `trigger` `{ kind: 'capture-code', code: 'NO_SUCH_ID' }`, `createdAt` `'2026-12-17T14:30:00.000Z'`, `expiresAt` 1798122600, `hiddenAfter` null, `gitSha` `process.env.GIT_SHA ?? 'unknown'`, `instant` `{ timeEpoch: 1797517800000, tz: process.env.TZ ?? ':UTC' }`, `request` deep-equal to `{ method: 'POST', routeKey: 'POST /api/app/signin', rawPath: '/api/app/signin', pathParameters: {}, headers: { 'content-type': 'application/json', traceparent: HERO_TRACEPARENT }, body: { email: 'Test.User@Example.com' } }`, `response` `{ statusCode: 404, code: 'NO_SUCH_ID' }`, `signature` starting with `'NO_SUCH_ID @ '`, `labels` `{ route: 'this request', storedBy: {} }`, `dbTape` `[]`, `probes` `[]`, `sceneFacts` `{}`, `expectation` null, `logs` `[]` |
| IN1 | `instrumentDynamo(base, { AppTable: 'btm-a-app' })`, then `fake = attachFakeDynamo(base)`; inside `runInContext`, `doc.get({ TableName: 'btm-a-app', Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } })` | resolves; `ctx.dbCalls` deep-equals RC1's expected value; `fake.calls.length === 1` |
| IN2 | the same call inside `runInContext` and inside `withFakeTable(new FakeTable({ dbTape: [{ i: 0, op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#X', sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } }], probes: [] }), ...)` | resolves with no `Item`; `ctx.dbCalls` is `[]`; `fake.calls.length === 0` |
| TM11 | `BTM_REPLAY_ALLOWED='true'`; the app returns `{ statusCode: 502, body: '{}' }`; the event has `__btm` = `{ v: 1, ref: '4bf92f3577b34da6a3ce929d0e0e4736', signature: 'HTTP_502 @ unknown', gitSha: 'unknown', instant: { timeEpoch: 1797517800000, tz: ':UTC' }, dbTape: [], probes: [], expectation: null }` | `statusCode` 502; exactly one line, `{"tag":"BTM_REPLAY","result":"reproduced","line":"Reproduced: same signature (HTTP_502 @ unknown)"}`; no `BTM_CRASH`; `writeCapsule` not called |

Never assert the site of a thrown error (`@ unknown` or a path) in these files: A-T10 changes `siteFromStack` on Friday (Review focus).

**Steps.**
- [ ] **Part Y-T04a.** The AI writes the tests for slices 1 to 3 (HD1, HD2, LG1, LG2, RC1 to RC3, TM2, TM5, TM6, SA1 to SA3), both helpers, `src` stubs that keep the CONTRACTS parameter names and only throw `'not implemented'`, `scrubber.ts` and a complete `index.ts`. `npm run typecheck` and `npm run lint` exit 0; the new tests fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T04a: wrapper core tests and stubs
Changed:
- packages/node/test/headers.test.ts, log.test.ts, recorder.test.ts, safe-handler.test.ts, with-time-machine.test.ts: HD1, HD2, LG1, LG2, RC1–RC3, SA1–SA3, TM2, TM5, TM6
- packages/node/test/fixtures/fake-dynamo.ts, fixtures/events.ts: attachFakeDynamo, HERO_TRACEPARENT, appEvent
- packages/node/src/context.ts, headers.ts, log.ts, recorder.ts, safe-handler.ts, with-time-machine.ts: stubs with the CONTRACTS 4.2 signatures
- packages/node/src/scrubber.ts: the Scrubber interface, verbatim from 4.2
- packages/node/src/index.ts: seven re-export lines
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> the new rows fail with "not implemented"; WS1, WS2 pass
Please run:
  git add packages/node/src/context.ts packages/node/src/headers.ts packages/node/src/log.ts packages/node/src/recorder.ts packages/node/src/safe-handler.ts packages/node/src/with-time-machine.ts packages/node/src/scrubber.ts packages/node/src/index.ts packages/node/test/headers.test.ts packages/node/test/log.test.ts packages/node/test/recorder.test.ts packages/node/test/safe-handler.test.ts packages/node/test/with-time-machine.test.ts packages/node/test/fixtures/fake-dynamo.ts packages/node/test/fixtures/events.ts
  git status
  git commit -m "test(node): Y-T04a pin headers, log, recorder, wrapper and safeHandler"
  git push -u origin y/Y-T04a-time-machine-core
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Slice 1, rules 1 to 3 (HD1, HD2, LG1, LG2 pass). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T04a: context, header reduction and log writer
Changed:
- packages/node/src/context.ts: runInContext, currentContext on one AsyncLocalStorage
- packages/node/src/headers.ts: reduceEvent with the header allow-list
- packages/node/src/log.ts: writeLogLine, a throw from stdout ignored
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> HD1, HD2, LG1, LG2 pass
Please run:
  git add packages/node/src/context.ts packages/node/src/headers.ts packages/node/src/log.ts
  git status
  git commit -m "feat(node): Y-T04a context, header reduction and log writer"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Slice 2, rule 4 (RC1 to RC3). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T04a: DynamoDB recorder
Changed:
- packages/node/src/recorder.ts: attachRecorder records each call and its outcome into ctx.dbCalls
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> RC1–RC3 pass
Please run:
  git add packages/node/src/recorder.ts
  git status
  git commit -m "feat(node): Y-T04a DynamoDB recorder"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Slice 3, classification with the Thursday deps, and rule 6 (TM2, TM5, TM6, SA1 to SA3). `safeHandler` is part of CONTRACTS 10.4 slice 3. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T04a: wrapper classification and safeHandler
Changed:
- packages/node/src/with-time-machine.ts: createWithTimeMachine classification with the Thursday deps (rule 7.1, 7.2)
- packages/node/src/safe-handler.ts: safeHandler (rule 6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (TM2, TM5, TM6, SA1–SA3 pass); npm run check -> exit 0
Please run:
  git add packages/node/src/with-time-machine.ts packages/node/src/safe-handler.ts
  git status
  git commit -m "feat(node): Y-T04a wrapper classification and safeHandler"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`. By 11:55, open the Y-T04a PR with `gh pr create --base main --web`; Sachin or Samarth approves; merge by 12:15. Post: "Y-T04a merged: safeHandler, writeLogLine, runInContext on main."
- [ ] **Part Y-T04b.** You cut the new branch (Before you start); B-T01a and B-T01b are on `main` and merged into it. The AI writes tests TM1, TM3, TM4, TM7, TM8, TM9, TM12; typecheck and lint exit 0; the new tests fail (TM8 may already pass). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T04b: capture line and header tests
Changed:
- packages/node/test/with-time-machine.test.ts: TM1, TM3, TM4, TM7, TM8, TM9, TM12
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> the new rows fail except TM8, which may already pass (no capture line or stored item yet); every Y-T04a row passes
Please run:
  git add packages/node/test/with-time-machine.test.ts
  git status
  git commit -m "test(node): Y-T04b pin the capture line and headers"
  git push -u origin y/Y-T04b-time-machine-capture
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Slice 4, rules 7.3 to 7.6 (those seven pass). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T04b: capture line and capture headers
Changed:
- packages/node/src/with-time-machine.ts: RawCapture fields, BTM_CRASH fingerprints and line, capture headers (rules 7.3 to 7.6)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> TM1, TM3, TM4, TM7, TM8, TM9, TM12 pass
Please run:
  git add packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T04b capture line and capture headers"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Once A-T01a and A-T01b are on `main`, you bring them in at the next checkpoint, after you commit and push: `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`; then reply in one message `committed. A-T01a and A-T01b merged`. If both were on `main` when you cut this branch, or are already merged in, this step follows COMMIT 2 at once. Then the AI writes tests IN1, IN2, TM11 and an `instrumentDynamo` stub in `recorder.ts` (CONTRACTS parameter names; it only throws `'not implemented'`); typecheck and lint exit 0; the three new rows fail. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T04b: instrumentDynamo and replay branch tests
Changed:
- packages/node/src/recorder.ts: instrumentDynamo stub (CONTRACTS parameter names; only throws 'not implemented')
- packages/node/test/instrument.test.ts: IN1, IN2
- packages/node/test/with-time-machine.test.ts: TM11
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> IN1, IN2, TM11 fail; every other row passes
Please run:
  git add packages/node/src/recorder.ts packages/node/test/instrument.test.ts packages/node/test/with-time-machine.test.ts
  git status
  git commit -m "test(node): Y-T04b pin instrumentDynamo and the replay branch"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Slice 5, rules 5 and 7.7 (IN1, IN2, TM11). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T04b: instrumentDynamo and the replay branch
Changed:
- packages/node/src/recorder.ts: instrumentDynamo calls attachReplay, then attachRecorder
- packages/node/src/with-time-machine.ts: the replay branch and its BTM_REPLAY line (rule 7.7)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (IN1, IN2, TM11 pass); npm run check -> exit 0
Please run:
  git add packages/node/src/recorder.ts packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T04b instrumentDynamo and the replay branch"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`. By 13:10, open the Y-T04b PR with `gh pr create --base main --web` (only after Y-T04a has merged and is merged in); Sachin approves (he reads the replay branch); merge by 13:30. After the merge post: "Y-T04b merged: withTimeMachine and instrumentDynamo are on main."

**Done when.**
- Y-T04a: HD1, HD2, LG1, LG2, RC1 to RC3, TM2, TM5, TM6, SA1 to SA3 pass; `npm run check` exits 0; merged by 12:15.
- Y-T04b: TM1, TM3, TM4, TM7, TM8, TM9, TM11, TM12, IN1, IN2 and every Y-T04a row pass; `npm run check` exits 0; merged by 13:30.

**Do NOT.**
- Use `console`, rethrow, log `err.message` or `err.stack`, or keep the key from `randomKey()` in any variable that outlives the capture (4.2 Do NOT).
- Replace `Date` or any other global in record mode; read the clock anywhere except `deps.nowEpochMs` and `requestContext.timeEpoch`.
- Import `@btm/replay` before A-T01a and A-T01b are merged into your branch.
- Create `probes.ts`, `counters.ts` or `capsule-writer.ts` (Y-T06a, Y-T06b).
- Let a test reach the network: every client in a test has `attachFakeDynamo`.

**If stuck (after 2 failed attempts).**
- `currentContext()` is `undefined` inside the recorder: read the store when the middleware runs, not when it is attached, and check that the app call is inside `runInContext`.
- RC1 shows `op: 'Get'` (the lib-dynamodb name): stop. Tell Sachin, whose MW tests rely on the same name, and raise it as a `contract:` question. Never map names quietly.
- "Duplicate middleware name": each test file makes its own `DynamoDBClient`; never attach twice to one client.
- 13:10 and slice 4 or slice 5 is still blocked on B-T01b or A-T01b: push, open the Y-T04b PR as a draft, post which card is missing in the chat, and at 14:15 start Y-T06a from `origin/main` (Before you start). Y-T05a starts from `origin/main` once Y-T04b merges.

**Prompt for your AI (paste as is)**
```text
Task Y-T04a, or Y-T04b (I say which; the card above). Read AGENTS.md and the "Global constraints" section
of docs/PLAN-Y-capture.md; no .github/instructions file covers packages/node. Then read docs/CONTRACTS.md
section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.5, 3.1, 3.2 (with 3.2.2,
describeShort), 3.4 (ValueKind), 3.5, 3.6, 3.10, 3.11, 3.12, 4.1, 4.2, 4.3 (fake-table.ts, replay-middleware.ts,
run-replay.ts), 8.1 and the "Y-T04a and Y-T04b" part of 10.4. Open another section of docs/CONTRACTS.md
only if this card names it.
The code builds on packages/shared/src (Y-T01b) and, in Y-T04b, on Y-T04a's
packages/node/src files and test/fixtures helpers.
Do only the part I name: its Steps and its COMMIT 1 to 4.
Touch only the files in the card's list. Copy the CONTRACTS test rows and the card's own rows exactly.
Work slice by slice in the card's Steps order: tests first (with stubs that keep the CONTRACTS parameter
names and only throw 'not implemented'), then the slice's code. Slice 4 waits until I tell you B-T01a and B-T01b are merged into the branch,
slice 5 until I tell you A-T01a and A-T01b are; when I start Y-T04b I say which of them are already in. A reply like "committed. B-T01b merged" means I merged
main into the branch: go on.
Run npm run typecheck, npm run lint and npm test -w @btm/node before each checkpoint and put each result
on the Checked line.
No console, no rethrow, no err.message or err.stack anywhere, no global patches. Tests never use the
network: every DynamoDB client gets attachFakeDynamo. Never assert the site of a thrown error.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T05a and Y-T05b: Darwaza sign-in and sign-up (Thu 14:15–16:00 · two PRs, ~60 and ~45 min · PR titles "Y-T05a Darwaza helpers and sign-in" and "Y-T05b Darwaza sign-up")

**Why.** This is the hero bug: sign-up stores the email lowercased, sign-in looks it up exactly as typed, so `Test.User@Example.com` gets "No account". Sachin's engine (A-T06), the CLI (B-T13, B-T14) and the replay all import this `app` and `btmOptions`. Due 16:00.

**Parts (split card; see "Split cards" under Tasks).**
- **Y-T05a** (14:15–15:15, branch `y/Y-T05a-darwaza-signin`): rules 1 to 8, COMMIT 1 to 3. Every file except `auth/signup.ts` and `test/signup.test.ts`. The router maps only `POST /api/app/signin`; sign-up answers 404 `NOT_FOUND` until Y-T05b. Consumers of `app`, `btmOptions` and line 14 can start from 15:15. Its PR opens by 14:55.
- **Y-T05b** (15:15–16:00, branch `y/Y-T05b-darwaza-signup`; **Stack on `y/Y-T05a-darwaza-signin`** if Y-T05a is still open, step "Part Y-T05b"; its PR opens by 15:40, and only after Y-T05a merges): rule 9, `auth/signup.ts`, `test/signup.test.ts` and the router's sign-up line; then the deployed check.

**Before you start.** Y-T04b merged (due 13:30): Darwaza's `db.ts` calls `instrumentDynamo` when it loads. If it is not merged at 14:15, post that in the chat, do Y-T06a first (it needs neither Darwaza nor A-T03b), and start Y-T05a once Y-T04b merges. Y-T05a starts from an up-to-date `origin/main`: `git fetch origin`, then `git switch -c y/Y-T05a-darwaza-signin origin/main`, then `npm ci`. Nothing else is needed: the tests use a fake DynamoDB. Open the Y-T05a PR by 14:55.

**Files (touch only these).**
- `apps/darwaza-api/src/`: `handler.ts` (replaces the Y-T02 placeholder), `router.ts`, `http.ts`, `db.ts`, `btm-options.ts`, `ids.ts`, `auth/signup.ts`, `auth/signin.ts`.
- `apps/darwaza-api/test/`: `ids.test.ts`, `http.test.ts`, `options.test.ts`, `signup.test.ts`, `signin.test.ts`, `router.test.ts`, `fixtures/fake-dynamo.ts`, `fixtures/events.ts`.
- (The `test` and `typecheck` scripts are already there from Y-T01a.)

**Interfaces.**
- Consumes: CONTRACTS 4.9 (AppFn), 5.0, 5.3.1, 5.3.2, 5.4, 6.2 (AT1, AT2), 6.4 (AP1 to AP3); `withTimeMachine`, `instrumentDynamo` (Y-T04b); `AppError`, `jsonResult`, `readJsonBody`, `randomHex`, `EMAIL_RE`, `USER_ID_RE`, `HEADER_USER`, `ACCOUNT_TTL_SECONDS` from `@btm/shared`.
- Produces (4.9, exact): `handler.ts` exports exactly `app`, `btmOptions`, `handler`; `http.ts` exports `json`, `readJsonBody`, `requireUser`; `ids.ts` exports `newUserId`, `newPassId`, `newPayId`, `flatOf`; `db.ts` exports `doc`, `tableName`; route functions `signUp` (`auth/signup.ts`) and `signIn` (`auth/signin.ts`). Consumers: Y-T06b, Y-T07, A-T06, B-T13, B-T14 (16:00).
- Test helpers (**Internal choice (Yuvraj's; not in CONTRACTS)**: your own test-only names, not a missing contract item; use them as written): copy `packages/node/test/fixtures/fake-dynamo.ts` and `packages/node/test/fixtures/events.ts` (on `main` since Y-T04a) into `apps/darwaza-api/test/fixtures/`, unchanged except that `appEvent` adds no `traceparent` header. A package may not import another package's test files. Tests import from `../src/<file>.ts`.

**Behaviour.**
1. **`btm-options.ts`** exports `btmOptions`, exactly the CONTRACTS 4.9 table: `app: 'darwaza'`; `captureCodes: ['NO_SUCH_ID']`; `allowHeaders: ['x-darwaza-user']`; `tables: { AppTable: process.env.APP_TABLE ?? 'AppTable' }`; `probes: [{ table: 'AppTable', keyAttribute: 'pk', attributes: ['pk', 'sk', 'userId'] }]`; the 13 `valueKinds`; `valueLists: []`; `labels.routes` for all six Darwaza route keys (`sign-up`, `sign-in`, `home`, `guest pass`, `pay dues`, `pre-approve guest`); `labels.storedBy: { 'ACCT#': 'sign-up', 'USER#': 'sign-up', 'PASS#': 'pre-approve guest' }`; `keepRecent: []`; `expectations: {}`.
2. **`db.ts`**: one module-level `DynamoDBClient` with an empty config, passed to `instrumentDynamo` with `btmOptions.tables` once when the module loads; `doc` is the `DynamoDBDocumentClient` made from it; `tableName('AppTable')` returns `btmOptions.tables.AppTable`, or `'AppTable'` when that is not set.
3. **`http.ts`**: `json` is the shared `jsonResult`; `readJsonBody` calls the shared `readJsonBody` with a limit of 2048 bytes (import the shared one under another local name); `requireUser` returns the `x-darwaza-user` header (`HEADER_USER`) when it matches `USER_ID_RE`, else throws `NO_SESSION` (401).
4. **`ids.ts`**: `newUserId` returns `u_` followed by `randomHex(8)`; `newPassId` returns `p_` followed by `randomHex(8)`; `newPayId` returns `pay_` followed by `randomHex(8)`. `flatOf(userId)` reads the four hex digits right after `u_` as one hex number, takes it modulo 900, adds 100, and returns `D-` followed by that number (DZ12: `u_7c1e…` gives `D-374`).
5. **`router.ts`** exports `app: AppHandler`. One object maps each route key to its function: `POST /api/app/signin` to `signIn` (Y-T05a) and `POST /api/app/signup` to `signUp` (Y-T05b). Any other route key throws `NOT_FOUND` (404). Sachin adds one line each on Saturday (CONTRACTS 1.4), you add `getMe` and `getGuestPass`.
6. **`handler.ts`** re-exports `app` from `router.ts` and `btmOptions` from `btm-options.ts`, and exports `handler`, which is `withTimeMachine` applied to `app` and `btmOptions`.
7. **Email check, both routes** (**Internal choice (Yuvraj's; not in CONTRACTS)** for non-object bodies): the body must be a JSON object, and its `email` a string that matches `EMAIL_RE` after NFC normalisation and trimming; anything else throws `BAD_EMAIL` (400).
8. **`signIn`**, CONTRACTS 4.9 "The hero bug", exactly:
   1. Read the body with this package's `readJsonBody`; then rule 7.
   2. One `doc.get` on `tableName('AppTable')` with key `pk` (`ACCT#` followed by the email) and `sk` `'ACCOUNT'`, with the email **exactly as typed**: no trim, no case change, no NFC.
   3. No `Item`: throw `NO_SUCH_ID` (404). That throw is on **line 14** of `signin.ts`. Arrange imports and blank lines above it so it lands there; DZ9 checks it.
   4. `Item` found: status 200 through `json`, with a body holding `userId`, `name` and `flat` copied from the item, leaving out any of the three the item lacks. Never call a method on `name` or `flat` (a probe-seeded replay row has only `pk`, `sk`, `userId`; DZ14).
9. **`signUp`**, CONTRACTS 4.9 steps 1, 3 to 6:
   1. Rule 7; then `name` must be a string of 1 to 60 code points after trimming, else `BAD_NAME` (400).
   2. The canonical email is `email.trim().toLowerCase()` (no NFC: the bug catalogue quotes this line).
   3. From the request's `timeEpoch`: `createdAt` is its ISO string; `expiresAt` is `timeEpoch` in whole seconds (rounded down) plus `ACCOUNT_TTL_SECONDS`. `userId` comes from `newUserId`, `flat` from `flatOf(userId)`; the stored `name` is the trimmed name (**Internal choice (Yuvraj's; not in CONTRACTS)**).
   4. `doc.put` the AT1 item (`pk` `ACCT#` followed by the canonical email, `sk` `'ACCOUNT'`, `userId`, `name`, `flat`, `createdAt`, `expiresAt`) with `ConditionExpression: 'attribute_not_exists(pk)'`. An error whose `name` is `ConditionalCheckFailedException` becomes `ALREADY_REGISTERED` (409): a name check, so both the real SDK error and A-T01b's replay error match. Any other error goes on to the wrapper unchanged.
   5. `doc.put` the AT2 item (`pk` `USER#` followed by `userId`, `sk` `'PROFILE'`, `userId`, `name`, `flat`, `vehicles: []`, `createdAt`, `expiresAt`), no condition.
   6. Status 201 through `json`, body `userId`, `name`, `flat`.
10. Darwaza code writes nothing to stdout (R16) and reads `process.env` only in `btm-options.ts` and `db.ts` (7.2 note 4).

**Tests.** Each test file calls `attachFakeDynamo(doc)` once at the top (node:test runs each file in its own process). Tests call the raw `app` or the route function, never `handler` (from Y-T06b on, `handler` would write to the real BtmTable). Events: `appEvent(<route key>, <body>)` with `timeEpoch` 1797517800000. Rows decided in this plan, not in CONTRACTS:

| Name | Input | Exact expected output |
|---|---|---|
| DZ1 | `app` signup, body `{"email":"kiran.rao@example.com","name":"Kiran Rao"}`, fake answers `{}` | status 201; body `userId` matches `USER_ID_RE`, `name` `'Kiran Rao'`, `flat` `flatOf(userId)`; `fake.calls` has 2 entries. Call 0: `op` `'PutItem'`, `input` deep-equal `{ TableName: 'AppTable', Item: { pk: 'ACCT#kiran.rao@example.com', sk: 'ACCOUNT', userId, name: 'Kiran Rao', flat, createdAt: '2026-12-17T14:30:00.000Z', expiresAt: 1797604200 }, ConditionExpression: 'attribute_not_exists(pk)' }`. Call 1: `op` `'PutItem'`, `input` deep-equal `{ TableName: 'AppTable', Item: { pk: 'USER#' + userId, sk: 'PROFILE', userId, name: 'Kiran Rao', flat, vehicles: [], createdAt: '2026-12-17T14:30:00.000Z', expiresAt: 1797604200 } }` |
| DZ2 | signup, email `'Kiran.Rao@Example.com '` (capitals, trailing space) | call 0 `Item.pk === 'ACCT#kiran.rao@example.com'` |
| DZ3 | signup; fake throws an error named `ConditionalCheckFailedException` on call 0 | rejects with `AppError` `code` `'ALREADY_REGISTERED'`, `status` 409; `fake.calls.length === 1` |
| DZ4 | signup, email `'not-an-email'` | rejects `BAD_EMAIL`, 400; no fake calls |
| DZ5 | signup with name `'   '`; then `'a'.repeat(61)`; then `'a'.repeat(60)` | `BAD_NAME` 400; `BAD_NAME` 400; status 201 |
| DZ6 | signup, raw body `'{bad'` | rejects `BAD_JSON`, 400 |
| DZ7 | `app` signin, body `{"email":"test.user@example.com"}`; fake answers `{ Item: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036', name: 'Test User', flat: 'D-374', createdAt: '2026-12-17T14:30:00.000Z', expiresAt: 1797604200 } }` | status 200, body exactly `{"userId":"u_7c1e4a9b2d5f8036","name":"Test User","flat":"D-374"}`; call 0 `op` `'GetItem'`, `input` deep-equal `{ TableName: 'AppTable', Key: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT' } }` |
| DZ8 | signin, body `{"email":"Test.User@Example.com"}`; fake answers `{}` | rejects `AppError` `NO_SUCH_ID`, 404; call 0 `input.Key.pk === 'ACCT#Test.User@Example.com'` (as typed) |
| DZ9 | the error caught in DZ8 | `err.stack` matches `/signin\.ts:14:\d+/` |
| DZ10 | signin, body `{"email":42}` | rejects `BAD_EMAIL`, 400; no fake calls |
| DZ11 | `app` with route key `'GET /api/app/nothing'` | rejects `AppError` `NOT_FOUND`, 404 |
| DZ12 | `flatOf('u_7c1e4a9b2d5f8036')`, `flatOf('u_00000000000000a4')`, `flatOf('u_2b8d4f6a1c3e5079')` | `'D-374'`, `'D-100'`, `'D-449'` |
| DZ13 | `newUserId()`, `newPassId()`, `newPayId()`, 20 times each | each matches `USER_ID_RE`, `PASS_ID_RE`, `PAY_ID_RE` |
| DZ14 | signin `test.user@example.com`; fake answers `{ Item: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' } }` | status 200, body exactly `{"userId":"u_7c1e4a9b2d5f8036"}` |
| RU1 | `requireUser` with header `x-darwaza-user: u_7c1e4a9b2d5f8036` | `'u_7c1e4a9b2d5f8036'` |
| RU2 | no `x-darwaza-user` header | throws `NO_SESSION`, 401 |
| RU3 | header `U_7C1E4A9B2D5F8036` | throws `NO_SESSION`, 401 |
| HT1 | signin with a body of 2,049 ASCII bytes | rejects `TOO_LARGE`, 413 |
| BO1 | `btmOptions` | deep-equals rule 1, with `tables` `{ AppTable: process.env.APP_TABLE ?? 'AppTable' }` |

**Steps.** Slices here are small (rules 1 to 4 are about 40 lines together); four rules per checkpoint is this card's choice, not a conflict with AGENTS R25.
- [ ] **Part Y-T05a.** The AI writes the tests (every file except `signup.test.ts`), both helpers, and stubs (CONTRACTS names and parameters; they only throw `'not implemented'`) for every new `src` function except `signUp`. Constants cannot throw: `btmOptions` (rule 1) and `doc` (rule 2; every test file attaches the fake to it when it loads) are written in full at COMMIT 1, and only `tableName` stays a stub; BO1 may then already pass. `npm run typecheck` and `npm run lint` exit 0; the new tests fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T05a: sign-in, ids, http and options tests with stubs
Changed:
- apps/darwaza-api/test/ids.test.ts, http.test.ts, options.test.ts, signin.test.ts, router.test.ts: DZ7–DZ14, RU1–RU3, HT1, BO1
- apps/darwaza-api/test/fixtures/fake-dynamo.ts, fixtures/events.ts: the two test helpers
- apps/darwaza-api/src/router.ts, http.ts, ids.ts, auth/signin.ts: stubs with the CONTRACTS 4.9 exports
- apps/darwaza-api/src/btm-options.ts, db.ts: btmOptions and doc in full (rules 1 and 2); tableName a stub
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> the new rows fail with "not implemented" (BO1 may already pass); WS1, WS2 pass
Please run:
  git add apps/darwaza-api/src/router.ts apps/darwaza-api/src/http.ts apps/darwaza-api/src/db.ts apps/darwaza-api/src/btm-options.ts apps/darwaza-api/src/ids.ts apps/darwaza-api/src/auth/signin.ts apps/darwaza-api/test/ids.test.ts apps/darwaza-api/test/http.test.ts apps/darwaza-api/test/options.test.ts apps/darwaza-api/test/signin.test.ts apps/darwaza-api/test/router.test.ts apps/darwaza-api/test/fixtures/fake-dynamo.ts apps/darwaza-api/test/fixtures/events.ts
  git status
  git commit -m "test(darwaza-api): Y-T05a pin sign-in, ids, http and options tables"
  git push -u origin y/Y-T05a-darwaza-signin
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 to 4 (DZ12, DZ13, RU1 to RU3, BO1); rules 1 and 2 are in place since COMMIT 1, except `tableName`. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T05a: tableName, http helpers and ids
Changed:
- apps/darwaza-api/src/db.ts: tableName (the instrumented client and doc are in place since COMMIT 1)
- apps/darwaza-api/src/http.ts: json, readJsonBody (2048 bytes), requireUser
- apps/darwaza-api/src/ids.ts: newUserId, newPassId, newPayId, flatOf
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> DZ12, DZ13, RU1–RU3, BO1 pass
Please run:
  git add apps/darwaza-api/src/db.ts apps/darwaza-api/src/http.ts apps/darwaza-api/src/ids.ts
  git status
  git commit -m "feat(darwaza-api): Y-T05a tableName, http helpers and ids"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 5 to 8 (DZ7 to DZ11, DZ14, HT1). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T05a: router and sign-in with the hero bug on line 14
Changed:
- apps/darwaza-api/src/router.ts: app maps POST /api/app/signin to signIn; any other route key throws NOT_FOUND
- apps/darwaza-api/src/handler.ts: re-exports app and btmOptions; handler is withTimeMachine of them (replaces the Y-T02 placeholder)
- apps/darwaza-api/src/auth/signin.ts: signIn; the NO_SUCH_ID throw is on line 14
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ℹ fail 0 (DZ7–DZ11, DZ14, HT1 pass; DZ9 finds signin.ts:14); npm run check -> exit 0
Please run:
  git add apps/darwaza-api/src/router.ts apps/darwaza-api/src/handler.ts apps/darwaza-api/src/auth/signin.ts
  git status
  git commit -m "feat(darwaza-api): Y-T05a router and sign-in with the hero bug on line 14"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`; by 14:55, open the Y-T05a PR with `gh pr create --base main --web`; merge by 15:15 (CONTRACTS 10.3). Post: "Y-T05a merged: Darwaza app, btmOptions and the line-14 sign-in are on main."
- [ ] **Part Y-T05b.** If Y-T05a has merged, you run `git fetch origin`, then `git switch -c y/Y-T05b-darwaza-signup origin/main`, then `npm ci`. If Y-T05a is still open at 15:15: **Stack on `y/Y-T05a-darwaza-signin`**: `git switch -c y/Y-T05b-darwaza-signup y/Y-T05a-darwaza-signin`, then `npm ci`; when Y-T05a merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T05a merged`. The AI writes `signup.test.ts` (DZ1 to DZ6), a `signUp` stub and the router's sign-up line; typecheck and lint exit 0; DZ1 to DZ6 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T05b: sign-up tests
Changed:
- apps/darwaza-api/test/signup.test.ts: DZ1–DZ6
- apps/darwaza-api/src/auth/signup.ts: signUp stub
- apps/darwaza-api/src/router.ts: one line mapping POST /api/app/signup to signUp
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> DZ1–DZ6 fail with "not implemented"; every Y-T05a row passes
Please run:
  git add apps/darwaza-api/src/auth/signup.ts apps/darwaza-api/src/router.ts apps/darwaza-api/test/signup.test.ts
  git status
  git commit -m "test(darwaza-api): Y-T05b pin sign-up"
  git push -u origin y/Y-T05b-darwaza-signup
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 9 (DZ1 to DZ6). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T05b: sign-up stores the lowercased email
Changed:
- apps/darwaza-api/src/auth/signup.ts: signUp, rule 9 steps 1 to 6
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ℹ fail 0 (DZ1–DZ6 pass); npm run check -> exit 0
Please run:
  git add apps/darwaza-api/src/auth/signup.ts
  git status
  git commit -m "feat(darwaza-api): Y-T05b sign-up stores the lowercased email"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`; by 15:40, open the Y-T05b PR with `gh pr create --base main --web` (only after Y-T05a has merged and is merged in); merge by 16:00.
- [ ] Deployed check, from a clean `main` (you run it): `npm run deploy`; then with your `ApiUrl`:
  - `curl -s -i -X POST "<ApiUrl>/api/app/signup" -H "content-type: application/json" --data '{"email":"test.user@example.com","name":"Test User"}'` → 201 (409 `ALREADY_REGISTERED` on a repeat within a day is fine);
  - the same `signin` with `{"email":"test.user@example.com"}` → 200;
  - `signin` with `{"email":"Test.User@Example.com"}` → 404 `{"code":"NO_SUCH_ID","message":"No account with this email"}` and the header `x-btm-status: not-stored`;
  - `aws logs tail /aws/lambda/btm-yuvraj-AppFn --profile btm --since 10m` shows the Thursday line `{"tag":"BTM_CRASH","ref":null,"signature":"NO_SUCH_ID @ unknown","fingerprints":{"request.body.email":"‹email: 21 chars · 3 capitals›"},"stored":false,"reason":"write-failed"}` and no `Test.User`.
  - `grep -c '__require("node:' .aws-sam/build/AppFn/handler.mjs` prints `0` (esbuild took the AWS SDK's ES module build, CONTRACTS 2.6; `npm run deploy` left the build there).
  - If that grep prints more than `0`, or the sign-up answers 500 or 502: esbuild bundled the SDK's CommonJS build, which fails in an ESM bundle with `Dynamic require of "node:https" is not supported`. The AppFn log may not show that text (BTM log lines carry only a signature). Check that each function's `BuildProperties` in `template.yaml` has `MainFields: module,main` as one string. If it does, add `Banner` to each function's `BuildProperties`: a YAML list with one item that starts with `js=` and holds one line that imports `createRequire` from `node:module` under the alias `topLevelCreateRequire` and defines a module-level `require` with it from `import.meta.url` (the plain name `createRequire` can clash with an import in the bundle). With the `Banner` the grep count stays above `0`; the sign-up answering 201 or 409 is then the check. Ship it as its own PR: `git fetch origin`, then `git switch -c y/Y-T02-fix-esm-require origin/main`, then `npm ci`; commit `fix(template): Y-T02 esbuild require banner`; PR title "Y-T02 fix esbuild require banner". After it merges, deploy from `main` and run this check again.
- [ ] Post: "Y-T05b merged and deployed on btm-yuvraj: the hero sign-in returns 404 with x-btm-status: not-stored."

**Done when.**
- Y-T05a: DZ7 to DZ14, RU1 to RU3, HT1, BO1 pass; `npm run check` exits 0; merged by 15:15.
- Y-T05b: DZ1 to DZ6 and every Y-T05a row pass; the deployed check gives the outputs above; merged by 16:00.

**Do NOT.**
- Normalise the email in `signIn` (no `trim`, `toLowerCase` or `normalize` on the key). The fix lives only on `demo/fixed` (A-T14b).
- Move the `throw` off line 14, or add code that changes line numbers above it later without updating the 8.x samples through a `contract:` PR.
- Use `console` or `process.stdout` in Darwaza code; read `Date.now()` (use `requestContext.timeEpoch`).
- Call `handler` in a test, or create `me.ts`, `guests/pass.ts`, `dues/pay.ts`, `guests/preapprove.ts`.

**If stuck (after 2 failed attempts).**
- DZ9 fails: print `err.stack` once in a scratch run and count the lines of `signin.ts`; fix the blank lines, not the test.
- The fake never sees a call: the fake must be attached to `doc` (the shared stack), and `db.ts` must pass the **base** client to `instrumentDynamo`.
- The SDK asks for a region or credentials in a test: the call got past the fake. Check that the fake sits at step `initialize` and never calls `next`. Never set an `AWS_*` variable in code to quiet it (R36).
- 15:45 and sign-up is not green: keep going until 16:30 at the latest and start Y-T06a late (its tests do not need Darwaza). Never skip or delete a sign-up test to merge sooner (R45).

**Prompt for your AI (paste as is)**
```text
Task Y-T05a, or Y-T05b (I say which; the card above). Do only the part I name. Read AGENTS.md and the
"Global constraints" section of docs/PLAN-Y-capture.md; no .github/instructions file covers apps/darwaza-api.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.5,
3.1, 3.10, 3.12, 4.1 (errors.ts, http.ts, ids.ts), 4.2 (with-time-machine.ts, recorder.ts), 4.9 (AppFn),
5.0, 5.3.1, 5.3.2, 5.4, 6.2, 6.4 and 7.2 note 4. Open another section of docs/CONTRACTS.md only if this
card names it. The code builds on packages/node/src (withTimeMachine, instrumentDynamo), on
packages/node/test/fixtures/fake-dynamo.ts and events.ts (copy them as the card says) and on the Y-T02
placeholder apps/darwaza-api/src/handler.ts. Tests import from ../src/<file>.ts.
Touch only the files in the card's list. Copy the card's test rows exactly; tests call app or the route
functions with attachFakeDynamo(doc), never handler, never the network.
signIn builds the key from the email exactly as typed (that is the bug), and its throw must be on line 14.
signUp lowercases with email.trim().toLowerCase() only. No console, no Date.now in Darwaza code.
Run npm run typecheck, npm run lint and npm test -w @btm/darwaza-api before each checkpoint and put each
result on the Checked line. If I reply "committed. Y-T05a merged", I merged main into the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Print the deploy and curl commands for me; never run them (R31). After 2 failed attempts, stop (R43, R44).
```

### Y-T06a and Y-T06b: counter, capsule writer, probes and real deps (Thu 16:00–18:00 · two PRs, ~60 min each · PR titles "Y-T06a daily counter and capsule writer" and "Y-T06b probes and real deps")

**Why.** This turns "not-stored" into a stored BT1 item that holds stand-ins only. It is T2 gate (1). B-T06b and A-T09a reuse `takeDailySlot` for episodes and analyses.

**Parts (split card; see "Split cards" under Tasks).**
- **Y-T06a** (16:00–17:00, branch `y/Y-T06a-counter-writer`): rules 2 and 3, COMMIT 1 to 3. Needs neither Darwaza nor A-T03b. Its PR opens by 16:40.
- **Y-T06b** (17:00–18:00, branch `y/Y-T06b-probes-real-deps`; **Stack on `y/Y-T06a-counter-writer`** if Y-T06a is still open, step "Part Y-T06b"; its PR opens by 17:40, and only after Y-T06a merges): rules 1 and 4, its own COMMIT 1 to 4. Rule 4 needs A-T03b.

**Before you start.** Y-T05a merged (Y-T06b's TM10 uses Darwaza's request shape; Y-T06a needs nothing). A-T03b (`fakeCapsule`) merged at 13:30. `git fetch origin`, then `git switch -c y/Y-T06a-counter-writer origin/main`, then `npm ci`. Open the Y-T06a PR by 16:40. Fallback: if A-T03b is still missing at 18:00, merge Y-T06b with its COMMIT 1 and 2 only (captures stay `write-failed`), tell the team that T2 gate (1) is at risk, and do its COMMIT 3 and 4 in `y/Y-T06b-real-fake` the moment A-T03b lands: `git fetch origin`, then `git switch -c y/Y-T06b-real-fake origin/main`, then `npm ci`; PR title "Y-T06b fix real fakeCapsule". If gate (1) still fails at T2, you keep fixing capture until 01:00; after that Sachin takes over the wrapper on Friday morning with `docs/HANDOFF-FRI.md` (plan §8 "If T2 fails").

**Files (touch only these).**
- Y-T06a: `packages/node/src/counters.ts`, `packages/node/src/capsule-writer.ts`, `packages/node/src/index.ts` (two lines appended: `counters`, `capsule-writer`); `packages/node/test/counters.test.ts`, `packages/node/test/capsule-writer.test.ts`.
- Y-T06b: `packages/node/src/probes.ts`, `packages/node/src/with-time-machine.ts` (real deps only), `packages/node/src/index.ts` (one line appended: `probes`); `packages/node/test/probes.test.ts`, `packages/node/test/with-time-machine.test.ts` (TM10, and the `fakeCapsule` dep switch).

**Interfaces.**
- Consumes: CONTRACTS 4.2 (`probes.ts`, `counters.ts`, `capsule-writer.ts`), 6.2 BT1 and BT5, 6.4 AP4, AP9, AP10; `fakeCapsule` (4.4, A-T03b); `KEY_PREFIX_RE`, `PROBES_MAX`, `CAPSULE_MAX_BYTES`, `DAILY_CAPS`, `COUNTER_TTL_SECONDS` (3.12).
- Produces (4.2, exact): Y-T06a by 17:00: `CounterKind`, `dayKey`, `takeDailySlot`, `btmDocumentClient`, `capItemOf`, `writeCapsule`. Consumers: B-T06b (`takeDailySlot('episodes', now)`), A-T09a (`takeDailySlot('analyses', now)`), Y-T13 (`capItemOf`, `btmDocumentClient`). Y-T06b by 18:00: `runProbes` and the real deps. Consumer: Y-T07.

**Behaviour.**
1. **`probes.ts`**, CONTRACTS 4.2 rules 1 to 6, plus (**Internal choice (Yuvraj's; not in CONTRACTS)**: your own choices, not a missing contract item; use them as written and name them in the PR description):
   - The probe input has `TableName` (the physical name that `options.tables` gives for `rule.table`), `Key` (the original call's key, with `rule.keyAttribute` set to the prefix followed by the candidate), `ProjectionExpression`, `ExpressionAttributeNames` and `ConsistentRead: false` (PR1). A call whose physical table name is `undefined` is skipped.
   - `ProjectionExpression` lists `#a0`, `#a1`, … joined with `', '`; `ExpressionAttributeNames` maps them to `rule.attributes` in order. For the Darwaza rule: `'#a0, #a1, #a2'` and `{ '#a0': 'pk', '#a1': 'sk', '#a2': 'userId' }`.
   - `found` is true when `output.Item` is an object. `item` keeps only the keys in `rule.attributes`, even if the table returned more; `null` when not found.
   - Probes run one at a time, in call order and candidate order (no `Promise.all`), so the `PROBES_MAX` cut is exact.
2. **`counters.ts`.**
   - `dayKey(now)` is the first 10 characters (`YYYY-MM-DD`) of the UTC ISO string of `now`.
   - `takeDailySlot(kind, now, doc, tableName)` sends exactly AP9: `Key` with `pk` `COUNTER#` followed by `dayKey(now)` and `sk` the kind; `:exp` is the start of the UTC day of `now`, in seconds, plus `COUNTER_TTL_SECONDS`; `:cap` is the kind's entry in `DAILY_CAPS`.
   - An error whose `name` is `ConditionalCheckFailedException` gives `false`. Any other error goes on to the caller unchanged. `tableName` defaults to the `BTM_TABLE` variable; when that is not set it throws a plain `Error` with the message `BTM_TABLE is not set` (**Internal choice (Yuvraj's; not in CONTRACTS)**; fixed text, no data).
3. **`capsule-writer.ts`.**
   - `btmDocumentClient()` makes one `DynamoDBDocumentClient` over a `DynamoDBClient` with an empty config, with the marshall option `removeUndefinedValues: true`, on the first call, and returns that same object afterwards. It is never instrumented.
   - `capItemOf(c)` returns the BT1 item: `pk` `TRACE#` followed by the capsule's `traceId`, `sk` `CAP#` followed by its `spanId`, `type` `'CAP'`, then `status`, `createdAt` and `expiresAt` copied from `c`, then `bytes` and `json`; plus `hiddenAfter` only when `c.hiddenAfter` is not `null`. `json` is `JSON.stringify(c)`; `bytes` is its UTF-8 length.
   - `writeCapsule(c, now)`, CONTRACTS 4.2 order: size, then `takeDailySlot('capsules', now)`, then one `PutItem` of `capItemOf(c)` into the `BTM_TABLE` table with no condition; any throw gives `'write-failed'`.
4. **`with-time-machine.ts`** (Y-T06b). The three Thursday stubs go. Real deps: `runProbes` (default client), `fakeCapsule` from `@btm/replay`, `writeCapsule`, `randomKey` is `randomBytes(32)` from `node:crypto`, `nowEpochMs` is `Date.now`. Nothing else changes.

**Tests.** Rows decided in this plan, not in CONTRACTS. Values checked with Node 24.22.
- `probes.test.ts` setup: one `DynamoDBClient` with an empty config as the base, `fake` attached to that base with `attachFakeDynamo`, and `doc` the `DynamoDBDocumentClient` made from the base. `O` is `{ app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: { AppTable: 'btm-yuvraj-app' }, probes: [{ table: 'AppTable', keyAttribute: 'pk', attributes: ['pk', 'sk', 'userId'] }] }`. `C(pk)` is `{ op: 'GetItem', table: 'AppTable', input: { Key: { pk, sk: 'ACCOUNT' } }, outcome: { kind: 'not-found' } }`. Default answer: `{ Item: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036', name: 'Test User' } }` when `input.Key.pk === 'ACCT#test.user@example.com'`, else `{}`.

| Name | Input | Exact expected output |
|---|---|---|
| PR1 | `runProbes([C('ACCT#Test.User@Example.com')], O, doc)` | one fake call, `op` `'GetItem'`, `input` deep-equal `{ TableName: 'btm-yuvraj-app', Key: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT' }, ProjectionExpression: '#a0, #a1, #a2', ExpressionAttributeNames: { '#a0': 'pk', '#a1': 'sk', '#a2': 'userId' }, ConsistentRead: false }`; result `[{ ofCall: 0, operator: 'lower', table: 'AppTable', key: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT' }, found: true, item: { pk: 'ACCT#test.user@example.com', sk: 'ACCOUNT', userId: 'u_7c1e4a9b2d5f8036' } }]` (no `name`) |
| PR2 | `[C('ACCT# Test.User@Example.com')]` | operators `['lower', 'trim', 'canonical']`; keys `pk` `'ACCT# test.user@example.com'`, `'ACCT#Test.User@Example.com'`, `'ACCT#test.user@example.com'`; `found` `[false, false, true]`; `item` null, null, the PR1 item |
| PR3 | `[C('ACCT#test.user@example.com')]` | `[]`; no fake call |
| PR4 | one call like PR1 but `outcome: { kind: 'found', item: { pk: 'ACCT#x', sk: 'ACCOUNT' } }` | `[]`; no fake call |
| PR5 | PR1 with `O` minus `probes` | `[]`; no fake call |
| PR6 | `[C('ACCT# Test.User@Example.com'), C('ACCT# Kiran.Rao@Example.com'), C('ACCT#Asha.Menon@Example.com')]` | 6 probes; `ofCall` `[0, 0, 0, 1, 1, 1]`; 6 fake calls (the third call gets none) |
| PR7 | PR2, with the answer throwing an error named `ProvisionedThroughputExceededException` when `input.Key.pk === 'ACCT# test.user@example.com'` | operators `['trim', 'canonical']`; no rejection |
| PR8 | `[{ ...C('x'), input: { Key: { pk: 42, sk: 'ACCOUNT' } } }]` | `[]`; no fake call |
| PR9 | `[C('ACCT#jose\u{0301}@example.com')]` (NFD, all lowercase: in the test file write `e` followed by the escape `\u{0301}`, never the raw combining accent) | one probe, `operator` `'nfc'`, `key.pk` `'ACCT#josé@example.com'` (composed é, 16 code points after the prefix) |

- `counters.test.ts`: same setup; `fake.answer` returns `{}` unless the row says otherwise.

| Name | Input | Exact expected output |
|---|---|---|
| CT1 | `dayKey(1797517800000)` | `'2026-12-17'` |
| CT2 | `dayKey(1797465600000)` | `'2026-12-17'` (00:00:00.000 UTC) |
| CT3 | `dayKey(1797465599999)` | `'2026-12-16'` |
| CT4 | `takeDailySlot('capsules', 1797517800000, doc, 'btm-yuvraj-btm')` | `true`; one call, `op` `'UpdateItem'`, `input` deep-equal to the AP9 JSON of CONTRACTS 6.4 with `TableName: 'btm-yuvraj-btm'` (`:exp` 1797724800, `:cap` 2000) |
| CT5 | the same; answer throws an error named `ConditionalCheckFailedException` | `false` |
| CT6 | the same; answer throws an error named `ProvisionedThroughputExceededException` | rejects with that same error object |
| CT7 | `takeDailySlot('analyses', …)` and `takeDailySlot('episodes', …)` | `Key.sk` `'analyses'`, `:cap` 300; `Key.sk` `'episodes'`, `:cap` 2000 |

- `capsule-writer.test.ts` setup: set `BTM_TABLE` to `'btm-yuvraj-btm'` before the first call (restored in `after`); `fake` attached to `btmDocumentClient()` with `attachFakeDynamo`. `S` is the parsed 8.1 sample, read in a helper that only the tests call, never at module top level: `fixtures/capsules/hero.sample.json`, path built from the test file's URL (`../../../fixtures/capsules/hero.sample.json`), read with `node:fs` (AGENTS R4) and given a type assertion to `Capsule` (CONTRACTS 2.4). `NOW` is 1797517800000. `S(n)` is `S` with `labels.route` set to a string of `n` letters `x`.

| Name | Input | Exact expected output |
|---|---|---|
| CW1 | `capItemOf(S)` | deep-equals `{ pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'CAP#00f067aa0ba902b7', type: 'CAP', status: 'saved', createdAt: '2026-12-17T14:30:00.000Z', expiresAt: 1798122600, bytes: 2874, json: JSON.stringify(S) }`; no `hiddenAfter` key |
| CW2 | `capItemOf` of `S` with `status: 'pending'`, `hiddenAfter: 1797518700`, `expiresAt: 1797604200` | `status` `'pending'`, `hiddenAfter` 1797518700, `expiresAt` 1797604200, `bytes` 2882 |
| CW3 | `writeCapsule(S(13518), NOW)` (16,385 bytes) | `'too-large'`; no fake call |
| CW4 | `writeCapsule(S(13517), NOW)` (16,384 bytes) | `'stored'`; calls `['UpdateItem', 'PutItem']` |
| CW5 | `writeCapsule(S, NOW)`; `UpdateItem` throws `ConditionalCheckFailedException` | `'daily-cap'`; calls `['UpdateItem']` |
| CW6 | `PutItem` throws any error | `'write-failed'` |
| CW7 | `UpdateItem` throws an error named `ProvisionedThroughputExceededException` | `'write-failed'`; no `PutItem` |
| CW8 | `writeCapsule(S, NOW)` | the `PutItem` input deep-equals `{ TableName: 'btm-yuvraj-btm', Item: capItemOf(S) }` (no `ConditionExpression` key) |

- `with-time-machine.test.ts` (**Card-directed test change**, AGENTS R4 and R45: only the `fakeCapsule` dep of the shared setup changes; no existing row changes): the `fakeCapsule` dep becomes the real one from `@btm/replay`, wrapped so the test still records `raw`. The sample read inside the old fake goes too, with every import only it used (`noUnusedLocals`); that is part of this change. Every TM row must still pass unchanged. New row:

| Name | Input | Exact expected output |
|---|---|---|
| TM10 | TM12's request (body `{"email":"Test.User@Example.com"}`), writer `stored`, real `fakeCapsule` | the capsule given to the writer: its `JSON.stringify` with the replacer `(key: string, value: unknown) => (key === 'sceneFacts' ? undefined : value)` (an untyped `value` is `any` and fails lint `no-unsafe-return`; TM13 uses the same replacer) contains neither `Test` nor `User` (case-sensitive), and its whole `JSON.stringify` has no `test.user` in any case (the `sceneFacts` field names are fixed booleans, CONTRACTS 3.5, and `domainIsReservedOrTest` contains `Test` once Y-T12 fills them); `fingerprints['request.body.email']` deep-equals `fingerprint('Test.User@Example.com', 'email')`; the response and the log line contain none of them either |

**Steps.**
- [ ] **Part Y-T06a.** The AI writes tests CT and CW, stubs for `counters.ts` and `capsule-writer.ts` (CONTRACTS parameter names; they only throw `'not implemented'`), and their two `index.ts` lines. `npm run typecheck` and `npm run lint` exit 0; the new tests fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T06a: counter and writer tests with stubs
Changed:
- packages/node/test/counters.test.ts: CT1–CT7
- packages/node/test/capsule-writer.test.ts: CW1–CW8
- packages/node/src/counters.ts, capsule-writer.ts: stubs with the CONTRACTS 4.2 signatures
- packages/node/src/index.ts: two re-export lines (counters, capsule-writer)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> CT and CW rows fail with "not implemented"; every Y-T04a and Y-T04b row passes
Please run:
  git add packages/node/src/counters.ts packages/node/src/capsule-writer.ts packages/node/src/index.ts packages/node/test/counters.test.ts packages/node/test/capsule-writer.test.ts
  git status
  git commit -m "test(node): Y-T06a pin counter and writer tables"
  git push -u origin y/Y-T06a-counter-writer
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 2 (CT1 to CT7). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T06a: daily counter
Changed:
- packages/node/src/counters.ts: dayKey, takeDailySlot (AP9; ConditionalCheckFailedException gives false)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> CT1–CT7 pass
Please run:
  git add packages/node/src/counters.ts
  git status
  git commit -m "feat(node): Y-T06a daily counter"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 (CW1 to CW8). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T06a: capsule writer with size check and daily cap
Changed:
- packages/node/src/capsule-writer.ts: btmDocumentClient, capItemOf, writeCapsule (size, then daily slot, then PutItem)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (CW1–CW8 pass); npm run check -> exit 0
Please run:
  git add packages/node/src/capsule-writer.ts
  git status
  git commit -m "feat(node): Y-T06a capsule writer with size check and daily cap"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`; by 16:40, open the Y-T06a PR with `gh pr create --base main --web`; merge by 17:00. Post: "Y-T06a merged: takeDailySlot, writeCapsule, capItemOf and btmDocumentClient are on main."
- [ ] **Part Y-T06b.** If Y-T06a has merged, you run `git fetch origin`, then `git switch -c y/Y-T06b-probes-real-deps origin/main`, then `npm ci`. If Y-T06a is still open at 17:00: **Stack on `y/Y-T06a-counter-writer`**: `git switch -c y/Y-T06b-probes-real-deps y/Y-T06a-counter-writer`, then `npm ci`; when Y-T06a merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T06a merged`. The AI writes tests PR1 to PR9, a `runProbes` stub and its `index.ts` line; typecheck and lint exit 0; PR1 to PR9 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T06b: probe tests with a stub
Changed:
- packages/node/test/probes.test.ts: PR1–PR9
- packages/node/src/probes.ts: runProbes stub with the CONTRACTS 4.2 signature
- packages/node/src/index.ts: one re-export line (probes)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> PR1–PR9 fail with "not implemented"; every other row passes
Please run:
  git add packages/node/src/probes.ts packages/node/src/index.ts packages/node/test/probes.test.ts
  git status
  git commit -m "test(node): Y-T06b pin the probe table"
  git push -u origin y/Y-T06b-probes-real-deps
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 1 (PR1 to PR9). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T06b: shadow probes
Changed:
- packages/node/src/probes.ts: runProbes, one probe at a time, ConsistentRead false, PROBES_MAX cut
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> PR1–PR9 pass
Please run:
  git add packages/node/src/probes.ts
  git status
  git commit -m "feat(node): Y-T06b shadow probes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] TM10 and the dep switch (the Card-directed test change above); TM10 passes at once (the test injects the real `fakeCapsule`; it pins the faked capsule, not the default deps). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T06b: real fakeCapsule path test
Changed:
- packages/node/test/with-time-machine.test.ts: TM10; the fakeCapsule dep is the real one, wrapped to record raw; the old fake's sample read and the imports only it used are removed
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> TM1–TM12 pass
Please run:
  git add packages/node/test/with-time-machine.test.ts
  git status
  git commit -m "test(node): Y-T06b pin the real fakeCapsule path"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T06b: real deps in withTimeMachine
Changed:
- packages/node/src/with-time-machine.ts: real deps (runProbes, fakeCapsule, writeCapsule, randomBytes(32), Date.now) replace the Thursday stubs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (PR1–PR9, TM1–TM12 pass); npm run check -> exit 0; rule 4 checked by reading (the exported withTimeMachine uses runProbes, fakeCapsule from @btm/replay, writeCapsule, randomBytes(32), Date.now); the deployed proof comes later, on btm-yuvraj
Please run:
  git add packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T06b wire real deps into withTimeMachine"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run `npm run check`; by 17:40, open the Y-T06b PR with `gh pr create --base main --web` (only after Y-T06a has merged and is merged in); Sachin approves (he owns `fakeCapsule`); merge by 18:00. Then Y-T07.

**Done when.**
- Y-T06a: CT1 to CT7 and CW1 to CW8 pass; `npm run check` exits 0; merged by 17:00.
- Y-T06b: PR1 to PR9 and every TM row (TM1 to TM12) pass; `npm run check` exits 0; merged by 18:00. The deployed check is Y-T07.

**Do NOT.**
- Probe through Darwaza's instrumented client (probes must never enter the tape); use `Scan`; set `ConsistentRead: true` on a probe.
- Take a daily slot before the size check; add a condition to the capsule `PutItem`; turn a non-cap counter error into `false`.
- Put a key value, an item or an error message in any thrown error, log line or return value other than the probe result itself.

**If stuck (after 2 failed attempts).**
- CT4's `:exp` is off by a day: compute it from the whole UTC days in `now` (milliseconds divided by 86,400,000, rounded down), never from local time.
- TM10 finds `Test` or `User` in the capsule: in a scratch run, print the **paths** (never the values) of the strings that contain them. Under `standIns`, `dbTape` or `probes` it is `fakeCapsule`'s job: stop and tell Sachin. Never filter values in the wrapper.
- `Duplicate middleware name` in the writer tests: attach the fake to `btmDocumentClient()` once per file.

**Prompt for your AI (paste as is)**
```text
Task Y-T06a, or Y-T06b (I say which; the card above). Do only the part I name. Read AGENTS.md and the
"Global constraints" section of docs/PLAN-Y-capture.md; no .github/instructions file covers packages/node.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 2.4, 2.5,
3.5, 3.10, 3.11, 3.12, 4.1 (fingerprint.ts, for TM10), 4.2 (probes.ts, counters.ts, capsule-writer.ts, with-time-machine.ts), 4.4 (the
fakeCapsule signature), 6.2 (BT1, BT5), 6.4 (AP4, AP9, AP10) and 8.1. Open another section of
docs/CONTRACTS.md only if this card names it.
The code builds on packages/node/src and
packages/node/test/fixtures (Y-T04a, Y-T04b) and, in Y-T06b, on packages/replay/src/fake/fake-capsule.ts
(read only).
Touch only the files the card lists for that part. Copy the card's PR, CT, CW and TM10 rows exactly.
Probes use the uninstrumented btmDocumentClient (or the doc argument), one at a time, ConsistentRead false.
writeCapsule order: size check, then the daily slot, then PutItem with no condition; any throw gives write-failed.
Tests use attachFakeDynamo only, never the network. The fakeCapsule dep switch in with-time-machine.test.ts
is a Card-directed test change (R4, R45): change only that dep, and delete the old fake's sample read with the imports only it used.
Run npm run typecheck, npm run lint and npm test -w @btm/node before each checkpoint and put each result
on the Checked line. If I reply "committed. Y-T06a merged", I merged main into the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
After 2 failed attempts, stop (R43, R44).
```

### Y-T07: deploy and first real capsule (Thu 18:00–19:00 · ~60 min · no PR unless a fix is needed)

**Why.** T2 gate (1) needs a real capsule on a deployed stack, and Y-T08 exports it.

**Before you start.** Y-T06b merged (due 18:00). If it is not merged at 18:10, ask Sachin in the chat to approve it now and run FC1 the moment it merges; at 18:40 with no merge, post in the chat that T2 gate (1) is at risk. B-T05 (Darwaza screens) merged at 18:00; if not, use the DEPLOY.md `curl` instead of FC2 (If stuck, last bullet; body `{"email":"Test.User@Example.com"}`; read `x-btm-ref` from `curl -i`). Your `.env.local` has `BTM_API_URL` (Y-T03). Use the fresh browser profile from "Before Dec 17" (its only saved address is fictional).

**Files.** None. A fix goes in its own PR from `main`: branch `y/Y-T06b-fix-<slug>`, commit `fix(<scope>): Y-T06b <what>` (REPO-SETUP 6.11).

**Interfaces.** Consumes Y-T06a and Y-T06b on `main`, B-T05, `docs/DEPLOY.md`. Produces the first real BT1 item on `btm-yuvraj` and its ref (a trace id, safe to post).

**Behaviour.** The capitals sign-in on `btm-yuvraj` stores one capsule: `x-btm-ref` on the response, a `BTM_CRASH` line with `"stored":true` and `"reason":"stored"`, a BT1 item whose `json` holds no typed value, and one `lower` probe that found the row.

**Tests** (you run them):

| Name | Input | Exact expected output |
|---|---|---|
| FC1 | `git switch main && git pull && npm ci && npm run deploy` | last line `Deployed btm-yuvraj at <sha of main>` |
| FC2 | `npm run dev` (you run it in a second terminal; the AI never runs it); in the fresh profile open `http://localhost:5173/#/signup`, sign up `test.user@example.com`, name `Test User`; then `#/signin` with `Test.User@Example.com` | sign-up: Home (or "This email is already registered" if Y-T05b's deployed check made it today); sign-in: "No account with this email", and the browser devtools Network tab shows `x-btm-ref: <32 hex>` on the sign-in response |
| FC3 | `aws logs tail /aws/lambda/btm-yuvraj-AppFn --profile btm --since 15m` | one `BTM_CRASH` line with `"ref":"<the same ref>"`, `"stored":true`, `"reason":"stored"`, `"fingerprints":{"request.body.email":"‹email: 21 chars · 3 capitals›"}` |
| FC4 | the two FC4 commands below the table | one CAP item |
| FC5 | `grep -c -i 'test\.user' /tmp/y-t07-cap.json`, then `grep -c -e Test -e User /tmp/y-t07-cap.json` | `0` and `0` (the Thursday canary; `npm run canary` comes in Y-T10b) |
| FC6 | the FC6 command below the table | `1`, `"lower"`, `true` |
| FC7 | `jq -r '.request.body.email, .signature' /tmp/y-t07-cap.json` | a stand-in of 21 characters with capitals at the same places as `Test.User@Example.com`, not that address; then `NO_SUCH_ID @ unknown` (Thursday: `site.ts` is a stub until A-T10) |

FC4:
```sh
aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/y-t07-items.json
jq -r '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S' /tmp/y-t07-items.json > /tmp/y-t07-cap.json
```
FC6:
```sh
jq '.probes | length, .[0].operator, .[0].found' /tmp/y-t07-cap.json
```

**Steps.**
- [ ] FC1 to FC7 in order. Then `rm /tmp/y-t07-items.json /tmp/y-t07-cap.json`.
- [ ] Post: "First real capsule on btm-yuvraj, ref `<ref>`. Canary 0. Sachin: A-T06 can read it."

**Done when.** FC1 to FC7 as expected, posted by 19:00.

**Do NOT.** Paste the item or the log line into the chat (the ref is enough). Type any real address. Leave the `/tmp` files behind.

**If stuck (after 2 failed attempts).**
- `x-btm-status: not-stored`: the write failed. Check that AppFn's role allows `dynamodb:PutItem` and `dynamodb:UpdateItem` on BtmTable and that `BTM_TABLE` is set (`aws lambda get-function-configuration --profile btm --function-name <AppFn name> --query Environment.Variables.BTM_TABLE`).
- No `x-btm-*` header at all: the browser called a stale stack or the mock. Check `BTM_API_URL` in `.env.local`, then restart `npm run dev` in your second terminal.
- FC2 answers 500 or 502, or `x-btm-status: not-stored` while the role and `BTM_TABLE` are right: run `grep -c '__require("node:' .aws-sam/build/AppFn/handler.mjs`. More than `0` means esbuild bundled the AWS SDK's CommonJS build, which fails in an ESM bundle with `Dynamic require of "node:https" is not supported` (the AppFn log may not show that text; BTM log lines carry only a signature). Check that each function's `BuildProperties` in `template.yaml` has `MainFields: module,main` as one string (CONTRACTS 2.6). If it does, add `Banner` to each function's `BuildProperties`: a YAML list with one item that starts with `js=` and holds one line that imports `createRequire` from `node:module` under the alias `topLevelCreateRequire` and defines a module-level `require` with it from `import.meta.url`. Ship it as its own PR: `git fetch origin`, then `git switch -c y/Y-T02-fix-esm-require origin/main`, then `npm ci`; commit `fix(template): Y-T02 esbuild require banner`; PR title "Y-T02 fix esbuild require banner". After it merges, run FC1 and FC2 again.
- FC5 not 0: stop. Do not export anything (Y-T08 waits). Post the paths that matched (never values) to Sachin; the stand-ins are his code.
- 18:40 and the UI path still fails: do the hero with the DEPLOY.md `curl` (body `{"email":"Test.User@Example.com"}`; read `x-btm-ref` from `curl -i`) and move on.

**Prompt for your AI (paste as is)**
```text
Task Y-T07 (the card above). Read AGENTS.md and the "Global constraints" section of docs/PLAN-Y-capture.md.
Then read docs/CONTRACTS.md section 0 and sections 2.4, 3.5 (Capsule), 3.11 (the BTM_CRASH line), 6.2 (BT1)
and 7.3. Open another section of docs/CONTRACTS.md only if this card names it.
docs/DEPLOY.md holds the
curl fallback. There is no code to write. Print the FC1 to FC7 commands for me with <ref>
left as a placeholder, in order, and stop. After I paste each output (values removed), tell me whether
it matches the card's expected output. Never run aws, sam or npm run deploy (R31), and never print
or ask for the capsule json or the account id (R37). Never run npm run dev: I run it in a second terminal (R28).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
```

### Y-T08: hero export (Thu 19:45–21:00 · ~75 min · PR title "Y-T08 hero export")

**Why.** Sachin regenerates `fixtures/reports/hero.json` (A-T07) and Samarth renders the real ticket (B-T08) from these files tonight and on Friday, while you are away.

**Before you start.** Y-T07 done. B-T06b (episodes route) merged by 19:15 (19:40 at the latest). At 19:45 you redeploy `btm-yuvraj` from `main` (Y-T07 FC1: `git switch main`, `git pull`, `npm ci`, `npm run deploy`; this deploys B-T06b's BtmApiFn) and post "btm-yuvraj deployed at <sha>". Then, on a call with Samarth, do one fresh hero run (Y-T07 FC2), post the new ref, and let him send the episode for that ref the way his B-T06b check does. Use that new ref. If no episode can be sent by 20:15, export the capsule only: `fixtures/episodes/hero.json` stays the sample and the ticket's `episode` is `null` (Depends on table). Branch: `git fetch origin`, then `git switch -c y/Y-T08-hero-export origin/main`, then `npm ci`. Open the PR by 20:40.

**Files (touch only these).** `fixtures/capsules/hero.json`, `fixtures/episodes/hero.json`, `fixtures/tickets/hero.json`. Never the `*.sample.json` files, never `fixtures/reports/hero.json` (Sachin, A-T07).

**Interfaces.** Consumes CONTRACTS 8.4 (ticket layout) and 10.4 "Y-T08 export". Produces the three real `hero.json` files (A-T07, B-T08; due 21:00).

**Behaviour** (CONTRACTS 10.4 steps, with exact commands; you run them at the repo root):
1. The ref is in the `BTM_CRASH` line: `aws logs tail /aws/lambda/btm-yuvraj-AppFn --profile btm --since 1h`.
2. `aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/hero-items.json`
3. `jq '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S | fromjson' /tmp/hero-items.json > fixtures/capsules/hero.json`
4. `jq '.Items[] | select(.sk.S == "EPISODE") | .json.S | fromjson' /tmp/hero-items.json > fixtures/episodes/hero.json` (skip it when there is no episode).
5. `jq -n --slurpfile c fixtures/capsules/hero.json --slurpfile e fixtures/episodes/hero.json '{v: 1, id: $c[0].traceId, capsule: $c[0], otherCapsules: 0, episode: $e[0], analysis: null, reported: false}' > fixtures/tickets/hero.json`. Without an episode, write `episode: null` and drop `--slurpfile e ...`. The keys are in the 8.4 order.
6. `rm /tmp/hero-items.json`.

**Tests** (you run them; `npm run check` must also stay green, because the FX tests read only the samples):

| Name | Input | Exact expected output |
|---|---|---|
| EX1 | `jq -e . fixtures/capsules/hero.json fixtures/episodes/hero.json fixtures/tickets/hero.json > /dev/null; echo $?` | `0` |
| EX2 | `jq -r '.traceId' fixtures/capsules/hero.json; jq -r '.id' fixtures/tickets/hero.json` | the same ref twice |
| EX3 | `grep -c -i 'test\.user' fixtures/capsules/hero.json fixtures/episodes/hero.json fixtures/tickets/hero.json` | three lines, each ending `:0` |
| EX4 | `grep -c -e Test -e User fixtures/capsules/hero.json fixtures/episodes/hero.json fixtures/tickets/hero.json` | three lines, each ending `:0` |
| EX5 | `grep -c -i -e tanvi -e rathod -e outlook fixtures/capsules/hero.json fixtures/episodes/hero.json fixtures/tickets/hero.json` | three lines, each ending `:0` (CF9) |
| EX6 | `jq '.probes[0].operator, .probes[0].found, .response.statusCode, .trigger.code' fixtures/capsules/hero.json` | `"lower"`, `true`, `404`, `"NO_SUCH_ID"` |
| EX7 | `jq '.otherCapsules, .analysis, .reported' fixtures/tickets/hero.json` | `0`, `null`, `false` |

**Steps.**
- [ ] Behaviour 1 to 6; EX1 to EX7; `npm run check`.
- [ ] You paste the EX1 to EX7 outputs; the AI checks them against the table. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T08: real hero capsule, episode and ticket
Changed:
- fixtures/capsules/hero.json: the real hero capsule, exported with jq (no hand edits)
- fixtures/episodes/hero.json: the episode for the same ref (the sample stays when there is none)
- fixtures/tickets/hero.json: the 8.4 ticket built from the two files
Checked: EX1 -> 0; EX2 -> the same ref twice; EX3, EX4, EX5 -> three lines each ending :0; EX6 -> "lower", true, 404, "NO_SUCH_ID"; EX7 -> 0, null, false; npm run check -> exit 0
Please run:
  git add fixtures/capsules/hero.json fixtures/episodes/hero.json fixtures/tickets/hero.json
  git status
  git commit -m "test(fixtures): Y-T08 real hero capsule, episode and ticket"
  git push -u origin y/Y-T08-hero-export
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 20:40, you open the PR with `gh pr create --base main --web` and the EX1 to EX7 outputs; Sachin approves; merge by 21:00. Post: "Real hero.json on main, ref `<ref>`. A-T07 and B-T08 can start."

**Done when.** EX1 to EX7 as expected; merged by 21:00.

**Do NOT.** Hand-edit any value in the exported files. Export from a capture made with any address other than `Test.User@Example.com` typed over a `test.user@example.com` account. Commit `/tmp` files or `events/*.json`.

**If stuck (after 2 failed attempts).** `jq` is missing: `/usr/bin/jq --version` (macOS ships it); otherwise `brew install jq` is free. EX3 or EX4 not 0: do not commit; the samples stay and Sachin is told (as FC5). 20:45 and not merged: merge the capsule alone; the episode and ticket follow in `y/Y-T08-hero-episode` (`git fetch origin`, then `git switch -c y/Y-T08-hero-episode origin/main`, then `npm ci`; PR title "Y-T08 fix hero episode and ticket").

**Prompt for your AI (paste as is)**
```text
Task Y-T08 (the card above). Read AGENTS.md and the "Global constraints" section of docs/PLAN-Y-capture.md.
Then read docs/CONTRACTS.md section 0 and sections 2.4, 3.3 (Episode), 3.5 (Capsule), 3.9 (Ticket), 8.4
and the "Y-T08 export" part of 10.4. Open another section of docs/CONTRACTS.md only if this card names it.
I run every aws, jq and rm command myself. Print Behaviour steps 1 to 6 and
EX1 to EX7 with <ref> as a placeholder, then stop. I run EX1 to EX7 and npm run check and paste the
outputs; you check each one against the card's expected output. Never edit the exported files.
Then stop at COMMIT 1 with the card's CHECKPOINT 1 block and wait for "committed" (R3, R27).
Never run jq (R28).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
```

### Y-T09: handoff docs (Thu 21:00–22:30 · ~90 min · PR title "Y-T09 handoff docs")

**Why.** You are offline all Friday. Sachin and Samarth must be able to run, fix and redeploy the capture path, and recover a broken stack or account, from two documents (plan §7, §8, §13.1). A-T13a deploys `btm-live` on Friday using only `DEPLOY.md` and `RECOVERY.md`.

**Before you start.** `git fetch origin`, then `git switch -c y/Y-T09-handoff-docs origin/main`, then `npm ci`. This card shares no file with Y-T08, so it does not wait for Y-T08's merge. Two PRs: `RECOVERY.md` first, on this branch, its PR opened right after COMMIT 1 (A-T13a needs it); then `HANDOFF-FRI.md` on `y/Y-T09-fix-handoff`, with **Stack on `y/Y-T09-handoff-docs`** (Steps), PR title "Y-T09 fix Friday handoff", opened by 22:10. From 21:00 you also fix capture bugs only (each in its own `y/Y-T06b-fix-<slug>` PR) and review PRs (see "Reviewing teammates' PRs"). Fallback: if a capture fix eats the slot, write the shortest `HANDOFF-FRI.md` that still has sections 1, 4 and 7.

**Files (touch only these).** `docs/HANDOFF-FRI.md`, `docs/RECOVERY.md`.

**Interfaces.** Consumes plan §8 ("If T2 fails"), §13.1, §13.3 item 7, §13.6; REPO-SETUP 6.5, 8.1 to 8.5; REVIEW-CHECKLIST 9. Produces the two docs (A-T09a, A-T13a, A-T29; due 22:30).

**Behaviour.**
1. **`docs/HANDOFF-FRI.md`**, exactly these `##` sections:
   1. **Status at T2.** Written at 22:00: each Thursday task, merged or not, with its PR number; each T2 gate, pass or fail; open issues.
   2. **How capture works.** One paragraph per file of `packages/node/src` (what it does, which CONTRACTS section), and how to read a `BTM_CRASH` line (`stored`, `reason`, `fingerprints`).
   3. **What is not built yet on Thursday night.** Signatures end in `@ unknown` until A-T10; `text` values are `[DROPPED]` until A-T17; `logs` is `[]` until Y-T11b; no alarms until Y-T10a.
   4. **If capture breaks on `btm-a` or `btm-live`.** Steps: `aws logs tail` the AppFn group; read `reason`; `write-failed` → check that AppFn's role allows `dynamodb:PutItem` and `dynamodb:UpdateItem` on BtmTable and that `BTM_TABLE` is set (`aws lambda get-function-configuration --profile btm --function-name <AppFn name> --query Environment.Variables.BTM_TABLE`); `not-stored` with `too-large` → the capsule is over 16,384 bytes, look at `dbTape` length; run `npm test -w @btm/node`. A fix is a normal PR approved by the other teammate.
   5. **Who may change what on Friday.** REPO-SETUP 6.5 Friday rows, copied. Protected paths and `contract:` PRs wait for Saturday. If T2 gate (1) failed, Sachin owns `packages/node` for Friday and may merge fixes there with Samarth's approval. The rule behind it: if gate (1) fails, Yuvraj keeps fixing capture until 01:00; if it still fails at 01:00, Sachin takes over the wrapper on Friday morning using this file, and Samarth builds the ticket page against `hero.json`. Identity flips can slip to Friday; the hero headline needs only shape flips.
   6. **Do not.** Deploy `btm-yuvraj`; change `scripts/deploy.ts` or the account guard; touch `.github/`; upgrade anything in AWS.
   7. **Phone Yuvraj only for:** money (anything above ₹0 in Billing, or a budget alert), a closed or suspended AWS account, a leaked secret (REPO-SETUP 8.3), a compromised GitHub account (8.2), or a required check that has failed on every PR for 30 minutes (REPO-SETUP 8.1 step 6; Sachin phones). Everything else waits for Saturday 08:30.
   8. **Reviews on Friday.** REVIEW-CHECKLIST section 9, the 10-minute human check. Yuvraj re-reviews every Friday merge on Saturday at 08:30.
2. **`docs/RECOVERY.md`**, exactly these `##` sections:
   1. **When to use this file.** A stack in `ROLLBACK_COMPLETE` or `UPDATE_ROLLBACK_FAILED`; the AWS account closed; the README live link dead; `btm-live` deleted after a failed kill switch (the kill switch sets reserved concurrency to 0 on every function and redeploys with `Mode=paused`; if that fails, `btm-live` is deleted with `sam delete`, and this file is followed when it is safe).
   2. **Never upgrade to recover.** Zero-rupee rule 4 of docs/START-HERE.md section 12, word for word: "Never upgrade to recover a closed account; follow `RECOVERY.md`." Then these facts: if the account closes (credits drained, or the plan ended), AWS offers an upgrade within 90 days. The team refuses it and follows section 4.
   3. **A stack is broken.** The stack's owner runs `sam delete --stack-name <stack> --profile btm --region ap-southeast-2` (for `btm-live` and `btm-fixed`: Sachin only, after saying so in the team chat). This is the one written exception to AGENTS R32. Then the owner runs `npm run deploy -- --stack <stack>` (`btm-live`: Sachin); for `btm-live` Samarth runs `npm run deploy-web -- --stack btm-live` and the pins (`npm run pin`, B-T21c), and Yuvraj runs `npm run seed -- --stack btm-live` (after Y-T14), per AGENTS R32. Tickets on the old stack are gone; re-capture the hero.
   4. **The AWS account is closed.** Three steps: (1) the backup owner, only if they have never had an AWS account, opens a new Free account; everyone sets the new `TEAM_ACCOUNT_ID` in `.env.local` and re-creates the profile `btm` with `aws login` or `aws configure sso` (fallback: an IAM user access key for the CLI only, kept only in `~/.aws/credentials`); (2) section 3's deploy, deploy-web, hero seed and pins on `btm-live`, each by its owner; (3) update the README link (section 5); meanwhile the README points judges to the video.
   5. **The README link.** Update the live URL in a PR. Until then the README points judges to the video. After the Sunday freeze (team at Read), Yuvraj raises the team to Write for that one PR and lowers it again (REPO-SETUP 8.5 step 2).
3. Neither file contains an account id, a URL of a real stack, a real address, a key, or your employer.

**Tests** (you run them):

| Name | Input | Exact expected output |
|---|---|---|
| HO1 | `grep -c '^## ' docs/HANDOFF-FRI.md docs/RECOVERY.md` | `docs/HANDOFF-FRI.md:8` and `docs/RECOVERY.md:5` |
| HO2 | `grep -n -E -e '[0-9]{12}' -e 'amazonaws\.com' -e 'cloudfront\.net' docs/HANDOFF-FRI.md docs/RECOVERY.md` | no output |
| HO3 | `grep -n -o -E '[^ ]+@[^ ]+' docs/HANDOFF-FRI.md docs/RECOVERY.md` | only `@example.com` addresses, or no output |
| HO4 | Sachin reads `RECOVERY.md` section 3 aloud on the T2 call | he can say which command he would run for `btm-live` and when |

**Steps.**
- [ ] The AI drafts `RECOVERY.md` from rule 2. This is a docs-only change, so there is no test commit. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T09: recovery steps
Changed:
- docs/RECOVERY.md: the five sections of rule 2, with commands only from DEPLOY.md, REPO-SETUP.md or this card
Checked: grep -c '^## ' docs/RECOVERY.md -> 5; HO2 on docs/RECOVERY.md -> no output
Please run:
  git add docs/RECOVERY.md
  git status
  git commit -m "docs(docs): Y-T09 recovery steps"
  git push -u origin y/Y-T09-handoff-docs
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Right after COMMIT 1, before you reply "committed": open the `RECOVERY.md` PR with `gh pr create --base main --web` (title "Y-T09 handoff docs") and ask Sachin to approve it. Then **Stack on `y/Y-T09-handoff-docs`**: `git switch -c y/Y-T09-fix-handoff y/Y-T09-handoff-docs`, then `npm ci`, then reply "committed". Merge the `RECOVERY.md` PR as soon as it is approved and green (A-T13a needs it).
- [ ] The AI drafts `HANDOFF-FRI.md` from rule 1; at 22:00 you fill in section 1 yourself. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T09: Friday handoff
Changed:
- docs/HANDOFF-FRI.md: the eight sections of rule 1; section 1 filled in by Yuvraj at 22:00
Checked: HO1 -> docs/HANDOFF-FRI.md:8 and docs/RECOVERY.md:5; HO2 -> no output; HO3 -> only @example.com addresses, or no output; npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0 (no code changed)
Please run:
  git add docs/HANDOFF-FRI.md
  git status
  git commit -m "docs(docs): Y-T09 Friday handoff"
  git push -u origin y/Y-T09-fix-handoff
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run HO1 to HO3. By 22:10, once the `RECOVERY.md` PR has merged, you run `git fetch origin`, `git merge --no-edit origin/main`, `git push` and `npm ci` on `y/Y-T09-fix-handoff`, then open its PR with `gh pr create --base main --web`, title "Y-T09 fix Friday handoff"; Sachin approves; merge by 22:30.

**Done when.** HO1 to HO3 as expected; both files merged before the T2 call; HO4 on the call.

**Do NOT.** Copy commands that are not in DEPLOY.md, REPO-SETUP or this card; promise anything that needs money; put a phone number in the repo (it is in the team chat already).

**If stuck (after 2 failed attempts).** Out of time: `RECOVERY.md` is already merged; give the handoff on the call from the section headings, post the notes in the team chat, and merge `HANDOFF-FRI.md` on Saturday.

**Prompt for your AI (paste as is)**
```text
Task Y-T09 (the card above). Read AGENTS.md, the "Global constraints" section of docs/PLAN-Y-capture.md,
docs/START-HERE.md section 12, docs/REPO-SETUP.md 6.5 and 8, docs/REVIEW-CHECKLIST.md section 9 and
docs/DEPLOY.md. plan.md is outside the repo: never read it; the card holds every plan fact you need.
Then read docs/CONTRACTS.md section 0 and sections 2.4, 3.11 and 4.2. Open another section of
docs/CONTRACTS.md only if this card names it.
The docs describe packages/node/src (read only).
Write only docs/RECOVERY.md (first) and docs/HANDOFF-FRI.md (second), with exactly the card's sections.
Use only commands that already appear in DEPLOY.md, REPO-SETUP.md or this card. Leave section 1 of
HANDOFF-FRI.md as headings with "TO FILL AT 22:00" lines for me. I switch to a second branch between
COMMIT 1 and COMMIT 2; go on as normal. Before COMMIT 2, run npm run typecheck and npm run lint and put
both results on the Checked line. No account ids, URLs, real addresses.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
```

### JOB-T2: handoff call (Thu 22:30–23:00 · ~30 min · no PR)

- [ ] Gate (1), yours: share the screen; one more capitals sign-in on `btm-yuvraj` (FC2) shows `x-btm-ref`; show the FC5 result from Y-T07 and EX3 to EX5 from Y-T08.
- [ ] Gate (2), Sachin: `npm run causes -- fixtures/capsules/hero.json` prints the shape-flip table.
- [ ] Gate (3), Samarth: the ticket for the Y-T08 ref shows an episode (`GET /api/btm/tickets/<ref>`).
- [ ] Walk through `HANDOFF-FRI.md` sections 4 to 8 and HO4. Confirm who reviews whom on Friday (REPO-SETUP 6.5).
- [ ] Teammates' open PRs you review tonight: leave **Comment** reviews only, never "Request changes" (REPO-SETUP 6.5 Thursday-night row).
- [ ] If section 1 changed during the call: a one-line follow-up PR. `git fetch origin`, then `git switch -c y/Y-T09-t2-status origin/main`, then `npm ci`; commit `docs(docs): Y-T09 status after the T2 call`; PR title "Y-T09 fix status after T2"; approved by Sachin before he logs off.
- [ ] **If gate (1) failed:** keep fixing capture until 01:00 (plan §8). At 01:00 post the state in the chat in three lines (what works, what fails, the last error name); Sachin takes over the wrapper on Friday morning using `HANDOFF-FRI.md`. Then stop and sleep.

**Done when.** The three gates are called pass or fail in the chat, with the fallback named for each fail.

### JOB-AUDIT: standup and Friday's merges (Sat 08:30–09:00 · ~30 min · no PR)

- [ ] 08:30 standup in the chat: each person posts what merged on Friday, what is red, and their first task today.
- [ ] 08:30–09:00, "Reviewing teammates' PRs", part 3 (REPO-SETUP 6.10, REVIEW-CHECKLIST 10), in a new terminal (part 3, step 0): steps 1 and 2 (the lists of merged PRs), the four hand checks of step 3 for every PR on the lists (one `gh pr list` with `reviews`, `commits` and `baseRefName` gives most of them; the timeline command and the Checks tab give the rest), and steps 6 to 9 (settings unchanged, nothing stored, workflow runs, audit log).
- [ ] Before 09:00, a full Claude review (part 3, steps 3 and 4) only for the risky PRs: those that touch `packages/node` capture code, privacy, a protected path (REPO-SETUP 3.7) or `docs/CONTRACTS.md`, and A-T10.
- [ ] The other full reviews go in the Saturday gaps after S1 (13:30–14:15 when Y-T12 ends on time, or at your own commit checkpoints, part 1). Post their PR numbers in the chat, each with the time you will review it.
- [ ] Order the fixes by risk to S1 (11:00). Post one line per fix: PR number, owner, branch `<a|b>/<TASK-ID>-fix-<slug>` (part 3, step 10).

**Done when (09:00).** The settings diff is empty; the workflow-runs audit shows only expected lines; the hand checks are done for every PR; the full reviews of the risky PRs are posted (`POST-MERGE OK` or `FOLLOW-UP NEEDED`); the remaining reviews are listed in the chat with a time.

### Y-T10a and Y-T10b: CloudWatch, ControlFn, canary and kill switch (Sat 09:00–11:00 · two PRs, ~60 min each · PR titles "Y-T10a CloudWatch and ControlFn" and "Y-T10b canary and kill switch")

**Why.** S1 (11:00) needs the privacy proof of plan §2 step 9: a stock-logging control function produces a masked finding, AppFn's logs produce none, and the canary finds 0 hits. The kill switch and the alarms are the cost guards of plan §13.3 items 6 and 7.

**Parts (split card; see "Split cards" under Tasks).**
- **Y-T10a** (09:00–10:00, branch `y/Y-T10a-cloudwatch`): rules 1 to 3, COMMIT 1 to 4, CO1, CO2, DPR1, DPR2. Files: `template.yaml`, `control.ts`, `control.test.ts`. Its PR opens by 09:40; merged by 10:00. A-T14b redeploys `btm-live` right after Y-T10a merges (about 10:00); LV1 to LV7 by 10:45.
- **Y-T10b** (10:00–11:00, branch `y/Y-T10b-canary-kill-switch`): starts at 10:00 whether or not Y-T10a has merged: from `origin/main` if it has, else **Stack on `y/Y-T10a-cloudwatch`** (step "Part Y-T10b"; the stack keeps Y-T10a's template in the kill switch's redeploys of `btm-yuvraj`). Rules 4 to 6, its own COMMIT 1 to 3, CAN1, KS1 to KS5 (on the clean tree right after COMMIT 2), and LV4 after its COMMIT 1 and LV1. Files: `scripts/canary.ts`, `scripts/kill-switch.ts`, `docs/DEPLOY.md`. Its PR opens by 10:25, and only after Y-T10a merges; merged by 10:45.

**Before you start.** `main` is green after JOB-AUDIT. `git fetch origin`, then `git switch -c y/Y-T10a-cloudwatch origin/main`, then `npm ci`. `btm-live` exists (A-T13a, Fri 20:30). If it does not, build and test everything on `btm-yuvraj`; the `IsLive` parts are then checked at the next `btm-live` deploy (Depends on table). Your `.env.local` needs nothing new; Sachin's has `ALARM_EMAIL_1..3` (CONTRACTS 7.4). LV1 to LV7 wait for Sachin's `btm-live` redeploy (A-T14b step 1, about 10:00): meanwhile do Y-T10b. If `Deployed btm-live at <sha>` is not in the chat by 10:20, phone Sachin (his card deploys by 10:40 at the latest). If `btm-live` is not redeployed by 10:40, post at S1 (11:00) that LV1 to LV7 are open, and run them right after his deploy.

**Files (touch only these).** `template.yaml` (no CDN block), `apps/darwaza-api/src/control.ts`, `apps/darwaza-api/test/control.test.ts`, `scripts/canary.ts`, `scripts/kill-switch.ts`, `docs/DEPLOY.md` (two new sections).

**Interfaces.**
- Consumes: CONTRACTS 4.9 ControlFn, 6.1 (no `Policies` for ControlFn; the canary's `Scan` exception), 7.1 (`IsLive`, `AlarmEmail1..3`), 7.3, 7.4 (`guard.ts`, `deploy.ts`, the canary and kill-switch commands and last lines, the dirty-tree rule), 2.7 (`kill-switch`, `canary` scripts); `scripts/guard.ts`, `scripts/deploy.ts`; plan §13.3 items 6 and 7.
- Produces: `ControlFn`, its log group and the output `ControlFnName` (`IsLive`); the data-protection policy on every log group; metric `BTM/BtmCrash`; five alarms and the SNS topic (`IsLive`); `npm run canary` and `npm run kill-switch`. Sachin runs the canary on Sunday (10.3).
- **In CONTRACTS:** the canary and kill-switch command lines and last lines (7.4), the canary's read-only `Scan` of BtmTable (6.1 exception). **Internal choice (Yuvraj's; not in CONTRACTS)** (your own choices, not a missing contract item; use them as written and name them in the PR description): the alarm and subscription logical ids and the alarm names in rule 2, the needles and the steps of rules 4 and 5.

**Behaviour.**
1. **Data protection** (template, as settings). Every `AWS::Logs::LogGroup` (AppFn, BtmApiFn, AnalyzeFn, ControlFn) gets `DataProtectionPolicy`:
   - `Name: btm-data-protection`, `Version: 2021-06-01`, `Description: Mask emails and names`;
   - statement `Sid: audit`: `DataIdentifier` `arn:aws:dataprotection::aws:data-identifier/EmailAddress` and `arn:aws:dataprotection::aws:data-identifier/Name`; `Operation: { Audit: { FindingsDestination: {} } }`;
   - statement `Sid: redact`: the same two identifiers; `Operation: { Deidentify: { MaskConfig: {} } }`.
2. **`IsLive` resources** (template, as settings):
   - `ControlFn`: `Condition: IsLive`; `CodeUri: ./`; `Handler: control.handler`; esbuild `EntryPoints: [apps/darwaza-api/src/control.ts]` with the same `BuildProperties` as AppFn; `Timeout: 10`; `LoggingConfig: { LogFormat: JSON, LogGroup: !Ref ControlFnLogGroup }`; no extra environment, no `Policies` (6.1).
   - `ControlFnLogGroup`: `Condition: IsLive`, name `/aws/lambda/<stack>-ControlFn`, `RetentionInDays: 1`, the rule 1 policy.
   - `BtmCrashMetricFilter`: `Condition: IsLive`; on `AppFnLogGroup`; `FilterPattern: '"BTM_CRASH"'`; metric namespace `BTM`, name `BtmCrash`, value `1`.
   - `AlarmTopic` (`AWS::SNS::Topic`, `IsLive`) and three `AWS::SNS::Subscription`, logical ids `AlarmSubscription1` to `AlarmSubscription3` (`Protocol: email`, `Endpoint: !Ref AlarmEmail<i>`), each with condition `HasAlarmEmail<i>` = `IsLive` and `AlarmEmail<i>` not `""`.
   - Five `AWS::CloudWatch::Alarm`, logical ids `FindingsAppFnAlarm`, `FindingsBtmApiFnAlarm`, `FindingsAnalyzeFnAlarm`, `RequestsHourAlarm` and `RequestsDayAlarm` (in the order of the suffixes below), `Condition: IsLive`, `AlarmActions: [!Ref AlarmTopic]`, `TreatMissingData: notBreaching`, `EvaluationPeriods: 1`, `ComparisonOperator: GreaterThanThreshold`, statistic `Sum`, names `!Sub ${AWS::StackName}-<suffix>`:
     - `findings-AppFn`, `findings-BtmApiFn`, `findings-AnalyzeFn`: namespace `AWS/Logs`, metric `LogEventsWithFindings`, dimension `LogGroupName` = that group, `Period: 300`, `Threshold: 0`;
     - `requests-hour`: namespace `AWS/ApiGateway`, metric `Count`, dimension `ApiId` = `!Ref HttpApi`, `Period: 3600`, `Threshold: 5000`;
     - `requests-day`: the same metric, `Period: 86400`, `Threshold: 50000`.
   - Output `ControlFnName` (`Condition: IsLive`) = `!Ref ControlFn`.
   - No dashboard, no Logs Insights query, no Contributor Insights (plan §13.3 item 6).
   - Remove the top-level `Metadata` → `cfn-lint` setting that Y-T02 added (CONTRACTS 7.1): `IsLive` now has users, and `UseCdn` has had them since B-T11a. If `sam validate --lint` then lists `W8001` for `UseCdn` (the CDN block is not on `main`), put the setting back and say so in the PR. Never delete a 7.1 parameter or condition.
3. **`control.ts`**: CONTRACTS 4.9. The exported async `handler(event)` calls `console.error` once with two arguments, the text `'Sign-in failed: no account for'` and `event.email`, then resolves `{ statusCode: 404, body: '{"code":"NO_SUCH_ID","message":"No account with this email"}' }`. It never throws, even with a missing `email`.
4. **`scripts/canary.ts`** (`npm run canary -- [--stack <name>]`, prefix `canary`; CONTRACTS 7.4):
   1. `loadEnvLocal`, `stackFrom`, `accountGuard`.
   2. Log groups: `aws cloudformation describe-stack-resources --profile btm --stack-name <stack> --query "StackResources[?ResourceType=='AWS::Logs::LogGroup'].PhysicalResourceId" --output json`.
   3. Needles (exact, case-sensitive): `Tanvi`, `tanvi`, `Rathod`, `rathod`, `Outlook.com`, `outlook.com`, `Test.User`, `test.user`, `mailinator`, `राहुल`, `शर्मा`, `Mañas`, `सुनीता`, `98765 43210`.
   4. For each group not ending in `-ControlFn`: `aws logs filter-log-events --profile btm --log-group-name <group> --start-time <now minus 24 hours, epoch ms> --unmask --output json`; count, per needle, the events whose `message` contains it. A failed call stops the script through `fail` with prefix `canary` and the message `cannot read <group> with --unmask; the btm role needs logs:Unmask`.
   5. BtmTable (`BtmTableName` from `stackOutputs`): `aws dynamodb scan --profile btm --table-name <table> --output json`; skip the items whose `pk` is `PLAYGROUND` (the BT6 cards hold the fixed CONTRACTS 5.3.11 `tryIt` texts, which contain needles such as `test.user`, `राहुल` and `mailinator` on purpose); count, per needle, the other items where any `S` value contains it.
   6. For the group ending in `-ControlFn` (if any): the step 4 call on that group, with `--unmask` (without it the data-protection policy masks the address and the count is 0); count events containing `control.user@example.com` and print `Control: <n> lines in <group> (positive control, not counted)`.
   7. For each count above 0 print `hit: <group or table> <needle> <count>`, never the matching text. Last line `Canary: <total> hits`; exit code 1 when the total is above 0.
5. **`scripts/kill-switch.ts`** (`npm run kill-switch -- [--stack <name>] [--undo] [--mode event|judging]`, prefix `kill-switch`; CONTRACTS 7.4):
   1. `loadEnvLocal`, `stackFrom`, `accountGuard`. Functions: the `describe-stack-resources` call of rule 4 step 2, with `ResourceType=='AWS::Lambda::Function'`.
   2. **Pause** (no `--undo`): for each function `aws lambda put-function-concurrency --profile btm --function-name <f> --reserved-concurrent-executions 0`. Then run `node scripts/deploy.ts --stack <stack> --mode paused` with the same Node binary (`process.execPath`) through `execFileSync` with an argument array, its output shown as it runs. Then `aws lambda get-function-concurrency` for each; any function without `ReservedConcurrentExecutions: 0` gets `put-function-concurrency` again (UNVERIFIED whether a deploy resets it). Print `Paused <stack>`. If the deploy fails, stop through `fail` with prefix `kill-switch` and the message `functions are stopped (reserved concurrency 0) but the paused deploy failed; see the output above`.
   3. **Undo** (`--undo`): deploy with `--mode <mode>` (default `event`), then `aws lambda delete-function-concurrency --profile btm --function-name <f>` for each; print `Unpaused <stack>`. If the deploy fails, stop through `fail` with prefix `kill-switch` and the message `the unpause deploy failed; functions are still stopped (reserved concurrency 0); see the output above`, before any `delete-function-concurrency` call.
6. **`docs/DEPLOY.md`**: add section 11 "Kill switch" (the two commands, what 429 means, who may run it on `btm-live`: Sachin or Yuvraj, and the plan §13.3 item 7 fallback `sam delete --stack-name btm-live --profile btm --region ap-southeast-2` per RECOVERY.md section 3) and section 12 "Canary" (command, expected last line, what a `hit:` line means: stop recording and tell Yuvraj).

**Tests.**
- `apps/darwaza-api/test/control.test.ts` (rows decided in this plan, not in CONTRACTS). It imports `handler` from `../src/control.ts`. Each test mocks the `error` method of the `console` object with `t.mock.method` and a no-op implementation, and reads the call count and arguments from the mock that call returns (its `mock.calls`). The test never writes `console.error` itself: `no-console` applies to test files, and only `src/control.ts` has it off (CONTRACTS 2.4).

| Name | Input | Exact expected output |
|---|---|---|
| CO1 | `handler({ email: 'control.user@example.com' })` | resolves `{ statusCode: 404, body: '{"code":"NO_SUCH_ID","message":"No account with this email"}' }`; the `error` mock called once, with the arguments `'Sign-in failed: no account for'` and `'control.user@example.com'` |
| CO2 | `handler({} as { email: string })` (an event with no `email`; the type assertion only satisfies the CONTRACTS 4.9 signature) | resolves the same object; no throw |

- Deployed checks (you run them; R31). The commands for DPR1, DPR2, KS3, LV1 and LV6 are in the block under the table.

| Name | Input | Exact expected output |
|---|---|---|
| DPR1 | after `npm run deploy` on `btm-yuvraj`: the DPR1 command | `btm-data-protection`, then `2` |
| DPR2 | a capitals sign-in on `btm-yuvraj`; 10 minutes later the DPR2 command with `G=/aws/lambda/btm-yuvraj-AppFn` | `[]` or only `0.0` values |
| CAN1 | `npm run canary -- --stack btm-yuvraj` | no `hit:` line; last line `Canary: 0 hits`; exit code 0 |
| KS1 | `npm run kill-switch -- --stack btm-yuvraj` | last line `Paused btm-yuvraj` |
| KS2 | the DEPLOY.md `curl` sign-in against `btm-yuvraj` | status 429, body `{"message":"Too Many Requests"}` |
| KS3 | the KS3 command (AppFn of `btm-yuvraj`) | `{ "ReservedConcurrentExecutions": 0 }` |
| KS4 | `npm run kill-switch -- --stack btm-yuvraj --undo`, then the KS2 `curl` | `Unpaused btm-yuvraj`; then 404 `NO_SUCH_ID` with an `x-btm-*` header |
| KS5 | KS3 again | `{}` |
| LV1 | on `btm-live` after A-T14b's redeploy from `main`: the LV1 commands (read `ControlFnName`, then the CONTRACTS 4.9 `aws lambda invoke`, then `cat /tmp/control-out.json`) | `{"statusCode":404,"body":"{\"code\":\"NO_SUCH_ID\",\"message\":\"No account with this email\"}"}` |
| LV2 | `aws logs tail /aws/lambda/btm-live-ControlFn --profile btm --since 15m` | the `Sign-in failed` line with the address masked (asterisks, no `control.user`) |
| LV3 | 10 minutes after LV1: the DPR2 command with `G=/aws/lambda/btm-live-ControlFn`, then again with `G=/aws/lambda/btm-live-AppFn` | ControlFn: a `Sum` of at least `1.0`; AppFn: `[]` or only `0.0` |
| LV4 | `npm run canary -- --stack btm-live` | `Control: <n ≥ 1> lines in /aws/lambda/btm-live-ControlFn (positive control, not counted)`; last line `Canary: 0 hits` |
| LV5 | `aws cloudwatch describe-alarms --profile btm --alarm-name-prefix btm-live- --query "MetricAlarms[].AlarmName" --output text` | the five names of rule 2 |
| LV6 | the LV6 commands (read the `AlarmTopic` ARN, then list its subscriptions) | three ARNs, none `PendingConfirmation` (each person clicks the AWS confirmation email) |
| LV7 | AWS console → CloudWatch → Metrics (not a dashboard): `LogEventsWithFindings` for the ControlFn and AppFn groups, math `FILL(m1, 0)` and `FILL(m2, 0)`, last 1 hour | one screenshot for the video (2:05–2:20), then close the tab |

Commands for the rows above (Mac, zsh; you paste them one row at a time). Function names are generated by CloudFormation, so KS3 and LV1 read them first; the topic ARN is the `AlarmTopic` resource's physical id (there is no output for it).

```sh
# DPR1
aws logs get-data-protection-policy --profile btm --log-group-identifier /aws/lambda/btm-yuvraj-AppFn --query policyDocument --output text | jq -r '.Name, (.Statement | length)'

# DPR2 (set G first; LV3 runs it with the btm-live groups)
G=/aws/lambda/btm-yuvraj-AppFn
aws cloudwatch get-metric-statistics --profile btm --namespace AWS/Logs --metric-name LogEventsWithFindings --dimensions Name=LogGroupName,Value="$G" --start-time "$(date -u -v-20M +%Y-%m-%dT%H:%M:%SZ)" --end-time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" --period 300 --statistics Sum --query "Datapoints[].Sum"

# KS3 (KS5 runs it again)
APP_FN=$(aws cloudformation describe-stack-resource --profile btm --stack-name btm-yuvraj --logical-resource-id AppFn --query StackResourceDetail.PhysicalResourceId --output text)
aws lambda get-function-concurrency --profile btm --function-name "$APP_FN"

# LV1
CONTROL_FN=$(aws cloudformation describe-stacks --profile btm --stack-name btm-live --query "Stacks[0].Outputs[?OutputKey=='ControlFnName'].OutputValue" --output text)
aws lambda invoke --profile btm --function-name "$CONTROL_FN" --cli-binary-format raw-in-base64-out --payload '{"email":"control.user@example.com"}' /tmp/control-out.json
cat /tmp/control-out.json

# LV6
TOPIC=$(aws cloudformation describe-stack-resource --profile btm --stack-name btm-live --logical-resource-id AlarmTopic --query StackResourceDetail.PhysicalResourceId --output text)
aws sns list-subscriptions-by-topic --profile btm --topic-arn "$TOPIC" --query "Subscriptions[].SubscriptionArn" --output text
```

**Steps.**
- [ ] **Part Y-T10a.** The AI writes rule 1 into `template.yaml` (a config commit first: AGENTS R25 item 1, so this is not a card-versus-AGENTS conflict). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T10a: data protection on every log group
Changed:
- template.yaml: DataProtectionPolicy btm-data-protection (audit and redact statements) on the AppFn, BtmApiFn and AnalyzeFn log groups
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; rule 1 checked by reading; you run sam validate --lint -> ends with "is a valid SAM Template", no lint errors
Please run:
  git add template.yaml
  git status
  git commit -m "chore(template): Y-T10a data protection on every log group"
  git push -u origin y/Y-T10a-cloudwatch
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] After you push COMMIT 1 and before you reply "committed", you deploy `btm-yuvraj` from this branch's clean tree (your own stack): `npm run deploy` (deploy.ts refuses a dirty tree, CONTRACTS 7.4; the AI writes nothing while it waits). Reply "committed" once it prints `Deployed btm-yuvraj at <sha>`. Then DPR1, and start DPR2 (the 10-minute wait begins now).
- [ ] The AI writes CO1, CO2 and a `control.ts` stub that throws `'not implemented'`; typecheck and lint exit 0; CO1 and CO2 fail. (This test commit follows the template commit; that is not a conflict with AGENTS R25.) **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T10a: ControlFn reply tests
Changed:
- apps/darwaza-api/test/control.test.ts: CO1, CO2 (the console error method mocked with t.mock.method)
- apps/darwaza-api/src/control.ts: handler stub with the CONTRACTS 4.9 signature
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> CO1, CO2 fail with "not implemented"; every other row passes
Please run:
  git add apps/darwaza-api/src/control.ts apps/darwaza-api/test/control.test.ts
  git status
  git commit -m "test(darwaza-api): Y-T10a pin the ControlFn reply"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 (CO1, CO2). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T10a: ControlFn, a stock sign-in failure
Changed:
- apps/darwaza-api/src/control.ts: handler calls console.error once and resolves the 404 NO_SUCH_ID reply; never throws
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> CO1, CO2 pass
Please run:
  git add apps/darwaza-api/src/control.ts
  git status
  git commit -m "feat(darwaza-api): Y-T10a ControlFn, a stock sign-in failure"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes rule 2 into `template.yaml`; you run `sam validate --lint`. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T10a: ControlFn, metric filter, alarms and SNS
Changed:
- template.yaml: the IsLive resources of rule 2 (ControlFn and its log group, BtmCrashMetricFilter, AlarmTopic, three subscriptions, five alarms, output ControlFnName); the top-level cfn-lint ignore setting removed
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> CO1, CO2 pass, ℹ fail 0; npm run check -> exit 0; you run sam validate --lint -> ends with "is a valid SAM Template", no lint errors
Please run:
  git add template.yaml
  git status
  git commit -m "chore(template): Y-T10a ControlFn, metric filter, alarms and SNS"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 09:40, you run `npm run check` and open the Y-T10a PR with `gh pr create --base main --web`. If COMMIT 4 is not done by 09:40, open it after COMMIT 3 and push COMMIT 4 to the open PR. Fill in the whole description before you click Create (the Done-when lines, DPR1 and the latest `npm run check` output); post later output (DPR2) as a PR comment, because an edit of the title or body re-runs CI. Ask Sachin to approve after your last push; merge by 10:00. Post "Y-T10a merged" in the team chat. A-T14b's first step then redeploys `btm-live` from `main` (about 10:00); Sachin posts `Deployed btm-live at <sha>` (the wait and its deadlines are in Before you start). Everyone confirms the SNS email. Then you run LV1 (LV3 needs the 10-minute wait).
- [ ] **Part Y-T10b** (10:00, whether or not Y-T10a has merged). If Y-T10a has merged, you run `git fetch origin`, then `git switch -c y/Y-T10b-canary-kill-switch origin/main`, then `npm ci`. If it is still open: **Stack on `y/Y-T10a-cloudwatch`**: `git switch -c y/Y-T10b-canary-kill-switch y/Y-T10a-cloudwatch`, then `npm ci`; when Y-T10a merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T10a merged`. The AI writes rule 4; typecheck and lint exit 0. You run CAN1. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T10b: canary over logs and BtmTable
Changed:
- scripts/canary.ts: rule 4 steps 1 to 7; prints counts only, last line Canary: <total> hits
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0, no problems; you run CAN1 -> no hit: line, Canary: 0 hits, exit code 0
Please run:
  git add scripts/canary.ts
  git status
  git commit -m "feat(scripts): Y-T10b canary over logs and BtmTable"
  git push -u origin y/Y-T10b-canary-kill-switch
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] You run LV4 from this branch after COMMIT 1 and after LV1 (the canary only reads; LV1's invoke is its positive control).
- [ ] The AI writes rule 5; typecheck and lint exit 0. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T10b: kill switch with undo
Changed:
- scripts/kill-switch.ts: rule 5 pause and undo, with the CONTRACTS 7.4 last lines
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0
Please run:
  git add scripts/kill-switch.ts
  git status
  git commit -m "feat(scripts): Y-T10b kill switch with undo"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] After you push COMMIT 2 and before you reply "committed", you run KS1 to KS5 on this clean tree: the kill switch deploys through `deploy.ts`, which refuses a dirty tree (CONTRACTS 7.4), and the AI writes nothing while it waits. Keep the last line of each row for the PR. If a row fails, paste its output to the AI with your "committed"; it fixes rule 5 and stops with a block in the CHECKPOINT 2 format headed `CHECKPOINT 2 fix of Y-T10b: kill switch fix` (Changed: `scripts/kill-switch.ts`; commit message `fix(scripts): Y-T10b kill switch`); you commit and push it, rerun the failed rows on the clean tree, then reply "committed".
- [ ] By 10:25, and only once Y-T10a has merged and you have merged `origin/main` into this branch, open the Y-T10b PR with `gh pr create --base main --web`; if COMMIT 3 is not done by then, push it to the open PR. If Y-T10a has not merged by 10:15, ask Sachin in the team chat to approve it now; open the Y-T10b PR as soon as it merges and you have merged `origin/main` into this branch. Fill in the whole description before you click Create (CAN1 and the latest `npm run check` output). Post KS1 to KS5's last lines as a PR comment (an edit of the title or body re-runs CI).
- [ ] The AI writes rule 6. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T10b: kill switch and canary steps
Changed:
- docs/DEPLOY.md: section 11 Kill switch and section 12 Canary
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm run check -> exit 0; DEPLOY.md sections 11 and 12 match rule 6 by reading
Please run:
  git add docs/DEPLOY.md
  git status
  git commit -m "docs(docs): Y-T10b kill switch and canary steps"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Between Y-T10b checkpoints, once `btm-live` is redeployed: LV2, LV3, LV5, LV6, LV7. LV1 to LV7 are done by 10:45 (if `btm-live` is late, see Before you start).
- [ ] You run `npm run check`; ask Sachin to approve after your last push and the KS comment; merge by 10:45.

**Done when.**
- Y-T10a: CO1, CO2, DPR1, DPR2 as expected; `sam validate --lint` passes; PR open by 09:40; merged by 10:00.
- Y-T10b: CAN1 as expected; KS1 to KS5 as expected on the clean tree after COMMIT 2, their last lines in a PR comment; PR open by 10:25; merged by 10:45.
- Both: LV1 to LV7 on `btm-live` by 10:45, before S1 at 11:00 (or posted as open at S1 if `btm-live` was not redeployed by 10:40); the LV7 screenshot saved outside the repo.

**Do NOT.**
- Turn on Live Tail, create a dashboard, or run Logs Insights (plan §13.6 rule 8).
- Print a matched value in the canary, or an account id anywhere (R37).
- Give ControlFn any table access, route, or environment variable other than the `Globals` ones (`NODE_OPTIONS`, `GIT_SHA`; CONTRACTS 7.2).
- Invoke ControlFn more than twice during Y-T10a and Y-T10b (JOB-TAKES take 3 and its retakes are exempt), or with any address other than the one in CONTRACTS 4.9 (see If stuck for the one fallback).
- Run the kill switch on `btm-live` as a test, or on any stack from a dirty tree.

**If stuck (after 2 failed attempts).**
- LV3 shows no finding for ControlFn: the Dec 15 drill told you whether the EmailAddress detector ignores `@example.com` (plan §12). If it does, invoke ControlFn once with the plan's fictional persona `Tanvi.Rathod@Outlook.com` (the same persona as the video's right-hand line) and change the canary's control address to it in a `fix(scripts): Y-T10b control address` commit. Never use a real address.
- The Name detector produces findings on AppFn lines (DPR2 above 0): plan §12 fallback, keep the EmailAddress identifier only, in both statements, in a `fix(template)` commit.
- `filter-log-events --unmask` is denied: post the exact error name to Sachin (account owner); until fixed, run the canary on BtmTable only and say so in the PR.
- The `requests-*` alarms stay `INSUFFICIENT_DATA` after traffic: run `aws cloudwatch list-metrics --profile btm --namespace AWS/ApiGateway --metric-name Count` and add the `Stage` dimension it shows (UNVERIFIED which dimensions HTTP APIs emit without detailed metrics).
- KS1 prints `kill-switch: functions are stopped (reserved concurrency 0) but the paused deploy failed`: if the deploy line above it is the dirty-tree message, commit or stash first, then run KS4's undo and KS1 again on the clean tree. Never leave `btm-yuvraj` paused.
- `sam validate --lint` lists `W8001` after COMMIT 4: a condition of CONTRACTS 7.1 still has no user. For `IsLive`, check rule 2's settings against the template; for `UseCdn`, put the setting back as rule 2 says. Never delete a 7.1 parameter or condition.

**Prompt for your AI (paste as is)**
```text
Task Y-T10a, or Y-T10b (I say which; the card above). Do only the part I name. Read AGENTS.md and the
"Global constraints" section of docs/PLAN-Y-capture.md; no .github/instructions file covers
apps/darwaza-api, scripts or template.yaml. Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the
start of section 4, and sections 2.4, 2.6, 2.7, 4.9 (ControlFn), 6.1, 7.1, 7.3 and 7.4 (guard.ts,
deploy.ts, the canary and kill-switch rows, the dirty-tree rule). Open another section of
docs/CONTRACTS.md only if this card names it.
The code builds on scripts/guard.ts and scripts/deploy.ts
(read only) and on template.yaml (never its CDN block); in Y-T10b also read docs/DEPLOY.md (sections 11 and 12 go after its last section) and docs/RECOVERY.md section 3 (read only). plan.md is outside the repo: never read it; the
card holds the plan facts you need.
Touch only the files the card lists for that part. Work in the card's Steps order. template.yaml
changes follow the card's settings lists exactly.
control.test.ts mocks the error method of console with t.mock.method and reads the returned mock's
calls; it never writes console.error itself (no-console). CO2 passes {} as { email: string }.
canary.ts and kill-switch.ts use guard.ts, execFileSync with argument arrays only (R40), and print
exactly the card's lines; the canary prints counts, never matched text. Give every JSON.parse of aws
output a type assertion (CONTRACTS 2.4).
Y-T10a starts with its template commit and Y-T10b has no unit-test commit; that is not a conflict with
AGENTS R25 (item 1).
Run npm run typecheck, npm run lint and (in Y-T10a) npm test -w @btm/darwaza-api before each checkpoint
and put each result on the Checked line. If I reply "committed. Y-T10a merged", I merged main into the
branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
You never run aws, sam, npm run deploy, canary or kill-switch (R31): print them for me.
After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T11a and Y-T11b: scrubber and BtmFormatter (Sat 11:00–13:00 · two PRs, ~60 min each · PR titles "Y-T11a scrubber" and "Y-T11b BtmFormatter")

**STRETCH: start only after gate S1.** Stretch item 0.

**Why.** Apps log. A stock logger would put raw values into CloudWatch (plan §12, first risk row). The scrubber turns registered values and common patterns into fingerprint tokens, and `BtmFormatter` is the Powertools formatter that uses it and keeps the last 50 records for the capsule's `logs`.

**Parts (split card; see "Split cards" under Tasks).**
- **Y-T11a** (11:00–12:00, branch `y/Y-T11a-scrubber`): rules 1 to 3, COMMIT 1 to 3; SC1 to SC7, SR1 to SR4. Its PR opens by 11:40; merged by 12:00.
- **Y-T11b** (12:00–13:00, branch `y/Y-T11b-formatter`): from `origin/main` if Y-T11a has merged, else **Stack on `y/Y-T11a-scrubber`** (step "Part Y-T11b"; it needs `createScrubber` and the Powertools dependency). Rules 4 and 5, its own COMMIT 1 to 4; BF1 to BF5, TM13. Its PR opens by 12:40, and only after Y-T11a merges; merged by 13:00.

**Before you start.** S1 passed. `git fetch origin`, then `git switch -c y/Y-T11a-scrubber origin/main`, then `npm ci`. Fallback: if Y-T11b is not green by 13:00, drop it; Y-T11a (the dependency and the scrubber) stays merged, and capsules keep `logs: []`, which is correct (CONTRACTS 3.5).

**Files (touch only these).**
- Y-T11a: `packages/node/package.json`, `package-lock.json`, `packages/node/src/scrubber.ts`, `packages/node/test/scrubber.test.ts`.
- Y-T11b: `packages/node/src/powertools.ts`, `packages/node/src/with-time-machine.ts`, `packages/node/src/index.ts` (one line: `powertools`), `packages/node/test/powertools.test.ts`, `packages/node/test/with-time-machine.test.ts`.

**Interfaces.**
- Consumes: CONTRACTS 4.2 `scrubber.ts` and `powertools.ts`, 3.5 `CapsuleLogLine`, 3.12 `LOG_RING_MAX_RECORDS`, `LOG_RING_MAX_BYTES`, `SECRET_FIELD_RE`, `DROPPED`; `fingerprint`, `describeShort`, `signatureOfError`.
- Produces: `createScrubber` (Y-T11a, 12:00), `BtmFormatter` (Y-T11b, 13:00) (4.2).
- **Scope: Internal choice (Yuvraj's; not in CONTRACTS)** (your own choice, not a missing contract item; use it as written and name it in the PR description): library and tests only. No Darwaza file logs on Saturday, because AGENTS R16 and CONTRACTS 2.4 make `writeLogLine` the only stdout writer in Lambda code. Letting Darwaza log through `BtmFormatter` needs a `contract:` PR first (open question).

**Behaviour.**
1. **Install** (you run it): `npm install --save-exact -w @btm/node @aws-lambda-powertools/logger@2.37.0`. Then `git diff package-lock.json | grep hasInstallScript` prints nothing new, and `git diff package-lock.json | grep '"resolved"'` lists only `@aws-lambda-powertools/*` packages and their dependencies; paste that list into the PR description.
2. **Typings check.** `grep -rn "abstract formatAttributes\|formatError" node_modules/@aws-lambda-powertools/logger/lib --include=*.d.ts | head` must show the two methods of CONTRACTS 4.2. If they differ, follow the typings and write the difference in the PR (10.5 item 4).
3. **`createScrubber()`**: CONTRACTS 4.2 `register` and `scrub` rules exactly; a new object per call, with no shared state. `register` skips strings under 3 code points (count code points, not UTF-16 units). Replacement in step 1 is plain text, not a regular expression built from the value.
4. **`BtmFormatter`**, CONTRACTS 4.2, plus:
   - the scrubber is the current context's `scrubber`; outside an invocation it is one module-level scrubber made by `createScrubber` with nothing registered (patterns only);
   - `timestamp` is the ISO string of `attributes.timestamp`;
   - attribute values: strings scrubbed, objects and arrays walked, keys matching `SECRET_FIELD_RE` replaced by `DROPPED`, numbers, booleans and `null` kept;
   - the ring entry has `t` (milliseconds from `ctx.timeEpoch` to now, never below 0), `level`, and the scrubbed `message` and `attrs`: the same text as the line Powertools prints (to stdout for `info`, to stderr for `warn` and `error`), with secrets as `[DROPPED]`, never a raw value. `fakeCapsule` copies `raw.logs` unchanged (CONTRACTS 4.4 step 8), so this is where Y-T11b puts scrubber tokens (not stand-ins) into the capsule's log lines (CONTRACTS 4.4 step 8 and 10.5). Then the oldest entries are dropped until there are at most `LOG_RING_MAX_RECORDS` and the UTF-8 lengths of their JSON add up to at most `LOG_RING_MAX_BYTES`.
5. **`with-time-machine.ts`.** Each invocation's context gets its own new scrubber from `createScrubber`. Before the app runs, read the reduced event's body once with `readJsonBody` at `CAPSULE_MAX_BYTES` (CONTRACTS 4.1 `http.ts`), or `null` when that throws: the same value the file already stores as `RawCapture.request.body` (CONTRACTS 3.5, 4.2 `with-time-machine.ts` step 6.3). Only when it is a JSON object, `register` each top-level string field whose `options.valueKinds` kind is `email` (as `'email'`) or `text` (as `'text'`); any other body registers nothing. The capture reuses that body; it is never read twice.

**Tests.** Tests import the code under test from `../src/scrubber.ts` and `../src/powertools.ts` (with the `.ts` extensions); `with-time-machine.test.ts` keeps its existing imports. SC1 to SC7 copied from CONTRACTS 4.2 (`scrubber.test.ts`). Rows decided in this plan, not in CONTRACTS:

| Name | Input | Exact expected output |
|---|---|---|
| SR1 | `register('Tanvi.Rathod@Outlook.com', 'email')`; `scrub('Tanvi')` | `'‹text: 5 chars · 1 capital›'` |
| SR2 | `register('ab', 'text')`; `scrub('ab x')` | `'ab x'` |
| SR3 | `register('Kiran Rao', 'text')`; `scrub('Kiran Rao arrived')` | `'‹text: 9 chars · 2 capitals› arrived'` (the whole value wins over its tokens) |
| SR4 | two scrubbers; register `'Rathod'` in the first; `second.scrub('Rathod')` | `'Rathod'` (no shared state) |

`powertools.test.ts`: `logger` is a Powertools `Logger` with `serviceName` `'test'` and a new `BtmFormatter` as its `logFormatter`; stdout and stderr are captured by mocking both `process.stdout.write` and `process.stderr.write` with `t.mock.method` (Powertools 2.37.0 prints `info` to stdout and `warn`, `error` and `critical` to stderr, one `write` call per log: the JSON line followed by `\n`); BF1 and BF2 read their line from the stdout mock, BF3 from the stderr mock; each mock keeps the string chunks that start with `{` and passes every other chunk to a copy of the original `write` bound to its stream (the test runner's own output also goes through `process.stdout.write`, and swallowing it hides other rows' results); `CTX` is the `InvocationContext` `{ traceId: '4bf92f3577b34da6a3ce929d0e0e4736', spanId: '00f067aa0ba902b7', timeEpoch: 1797517800000, tz: ':UTC', options: { app: 'darwaza', captureCodes: ['NO_SUCH_ID'], tables: {} }, dbCalls: [], logs: [], scrubber: <a new createScrubber() on which register('Tanvi.Rathod@Outlook.com', 'email') was called> }`. Each row that uses `CTX` builds its own new one, so no row sees another row's `logs`.

| Name | Input | Exact expected output |
|---|---|---|
| BF1 | inside `runInContext(CTX, ...)`: `logger.info('No account for Tanvi.Rathod@Outlook.com', { password: 'x', note: 'Rathod' })` | the parsed line has `level` `'INFO'`, `message` `'No account for ‹email: 24 chars · 3 capitals›'`, `password` `'[DROPPED]'`, `note` `'‹text: 6 chars · 1 capital›'`, `btmRef` `'4bf92f3577b34da6a3ce929d0e0e4736'`, `timestamp` matching `/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/`; the line contains none of `Tanvi`, `Rathod`, `Outlook` |
| BF2 | outside any context: `logger.info('mail ravi.k@example.org now')` | `message` `'mail ‹email› now'`, `btmRef` `null` |
| BF3 | inside `CTX`: `logger.error('failed', new TypeError('secret-marker'))` | the line is on stderr (the stdout mock is not called); its error attribute (key `error` in Powertools v2) is `{ name: 'TypeError', signature: <starts with 'TypeError @ '> }`; the line does not contain `secret-marker` |
| BF4 | inside `CTX`: 55 calls `logger.info('line ' + i)`, `i` = 0 to 54 | `CTX.logs.length === 50`; `CTX.logs[0].message === 'line 5'`; every entry has `level` `'INFO'` and `t >= 0` |
| BF5 | inside a new `CTX`: 3 calls `logger.info('x'.repeat(8000))` | `CTX.logs.length === 2` |
| TM13 | `with-time-machine.test.ts`, TM12's request; the app runs `logger.info('No account for ' + email)` with a logger built in that file as in `powertools.test.ts` (`serviceName` `'test'`, a new `BtmFormatter` as `logFormatter`), then throws `NO_SUCH_ID`; real `fakeCapsule`; writer `stored`. In TM13 only, the `process.stdout.write` mock keeps every string chunk that starts with `{` (the `BTM_` lines and the Powertools line; Powertools prints `info` to stdout) and still passes every other chunk to the bound copy of the original `write`, as in the setup (the test runner sends its own results through `process.stdout.write` as non-string chunks, and swallowing them hides other rows' results); the Powertools line is the kept chunk whose JSON has a `message` key | the Powertools line has `message` `'No account for ‹email: 21 chars · 3 capitals›'`; the recorded `raw.logs.length === 1` and `raw.logs[0].message === 'No account for ‹email: 21 chars · 3 capitals›'`; the capsule given to the writer has `logs.length === 1`, and its JSON with a replacer that drops the key `sceneFacts` contains neither `Test` nor `User` (case-sensitive), and its whole JSON contains no `test.user` (case-insensitive) (the CONTRACTS 3.5 fact name `domainIsReservedOrTest` contains `Test` once Y-T12 fills `sceneFacts`) |

**Steps.**
- [ ] **Part Y-T11a.** On the branch `y/Y-T11a-scrubber`, you run rule 1 and rule 2. This is a dependency change, so there is no test commit first (AGENTS R25 item 1; not a card-versus-AGENTS conflict). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T11a: Powertools logger 2.37.0
Changed:
- packages/node/package.json: @aws-lambda-powertools/logger 2.37.0, exact
- package-lock.json: the Powertools packages and their dependencies only
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; you ran rule 1 -> git diff package-lock.json | grep hasInstallScript prints nothing new; the "resolved" lines list only @aws-lambda-powertools/* packages and their dependencies (list pasted into the PR); rule 2 -> both methods found in the typings
Please run:
  git add packages/node/package.json package-lock.json
  git status
  git commit -m "chore(node): Y-T11a add Powertools logger 2.37.0"
  git push -u origin y/Y-T11a-scrubber
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes tests SC1 to SC7 and SR1 to SR4 and a `createScrubber` stub that throws `'not implemented'`; typecheck and lint exit 0; the new rows fail. (This test commit follows the dependency commit; that is not a conflict with AGENTS R25.) **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T11a: scrubber tests with a stub
Changed:
- packages/node/test/scrubber.test.ts: SC1–SC7, SR1–SR4
- packages/node/src/scrubber.ts: createScrubber stub next to the Scrubber interface
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> SC and SR rows fail with "not implemented"; every other row passes
Please run:
  git add packages/node/src/scrubber.ts packages/node/test/scrubber.test.ts
  git status
  git commit -m "test(node): Y-T11a pin the scrubber tables"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 (SC1 to SC7, SR1 to SR4). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T11a: scrubber
Changed:
- packages/node/src/scrubber.ts: createScrubber with the CONTRACTS 4.2 register and scrub rules; plain-text replacement, no shared state
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (SC1–SC7, SR1–SR4 pass); npm run check -> exit 0
Please run:
  git add packages/node/src/scrubber.ts
  git status
  git commit -m "feat(node): Y-T11a scrubber"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 11:40, you run `npm run check` and open the Y-T11a PR with `gh pr create --base main --web`; if COMMIT 3 is not done by then, open it after COMMIT 2 and push COMMIT 3 to the open PR. Fill in the whole description before you click Create (the installed version, the "resolved" list, the typings check and the latest `npm run check` output); post later output as a PR comment, because an edit of the title or body re-runs CI. Ask Sachin to approve after your last push (`package-lock.json` is a protected path); merge by 12:00 and post "Y-T11a merged".
- [ ] **Part Y-T11b** (12:00). If Y-T11a has merged, you run `git fetch origin`, then `git switch -c y/Y-T11b-formatter origin/main`, then `npm ci`. If it is still open: **Stack on `y/Y-T11a-scrubber`**: `git switch -c y/Y-T11b-formatter y/Y-T11a-scrubber`, then `npm ci`; when Y-T11a merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T11a merged`. If Y-T11a is not merged by 12:15, ask Sachin in the chat to approve it now. The AI writes tests BF1 to BF5, a `BtmFormatter` stub and its `index.ts` line; typecheck and lint exit 0; BF1 to BF5 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T11b: BtmFormatter tests with a stub
Changed:
- packages/node/test/powertools.test.ts: BF1–BF5
- packages/node/src/powertools.ts: BtmFormatter stub with the CONTRACTS 4.2 methods
- packages/node/src/index.ts: one re-export line (powertools)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> BF1–BF5 fail with "not implemented"; every other row passes
Please run:
  git add packages/node/src/powertools.ts packages/node/src/index.ts packages/node/test/powertools.test.ts
  git status
  git commit -m "test(node): Y-T11b pin the BtmFormatter table"
  git push -u origin y/Y-T11b-formatter
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 4 (BF1 to BF5). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T11b: BtmFormatter and the log ring
Changed:
- packages/node/src/powertools.ts: formatAttributes, formatError, and the ring of scrubbed entries on ctx.logs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> BF1–BF5 pass
Please run:
  git add packages/node/src/powertools.ts
  git status
  git commit -m "feat(node): Y-T11b BtmFormatter and the log ring"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes TM13; typecheck and lint exit 0; TM13 fails. (Not a conflict with AGENTS R25: TM13 is rule 5's own test-first commit; COMMIT 4 makes it pass.) **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T11b: scrubbed capsule logs test
Changed:
- packages/node/test/with-time-machine.test.ts: TM13
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> TM13 fails; every other row passes
Please run:
  git add packages/node/test/with-time-machine.test.ts
  git status
  git commit -m "test(node): Y-T11b pin scrubbed capsule logs"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 5 (TM13). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T11b: register raw values per invocation
Changed:
- packages/node/src/with-time-machine.ts: a new scrubber per invocation; email and text body fields registered before the app runs
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> ℹ fail 0 (TM13 and every earlier TM row pass); npm run check -> exit 0
Please run:
  git add packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T11b register raw values per invocation"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 12:40, and only once Y-T11a has merged and you have merged `origin/main` into this branch, you run `npm run check` and open the Y-T11b PR with `gh pr create --base main --web`; push any later checkpoint to the open PR. Fill in the whole description before you click Create; post later output as a PR comment. Ask Sachin to approve after your last push; merge by 13:00.

**Done when.**
- Y-T11a: SC1 to SC7 and SR1 to SR4 pass; `npm run check` exits 0; the PR records the installed Powertools version, the "resolved" list and the typings check; PR open by 11:40; merged by 12:00.
- Y-T11b: BF1 to BF5, TM13 and every earlier TM row pass; `npm run check` exits 0; PR open by 12:40; merged by 13:00.

**Do NOT.** Import Powertools anywhere but `packages/node/src/powertools.ts` and the two test files `packages/node/test/powertools.test.ts` and `packages/node/test/with-time-machine.test.ts` (each builds its own `Logger`, as the Tests say); add any other dependency; log through Powertools from Darwaza or BTM Lambda code; build a `RegExp` from a registered value; keep a scrubber or a context between invocations.

**If stuck (after 2 failed attempts).**
- TM13 fails only on the capsule's `logs` (the Powertools line is right): the ring entry still holds a raw value. Fix rule 4 in `powertools.ts` so the entry holds the scrubbed `message` and `attrs`. `fakeCapsule` copies `raw.logs` unchanged (CONTRACTS 4.4 step 8), so the fix is yours, on this branch; nothing waits on Sachin. Never skip TM13 (R45).
- The base class methods differ from CONTRACTS: follow the 2.37.0 typings (rule 2) and keep the output keys of rule 4.
- BF3 captures nothing: Powertools 2.37.0 prints `warn`, `error` and `critical` to stderr, not stdout. Read BF3's line from the `process.stderr.write` mock; never change the formatter or the logger to print it to stdout.
- 12:45 and BF is red: take the fallback in "Before you start".

**Prompt for your AI (paste as is)**
```text
Task Y-T11a, or Y-T11b (I say which; the card above). Do only the part I name. STRETCH 0, started
after S1. Read AGENTS.md and the "Global constraints" section of docs/PLAN-Y-capture.md; no
.github/instructions file covers packages/node. Then read docs/CONTRACTS.md section 0, rules G1 to G7 at
the start of section 4, and sections 2.4, 2.5, 2.8, 3.2 (FieldKind), 3.5 (CapsuleLogLine, RawCapture),
3.10, 3.12, 4.1 (http.ts, signature.ts, fingerprint.ts, describe.ts), 4.2 (context.ts, scrubber.ts,
powertools.ts, with-time-machine.ts), 4.4 step 8 and 10.5 item 4. Open another section of
docs/CONTRACTS.md only if this card names it.
The code builds on packages/node/src (scrubber.ts holds the
Scrubber interface; context.ts, with-time-machine.ts) and packages/node/test/with-time-machine.test.ts.
Touch only the files the card lists for that part. I run the npm install myself (rule 1); you never run npm install (R39).
Check the installed Powertools typings first and tell me if they differ from CONTRACTS 4.2.
Copy SC, SR, BF and TM13 exactly. Never build a RegExp from a registered value; never log the raw value.
The log ring keeps the scrubbed message and attrs, never a raw value. Powertools is imported only in
src/powertools.ts and the two test files the card names.
Y-T11a starts with its dependency commit, and Y-T11b's COMMIT 3 is TM13's own test-first commit; neither
is a conflict with AGENTS R25.
Run npm run typecheck, npm run lint and npm test -w @btm/node before each checkpoint and put each result
on the Checked line. If I reply "committed. Y-T11a merged", I merged main into the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
After 2 failed attempts at one error, stop (R43, R44).
```

### Y-T12: disposable check and scene facts (Sat 13:00–13:30 · ~30 min, may run to 14:15 · PR title "Y-T12 disposable check and scene facts")

**STRETCH: start only after gate S1.** Stretch item 1 (bug #6).

**Why.** Bug #6 is the honest card: sign-up rejects a domain because a stale list says it is disposable. BTM cannot reproduce it with stand-ins, so it stores yes/no facts about the real value instead (plan §4.4). Sachin's A-T15 and Samarth's B-T17 render those facts.

**Before you start.**
- **Branch.** `git fetch origin`. If Y-T11b has merged, or was dropped (its fallback), `git switch -c y/Y-T12-disposable origin/main`, then `npm ci`. If Y-T11b is green but still open at 13:00: **Stack on `y/Y-T11b-formatter`**: `git switch -c y/Y-T12-disposable y/Y-T11b-formatter`, then `npm ci` (both cards add a line to `packages/node/src/index.ts` and change `with-time-machine.ts`). When Y-T11b merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T11b merged`. Open this PR only after Y-T11b has merged (or was dropped) and you have merged `origin/main` in.
- **Merge order with A-T16a (CONTRACTS 1.4).** Y-T12 merges before A-T16a: both change `btm-options.ts` and BO1. Post "Y-T12 merged" in the chat the moment it merges. If Y-T12 is not merged by 13:45, Sachin merges A-T16a first. Then, at your next checkpoint after you commit and push: `git fetch origin`, `git merge --no-edit origin/main`; resolve the conflict in the IDE, keeping A-T16a's `expectations` field in `btm-options.ts` and BO1's `expectations` value, with this card's `captureCodes` and `valueLists` changes; then `git add <the conflicted files>`, `git commit --no-edit`, `git push`, `npm ci` (REPO-SETUP 6.8); reply in one message `committed. A-T16a merged`.
- **Fallback.** At 14:15, if not green, drop it and tell Sachin; the playground lists built bugs only (S2).

**Files (touch only these).** `apps/darwaza-api/package.json`, `package-lock.json`, `apps/darwaza-api/src/auth/signup.ts`, `apps/darwaza-api/src/btm-options.ts`, `apps/darwaza-api/test/signup.test.ts`, `apps/darwaza-api/test/options.test.ts`, `packages/node/src/scene-facts.ts`, `packages/node/src/with-time-machine.ts`, `packages/node/src/index.ts` (one line: `scene-facts`), `packages/node/test/scene-facts.test.ts`, `packages/node/test/with-time-machine.test.ts` (TM12 only, the card-directed test change in COMMIT 2).

**Interfaces.** Consumes CONTRACTS 4.2 `scene-facts.ts` and `context.ts` (`RawDbCall`), 4.9 `signUp` step 2 and `btmOptions`, 5.3.1, 2.2 rule 6, 3.5 `SceneFacts` and `ShadowProbe`, 3.10 (`valueKinds`, `valueLists`), 3.12 `PUBLIC_WEBMAIL_DOMAINS`, G5 (section 4 intro), and the 1.4 merge order. Produces `sceneFactsOf` (4.2) and real `sceneFacts` in capsules (A-T15, B-T17; due 13:30).

**Behaviour.**
1. **Install** (you run it): `npm install --save-exact -w @btm/darwaza-api disposable-email-domains@1.0.62`. Then check the import path of CONTRACTS 2.2 rule 6: `node --input-type=module -e "import l from 'disposable-email-domains/index.json' with { type: 'json' }; console.log(Array.isArray(l), l.includes('mailinator.com'))"` prints `true true`. If the path differs, use the one that works and write it in the PR (10.5 item 5). `hasInstallScript`: none.
2. **`signUp`** step 2 of CONTRACTS 4.9, after `BAD_NAME`: the domain is the text after the last `@` of the canonical email (`email.trim().toLowerCase()`); when the list includes it, throw `DISPOSABLE_EMAIL` (400).
3. **`btmOptions`**: `captureCodes: ['NO_SUCH_ID', 'DISPOSABLE_EMAIL']`; `valueLists` holds one rule: `name` `'disposable-domains'`, `field` `'email'`, `part` `'domain'`, and a `has` that answers whether the list includes the given domain. Nothing else changes.
4. **`sceneFactsOf(body, options, calls, probes)`**, CONTRACTS 4.2, plus these **Internal choices (Yuvraj's; not in CONTRACTS)** (your own choices, not a missing contract item; use them as written and name them in the PR description):
   - only when `body` is a JSON object; one entry per top-level key whose value is a string and whose `options.valueKinds[key]` is `'email'`;
   - all five booleans are always set for such a field;
   - `PUBLIC_WEBMAIL_DOMAINS` is a readonly tuple of string literals (CONTRACTS 3.12); test membership through a `readonly string[]` view of it, because `includes` on the tuple with a plain `string` argument is a TS2345 error;
   - the canonical value is the field's value after G5 (NFC-normalise, trim, lowercase); its domain is the text after its last `@`, and its local part the text before it; a rule's `has` gets the part its `part` names; a `has` that throws counts as `false`;
   - `domainIsReservedOrTest`: the domain ends with `.test`, `.example`, `.invalid` or `.localhost`, or equals `example.com`, `example.net` or `example.org`.
5. **`with-time-machine.ts`**: the `RawCapture`'s `sceneFacts` is no longer `{}`: it is the result of `sceneFactsOf` called with the request body the capture already stores (`RawCapture.request.body` as the capture already builds it; once Y-T11b has merged, that is the value read once before the app ran), the options, the current context's `dbCalls` and the probes of the capture (CONTRACTS 4.2 `with-time-machine.ts` step 6.3).

**Tests.** Rows decided in this plan, not in CONTRACTS. `OPTS6` = `{ app: 'darwaza', captureCodes: [], tables: {}, valueKinds: { email: 'email', name: 'text' } }` plus `valueLists` with one rule: `name` `'disposable-domains'`, `field` `'email'`, `part` `'domain'`, and a `has` that is true only for `'mailinator.com'`. `F(a, b, c, d, e)` = `{ domainIsPublicWebmail: a, domainIsReservedOrTest: b, matchedAppValueList: c, exactLookupHit: d, lowercaseLookupHit: e }`.

| Name | Input | Exact expected output |
|---|---|---|
| SN1 | `sceneFactsOf({ email: 'someone@mailinator.com' }, OPTS6, [], [])` | `{ 'request.body.email': F(false, false, true, false, false) }` |
| SN2 | `sceneFactsOf({ email: 'Test.User@Example.com' }, OPTS6, [], [])` | `{ 'request.body.email': F(false, true, false, false, false) }` |
| SN3 | `sceneFactsOf({ email: 'Tanvi.Rathod@Outlook.com' }, OPTS6, [], [])` | `{ 'request.body.email': F(true, false, false, false, false) }` |
| SN4 | `sceneFactsOf({ email: 'a.b@example.org' }, OPTS6, [], [])` | `{ 'request.body.email': F(false, true, false, false, false) }` |
| SN5 | SN2's body and `OPTS6`, `calls` = `[{ op: 'GetItem', table: 'AppTable', input: { Key: { pk: 'ACCT#x', sk: 'ACCOUNT' } }, outcome: { kind: 'found', item: { pk: 'ACCT#x', sk: 'ACCOUNT' } } }]` | `{ 'request.body.email': F(false, true, false, true, false) }` |
| SN6 | SN2, `probes` = `[{ ofCall: 0, operator: 'lower', table: 'AppTable', key: { pk: 'ACCT#x', sk: 'ACCOUNT' }, found: true, item: null }]`; then the same with `operator: 'trim'` | `lowercaseLookupHit` `true`; then `false` |
| SN7 | `body` `null`; then `{ name: 'Kiran Rao' }` | `{}`; `{}` |
| SN8 | SN1 with `has` that throws | `matchedAppValueList` `false`; no throw |
| SN9 | `JSON.stringify` of SN1's result | contains no `mailinator` and no `someone` |
| DZ15 | `app` signup, body `{"email":"someone@mailinator.com","name":"Some One"}` | rejects `DISPOSABLE_EMAIL`, 400; no fake calls |
| DZ16 | `app` signup, body `{"email":" Someone@Mailinator.com","name":"Some One"}` | rejects `DISPOSABLE_EMAIL`, 400 |
| DZ17 | DZ1 again | 201 (unchanged) |
| BO1 (replaced) | `btmOptions` | as BO1 on `main` (after any merge of `origin/main`), except `captureCodes` deep-equals `['NO_SUCH_ID', 'DISPOSABLE_EMAIL']` and `valueLists` has one rule with `name` `'disposable-domains'`, `field` `'email'`, `part` `'domain'`, whose `has('mailinator.com')` is `true` and `has('example.com')` is `false` |
| TM12 (replaced) | as TM12 on `main` (`with-time-machine.test.ts`) | as TM12, except `sceneFacts` deep-equals `{ 'request.body.email': { domainIsPublicWebmail: false, domainIsReservedOrTest: true, matchedAppValueList: false, exactLookupHit: false, lowercaseLookupHit: false } }` |

BO1 changes because this card changes the options (CONTRACTS 4.9 table); TM12 changes because rule 5 fills `sceneFacts`. BO1 and TM12 are the only edited rows.

**Steps.**
- [ ] You run rule 1 on the branch `y/Y-T12-disposable`. This is a dependency change, so there is no test commit first (AGENTS R25 item 1; not a card-versus-AGENTS conflict). **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T12: disposable-email-domains 1.0.62
Changed:
- apps/darwaza-api/package.json: disposable-email-domains 1.0.62, exact
- package-lock.json: that one package
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; you ran rule 1 -> the import-path check prints true true; no hasInstallScript
Please run:
  git add apps/darwaza-api/package.json package-lock.json
  git status
  git commit -m "chore(darwaza-api): Y-T12 add disposable-email-domains 1.0.62"
  git push -u origin y/Y-T12-disposable
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] The AI writes the tests (SN1 to SN9, DZ15 to DZ17), the `sceneFactsOf` stub and its `index.ts` line. **Card-directed test change**: it also replaces BO1 in `apps/darwaza-api/test/options.test.ts` and TM12 in `packages/node/test/with-time-machine.test.ts` with the rows above, and edits no other row (AGENTS R4, R45). Typecheck and lint exit 0; the new and replaced rows fail. (This test commit follows the dependency commit; that is not a conflict with AGENTS R25.) **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T12: scene facts and disposable check tests
Changed:
- packages/node/test/scene-facts.test.ts: SN1–SN9
- apps/darwaza-api/test/signup.test.ts: DZ15–DZ17
- apps/darwaza-api/test/options.test.ts: BO1 replaced (card-directed test change)
- packages/node/test/with-time-machine.test.ts: TM12 replaced (card-directed test change)
- packages/node/src/scene-facts.ts: sceneFactsOf stub with the CONTRACTS 4.2 signature
- packages/node/src/index.ts: one re-export line (scene-facts)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> SN1–SN9, DZ15, DZ16, BO1 and TM12 fail; DZ17 and every other row pass
Please run:
  git add packages/node/src/scene-facts.ts packages/node/src/index.ts packages/node/test/scene-facts.test.ts packages/node/test/with-time-machine.test.ts apps/darwaza-api/test/signup.test.ts apps/darwaza-api/test/options.test.ts
  git status
  git commit -m "test(node): Y-T12 pin scene facts and the disposable check"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4 and 5 (SN1 to SN9, TM12). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T12: scene facts in capsules
Changed:
- packages/node/src/scene-facts.ts: sceneFactsOf, five booleans per email field
- packages/node/src/with-time-machine.ts: RawCapture.sceneFacts from sceneFactsOf instead of {}
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> SN1–SN9 and TM12 pass; every other @btm/node row passes
Please run:
  git add packages/node/src/scene-facts.ts packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T12 scene facts in capsules"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 2 and 3 (DZ15 to DZ17, BO1). **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T12: disposable check, bug 6
Changed:
- apps/darwaza-api/src/auth/signup.ts: DISPOSABLE_EMAIL (400) after BAD_NAME
- apps/darwaza-api/src/btm-options.ts: captureCodes adds DISPOSABLE_EMAIL; one value list, disposable-domains
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 (DZ15–DZ17, BO1 pass); npm run check -> exit 0
Please run:
  git add apps/darwaza-api/src/auth/signup.ts apps/darwaza-api/src/btm-options.ts
  git status
  git commit -m "feat(darwaza-api): Y-T12 disposable check, bug 6"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 13:10, and only once Y-T11b has merged (or was dropped) and `origin/main` is merged in, you run `npm run check` and open the PR with `gh pr create --base main --web`. If COMMIT 3 or 4 is not done by 13:10, open it after COMMIT 2 and push the rest to the open PR. Fill in the whole description before you click Create (the rule 1 import path, the internal choices of rule 4, the latest `npm run check` output); post later output as a PR comment, because an edit of the title or body re-runs CI. Ask Sachin or Samarth to approve after your last push (REPO-SETUP 6.5); merge by 13:30, at the latest 13:45 (after that, the merge order in Before you start applies). Post "Y-T12 merged".
- [ ] Deployed check, from a clean, pulled `main`: `git switch main`, `git pull`, `npm ci`, `npm run deploy` → `Deployed btm-yuvraj at <sha>`. The DEPLOY.md `curl` sign-up with `{"email":"someone@mailinator.com","name":"Some One"}` → 400 `{"code":"DISPOSABLE_EMAIL","message":"Disposable email addresses are not allowed"}` with `x-btm-ref: <ref>`. Then the commands below with that ref → `"matchedAppValueList": true` in the printed facts. Then `npm run canary -- --stack btm-yuvraj` → `Canary: 0 hits`.

```sh
aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/y-t07-items.json
jq -r '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S' /tmp/y-t07-items.json > /tmp/y-t07-cap.json
jq '.sceneFacts' /tmp/y-t07-cap.json
rm /tmp/y-t07-items.json /tmp/y-t07-cap.json
```

**Done when.** SN1 to SN9, DZ15 to DZ17, BO1 and TM12 pass; PR open by 13:10; merged by 13:30 (13:45 at the latest); the deployed check as above; posted for Sachin (A-T15).

**Do NOT.** Store the domain, the local part or the list name's match in any string; normalise the email in `signIn`; add a second value list.

**If stuck (after 2 failed attempts).** The JSON import fails under type stripping or esbuild: you (Yuvraj) run `node -e "console.log(require.resolve('disposable-email-domains'))"` (CommonJS resolution, for reading only) and paste the printed path to the AI to try; still failing at 14:00 → drop the card (fallback).

**Prompt for your AI (paste as is)**
```text
Task Y-T12 (the card above). STRETCH 1, started after S1. Read AGENTS.md and the "Global constraints"
section of docs/PLAN-Y-capture.md; no .github/instructions file covers packages/node or apps/darwaza-api.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4,
2.2 rule 6, 2.4, 2.5, 2.8, 3.5 (SceneFacts, ShadowProbe), 3.10, 3.12 (PUBLIC_WEBMAIL_DOMAINS), 4.2
(context.ts, scene-facts.ts, with-time-machine.ts), 4.9 (signUp, btmOptions), 5.3.1, 5.4 and 10.5
item 5. Open another section of docs/CONTRACTS.md only if this card names it.
The code builds on
apps/darwaza-api/src (auth/signup.ts, btm-options.ts) and packages/node/src (with-time-machine.ts), and on
the existing tests signup.test.ts, options.test.ts and with-time-machine.test.ts.
Touch only the card's files. I run the npm install and the import-path check myself (rule 1).
Copy SN1 to SN9, DZ15 to DZ17 and the replaced BO1 and TM12 exactly; their someone@mailinator.com
addresses and SN3's persona are test inputs this card names (CONTRACTS 0), not a conflict with AGENTS R6.
Scene facts are booleans only.
The step marked Card-directed test change may replace BO1 and TM12, and no other row; that is not a
conflict with AGENTS R4 or R45. This card starts with its dependency commit (AGENTS R25 item 1).
Run npm run typecheck, npm run lint and npm test before each checkpoint and put each result on the
Checked line. If I reply "committed. Y-T11b merged" or "committed. A-T16a merged", I merged main into
the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Print the deploy, curl and canary commands for me; never run them (R31). After 2 failed attempts, stop.
```

### Y-T13: pending capsules and the reports route (Sat 14:15–15:45 · ~90 min · PR title "Y-T13 pending capsules and reports route")

**STRETCH: start only after gate S1.** Stretch item 2 (needed by bugs #2 and #3).

**Why.** Silent bugs (#2 ₹1 saved for 1,00,000; #3 wrong pass date) return 200. A `keepRecent` route keeps a hidden "pending" capsule for 15 minutes; "Report a problem" makes it a ticket. Without this, A-T16a, A-T18 and B-T18 have nothing to show live.

**Before you start.**
- **Branch.** `git fetch origin`. If Y-T12 has merged, or was dropped, `git switch -c y/Y-T13-pending-reports origin/main`, then `npm ci`. If Y-T12 is green but still open at 14:15: **Stack on `y/Y-T12-disposable`**: `git switch -c y/Y-T13-pending-reports y/Y-T12-disposable`, then `npm ci` (both cards change `with-time-machine.ts`, `index.ts`, `btm-options.ts` and BO1). When Y-T12 merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, `git push`, `npm ci`, then reply in one message `committed. Y-T12 merged`. Open this PR only after Y-T12 has merged (or was dropped) and you have merged `origin/main` in. If a merge of `origin/main` conflicts in `btm-options.ts` or BO1, keep `main`'s `expectations` field and value and add this card's `keepRecent` (CONTRACTS 1.4: Sachin never touches `keepRecent`); resolve in the IDE, then `git add <the conflicted files>`, `git commit --no-edit`, `git push`, `npm ci` (REPO-SETUP 6.8).
- **Waits.** B-T06b's `store.ts` (`queryTrace`) is on `main`. The deployed check needs A-T16a (`payDues`, due 13:45); the unit tests do not. If A-T16a is not on `main` by 15:25, merge on the unit tests and CI, ask Sachin in the chat for his time, and run the deployed check right after he posts "A-T16a merged"; if it is not merged by 17:00, post in the team chat that the Y-T13 deployed check is still open, and start Y-T15 at 17:00.
- **Fallback.** If the PR is not green at 15:45, ship the `packages/node` part first (pending capsules are harmless without the route), then the route by 16:30; tell Samarth (B-T18 live check) and Sachin. Commit or stash first so `y/Y-T13-pending-reports` holds all your work, then:
  1. Node part: `git fetch origin`, `git switch -c y/Y-T13-pending-node origin/main`, `npm ci`, then `git checkout y/Y-T13-pending-reports -- packages/node/src/pending.ts packages/node/src/with-time-machine.ts packages/node/src/index.ts packages/node/test/pending.test.ts packages/node/test/with-time-machine.test.ts apps/darwaza-api/src/btm-options.ts apps/darwaza-api/test/options.test.ts`; `npm run check` → exit 0; `git commit -m "feat(node): Y-T13 pending capsules"`; `git push -u origin y/Y-T13-pending-node`; PR title "Y-T13 fix pending capsules".
  2. Route part, after the node PR merges: `git fetch origin`, `git switch -c y/Y-T13-reports-route origin/main`, `npm ci`, then `git checkout y/Y-T13-pending-reports -- services/btm-api/src/routes/reports.ts services/btm-api/src/handler.ts services/btm-api/test/reports.test.ts`; `npm run check` → exit 0; `git commit -m "feat(btm-api): Y-T13 reports route"`; `git push -u origin y/Y-T13-reports-route`; PR title "Y-T13 fix reports route", merged by 16:30. Close the original PR with a comment naming the two new ones.

**Files (touch only these).**
- `packages/node/src/pending.ts`, `packages/node/src/with-time-machine.ts`, `packages/node/src/index.ts` (one line: `pending`), `packages/node/test/pending.test.ts`, `packages/node/test/with-time-machine.test.ts`.
- `apps/darwaza-api/src/btm-options.ts` (`keepRecent` only), `apps/darwaza-api/test/options.test.ts`.
- `services/btm-api/src/routes/reports.ts`, one line in `services/btm-api/src/handler.ts`, `services/btm-api/test/reports.test.ts` (cross-owner, CONTRACTS 1.4; Samarth reviews).

**Interfaces.**
- Consumes: CONTRACTS 4.2 `pending.ts` and step 5 of `with-time-machine.ts`, 3.10 `ExpectationContext`, 5.3.12, 6.2 BT1 and BT4, 6.3; `queryTrace` (B-T06b), `capItemOf`, `btmDocumentClient` (Y-T06a).
- Produces: `isKeepRecent`, `pendingTimes` (4.2); the route `POST /api/btm/reports` (B-T18 live, A-T16b, A-T19, A-T22; due 15:45).
- `routes/reports.ts` exports `ReportPlan`, `reportPlan` (pure) and `postReport`, declared in CONTRACTS 5.3.12. The one handler line in B's route map sends `POST /api/btm/reports` to `postReport` with the current time.
- **Internal choice (Yuvraj's; not in CONTRACTS)** (your own choice, not a missing contract item; use it as written and name it in the PR description): a pending capture writes **no** `BTM_CRASH` line (the request succeeded; 3.11 says "once per capture" of a failure). If the route's `holds` throws, no capsule is written and one `BTM_ERROR` line (`fn: 'AppFn'`) is.

**Behaviour.**
1. **`pending.ts`**: `isKeepRecent(routeKey, options)` is true only when `options.keepRecent` exists and includes `routeKey`. `pendingTimes(t)` (`t` in epoch milliseconds) returns `expiresAt`: `t` in whole seconds (divided by 1000, rounded down) plus `PENDING_TTL_SECONDS`; and `hiddenAfter`: the same whole seconds plus `PENDING_VISIBLE_SECONDS` (PD1).
2. **Wrapper, the `< 500` keepRecent row** of CONTRACTS 4.2 step 5:
   1. The rule is the entry of `options.expectations` for this route key, if any. With a rule, `held` is what its `holds` returns for an `ExpectationContext` (3.10) of: `body`, `response` (the app's result), `writes`, `timeEpoch`, and `env` holding only `SOCIETY_TZ` from the environment. `writes` lists every `ctx.dbCalls` entry whose `op` is `PutItem` and whose outcome is `written`, each as its `table` and its `input.Item` (key `item`).
   2. The `RawCapture` as `with-time-machine.ts` already builds it for a capture (CONTRACTS 3.5, 4.2 `with-time-machine.ts` step 6.3), except: `trigger` is `{ kind: 'pending' }`; `status` is `'pending'`; `expiresAt` and `hiddenAfter` come from `pendingTimes(timeEpoch)`; `response` is `{ statusCode, code: null }`; `expectation` is the rule's `id` and `text` with `held`, or `null` without a rule; `signature` is the `formatSignature` of the code `EXPECTATION_FAILED/<id>` with a `null` site when `held` is false, else of the code `HTTP_<statusCode>` with a `null` site; `site` is `null`.
   3. Probes, `fakeCapsule` and `writeCapsule` as for any capture. The response is the app's result, unchanged, whatever `writeCapsule` returns. No `BTM_CRASH` line.
3. **`btmOptions.keepRecent`** holds exactly `['POST /api/app/dues/pay', 'POST /api/app/guests/preapprove']`; nothing else in `btm-options.ts` changes.
4. **`reportPlan(items, now)`** (`nowSec` below is `now` in whole seconds: milliseconds divided by 1000, rounded down):
   1. Candidates: items with `type === 'CAP'` whose `json` parses to an object, `status` `pending` or `reported`, `expiresAt > nowSec`, and for `pending` also `hiddenAfter > nowSec`.
   2. Newest by `createdAt` descending, then `sk` descending. None → `not-reportable`.
   3. Newest `reported` → `already-reported` with `ref` = the capsule's `traceId`.
   4. Newest `pending` → `report`. The new expiry is `nowSec + CAPSULE_TTL_SECONDS`. `capItem` is `capItemOf` of the capsule with `status` `'reported'`, `hiddenAfter` `null` and that new `expiresAt`. `reportItem` is the BT4 item: the same `pk`, `sk` `'REPORT'`, `type` `'REPORT'`, `createdAt` the ISO string of `now`, and the new `expiresAt`.
5. **`postReport(event, now)`**, CONTRACTS 5.3.12 order: read the body with the shared `readJsonBody` and a 256-byte limit; `traceId` must pass `isTraceId`, else `BAD_ID` (400); run `reportPlan` on the items `queryTrace` returns for that trace; `not-reportable` throws `NOT_REPORTABLE` (404); `already-reported` writes nothing and still answers 201; `report` puts `capItem`, then `reportItem` (both through `btmDocumentClient()` into the `BTM_TABLE` table, no condition); the answer is status 201 with body `{"ref":"<traceId>"}` through `jsonResult`.

**Tests.** Rows decided in this plan, not in CONTRACTS.
- `S` is the parsed 8.1 sample, read inside the tests that need it (or in a helper that only they call), never at module top level: `fixtures/capsules/hero.sample.json`, path built from the test file's URL (`../../../fixtures/capsules/hero.sample.json` from `services/btm-api/test/`), read with `node:fs` (AGENTS R4) and given a type assertion to `Capsule` (CONTRACTS 2.4). `P` is `S` with `status: 'pending'`, `hiddenAfter: 1797518700`, `expiresAt: 1797604200` (the CW2 capsule). `NOW` is 1797518000000.
- Wrapper rows (PD3 to PD7) use the setup already in `packages/node/test/with-time-machine.test.ts` (its `OPTS`, `appEvent`, fake writer and recorded `raw`), with `OPTSP` = `OPTS` plus `keepRecent: ['POST /api/app/dues/pay']`, an event `appEvent('POST /api/app/dues/pay', '{"head":"corpus","amount":"1,00,000"}')`, and an app returning `jsonResult(201, { ok: true })`.
- `REQ(body: string): HttpApiEvent` is a helper in `reports.test.ts` (a type-only import of `HttpApiEvent` from `@btm/shared`, CONTRACTS 3.1) that returns `{ version: '2.0', routeKey: 'POST /api/btm/reports', rawPath: '/api/btm/reports', rawQueryString: '', headers: { 'content-type': 'application/json' }, body, isBase64Encoded: false, requestContext: { routeKey: 'POST /api/btm/reports', requestId: 'test-1', timeEpoch: 1797518000000, http: { method: 'POST', path: '/api/btm/reports' } } }`. RP7 to RP9 call `postReport(REQ(<body>), NOW)`.

| Name | Input | Exact expected output |
|---|---|---|
| PD1 | `pendingTimes(1797517800000)` | `{ expiresAt: 1797604200, hiddenAfter: 1797518700 }` |
| PD2 | `isKeepRecent('POST /api/app/dues/pay', OPTSP)`; `isKeepRecent('POST /api/app/signin', OPTSP)`; `isKeepRecent('POST /api/app/dues/pay', OPTS)` | `true`; `false`; `false` |
| PD3 | the wrapper, no expectation rule, writer `stored` | response deep-equals the app's result (no `x-btm-*` header); recorded `raw` has `trigger` `{ kind: 'pending' }`, `status` `'pending'`, `expiresAt` 1797604200, `hiddenAfter` 1797518700, `response` `{ statusCode: 201, code: null }`, `signature` `'HTTP_201 @ unknown'`, `site` null, `expectation` null; no log line; writer called once |
| PD4 | `OPTSP` with `expectations: { 'POST /api/app/dues/pay': { id: 'stored-amount-equals-screen', text: 'The stored amount equals the amount on screen' } }`, with a `holds` that always returns `false` | `raw.expectation` `{ id: 'stored-amount-equals-screen', text: 'The stored amount equals the amount on screen', held: false }`; `raw.signature` `'EXPECTATION_FAILED/stored-amount-equals-screen @ unknown'` |
| PD5 | the same, `holds` records its argument and returns `true` | `ctx.body` deep-equals `{ head: 'corpus', amount: '1,00,000' }`; `ctx.response` is the app's result; `ctx.writes` `[]`; `ctx.timeEpoch` 1797517800000; `ctx.env` has the key `SOCIETY_TZ`; `raw.signature` `'HTTP_201 @ unknown'` |
| PD6 | `holds` throws `new Error('x')` | response is the app's result; writer not called; one line, `tag` `'BTM_ERROR'`, `fn` `'AppFn'` |
| PD7 | PD3 with writer `daily-cap` | response unchanged, no header, no log line |
| RP1 | `reportPlan([capItemOf(P)], NOW)` | `kind` `'report'`, `ref` `'4bf92f3577b34da6a3ce929d0e0e4736'`; `capItem` deep-equals `capItemOf({ ...P, status: 'reported', hiddenAfter: null, expiresAt: 1798122800 })` (status `'reported'`, no `hiddenAfter` key, `expiresAt` 1798122800, `bytes` 2877); `reportItem` deep-equals `{ pk: 'TRACE#4bf92f3577b34da6a3ce929d0e0e4736', sk: 'REPORT', type: 'REPORT', createdAt: '2026-12-17T14:33:20.000Z', expiresAt: 1798122800 }` |
| RP2 | the same items, now 1797518700000 (= `hiddenAfter`) | `{ kind: 'not-reportable' }` |
| RP3 | `[capItemOf(S)]` (status `saved`) | `{ kind: 'not-reportable' }` |
| RP4 | `[capItemOf({ ...P, status: 'reported', hiddenAfter: null, expiresAt: 1798122800 })]`, `NOW` | `{ kind: 'already-reported', ref: '4bf92f3577b34da6a3ce929d0e0e4736' }` |
| RP5 | `[]` | `{ kind: 'not-reportable' }` |
| RP6 | `[capItemOf(P), capItemOf({ ...P, spanId: '1111111111111111', createdAt: '2026-12-17T14:30:05.000Z' })]` | `kind` `'report'`; `capItem.sk` `'CAP#1111111111111111'` |
| RP7 | `postReport` with body `'{"traceId":"xyz"}'` | rejects `AppError` `BAD_ID`, 400 |
| RP8 | body of 257 ASCII bytes | rejects `TOO_LARGE`, 413 |
| RP9 | body `'{bad'` | rejects `BAD_JSON`, 400 |
| RP10 | `[capItemOf(P)]` with `json` replaced by `'{bad'` | `{ kind: 'not-reportable' }` |
| BO1 (replaced) | `btmOptions.keepRecent` | `['POST /api/app/dues/pay', 'POST /api/app/guests/preapprove']`; every other field as BO1 on `main` (after any merge of `origin/main`) |

RP7 to RP9 stop before `queryTrace`, so they need no database. The `postReport` path with real items is the deployed check.

**Steps.**
- [ ] The AI writes the tests (PD1 to PD7, RP1 to RP10), stubs for `pending.ts` and `reports.ts`, and the `index.ts` line. **Card-directed test change**: it also replaces BO1 in `apps/darwaza-api/test/options.test.ts` with the row above, and edits no other row (AGENTS R4, R45). Typecheck and lint exit 0; PD1 to PD6, RP1 to RP10 and BO1 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T13: pending capsule and report plan tests
Changed:
- packages/node/test/pending.test.ts: PD1, PD2
- packages/node/test/with-time-machine.test.ts: PD3–PD7
- services/btm-api/test/reports.test.ts: RP1–RP10
- apps/darwaza-api/test/options.test.ts: BO1 replaced (keepRecent; card-directed test change)
- packages/node/src/pending.ts, services/btm-api/src/routes/reports.ts: stubs with the CONTRACTS 4.2 and 5.3.12 signatures
- packages/node/src/index.ts: one re-export line (pending)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> PD1–PD6, RP1–RP10 and BO1 fail; PD7 and every other row pass
Please run:
  git add packages/node/src/pending.ts packages/node/src/index.ts packages/node/test/pending.test.ts packages/node/test/with-time-machine.test.ts services/btm-api/src/routes/reports.ts services/btm-api/test/reports.test.ts apps/darwaza-api/test/options.test.ts
  git status
  git commit -m "test(node): Y-T13 pin pending capsules and report plans"
  git push -u origin y/Y-T13-pending-reports
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2 (PD1 to PD7). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T13: pending capsules on keepRecent routes
Changed:
- packages/node/src/pending.ts: isKeepRecent, pendingTimes
- packages/node/src/with-time-machine.ts: the < 500 keepRecent row of CONTRACTS 4.2 step 5; no BTM_CRASH line
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/node -> PD1–PD7 pass
Please run:
  git add packages/node/src/pending.ts packages/node/src/with-time-machine.ts
  git status
  git commit -m "feat(node): Y-T13 pending capsules on keepRecent routes"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 (BO1). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T13: keep recent pay and pre-approve requests
Changed:
- apps/darwaza-api/src/btm-options.ts: keepRecent lists the pay and pre-approve route keys
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> BO1 passes
Please run:
  git add apps/darwaza-api/src/btm-options.ts
  git status
  git commit -m "feat(darwaza-api): Y-T13 keep recent pay and pre-approve requests"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 4 and 5 (RP1 to RP10), the handler line. **COMMIT 4. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 4 of Y-T13: reports route
Changed:
- services/btm-api/src/routes/reports.ts: reportPlan (pure) and postReport
- services/btm-api/src/handler.ts: one line sending POST /api/btm/reports to postReport
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -> ℹ fail 0 (RP1–RP10 pass); npm run check -> exit 0
Please run:
  git add services/btm-api/src/routes/reports.ts services/btm-api/src/handler.ts
  git status
  git commit -m "feat(btm-api): Y-T13 reports route"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 15:25, and only once Y-T12 has merged (or was dropped) and `origin/main` is merged in, you run `npm run check` and open the PR with `gh pr create --base main --web`. If COMMIT 4 is not done by 15:25, open it after COMMIT 3 and push COMMIT 4 to the open PR. Fill in the whole description before you click Create (the internal choice above, the latest `npm run check` output); post later output as a PR comment, because an edit of the title or body re-runs CI. Ask Samarth to approve after your last push (his folder); merge by 15:45.
- [ ] Deployed check on `btm-yuvraj` (you run it), from a clean, pulled `main` (A-T16a must be on it; see Before you start):
  1. `git switch main`, `git pull`, `npm ci`, `npm run deploy` → `Deployed btm-yuvraj at <sha>`. The DEPLOY.md `curl` sign-up with `test.user@example.com` (a 409 `ALREADY_REGISTERED` is fine: the account exists), then the DEPLOY.md `curl` sign-in with it → note `userId`.
  2. `T=$(openssl rand -hex 16); S=$(openssl rand -hex 8)`; `curl -s -i -X POST "<ApiUrl>/api/app/dues/pay" -H "content-type: application/json" -H "x-darwaza-user: <userId>" -H "traceparent: 00-$T-$S-01" --data '{"head":"corpus","amount":"1,00,000"}'` → 201 with `"amountPaise":100` and no `x-btm-*` header.
  3. The step 3 commands below → `"pending"`, a number (the `hiddenAfter`), `false`, `"EXPECTATION_FAILED/stored-amount-equals-screen @ unknown"`.
  4. `curl -s -i -X POST "<ApiUrl>/api/btm/reports" -H "content-type: application/json" --data "{\"traceId\":\"$T\"}"` → 201 `{"ref":"<T>"}`.
  5. The step 5 commands below → the `sk` list includes `REPORT`; `false` (the CAP item has no `hiddenAfter` attribute); `"reported"`. Then `curl -s -i "<ApiUrl>/api/btm/tickets/$T"` → 200 with `"reported":true`.
  6. `npm run canary -- --stack btm-yuvraj` → `Canary: 0 hits`.

```sh
# step 3 (in the shell where you set T)
aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values "{\":pk\":{\"S\":\"TRACE#$T\"}}" --output json > /tmp/y-t07-items.json
jq -r '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S' /tmp/y-t07-items.json > /tmp/y-t07-cap.json
jq '.status, .hiddenAfter, .expectation.held, .signature' /tmp/y-t07-cap.json

# step 5: the two step 3 lines that write /tmp/y-t07-items.json and /tmp/y-t07-cap.json again, then
jq -r '.Items[].sk.S' /tmp/y-t07-items.json
jq '.Items[] | select(.sk.S | startswith("CAP#")) | has("hiddenAfter")' /tmp/y-t07-items.json
jq '.status' /tmp/y-t07-cap.json
rm /tmp/y-t07-items.json /tmp/y-t07-cap.json
```

**Done when.** PD1 to PD7, RP1 to RP10, BO1 pass; PR open by 15:25; merged by 15:45; the deployed check as above (or posted as waiting for A-T16a); posted for Samarth (B-T18) and Sachin (A-T16b, A-T19, A-T22).

**Do NOT.** Add an `x-btm-*` header or a `BTM_CRASH` line to a successful response; change B's `store.ts` or any other route; use `UpdateItem` on a capsule (6.2 rule 2); make a pending capsule visible after `hiddenAfter` (RP2).

**If stuck (after 2 failed attempts).** `queryTrace` returns items whose `json` is not a string: B's `store.ts` reads `json` as `S`; ask Samarth, never parse twice. Ticket still hidden after the report: check that the re-put item has no `hiddenAfter` key and the REPORT item exists (6.3 T2).

**Prompt for your AI (paste as is)**
```text
Task Y-T13 (the card above). STRETCH 2, started after S1. Read AGENTS.md and the "Global constraints"
section of docs/PLAN-Y-capture.md; no .github/instructions file covers packages/node, apps/darwaza-api
or services/btm-api. Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4,
and sections 1.4, 2.4, 2.5, 3.1 (HttpApiEvent), 3.5, 3.10, 3.11 (BTM_ERROR), 3.12, 4.1 (errors.ts,
http.ts, ids.ts, signature.ts), 4.2 (pending.ts, with-time-machine.ts step 5, capsule-writer.ts),
4.9 (BtmApiFn), 5.3.12, 5.4, 6.2, 6.3 and 8.1. Open another section of docs/CONTRACTS.md only if this
card names it. The code builds on packages/node/src (with-time-machine.ts, capsule-writer.ts:
capItemOf, btmDocumentClient), packages/node/test/with-time-machine.test.ts (its existing setup),
services/btm-api/src/store.ts (queryTrace; read only), services/btm-api/src/handler.ts (one line) and
apps/darwaza-api/src/btm-options.ts.
Touch only the card's files; in services/btm-api only routes/reports.ts, its test and one handler line.
Copy PD1 to PD7, RP1 to RP10 and BO1 exactly. The step marked Card-directed test change may replace BO1,
and no other row; that is not a conflict with AGENTS R4 or R45. Read the 8.1 sample inside the tests
that need it, with a type assertion to Capsule. A pending capture changes nothing in the response and
writes no BTM_CRASH line. reportPlan is pure; postReport reads with queryTrace and writes two PutItems.
Run npm run typecheck, npm run lint and npm test before each checkpoint and put each result on the
Checked line. If I reply "committed. Y-T12 merged", I merged main into the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Print the deploy, curl and canary commands for me; never run them (R31). After 2 failed attempts, stop.
```

### Y-T14: bug #4 and the seed (Sat 15:45–17:00 · ~75 min · PR title "Y-T14 bug 4 home and seed")

**STRETCH: start only after gate S1.** Stretch item 6.

**Why.** Bug #4: residents imported from an old sheet have no `vehicles` attribute, and Home crashes on `r.vehicles.map`. It shows "absent stays absent" in the capsule. The seed puts two fictional residents in AppTable.

**Before you start.**
- **Branch.** `git fetch origin`, then `git switch -c y/Y-T14-bug4-home origin/main`, then `npm ci`. This card shares no file with Y-T13, so it branches from `origin/main` even if Y-T13 is still open (no stack). A-T17 (text stand-ins, 15:45) is not needed for unit tests; before it lands, a capture shows `[DROPPED]` for `name` and `phone` (still no raw value).
- **Merge order with A-T18 (CONTRACTS 1.4).** A-T18 merges `router.ts` first, by 16:45; both add one line to it. Open your PR by 16:40 anyway. When Sachin posts "A-T18 merged", at your next checkpoint after you commit and push (or right away if the AI is done): `git fetch origin`, `git merge --no-edit origin/main`; in `router.ts` keep both A-T18's route line and the `GET /api/app/me` line (resolve in the IDE, then `git add apps/darwaza-api/src/router.ts`, `git commit --no-edit`; REPO-SETUP 6.8); `git push`, `npm ci`; reply in one message `committed. A-T18 merged`. If A-T18 is not merged at 16:45, ask Sachin in the chat; Y-T14 then merges first (by 17:00), and A-T18 merges `main` in and keeps both lines.
- **Fallback.** Not green at 17:00 → drop it (S2: the playground lists built bugs only) and tell Samarth.

**Files (touch only these).** `apps/darwaza-api/src/me.ts`, `apps/darwaza-api/src/router.ts` (one line), `apps/darwaza-api/test/me.test.ts`, `scripts/seed.ts`.

**Interfaces.** Consumes CONTRACTS 4.9 (the `getMe` route function), 5.3.3, 6.2 AT2 and the seed items, 6.4 AP5 and AP18, 7.3 `AppTableName`, 7.4 (`seed.ts`, `guard.ts`), 3.12 `DEMO_IMPORTED_USER_ID`, `requireUser` (Y-T05a), `scripts/guard.ts`, and the 1.4 merge order. Produces `getMe` (route `GET /api/app/me`) and `npm run seed` (A-T20, B-T21b; due 17:00). `npm run seed -- [--stack <name>]` uses prefix `seed` and the messages of `guard.ts` (CONTRACTS 7.4).

**Behaviour.**
1. **`getMe(event)`**, the CONTRACTS 4.9 route-function signature (route 5.3.3): the user id comes from `requireUser`; one `doc.get` on `tableName('AppTable')` with key `pk` `'USER#' + userId`, `sk` `'PROFILE'`; no `Item` throws `NO_SESSION` (401); else status 200 through `json` with `userId`, `name`, `flat` and `vehicles`, where `vehicles` comes from `r.vehicles.map` turning each vehicle into its `type` and `slot`. The read item `r` gets a type assertion to the AT2 profile shape with `vehicles` typed as present (an array of objects with `type` and `slot`), so the lint `no-unsafe-*` rules pass and an absent attribute still throws a `TypeError` at run time. The bug line has no `?? []` and no guard (plan §6.3 #4).
2. **Router:** one line mapping `GET /api/app/me` to `getMe`.
3. **`scripts/seed.ts`** (imports only `./guard.ts` and `node:*` modules): `loadEnvLocal`, `stackFrom` and `accountGuard` with prefix `seed`; the table is the `AppTableName` output from `stackOutputs`. Two calls of the shell command `aws dynamodb put-item --profile btm --table-name <table> --item <AttributeValue JSON>` through guard.ts `run`, with an argument array and no condition (a re-run overwrites the same two items); then print `Seeded 2 fictional residents`. The items are exactly the two of CONTRACTS 6.2 "Seed", written as AttributeValue JSON, for example the first:

   ```json
   {"pk":{"S":"USER#u_00000000000000a4"},"sk":{"S":"PROFILE"},"userId":{"S":"u_00000000000000a4"},"name":{"S":"सुनीता देवी"},"flat":{"S":"D-100"},"phone":{"S":"+91 98765 43210"},"importedFrom":{"S":"sheet-2024"},"createdAt":{"S":"2024-03-01T00:00:00.000Z"}}
   ```
   The second has `vehicles` as `{"L":[{"M":{"type":{"S":"car"},"slot":{"S":"B-12"}}}]}` and no `phone` or `importedFrom`. Neither has `expiresAt`.

**Tests** (`me.test.ts`, rows decided in this plan, not in CONTRACTS). The file imports from `../src/<file>.ts`, calls `attachFakeDynamo(doc)` from `test/fixtures/fake-dynamo.ts` once at the top, and builds events with `appEvent` from `test/fixtures/events.ts`; it calls the raw `app`, never `handler`:

| Name | Input | Exact expected output |
|---|---|---|
| ME1 | `app` with route `GET /api/app/me`, header `x-darwaza-user: u_7c1e4a9b2d5f8036`; fake answers `{ Item: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE', userId: 'u_7c1e4a9b2d5f8036', name: 'Test User', flat: 'D-374', vehicles: [], createdAt: '2026-12-17T14:30:00.000Z', expiresAt: 1797604200 } }` | 200, body exactly `{"userId":"u_7c1e4a9b2d5f8036","name":"Test User","flat":"D-374","vehicles":[]}`; call 0 `op` `'GetItem'`, `input` deep-equal `{ TableName: 'AppTable', Key: { pk: 'USER#u_7c1e4a9b2d5f8036', sk: 'PROFILE' } }` |
| ME2 | ME1 with `vehicles: [{ type: 'car', slot: 'B-12', note: 'x' }]` | body `vehicles` is exactly `[{"type":"car","slot":"B-12"}]` |
| ME3 | no `x-darwaza-user` header | rejects `NO_SESSION`, 401; no fake calls |
| ME4 | fake answers `{}` | rejects `NO_SESSION`, 401 |
| ME5 | header `u_00000000000000a4`; fake answers the first seed item (no `vehicles`) | rejects with an error whose `name` is `'TypeError'` (assert the name only) |

**Steps.**
- [ ] The AI writes ME1 to ME5 and a `getMe` stub that throws `'not implemented'`; typecheck and lint exit 0; ME1 to ME5 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T14: Home and the imported-resident crash tests
Changed:
- apps/darwaza-api/test/me.test.ts: ME1–ME5
- apps/darwaza-api/src/me.ts: getMe stub with the CONTRACTS 4.9 signature (route 5.3.3)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ME1–ME5 fail; every other row passes
Please run:
  git add apps/darwaza-api/src/me.ts apps/darwaza-api/test/me.test.ts
  git status
  git commit -m "test(darwaza-api): Y-T14 pin Home and the imported-resident crash"
  git push -u origin y/Y-T14-bug4-home
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2 (ME1 to ME5). **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T14: Home reads vehicles, bug 4
Changed:
- apps/darwaza-api/src/me.ts: getMe; the item asserted to the AT2 shape; r.vehicles.map with no fallback (bug #4)
- apps/darwaza-api/src/router.ts: one line mapping GET /api/app/me to getMe
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ME1–ME5 pass
Please run:
  git add apps/darwaza-api/src/me.ts apps/darwaza-api/src/router.ts
  git status
  git commit -m "feat(darwaza-api): Y-T14 Home reads vehicles, bug 4"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3. **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T14: seed two fictional residents
Changed:
- scripts/seed.ts: two put-item calls through guard.ts run with the CONTRACTS 6.2 seed items; prints Seeded 2 fictional residents
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ℹ fail 0; npm run check -> exit 0
Please run:
  git add scripts/seed.ts
  git status
  git commit -m "feat(scripts): Y-T14 seed two fictional residents"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 16:40, you run `npm run check` and open the PR with `gh pr create --base main --web`. If COMMIT 3 is not done by 16:40, open it after COMMIT 2 and push COMMIT 3 to the open PR. Fill in the whole description before you click Create; post later output as a PR comment, because an edit of the title or body re-runs CI. Ask Sachin or Samarth to approve after your last push (and after the A-T18 merge of Before you start, if it came); merge by 17:00.
- [ ] Deployed check (you run it), from a clean, pulled `main`: `git switch main`, `git pull`, `npm ci`, `npm run deploy` → `Deployed btm-yuvraj at <sha>`; `npm run seed -- --stack btm-yuvraj` → `Seeded 2 fictional residents`; `curl -s -i "<ApiUrl>/api/app/me" -H "x-darwaza-user: u_00000000000000a4"` → 500 `{"message":"Something went wrong","ref":"<32 hex>"}` with `x-btm-ref: <ref>`; with `u_00000000000000a1` → 200 `{"userId":"u_00000000000000a1","name":"Asha Menon","flat":"D-100","vehicles":[{"type":"car","slot":"B-12"}]}`; the commands below with that ref → `false`; `npm run canary -- --stack btm-yuvraj` → `Canary: 0 hits`.

```sh
aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/y-t07-items.json
jq -r '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S' /tmp/y-t07-items.json > /tmp/y-t07-cap.json
jq '.dbTape[0].outcome.item | has("vehicles")' /tmp/y-t07-cap.json
rm /tmp/y-t07-items.json /tmp/y-t07-cap.json
```
- [ ] **After 22:30**, when Sachin posts the final `Deployed btm-live at <sha>` (A-T22, 22:00–22:30): `npm run seed -- --stack btm-live` → `Seeded 2 fictional residents`. Post it. If there is no post by 23:00, ask Sachin in the chat and seed right after his deploy.

**Done when.** ME1 to ME5 pass; PR open by 16:40; merged by 17:00; the deployed check as above; `btm-live` seeded after Sachin's final deploy (after 22:30).

**Do NOT.** Add `?? []` or any guard on `vehicles` (that is the bug); give seed items an `expiresAt`; seed any other item or any real name or number.

**If stuck (after 2 failed attempts).** `put-item` rejects the Devanagari text on the command line: write the item JSON to a temp file with `node:fs` under `os.tmpdir()`, pass `--item file://<path>`, delete the file after. Never weaken the item.

**Prompt for your AI (paste as is)**
```text
Task Y-T14 (the card above). STRETCH 6, started after S1. Read AGENTS.md and the "Global constraints"
section of docs/PLAN-Y-capture.md; no .github/instructions file covers apps/darwaza-api or scripts.
Then read docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4, 2.4,
2.5, 3.1, 3.12 (DEMO_IMPORTED_USER_ID), 4.1, 4.9 (getMe and the route-function signature), 5.3.3,
5.4, 6.2 (AT2 and Seed), 6.4, 7.3 and 7.4 (guard.ts, seed.ts). Open another section of
docs/CONTRACTS.md only if this card names it.
The code builds on apps/darwaza-api/src (router.ts,
http.ts requireUser and json, db.ts), apps/darwaza-api/test/fixtures (fake-dynamo.ts, events.ts) and
scripts/guard.ts. seed.ts imports only ./guard.ts and node:* modules.
Touch only the card's files. getMe maps r.vehicles with no fallback: that line is bug #4, on purpose.
Give the read item a type assertion to the AT2 shape with vehicles present; never add ?? [].
seed.ts writes exactly the two CONTRACTS seed items with aws dynamodb put-item via guard.ts run().
Copy ME1 to ME5 exactly.
Run npm run typecheck, npm run lint and npm test -w @btm/darwaza-api before each checkpoint and put
each result on the Checked line. If I reply "committed. A-T18 merged", I merged main into the branch:
go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Print the deploy, seed, curl and canary commands for me; never run them (R31). After 2 failed attempts, stop.
```

### Y-T15: bug #5 guest pass (Sat 17:00–18:00 · ~60 min · PR title "Y-T15 bug 5 guest pass")

**STRETCH: start only after gate S1.** Stretch item 7.

**Why.** Bug #5: `btoa` throws `InvalidCharacterError` for a guest name above U+00FF (a Hindi name), so the QR pass crashes, while `José Mañas` works.

**Before you start.**
- **Branch.** `git fetch origin`. If Y-T14 has merged, or was dropped, `git switch -c y/Y-T15-bug5-pass origin/main`, then `npm ci`. If Y-T14 is still open at 17:00: **Stack on `y/Y-T14-bug4-home`**: `git switch -c y/Y-T15-bug5-pass y/Y-T14-bug4-home`, then `npm ci` (both cards add a line to `router.ts`). When Y-T14 (or A-T18) merges, at the next checkpoint after you commit and push, run `git fetch origin`, `git merge --no-edit origin/main`, keep every route line in `router.ts` if it conflicts (resolve in the IDE, `git add apps/darwaza-api/src/router.ts`, `git commit --no-edit`; REPO-SETUP 6.8), then `git push`, `npm ci`, and reply in one message, for example `committed. Y-T14 merged`. Open this PR only after Y-T14 has merged (or was dropped) and you have merged `origin/main` in.
- **Waits.** The deployed check needs A-T18 (`preapproveGuest`, due 16:45) to create passes; the unit tests do not. If A-T18 is not on `main` by 17:40, merge on the unit tests and CI, ask Sachin in the chat for his time, and run the deployed check right after he posts "A-T18 merged".
- **Fallback.** At 18:00 (S2): not green → drop it and tell Samarth.

**Files (touch only these).** `apps/darwaza-api/src/guests/pass.ts`, `apps/darwaza-api/src/router.ts` (one line), `apps/darwaza-api/test/pass.test.ts`.

**Interfaces.** Consumes CONTRACTS 4.9 (the `getGuestPass` route function), 5.3.4, 6.2 AT4, 6.4 AP8, `requireUser`, 3.12 `PASS_ID_RE`, 5.4. Produces `getGuestPass` (route `GET /api/app/guests/{id}/pass`; A-T21, B-T20; due 18:00).

**Behaviour.**
1. **`getGuestPass(event)`**, the CONTRACTS 4.9 route-function signature (route 5.3.4), checks in order: `requireUser` (`NO_SESSION`); the `id` path parameter must match `PASS_ID_RE`, else `BAD_ID` (400); one `doc.get` on `tableName('AppTable')` with key `pk` `'PASS#' + id`, `sk` `'PASS'`; no item, or an item whose `userId` is not the caller's, throws `NO_SUCH_PASS` (404).
2. The token is exactly `btoa(JSON.stringify({ g: guestName, f: flat, d: validOn }))`, the bug line, with no encoding step before it. The answer is status 200 through `json` with `passId`, `guestName`, `validOn` and `token`.
3. **Router:** one line mapping `GET /api/app/guests/{id}/pass` to `getGuestPass`.

**Tests** (`pass.test.ts`, rows decided in this plan, not in CONTRACTS). The file imports from `../src/<file>.ts` and calls `attachFakeDynamo(doc)` from `test/fixtures/fake-dynamo.ts` once at the top. Each row's event is the one `appEvent('GET /api/app/guests/{id}/pass', undefined, { 'x-darwaza-user': 'u_7c1e4a9b2d5f8036' })` (from `test/fixtures/events.ts`) returns, with a `pathParameters` key `{ id: 'p_0123456789abcdef' }` added, because `appEvent` sets none; a row may change the header or the id. GP1 to GP6 call `getGuestPass` with that event; GP7 calls `app`. `PASS(name)` = `{ Item: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS', passId: 'p_0123456789abcdef', userId: 'u_7c1e4a9b2d5f8036', flat: 'D-374', guestName: name, phone: '+91 98765 43210', when: 'tomorrow', validOn: '2026-12-18', createdAt: '2026-12-17T14:30:00.000Z' } }`. Values checked with Node 24.22.

| Name | Input | Exact expected output |
|---|---|---|
| GP1 | fake answers `PASS('José Mañas')` | 200, body exactly `{"passId":"p_0123456789abcdef","guestName":"José Mañas","validOn":"2026-12-18","token":"eyJnIjoiSm9z6SBNYfFhcyIsImYiOiJELTM3NCIsImQiOiIyMDI2LTEyLTE4In0="}`; call 0 `input` deep-equal `{ TableName: 'AppTable', Key: { pk: 'PASS#p_0123456789abcdef', sk: 'PASS' } }` |
| GP2 | fake answers `PASS('राहुल शर्मा')` | rejects with an error whose `name` is `'InvalidCharacterError'` (assert the name only) |
| GP3 | no session header and id `'bad'` | rejects `NO_SESSION`, 401 (checked before `BAD_ID`); no fake calls |
| GP4 | id `'p_XYZ'` | rejects `BAD_ID`, 400; no fake calls |
| GP5 | fake answers `{}` | rejects `NO_SUCH_PASS`, 404 |
| GP6 | `PASS('José Mañas')` with `userId: 'u_00000000000000a1'` | rejects `NO_SUCH_PASS`, 404 |
| GP7 | `app` with route key `'GET /api/app/guests/{id}/pass'`, GP1's fake | 200 (routed to `getGuestPass`) |

**Steps.**
- [ ] The AI writes GP1 to GP7 and a `getGuestPass` stub that throws `'not implemented'`; typecheck and lint exit 0; GP1 to GP7 fail. **COMMIT 1. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 1 of Y-T15: guest pass and btoa crash tests
Changed:
- apps/darwaza-api/test/pass.test.ts: GP1–GP7
- apps/darwaza-api/src/guests/pass.ts: getGuestPass stub with the CONTRACTS 4.9 signature (route 5.3.4)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> GP1–GP7 fail; every other row passes
Please run:
  git add apps/darwaza-api/src/guests/pass.ts apps/darwaza-api/test/pass.test.ts
  git status
  git commit -m "test(darwaza-api): Y-T15 pin the guest pass and the btoa crash"
  git push -u origin y/Y-T15-bug5-pass
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rules 1 and 2 (GP1 to GP6). GP7 is rule 3's test; it fails here and passes at COMMIT 3. That is not a conflict with AGENTS R25. **COMMIT 2. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 2 of Y-T15: guest pass token, bug 5
Changed:
- apps/darwaza-api/src/guests/pass.ts: getGuestPass; the checks in order; the token is btoa of the JSON with no encoding step (bug #5)
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> GP1–GP6 pass; GP7 fails (no route line yet); every other row passes
Please run:
  git add apps/darwaza-api/src/guests/pass.ts
  git status
  git commit -m "feat(darwaza-api): Y-T15 guest pass token, bug 5"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] Rule 3 (GP7). **COMMIT 3. AI stops here: summary + commit message; you commit and push; reply committed.**
```text
CHECKPOINT 3 of Y-T15: route the guest pass
Changed:
- apps/darwaza-api/src/router.ts: one line mapping GET /api/app/guests/{id}/pass to getGuestPass
Checked: npm run typecheck -> exit 0, no error TS; npm run lint -> exit 0; npm test -w @btm/darwaza-api -> ℹ fail 0 (GP1–GP7 pass); npm run check -> exit 0
Please run:
  git add apps/darwaza-api/src/router.ts
  git status
  git commit -m "feat(darwaza-api): Y-T15 route the guest pass"
  git push
git status must list only these files under "Changes to be committed".
Reply "committed" when done.
```
- [ ] By 17:40, and only once Y-T14 has merged (or was dropped) and `origin/main` is merged in, you run `npm run check` and open the PR with `gh pr create --base main --web`. If COMMIT 3 is not done by 17:40, open it after COMMIT 2 and push COMMIT 3 to the open PR. Fill in the whole description before you click Create; post later output as a PR comment, because an edit of the title or body re-runs CI. Ask Sachin or Samarth to approve after your last push; merge by 18:00.
- [ ] Deployed check after A-T18 (you run it), from a clean, pulled `main`: `git switch main`, `git pull`, `npm ci`, `npm run deploy` → `Deployed btm-yuvraj at <sha>`. Get a `userId` with the DEPLOY.md `curl` sign-up of `test.user@example.com` (a 409 `ALREADY_REGISTERED` is fine) and then its sign-in. `curl -s -i -X POST "<ApiUrl>/api/app/guests/preapprove" -H "content-type: application/json" -H "x-darwaza-user: <userId>" --data '{"guestName":"राहुल शर्मा","phone":"+91 98765 43210","when":"tomorrow"}'` → 201 with a `passId`; `curl -s -i "<ApiUrl>/api/app/guests/<passId>/pass" -H "x-darwaza-user: <userId>"` → 500 with `x-btm-ref: <ref>`; the commands below with that ref → a signature starting with `InvalidCharacterError @ getGuestPass, apps/darwaza-api/src/guests/pass.ts:`; the same two `curl` lines with `José Mañas` → 200 with a `token`; `npm run canary -- --stack btm-yuvraj` → `Canary: 0 hits`.

```sh
aws dynamodb query --profile btm --table-name btm-yuvraj-btm --key-condition-expression "pk = :pk" --expression-attribute-values '{":pk":{"S":"TRACE#<ref>"}}' --output json > /tmp/y-t07-items.json
jq -r '.Items[] | select(.sk.S | startswith("CAP#")) | .json.S' /tmp/y-t07-items.json > /tmp/y-t07-cap.json
jq -r '.signature' /tmp/y-t07-cap.json
rm /tmp/y-t07-items.json /tmp/y-t07-cap.json
```

**Done when.** GP1 to GP7 pass; PR open by 17:40; merged by 18:00; the deployed check as above (or noted as waiting for A-T18).

**Do NOT.** Encode the name before `btoa` (that is the fix, not the bug); put the token in a URL; read `phone` into the response.

**If stuck (after 2 failed attempts).** GP1's token differs: compare `JSON.stringify({ g, f, d })` key order with the rule (g, f, d), never edit the expected token.

**Prompt for your AI (paste as is)**
```text
Task Y-T15 (the card above). STRETCH 7, started after S1. Read AGENTS.md and the "Global constraints"
section of docs/PLAN-Y-capture.md; no .github/instructions file covers apps/darwaza-api. Then read
docs/CONTRACTS.md section 0, rules G1 to G7 at the start of section 4, and sections 1.4, 2.4, 2.5, 3.1,
3.12 (PASS_ID_RE), 4.1, 4.9 (getGuestPass and the route-function signature), 5.3.4, 5.4, 6.2 (AT4) and
6.4. Open another section of docs/CONTRACTS.md only if this card names it.
The code builds on
apps/darwaza-api/src (router.ts, http.ts requireUser and json, db.ts) and apps/darwaza-api/test/fixtures
(fake-dynamo.ts, events.ts).
Touch only the card's files. Checks in order: NO_SESSION, BAD_ID, then the read; the token line is
btoa(JSON.stringify({ g: guestName, f: flat, d: validOn })) with no encoding step: that is bug #5.
Copy GP1 to GP7 exactly.
Run npm run typecheck, npm run lint and npm test -w @btm/darwaza-api before each checkpoint and put
each result on the Checked line. If I reply "committed. Y-T14 merged" (or "A-T18 merged"), I merged main
into the branch: go on.
Stop at each COMMIT n with the card's CHECKPOINT n block and wait for "committed" (R3, R27).
Never run git add, commit, push, pull, fetch, switch, checkout, merge, rebase, reset, tag, config or -c; gh; curl, wget, Invoke-WebRequest, npm install, npm ci, npm publish, npx, aws or sam. I run those (R28).
Print the deploy, curl and canary commands for me; never run them (R31). After 2 failed attempts, stop.
```

### JOB-STORY: storyboard, voice lines and hero B-roll (Sat 19:00–22:00 · ~180 min · no PR)

**Why.** Sunday has 3 hours for takes and 4.5 hours for the edit. Every take needs its script, stack and clicks fixed tonight.

**Privacy for every recording, tonight and Sunday.** Focus set to Do Not Disturb; quit the chat app, Mail and anything that shows notifications. Only the fresh browser profile. Never show the Billing page, the AWS console's account menu (it shows the account ID, R37), `.env.local`, or `aws sts get-caller-identity`. No real address except the plan's persona; no real company domain except the persona's; no employer name (plan §10 recording rules).

- [ ] 19:00, call with Sachin and Samarth (20 min). Walk plan §10 row by row. Write the final storyboard as one pinned message in the team chat (not a repo file). Per row: the voice, the stack (`btm-live`, `btm-fixed` or the terminal), the exact clicks, the on-screen text (plan §10, word for word), the voice line and the length. Drop rows whose bug was removed at S2; the 2:44 grid lists built bugs only.
- [ ] Agree the edit setup with Samarth: who drives the editor and which free tool (DaVinci Resolve free runs on both laptops; iMovie only if the edit is on your Mac); one free shared folder for takes (a Google Drive folder shared with the three of you only, or a USB stick); file names `<start>-<y|a|b>-<k>.<ext>`, for example `0140-y-2.mov`.
- [ ] Your voice lines: the plan §10 Voiceover cells for 0:00–0:20, 0:20–0:30, 1:40–2:05 and 2:05–2:20, word for word. Read each aloud against a timer. Each must fit its slot (20 s, 10 s, 25 s, 15 s). If one runs long, cut words; keep the meaning and every number. Put the final text in the storyboard message.
- [ ] Stills for 0:00–0:30, made in Keynote (free). No real product's look, logo or name:
  1. A phone screenshot of Darwaza's "No account with this email": on `btm-live`, in the fresh profile with Chrome's device toolbar set to a phone size, sign in with the autofilled `Tanvi.Rathod@Outlook.com`, take the screenshot, then click **Delete** in the consent preview.
  2. A plain ticket card: "Ticket #4471: user can't sign in", with that screenshot as its only attachment.
  3. A generic session-replay frame: the email field shows 24 asterisks (the persona has 24 characters); the fictional address beside it, blurred.
  4. A "Cannot reproduce" stamp (a Keynote shape and text).
- [ ] Hero B-roll on `btm-live`. OBS at 1920×1080, browser zoom 125%, the fresh profile:
  1. Sign up with `tanvi.rathod@outlook.com` typed by hand in lowercase, name `Tanvi` ("Already registered" is fine). Accounts expire after 24 hours (`ACCOUNT_TTL_SECONDS`), so JOB-TAKES checks it again.
  2. The developer's view: dismiss autofill, type the lowercase address by hand, sign in, see "Welcome, Tanvi". Record 3 takes.
- [ ] Rehearse the Finch take (JOB-TAKES, take 2) once on `btm-yuvraj`, with a `Test.User@Example.com` capture of yours and your `.env.local` API URL. Expect 404 before the fix and 200 after. Then `git restore apps/darwaza-api/src/auth/signin.ts` and `git status` is clean.
- [ ] 22:00 feature freeze. After this, only bug fixes (REVIEW-CHECKLIST 3: a feature PR is a BLOCKER).
- [ ] After 22:30: the Y-T14 last step (`npm run seed -- --stack btm-live`), only if Y-T14 shipped.

**Done when.** The storyboard is pinned; your four voice lines are timed; the four stills and the B-roll are in the shared folder; the Finch rehearsal printed 404, then 200.

### JOB-TAKES: your takes and voice lines (Sun 08:30–11:30 · ~180 min · no PR)

**Before the first take.**
- [ ] The privacy rules of JOB-STORY. Terminal: a new window, font 20 pt, `PROMPT='$ '` for that window only. Off camera, paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9) and check that `echo "$ORG/$REPO"` prints the repo (take 2 needs `$REPO`); then `clear`.
- [ ] In the fresh profile on `btm-live`, sign in with the lowercase persona. "No account" means the 24-hour TTL removed it: sign up again (JOB-STORY step). Ask Sachin to confirm that the hero sign-in still gives 200 on `btm-fixed` (A-T14b), re-signing up the persona there if needed.
- [ ] Wait for Samarth's live-demo take (0:35–0:55). He posts its ticket ref in the chat after clicking Send. That is `<ref>` below.

**Take 1, 0:00–0:30.** No screen take: the edit uses Saturday's stills and B-roll. Record only the two voice lines.

**Take 2, 1:40–2:05: laptop replay with Finch.** Off camera first:
```sh
cd ~/code/"$REPO" && git switch main && git pull --ff-only && git status
export BTM_API_URL=<btm-live ApiUrl>
git fetch origin demo/fixed
git diff origin/main origin/demo/fixed -- apps/darwaza-api/src/auth/signin.ts
sam build --build-in-source
```
The diff must show one changed line (CONTRACTS 1.4). `BTM_API_URL` in the shell wins over `.env.local` (CONTRACTS 4.8), so `.env.local` stays on `btm-yuvraj`. Quit Docker Desktop so SAM uses Finch.

On camera (2 or 3 takes, `clear` between them):
1. `npm run btm -- pull <ref>` → first line `Pulled <ref> (POST /api/app/signin, 404 NO_SUCH_ID)`.
2. `sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json` → a `BTM_REPLAY` line with `"result":"reproduced"`, and `"statusCode": 404`.
3. In the editor, change the one line the `demo/fixed` diff shows (the key line just above the `throw`; line 14 stays the `throw`) to its `demo/fixed` text. Type it; save.
4. `sam build --build-in-source`, then the step 2 command again → `"statusCode": 200` and `"result":"not-reproduced"` (a pass, CONTRACTS 4.2).
5. Payoff: in the fresh profile on `btm-fixed` (the address Sachin posted in A-T14b), sign in with the autofilled `Tanvi.Rathod@Outlook.com` → "Welcome, Tanvi".

Off camera after the take: `git restore apps/darwaza-api/src/auth/signin.ts`; `git status` is clean; `rm events/<ref>.json`; `unset BTM_API_URL`. The fix is never committed on `main` (CONTRACTS 1.4).

**Take 3, 2:05–2:20: the privacy split.** Two terminal windows side by side.
- Left (ControlFn): off camera, `CONTROL_FN=$(aws cloudformation describe-stacks --profile btm --stack-name btm-live --query "Stacks[0].Outputs[?OutputKey=='ControlFnName'].OutputValue" --output text)` (it prints nothing), then `clear`. On camera, run the CONTRACTS 4.9 `aws lambda invoke` line (LV1); wait about a minute; `aws logs tail /aws/lambda/btm-live-ControlFn --profile btm --since 15m` → the `Sign-in failed` line with the address in asterisks.
- Right (AppFn): `aws logs tail /aws/lambda/btm-live-AppFn --profile btm --since 3h --filter-pattern '"BTM_CRASH"'` → the line of Samarth's capture, with `‹email: 24 chars · 3 capitals›`.
- 10 minutes after the left invoke: the LV7 metrics view again (`LogEventsWithFindings`, ControlFn at least 1, AppFn 0). One screenshot, cropped below the console header. Close the tab.

**Voice lines.** QuickTime Player → File → New Audio Recording. Quiet room, the same mic for all four, 3 takes each. Names `vo-<start>-y-<k>.m4a`.

**Done when.** By 11:30 the shared folder holds the Finch takes, the two privacy terminals, the metrics screenshot and your four voice lines. You watched every take once at full size and found nothing from the privacy list.

### JOB-EDIT: edit the video with Samarth (Sun 11:30–16:00 · ~270 min · no PR)

- [ ] 11:30, on a call. Samarth drives the editor agreed in JOB-STORY. Import every take. Lay the rows in plan §10 order, voice lines under their shots, on-screen text word for word from plan §10. The title card (0:30–0:35) is the plan §10 text, no voice.
- [ ] Check every on-screen number against the app on `btm-live` (for example "64 of 64", "123 times", "0/8", "₹1,00,000 → ₹1"). If the app shows a different number, change the text and have its owner re-record the line. Never change the app to match the video.
- [ ] Audio: no music, or the YouTube Audio Library only. No Studio-only Resolve effects, no premium Clipchamp items (plan §13.4).
- [ ] **15:00 trigger.** If the full cut will not be ready by 15:45, ship the short cut: the hero (as much of 0:00–2:05 as is cut), the honest card (2:32–2:44) and the architecture shot (2:44–2:55).
- [ ] **16:00 export:** MP4 (H.264), 1920×1080, length 2:55 or less (check it in the file's info).
- [ ] Watch the export once, full screen, with sound. Pause on every frame with text. Re-export if anything from the privacy list shows.

**Done when.** A 1080p MP4 of 2:55 or less is in the shared folder by 16:00, watched once end to end.

### JOB-UPLOAD: YouTube (Sun 16:00–17:00 · ~60 min · no PR)

- [ ] YouTube Studio → Create → Upload videos, on your own free channel. Title: the title-card line up to the colon plus the pitch ("Bug Time Machine: re-run your users' bugs, with fake values that still break the same way").
- [ ] Description: the one-line pitch, the live URL (`btm-live` `WebUrl`), the repo URL, "Built for WeMakeDevs x AWS Winter Hacks 2026". No email address, phone number or account ID.
- [ ] Audience: "No, it's not made for kids". Visibility: Unlisted or Public (plan §8). Never Private: judges cannot open it.
- [ ] Captions: Subtitles → English → Add → Auto-sync; paste the final voice lines from the storyboard message. Check the timing and the spelling of Darwaza, Lambda, Bedrock, SAM and Finch.
- [ ] After HD processing, check signed out: a private window on the laptop, and a phone that is not signed in. It plays, 1080p is offered, captions show.
- [ ] Post the link in the chat. Sachin runs A-T26 (the judge path) in the same hour.

**Done when.** The video plays signed out on a laptop and a phone, with captions, and the link is in the chat.

### JOB-README: writeup links and AI tools list (Sun 17:00–17:45 · ~45 min · PR title "JOB-README writeup links and AI tools list")

The task ID `JOB-README` is in CONTRACTS 1.2 and 10.2. Branch `y/JOB-README-writeup-links`. You run every step yourself; no AI session runs a command here.

- [ ] In a new terminal, paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9); `echo "$ORG/$REPO $SACHIN_GH $SAMARTH_GH"` prints all four values. Then `cd ~/code/"$REPO"`.
- [ ] `git fetch origin && git switch -c y/JOB-README-writeup-links origin/main` (REPO-SETUP 6.1), then `npm ci`.
- [ ] Edit by hand only your parts of `README.md` (CONTRACTS 1.4: each person edits only their own sections):
  1. plan §11 item 1: the video link (B-T15's skeleton holds the placeholder);
  2. item 12, "AI tools used": the table below;
  3. item 13: the line `Feasibility research before Dec 17; all project code written Dec 17–20.`
- [ ] The AI tools table (plan §11 item 12: every tool, and what it was used for). Ask in the chat whether anyone used another tool, for example for the research notes, and add it:

  | Tool | Who | Used for |
  |---|---|---|
  | Claude Code (Yuvraj's existing Claude subscription) | Yuvraj | the plan and handoff documents before Dec 17 (no code); code for the Y tasks; local reviews of teammates' PRs |
  | Gemini 4 Hydrogen in Google Antigravity (Pro account held before the event) | Sachin, Samarth | code for their tasks |
  | GPT Luna 6.x in GitHub Copilot (Pro account held before the event) | Sachin, Samarth | code and review help |
  | Amazon Nova on Amazon Bedrock | the product (AnalyzeFn) | rewords the causes table; it never decides a cause |

- [ ] **Commit (you, by hand; docs only, no test commit: a docs card starts with its docs commit, AGENTS R25 item 1, REVIEW-CHECKLIST 6).** `npm run check` passes. `git add README.md`; `git status` (only `README.md`); `git commit -m "docs(readme): JOB-README writeup links and AI tools list"`; `git push -u origin y/JOB-README-writeup-links`.
- [ ] By 17:45, `gh pr create --base main --web` with the title above; fill in the whole description before you click Create (a later edit re-runs CI). `gh pr edit <N> --add-reviewer "$SACHIN_GH,$SAMARTH_GH"`. Each confirms their rows; one approves. You merge with "Create a merge commit" before 19:30.
- [ ] A conflict with A-T27 or B-C15 (they edit the README in the same hours): REPO-SETUP 6.8, keep both sides' sections, then ask for a new approval.

**Done when.** PR open by 17:45; merged before 19:30; `main`'s README shows the video link, the AI tools table and the line.

**Do NOT.** Touch anyone else's README section. Add an email address, an account ID or an `ApiUrl`.

### JOB-WRITEUP: the submission text (Sun 17:45–19:30 · ~105 min · no PR)

- [ ] Draft in a plain text file outside the repo, `~/btm-submission/writeup.txt`. About 250 words (plan §11), in this order:
  1. The person and the moment, told generically (a user who cannot sign in; the screenshot ticket). Never your employer.
  2. What BTM does, in 3 sentences.
  3. The AWS services and their jobs, in one line: CloudFront, API Gateway (HTTP API), Lambda, DynamoDB, Bedrock (Amazon Nova), CloudWatch (data protection and alarms), SNS email, S3, SAM with Finch.
  4. The honest limits, in 2 sentences, from the README's Known limits.
  5. One short paragraph per person: each writes 2 sentences on what they built and posts them in the chat by 18:30.
  6. Links: live URL, video, repo.
  7. The AI tools list (as in the README) and the line "Feasibility research before Dec 17; all project code written Dec 17–20."
- [ ] `wc -w ~/btm-submission/writeup.txt` prints between 220 and 280.
- [ ] Every number comes from the app or the README. No real address except the persona, no account ID, no employer.
- [ ] Keep the BOOT test BT1 screenshot (the repo's `created_at` and `public`; not the BtmTable item BT1) ready, in case the form takes images.
- [ ] Sachin and Samarth read it by 19:15 and reply "ok".

**Done when.** Both teammates replied "ok" to the final text.

### JOB-SUBMIT: submit and tag (Sun 19:30–21:00 · ~90 min · no PR)

- [ ] In a new terminal, paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9); `echo "$ORG/$REPO"` prints the repo.
- [ ] **19:00 Sunday audit (REPO-SETUP 6.10, last paragraph).** You run all of it:
  1. Settings unchanged (6.10 step 2): `cd ~/btm-governance`, run the six snapshot commands of REPO-SETUP 3.9 with `-sun` in place of `-thu`, then:
     ```sh
     for f in repo ruleset-main ruleset-branches ruleset-tags actions access; do diff "snap-$f-thu.json" "snap-$f-sun.json"; done
     ```
     Expected: no output.
  2. Nothing stored (6.10 step 3) and no workflow runs from other files (6.10 step 4), as in "Reviewing teammates' PRs", part 3, steps 7 and 8.
  3. Every PR merged since the Saturday audit (Sat 08:30 IST = 03:00 UTC):
     ```sh
     gh pr list --repo "$ORG/$REPO" --state merged --search "merged:>=2026-12-19T03:00:00Z" \
       --json number,title,author,mergedBy,mergedAt,reviews --limit 100
     ```
     For each, check the approver (the other teammate), the approval after the last push, the base (`main` throughout) and the Checks tab (exactly one `check` and one `guard`). A PR you did not review before it merged gets the review of part 3, step 3.
  4. Post anything wrong in the team chat before 19:30. It is fixed or reverted (REPO-SETUP 6.11) before the tag.
- [ ] Pre-checks: `cd ~/code/"$REPO" && git switch main && git pull --ff-only`; `gh pr list --state open` (nothing that must still merge); `gh run list --branch main --limit 3` (the latest run succeeded); Sachin posted `Canary: 0 hits` for `btm-live` (A-T23); A-T26 passed; the video plays signed out.
- [ ] Fill the submission form on the hackathon page from `writeup.txt`, with the live URL, the video and the repo. Submit before 21:00.
- [ ] Sachin and Samarth open the submitted entry and click every link. Each replies "checked".
- [ ] Tag the submitted commit (REPO-SETUP 8.5 step 1):
  ```sh
  git switch main && git pull
  git ls-remote --tags origin 'submitted-*'
  git tag -a submitted-2026-12-20 -m "Winter Hacks 2026 submission"
  git push origin submitted-2026-12-20
  git ls-remote --tags origin submitted-2026-12-20
  ```
  The first `git ls-remote` prints nothing (nobody took the name); if it prints a line, stop and post it in the chat. The last command prints one line.
- [ ] Post in the chat: "Submitted at <time>. Tag submitted-2026-12-20 on <short sha>." From now: no commits, merges or deploys (plan §8, 21:00–23:59 buffer).

**Done when.** The entry is submitted, both teammates checked it, and the tag is on `origin`.

### JOB-FREEZE: repo to read-only (Sun 23:59 · ~10 min · no PR)

- [ ] In a new terminal, paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9); `echo "$ORG/$REPO $TEAM"` prints all three values. Then `cd ~/code/"$REPO"`.
- [ ] After 23:59 IST (18:29 UTC), lower `btm-devs` to Read (REPO-SETUP 8.5 step 2): repo Settings → Collaborators and teams → `btm-devs` → Read. Or: `gh api --method PUT "orgs/$ORG/teams/$TEAM/repos/$ORG/$REPO" -f permission=pull` (after `gh auth refresh --hostname github.com --scopes admin:org`; REPO-SETUP 3.9 dropped that scope; if the call fails, use the browser path).
- [ ] `gh api "repos/$ORG/$REPO/collaborators?affiliation=all" --jq '[.[] | {login, role_name}]'` → both teammates show `read`.
- [ ] `git fetch origin && git rev-parse origin/main 'submitted-2026-12-20^{}'` → two identical lines.
- [ ] The only exception later is RECOVERY.md section 5 (the README live link).
- [ ] From Mon Dec 21: plan §13.5 teardown. Sachin leads it. You delete `btm-yuvraj` only when he posts the order (AGENTS R32 teardown exception). Keep the repo public and unchanged (REPO-SETUP 8.5 step 3).

**Done when.** The team shows Read, and `main` still points at the tag.

## Reviewing teammates' PRs

Who approves when: REPO-SETUP 6.5. How the reviewing Claude behaves: REVIEW-CHECKLIST sections 1 to 8 (they replace AGENTS R28 during a review). This section gives your commands for the three review windows. One-time setup on Thursday after BOOT: `mkdir -p ~/btm-reviews` (review drafts live here, outside the repo). The commands use `$ORG`, `$REPO`, `$TEAM` and the login variables: in any new terminal (Saturday and Sunday too), first paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9) and check that `echo "$ORG/$REPO"` prints the repo.

Claude reviews from a clean `main` and never checks out PR code; you post every review yourself (REPO-SETUP 6.6 and 6.9, REVIEW-CHECKLIST 1, 2 and 8). PR code runs only in CI (step 4).

### Part 1: one review (Thu 08:30 to 22:30; Saturday and Sunday until submission)

Review at your own commit checkpoints: after you commit and push, your tree is clean. Do the review, switch back to your branch, then reply "committed" to your task session.

1. See what waits for you:
   ```sh
   gh pr list --state open --search "review-requested:@me"
   gh pr list --state open
   ```
   Order: PRs that a gate or a teammate waits on first (T1 11:00 and T2 22:30 on Thursday; S1 11:00 and S2 18:00 on Saturday). On Saturday morning, Friday's protected-path and `contract:` PRs come first (REPO-SETUP 6.5): `guard` passes only with your approval on the latest commit; the author then clicks "Re-run all jobs".
2. Start from an up-to-date `main` (REVIEW-CHECKLIST 2). You run:
   ```sh
   cd ~/code/"$REPO" && git switch main && git pull --ff-only && git status
   git fetch origin +pull/<n>/head:review/pr-<n>
   mkdir -p ~/btm-reviews
   ```
   `git status` must be clean. Nothing is checked out; the ref only lets Claude run read-only git on the PR (REVIEW-CHECKLIST 2).
3. A new Claude Code session for each PR, so text in one PR cannot steer the next review (REVIEW-CHECKLIST 1.3): run `claude --add-dir ~/btm-reviews` at the repo root (`~/btm-reviews` is the one outside folder the review uses, REVIEW-CHECKLIST 1.1), or `/clear` between PRs. Type:
   ```text
   Review PR #<n> with docs/REVIEW-CHECKLIST.md. Write the section 7 draft to ~/btm-reviews/pr-<n>.md and show it to me. Do not post anything.
   ```
   Claude uses only the read-only commands of REVIEW-CHECKLIST 1.5 (`gh pr view`, `gh pr diff`, `gh pr checks`, `gh pr list`, and `git status/diff/log/show/grep` on `review/pr-<n>`) (REPO-SETUP 6.9). When it asks for the REVIEW-CHECKLIST 6 timeline command (`gh api ... /timeline`), you run it and paste its output, or "no output". Then run `/code-review high <n>` for a correctness pass. Never `max` or `ultra`, never `--comment`. Ask Claude to add each finding you agree with to the draft, under its checklist item.
4. PR code runs only in CI. Nobody installs or runs a teammate's PR locally, on this Mac or on any other machine: no `npm ci`, `npm run check` or `npm run dev` on a PR (REPO-SETUP 6.6). Check behaviour from CI's results and the author's pasted Done-when output or screenshot. If CI is missing or unclear, or the card has UI text and there is no screenshot, ask the author for the output or a screenshot, or request changes (on Thursday night, a Comment instead; Part 2).
5. Read the draft yourself, then post exactly one of:
   ```sh
   gh pr review <n> --approve --body-file ~/btm-reviews/pr-<n>.md
   gh pr review <n> --comment --body-file ~/btm-reviews/pr-<n>.md
   gh pr review <n> --request-changes --body-file ~/btm-reviews/pr-<n>.md
   ```
   APPROVE → `--approve`; COMMENT → `--comment`; REQUEST CHANGES → `--request-changes`, except on Thursday night (part 2).
6. After any new push: you run `git fetch origin +pull/<n>/head:review/pr-<n>` again; Claude reads only the new commits with `git log --oneline <old head>..review/pr-<n>` and `git diff <old head> review/pr-<n>` (REVIEW-CHECKLIST 8 step 3). Then you approve again (the last-push rule, REPO-SETUP 6.6).
7. Near a gate, never hold a PR for SHOULD-FIX or NIT items (REVIEW-CHECKLIST 3). After the Saturday 22:00 freeze, a feature PR is a BLOCKER. After submission, nothing merges.
8. End: you delete the ref with `git branch -D review/pr-<n>` (the AI runs only read-only git, AGENTS R28). You `git switch <your branch>` and go back to your task.

### Part 2: Thursday night (21:00 to log-off)

- PRs that must merge on Friday get **Comment** reviews only, never "Request changes" (REPO-SETUP 6.5 Thursday-night row). A change request would block them all Friday, while you are offline.
- A PR that is ready gets your approval before you log off; its author merges it.
- Your own open PRs: merge them before you log off, or leave them for Saturday. Only the author merges (REPO-SETUP 6.7).
- Last command before you log off: `gh pr list --state open --search "review-requested:@me"`. Every PR listed has your Comment or Approve.

### Part 3: Saturday 08:30, Friday's merges (JOB-AUDIT)

0. In a new terminal, paste the three `export` lines from your Thursday "Rules on" post (REPO-SETUP 3.1 with the real values, 3.9); `echo "$ORG/$REPO"` prints the repo.
1. `cd ~/code/"$REPO" && git switch main && git pull --ff-only && git status`
2. List every PR merged since T2 (REPO-SETUP 6.10 step 1, REVIEW-CHECKLIST 10). The filter starts at Thursday 22:30 IST (17:00 UTC):
   ```sh
   gh pr list --repo "$ORG/$REPO" --state merged --search "merged:>=2026-12-17T17:00:00Z" \
     --json number,title,author,mergedBy,mergedAt,reviews,commits,baseRefName --limit 100
   ```
   Then add the Thursday daytime PRs that no Claude review covered (REVIEW-CHECKLIST 10): Y-T01a and Y-T01b (the short skeleton-PR check), and every PR by Sachin or Samarth with no review by you, for example A-T01a, B-T01a and B-T01b from your Y-T02 hour:
   ```sh
   gh pr list --repo "$ORG/$REPO" --state merged --search "merged:2026-12-17T02:30:00Z..2026-12-17T17:00:00Z" \
     --json number,title,author,reviews --limit 100
   ```
3. For every PR on the two lists, the four hand checks first, by 09:00 (REPO-SETUP 6.10 step 1). The `reviews`, `commits` and `baseRefName` fields of step 2 give most of them; for the rest use `gh pr view <n> --json reviews,commits,baseRefName`, the REVIEW-CHECKLIST 6 timeline command and the PR's Checks tab:
   - the approver was the one REPO-SETUP 6.5 names for that day (on Friday, the other teammate);
   - the approval came after the last push;
   - the base was `main` throughout (`baseRefName` is `main`; the timeline shows no `base_ref_changed`);
   - the Checks tab shows exactly one `check` and one `guard`.

   Re-check first any item a Friday reviewer flagged with "Yuvraj please re-check: <item>" (REVIEW-CHECKLIST 9 step 8).

   Then the full Claude review. Before 09:00, only the risky PRs: those that touch `packages/node` capture code, privacy, a protected path (REPO-SETUP 3.7) or `docs/CONTRACTS.md`, and A-T10. The others go in the Saturday gaps after S1 (JOB-AUDIT). For each: you run `git fetch origin +pull/<n>/head:review/pr-<n>` (it works on merged PRs too). Then, in a new session started with `claude --add-dir ~/btm-reviews` at the repo root:
   ```text
   Post-merge review of PR #<n> with docs/REVIEW-CHECKLIST.md section 10. Write the draft to ~/btm-reviews/merged-<n>.md and show it to me. Do not post anything.
   ```
   Claude compares the PR with the base `B` of REVIEW-CHECKLIST 10 (the merge commit's first parent, `<sha>^1`), never with `main`. Then `/code-review high <n>`. The verdict is `POST-MERGE OK` or `FOLLOW-UP NEEDED`.
4. Post it yourself: `gh pr comment <n> --body-file ~/btm-reviews/merged-<n>.md`. Then `git branch -D review/pr-<n>`.
5. Follow-ups. A merged PR is never fixed by a force-push or by new commits on its old branch. Each BLOCKER becomes a fix task for the author: a new branch `<a|b>/<TASK-ID>-fix-<slug>`, commits `fix(<scope>): <TASK-ID> <what>`, a new PR. A merge that turned `main` red or lets a raw value out gets a revert PR (REPO-SETUP 6.11), approved by Sachin or Samarth:
   ```sh
   git fetch origin
   git switch -c y/revert-pr-<N> origin/main
   git revert --no-edit -m 1 <merge-commit-sha>
   git push -u origin y/revert-pr-<N>
   gh pr create --base main --title "revert: PR #<N> <reason>" --body "<why>"
   ```
6. Settings unchanged (REPO-SETUP 6.10 step 2): `cd ~/btm-governance`, run the six snapshot commands of REPO-SETUP 3.9 with `-sat` in place of `-thu`, then:
   ```sh
   for f in repo ruleset-main ruleset-branches ruleset-tags actions access; do diff "snap-$f-thu.json" "snap-$f-sat.json"; done
   ```
   Expected: no output.
7. Nothing stored (REPO-SETUP 6.10 step 3): secrets 0, variables 0, hooks 0, keys 0; `git log --oneline origin/main -- .github` lists only your commits.
8. No workflow runs from other files (REPO-SETUP 6.10 step 4). In `~/code/"$REPO"`:
   ```sh
   gh api --paginate "repos/$ORG/$REPO/actions/runs?per_page=100" --jq '.workflow_runs[] | select((.path != ".github/workflows/ci.yml" and .path != ".github/workflows/guard.yml") or (.event == "push" and .head_branch != "main")) | [.path, .head_branch, .actor.login, .event] | @tsv'
   ```
   Expected: only CodeQL lines (their path starts with `dynamic/`), or a line from a workflow file you added in your own merged PR. Any other line: open that run, find its PR, and treat the PR as unreviewed (step 3).
9. Audit log in the browser (REPO-SETUP 6.10 step 5): only Thursday's setup entries, plus any REPO-SETUP 8.1 step 6 change that was posted in the team chat.
10. Post one line per fix in the chat (PR number, owner, branch `<a|b>/<TASK-ID>-fix-<slug>`), ordered by risk to S1 (11:00).

