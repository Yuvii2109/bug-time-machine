<!--
PR title: the card's "PR title" exactly, in the form "<TASK-ID> <card title>", for example "B-T14 CLI replay".
A follow-up fix: "<TASK-ID> fix <what>". A revert: "revert: PR #<N> <reason>".
Contract changes only: "contract: <what changes>" (docs/CONTRACTS.md section 0).
Fill in every section. Paste real command output; never retype it.
-->

## Task
- Task ID:
- Plan and card: `docs/PLAN-?.md`, card <TASK-ID>
- Branch:
- Depends on (PR links, or "none"):

## What changed
<!-- 1 to 5 plain bullets. -->
-

## Files touched
<!-- You (the human) run:  git fetch origin  then  git diff --stat origin/main...HEAD
     and paste the output. Your AI never runs git fetch (AGENTS R28).
     It must match the card's file list. -->
```text

```
- Matches the card's file list: yes / no (if no, explain why here)

## Done-when output
<!-- Paste the real output of npm run check (at least its last 30 lines),
     then the output of every command in the card's "Done when" block. -->
```text

```

## Commits
<!-- Paste the output of:  git log --oneline origin/main..HEAD -->
```text

```

## Checklist
- [ ] Tests were written from the card's table first and committed before the code (they failed at that commit), or the card's COMMIT 1 is the `chore(...)`, `docs(...)` or `feat(...)` commit it states (config, dependency and docs cards, and cards whose first slice has no unit test rows)
- [ ] Commits follow the checkpoint rules: tests first, small slices, task ID in every message
- [ ] I ran every `git add`, `git commit` and `git push` myself, and never amended, rebased or force-pushed
- [ ] My AI ran only read-only git, the card's npm scripts (never one that keeps running, such as `npm run dev`) and read-only text search (AGENTS R3, R28): no git command that writes, no `gh`, `curl`, `wget`, `Invoke-WebRequest`, `npx`, `npm install`, `npm ci`, `npm publish`, `aws`, `sam`, `git config`, `git -c` or `git submodule` (except `git submodule status`), and no other network or account command. It wrote nothing under `.git/` or `.vscode/`
- [ ] `npm run typecheck`, `npm run lint` and `npm test` are green on my machine (output above)
- [ ] No new dependencies (or the card lists it with its exact version; name it here: )
- [ ] No raw personal data in code, logs, errors, tests or fixtures: only `@example.com` / `@example.org` addresses and made-up names
- [ ] No secrets: no keys, tokens, AWS account ID or anything from `.env.local`
- [ ] No files outside the card's list, and no protected path (`docs/REPO-SETUP.md` section 3.7: for example `AGENTS.md`, `.github/`, `.agents/`, `docs/CONTRACTS.md`, the root `package.json`, `package-lock.json`) unless the card lists it. No change to `darwaza/` (the submodule pointer or any file under it) or `.gitmodules`, ever
- [ ] No new `install`, `prepare`, `pre...` or `post...` script in any `package.json`
- [ ] Contracts unchanged, or the contract PR is linked here: #
- [ ] No AWS resource added (or only inside the card's part of `template.yaml`); I deployed only to: none / my own stack / the stack the card names
- [ ] I read the whole diff myself before opening this PR

## AI tool and model (for the writeup's AI-tools list)
- Tool: GitHub Copilot (VS Code) / Google Antigravity / none
- Model and setting: (for example "GPT-6.1 Luna" or "Gemini 4 Hydrogen, very high reasoning")
- What I wrote or fixed by hand (one line):

## Notes for the reviewer
<!-- Anything unfinished, a "BLOCKED: <reason>" line, or questions. -->
