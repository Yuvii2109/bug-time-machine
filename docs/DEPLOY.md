# Deploying a BTM stack

*For Sachin (Mac, `btm-a`), Samarth (Windows, `btm-b`) and Yuvraj (Mac, `btm-yuvraj`). Placeholders: `<stack>` is your stack name, `<ApiUrl>` is your stack's `ApiUrl` output, `<sha>` is a 40-character commit id. Never write a real account id, URL or email into this file, a PR or the team chat.*

Everyone deploys into the one team AWS account (Free plan, ap-southeast-2, Sydney), each to their own stack. Only `npm run deploy` deploys (zero-rupee rule 7).

## 1. One-time setup

**Tools.** Node 24 (24.12.0 or a later 24.x; not 25 or newer), Git, AWS CLI 2.32 or later (for `aws login`), SAM CLI 1.174 or later (`docs/START-HERE.md` section 4).
- Mac: `brew install awscli aws-sam-cli`
- Windows: the AWS CLI MSI and the AWS SAM CLI 64-bit MSI from the AWS docs, then open a new PowerShell window.

Check: `aws --version` and `sam --version`.

**Clone.** Mac: clone under `~/code/` (Finch mounts only folders under `~`). Windows: clone under `C:\code\`, and run `git config --global core.longpaths true` before cloning.

```sh
git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git
cd bug-time-machine
git config submodule.recurse true
git submodule status
```

`git submodule status` prints one line that starts with a space, then `619c1d8`, then ` darwaza`. If you cloned without submodules, run `git submodule update --init`. `darwaza/` is the read-only Darwaza submodule: never edit anything in it. `npm ci` fails while `darwaza/` is empty, because two workspaces live there. Then:

```sh
npm ci
```

**`.env.local`** (git-ignored; never paste its values anywhere, AGENTS R37):

| | Mac | PowerShell |
|---|---|---|
| copy | `cp .env.local.example .env.local` | `Copy-Item .env.local.example .env.local` |
| edit | `open -e .env.local` | `notepad .env.local` |

Fill in two keys: `TEAM_ACCOUNT_ID` (the 12-digit account id; Yuvraj sends it to you privately, never in the group) and `BTM_STACK` (`btm-a` for Sachin, `btm-b` for Samarth, `btm-yuvraj` for Yuvraj). Leave the others empty for now.

**Sign in to profile `btm`.** First accept Yuvraj's invite to the AWS account (an email from AWS) and sign in to the AWS console in your browser. Then:

```sh
aws configure set region ap-southeast-2 --profile btm
aws login --profile btm
```

A browser tab opens and lists your AWS sign-ins. If it keeps loading, reload it once. Click your sign-in (the card title, never its **X**); the tab then says your credentials were shared, and you can close it. If the page never loads, press Ctrl+C and run `aws login --profile btm --remote`: open the URL it prints, sign in, and paste the code it shows back into the terminal. If your invite is an IAM Identity Center one and `aws login` does not list it, run `aws configure sso` instead: at `Profile name` type `btm` (never accept the suggested name, it contains the account id) and choose region `ap-southeast-2`; from then on sign in with `aws sso login --profile btm` wherever this file says `aws login --profile btm`. An IAM user access key, if Yuvraj gives you one instead, goes only in `~/.aws/credentials` under `[btm]` and needs no sign-in.

**Check the account guard by eye** (never paste the output):

```sh
aws sts get-caller-identity --profile btm --query Account --output text
```

It must print the same 12 digits as `TEAM_ACCOUNT_ID`. No `AWS_*` variable may be set: Mac `env | grep '^AWS_'`, PowerShell `Get-ChildItem Env:AWS_*`; both must print nothing. Your `~/.aws/config` has `[profile btm]` with `region = ap-southeast-2` and no `[default]` section.

Optional: SAM sends usage data to AWS. To stop it, Mac: add `export SAM_CLI_TELEMETRY=0` to `~/.zshrc`; Windows: `setx SAM_CLI_TELEMETRY 0`, then open a new window. (It is a `SAM_*` variable, so the account guard does not mind it.)

## 2. Deploy your stack

```sh
git switch main
git pull
git submodule update --init
npm ci
git status
npm run deploy
```

`git status` must say the tree is clean and must not list `darwaza`. `npm run deploy` deploys `BTM_STACK`; `npm run deploy -- --stack <stack>` names it explicitly. The first deploy takes a few minutes.

What a good run looks like:
- First Vite's web build (`npm run build -w @btm/web`, section 13), then five `Building codeuri:` lines (`apps`, `services/btm-api/src` twice, for BtmApiFn and WebFn, `services/analyze/src` and `services/control/src`; `sam build` builds every function, even one only `btm-live` deploys), each followed by `package.json file not found. Bundling source without installing dependencies.` If you see `NodejsNpmEsbuildBuilder:NpmUpdate` or `Cannot find esbuild` instead, your copy of `main` is older than the CodeUri fix (CONTRACTS 2.6): stop, `git pull`, `npm ci`, deploy again.
- `Build Succeeded`, the CloudFormation event table, then the stack outputs.
- The last line: `Deployed <stack> at <sha>`. Post that line in the team chat.

Two warnings are harmless: `CryptographyDeprecationWarning: DSA is deprecated` and the SAM telemetry notice.

**Never paste the full deploy output** anywhere: SAM prints the account id in it (the changeset ARN). Post only the `Deployed` line, or the `deploy:` line and SAM's `Error:` line when it fails. Before you post an `Error:` line or a failure reason, replace every 12-digit number (it sits inside `arn:aws:...` text) with `<account>`.

## 3. Read your outputs

```sh
aws cloudformation describe-stacks --profile btm --stack-name <stack> --query "Stacks[0].Outputs" --output table
```

Four outputs: `ApiUrl`, `AppTableName` (`<stack>-app`), `BtmTableName` (`<stack>-btm`) and `WebUrl`, the web app (the same as `ApiUrl` without the CDN, section 13). Put `ApiUrl` into `.env.local` as `BTM_API_URL=<ApiUrl>` (no trailing slash). The Vite dev server (`npm run dev`) and `npm run btm -- pull` read it from there.

## 4. Smoke test

Mac:

```sh
curl -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" --data '{"email":"a@example.com"}'
```

PowerShell (`curl.exe`, not the `curl` alias):

```powershell
Set-Content -Path "$env:TEMP\smoke.json" -Value '{"email":"a@example.com"}' -NoNewline -Encoding ascii
curl.exe -s -i -X POST "<ApiUrl>/api/app/signin" -H "content-type: application/json" --data-binary "@$env:TEMP\smoke.json"
```

Expected: status `404`, header `content-type: application/json; charset=utf-8`, body `{"code":"NO_SUCH_ID","message":"No account with this email"}`, and no `x-btm-*` header. That holds until Y-T05a is deployed (AppFn runs Darwaza's own handler); after it, the same 404 body comes with an `x-btm-status` or `x-btm-ref` header.

Two more quick checks (PowerShell: the same commands with `curl.exe` in place of `curl`): the same call with no body (`curl -s -X POST "<ApiUrl>/api/app/signin"`) answers `{"code":"BAD_EMAIL","message":"Enter a valid email address"}`; `curl -s "<ApiUrl>/api/nope"` answers `{"message":"Not Found"}`, the same body as API Gateway's own 404 (WebFn answers unknown `GET` paths, section 13).

## 5. Logs

```sh
aws logs tail /aws/lambda/<stack>-AppFn --profile btm --since 10m
```

The other groups are `/aws/lambda/<stack>-BtmApiFn`, `/aws/lambda/<stack>-AnalyzeFn` and `/aws/lambda/<stack>-WebFn` (1-day retention; WebFn logs nothing of its own). Add `--follow` to keep watching; stop it with Ctrl+C. Never use CloudWatch Live Tail in the console (zero-rupee rule 8, `docs/START-HERE.md` section 12).

## 6. When deploy refuses

Every refusal is one line starting `deploy: ` (CONTRACTS 7.4). Nothing is created before `sam build`.

| Message | Fix |
|---|---|
| `deploy: no .env.local; copy .env.local.example and fill it in (docs/DEPLOY.md)` | Section 1, `.env.local` |
| `deploy: no stack; pass --stack <name> or set BTM_STACK in .env.local` | Set `BTM_STACK` in `.env.local` |
| `deploy: unknown stack "<s>"; use btm-yuvraj, btm-a, btm-b, btm-live or btm-fixed` | A typo in `--stack` or `BTM_STACK` |
| `deploy: unknown mode "<mode>"; use event, judging or paused` | Drop `--mode` (the default is `event`) or fix its value |
| `deploy: the darwaza submodule is not checked out; run git submodule update --init` | Run that command, then `npm ci` |
| `deploy: the working tree is not clean; commit or stash your changes first` | `git status`: commit your work, or `git stash -u` (the `-u` also stashes new files). A change under `darwaza/` also counts: run `git -C darwaza status`; `git -C darwaza checkout -- .` undoes edits, and `git -C darwaza clean -f -d` deletes new (untracked) files there (nothing under `darwaza/` is yours to keep) |
| `deploy: TEAM_ACCOUNT_ID is missing or not 12 digits in .env.local` | Fix that line: 12 digits, no quotes, no spaces |
| `deploy: cannot read the account of profile btm; sign in again (docs/DEPLOY.md section 1)` | `aws login --profile btm`, or `aws sso login --profile btm` for an SSO profile (sign-ins expire) |
| `deploy: profile btm is signed in to a different AWS account than TEAM_ACCOUNT_ID` | You signed in to the wrong account, or `TEAM_ACCOUNT_ID` has a typo. Never deploy anyway |
| `deploy: unset these variables first: <names>` | Mac: `unset <name>`; PowerShell: `Remove-Item Env:<name>`. Then find where your shell profile sets it |
| `deploy: unsafe argument for sam on Windows` | A value in `.env.local` (for example `BEDROCK_MODEL_ID`) has a character outside letters, digits and `@._:=/,+-`; fix the value |
| `deploy: web build failed (see the output above)` | Read Vite's error above it. Run `npm run build -w @btm/web` on its own to see it again; `npm ci` if a package is missing |
| `deploy: cannot embed apps/web/dist in services/btm-api/src/web-entry-gen.ts` | The web build left no `apps/web/dist/index.html`, or a file there cannot be read: run the web build again, then deploy again |
| `deploy: sam build failed (see the output above)` | Read SAM's `Error:` line. `Cannot find esbuild` or `NpmUpdate`: see section 2. Otherwise run `npm ci` and try once more, then post the `Error:` line |
| `deploy: sam deploy failed (see the output above)` | Read the first `CREATE_FAILED` or `UPDATE_FAILED` reason in the event table and post it (not the whole output), with every 12-digit number replaced by `<account>`. A stack in `ROLLBACK_COMPLETE` must be deleted before the next deploy: ask Yuvraj first |

## 7. Rules

- Deploy only your own stack, and only with `npm run deploy`. Never run `sam deploy` or `sam delete` yourself, and never change anything in the AWS console (AGENTS R32).
- Never edit anything under `darwaza/` (the read-only Darwaza submodule). A change there makes the tree dirty, so `npm run deploy` refuses.
- `btm-live` and `btm-fixed` are deployed only by Sachin, as his cards say (section 9).
- Your AI never runs `aws`, `sam`, `npm run deploy` or any git command that writes (AGENTS R28, R31). You run them.
- The 12 zero-rupee rules of `docs/START-HERE.md` section 12 apply to every step: Free plan only, never Upgrade, no card or UPI, no promo codes, Bedrock means Amazon Nova only.

## 8. Windows notes

- `scripts/deploy.ts` starts `sam` through `cmd.exe` (Windows starts `sam.cmd` only that way), and first checks every argument against the CONTRACTS 7.4 character list. A value outside it stops the deploy with `deploy: unsafe argument for sam on Windows`.
- Long paths must be on: `git config --global core.longpaths true` (before cloning).
- Use PowerShell commands where this file gives them, and `curl.exe`, not `curl`.
- The 30-minute T1 rule: if your first deploy still fails after 30 minutes, post the `deploy:` line and SAM's `Error:` line in the team chat (every 12-digit number replaced by `<account>`), and Sachin deploys `btm-b` from his Mac. You go on with the front-end cards.

## 9. Deploying `btm-live`

Sachin only. From a clean, up-to-date `main`, with `ALARM_EMAIL_1..3` and `BEDROCK_MODEL_ID` set in his `.env.local`:

```sh
npm run deploy -- --stack btm-live
```

Then Samarth runs `npm run deploy-web -- --stack btm-live` once B-T11b exists (B-C06); until the account is verified for CloudFront (section 13), WebFn serves the web app at `<ApiUrl>` and `deploy-web` only prints that URL. Sachin runs it only if that fails for 30 minutes (A-T13a). Each person runs only the commands AGENTS R32 gives them. An empty `BEDROCK_MODEL_ID` keeps the stack's previous value; to change it back, set the wanted id explicitly.

## 10. Local replay on a Mac

```sh
sam build --build-in-source AppFn
sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json
```

SAM uses Docker when Docker Desktop is running, otherwise Finch: quit Docker Desktop or set SAM's Finch preference. The repo must be under `~`. `replay.env.json` points DynamoDB at `127.0.0.1:9`, so a replay can never reach AWS. This works once AppFn runs BTM's wrapper (Y-T05a deployed on `main`); before that AppFn is Darwaza's plain handler, which ignores the replay block.

Build only AppFn, as above: a replay needs nothing else. A plain `sam build --build-in-source` bundles every function, WebFn too, and WebFn's entry `services/btm-api/src/web-entry-gen.ts` exists only after `npm run deploy` or `node scripts/embed-web.ts` has run in this checkout (section 13). In a fresh clone it stops with `entry point .../web-entry-gen.ts does not exist`: add `AppFn`, or run `node scripts/embed-web.ts` once (it builds the web app and writes that file; it touches no AWS).

## 11. Kill switch

Stops a stack at once when costs or traffic run away (plan §13.3 item 7). On `btm-live` only Sachin or Yuvraj runs it. Run it from a clean tree, because it deploys through `scripts/deploy.ts`. Both the pause and the undo deploy what you have checked out, so run them from the stack's own source: for `btm-live` a clean, up-to-date `main` (section 9); for `btm-fixed` the checkout with `darwaza` at the `demo-fixed-2026-12-17` commit; for your own stack, the branch you last deployed.

```sh
npm run kill-switch -- --stack <stack>
npm run kill-switch -- --stack <stack> --undo
```

- The first command sets every function's reserved concurrency to 0, then deploys the stack in `paused` mode (API throttles 0/0). Its last line is `Paused <stack>`.
- While the stack is paused, every API call answers `429` with `{"message":"Too Many Requests"}`. That is the switch working, not a bug.
- The second command deploys in `event` mode (add `--mode judging` for the judging stack), then removes the reserved concurrency. Its last line is `Unpaused <stack>`.
- If the pause cannot be done or the undo deploy keeps failing on `btm-live`, Sachin deletes the stack (`docs/RECOVERY.md` section 3):
  ```sh
  sam delete --stack-name btm-live --profile btm --region ap-southeast-2
  ```

## 12. Canary

Checks that no typed value was stored: it reads the last 24 hours of every log group of the stack (unmasked) and scans BtmTable.

```sh
npm run canary -- --stack <stack>
```

- Expected last line: `Canary: 0 hits` (exit code 0).
- `Control: <n> lines in …-ControlFn (positive control, not counted)` appears on `btm-live` only. It shows the canary can read a masked address.
- A `hit: <group or table> <needle> <count>` line means a typed value was stored. Stop recording and tell Yuvraj. The canary prints counts only, never the matching text.

## 13. The web app without CloudFront

CloudFront creates nothing in an AWS account that AWS Support has not verified: the deploy rolls back with `Your account must be verified before you can add new CloudFront resources`. That is an account hold, not a template bug, and only AWS Support lifts it. Until then no stack uses CloudFront:

- Every stack has WebFn, a Lambda on the stack's HTTP API that serves the built web app at the API root (`GET /` and `GET /{proxy+}`; every `/api/...` route still goes to its own function). The web app calls relative `/api/...` paths, so page and API share one origin with no CORS, as they do behind CloudFront.
- `npm run deploy` builds the web app (`npm run build -w @btm/web`) and writes it into WebFn's entry, `services/btm-api/src/web-entry-gen.ts`, before `sam build`. That file is generated and git-ignored: never edit or commit it. So every deploy, on every stack, ships the web app of the commit it deploys.
- The web app's URL is the `WebUrl` output; without the CDN it is the same as `ApiUrl`. Check: `curl -s -i "<ApiUrl>/"` answers `200` with `content-type: text/html; charset=utf-8`.
- `npm run deploy-web -- --stack <stack>` builds and uploads nothing on such a stack. It prints `Web deployed: <WebUrl> (served by WebFn; npm run deploy already built it)`.
- WebFn's two routes have their own throttles: `event` 5 requests a second (burst 20), `judging` 2 (burst 20, so a few judges can load the page at once), `paused` 0, so a paused stack answers `429` for the page too.
- WebFn sends every file uncompressed (CloudFront compressed them), and the JS bundle is about 280 KB. A flood at the `event` cap would move far more than the free 100 GB a month of data transfer, and only `btm-live` has request alarms. Watch the bill (zero rupees, AGENTS R35) and pause a stack whose traffic runs away (section 11).

**Turning CloudFront on**, only once AWS Support has verified the account, and only for `btm-live` or `btm-fixed` (on other stacks `--cdn` does nothing):

```sh
npm run deploy -- --stack btm-live --cdn
npm run deploy-web -- --stack btm-live
```

- This changes `WebUrl` to `https://<id>.cloudfront.net`, so **the judges' URL changes**. Agree on it with the team first, and update every place the URL was submitted or written down; the old `<ApiUrl>` keeps serving the app from WebFn.
- From then on the stack keeps CloudFront: `npm run deploy` sees its `DistributionId` output and deploys `WithCdn=true` with or without `--cdn`, and so do both `npm run kill-switch` deploys. No script turns CloudFront off again.
