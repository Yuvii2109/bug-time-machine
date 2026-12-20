# Bug Time Machine

Re-run your users' bugs, with fake values that still break the same way. Built on AWS.

Live: https://uicx164h4a.execute-api.ap-southeast-2.amazonaws.com

Video: https://youtu.be/9aWp8_6TU2E

![ci](https://github.com/Yuvii2109/bug-time-machine/actions/workflows/ci.yml/badge.svg)

## Judge this in 90 seconds

1. Open the live URL. Sign up with a made-up lowercase email, e.g. `test.user@example.com`. "Already registered" is fine.
2. Sign in as `Test.User@Example.com`. You get "No account".
3. The consent preview shows what developers get: no real email anywhere. Click **Send to developers**, then "Open the developer's ticket".
4. Click "Find causes" to see the table.
5. Optional: the "Crash it yourself" playground (one card per built bug).

## The problem

A developer on hotfix duty gets a support ticket with nothing but a phone screenshot: "No account with this email." He types the user's email into sign-in and it works, so the ticket closes as "cannot reproduce", while the user is still locked out. To debug it, he had to look at the user's real email and phone number, which he never needed. The user signed up on a phone in lowercase; the laptop's autofill typed the same address with capitals, and sign-in looks the email up exactly as typed. The clue, the capitals, is the one thing nobody records.

| Tool | Records | What it misses for this bug |
|---|---|---|
| Sentry Session Replay, LogRocket, Jam and OpenReplay | Browser sessions with masked text | Sentry Session Replay masks all text by default, so the capitals are gone. Their AI suggests causes from telemetry and code. As far as their docs say, none of them re-runs the failing input with controlled changes, and a recording of the screen cannot be re-run against the server. |
| Keploy | API and database calls, replayed as mocks | Its `[REDACTED]` masking would erase this clue. |
| Replay.io | Deterministic browser runtime recordings | It records raw values. |

## Architecture

One SAM template deploys everything to one AWS account in ap-southeast-2 (Sydney); the HTTP API serves the page and `/api/*` from one origin.

| Service | Job |
|---|---|
| API Gateway HTTP API | One API, `/api/app/*` for Darwaza, `/api/btm/*` for episodes, tickets, analysis and delete, and `/` for the web app, with a throttle on every route. The browser talks to one origin. |
| Lambda (`nodejs24.x`, arm64), five functions | WebFn serves the web build (Darwaza, the ticket page and the playground), which `npm run deploy` embeds in it; AppFn runs Darwaza wrapped by `withTimeMachine` and writes capsules; BtmApiFn serves episodes, reports ("Report a problem"), tickets, delete and the playground list; AnalyzeFn, the "replay twin", re-runs capsules with flips and has no IAM access to the app's table; ControlFn (`btm-live` only, no route) is an unwrapped copy of the sign-in failure that logs the email with a plain `console.error`, to show what CloudWatch catches without BTM. |
| DynamoDB ×2 | AppTable holds Darwaza's own data; BtmTable holds capsules, episodes, analyses and daily counters as separate small items, where personal values appear only as stand-ins and fingerprints. |
| Bedrock (Amazon Nova Micro, Converse) | Meant to reword the confirmed causes table for the product team; the role may call Nova only. Not working on the live stack: this account's Nova quotas are 0, so every call so far was refused and tickets show the template sentence instead (see Known limits). |
| CloudWatch | JSON logs with 1-day retention and a data-protection policy (EmailAddress, Name) on every log group; in `btm-live` also a `BTM_CRASH` metric filter, findings alarms on AppFn, BtmApiFn and AnalyzeFn, and API request-count alarms (per hour and per day), which email us through one SNS topic. |
| SAM CLI + CloudFormation | One `template.yaml` builds (with esbuild) and deploys everything: `btm-live` for judging and `btm-yuvraj` for development. |
| SAM CLI + Finch | `sam local invoke` can re-run AppFn on a laptop in a Lambda container, with the capsule as input. |

Three AWS details:

- We never rethrow, because the Lambda runtime logs raw errors.
- Lambda runs in UTC, not the society's time zone, which is what bug #3 trips over.
- AnalyzeFn has no IAM access to the app's table.

Darwaza, the demo app, is a separate public repo (`Yuvii2109/darwaza`), mounted read-only as the git submodule `darwaza/` at its only commit, `619c1d8`; see [What existed before the event](#what-existed-before-the-event).

## Privacy design

| Where | How long | How |
|---|---|---|
| Browser tab | Until the tab closes | Only fingerprints leave the browser, and password, card and OTP fields record only "filled" or "empty". |
| URL paths and queries | n/a | No personal data in any path or query, and API access logging is off. |
| Request extras (IP, user agent, cookies, authorization) | One invocation | Dropped first by the header allow-list, never stored; API access logs are off. |
| AppFn memory (raw body, database answers, the key) | One invocation | Dropped on success; on failure used to build the capsule, then dropped. The key is never stored or logged. |
| AppTable (Darwaza's users) | Judge sign-ups expire after 1 day (TTL removes them within days) | The demo app's own data: seeded residents are fictional, and a banner says to use a made-up email. |
| Shadow probes | The same invocation | Read-only, and faked before storage. |
| CloudWatch Logs | 1-day retention | We never rethrow; BTM writes one `BTM_CRASH` line per capture, with fingerprints and no values; Darwaza writes no logs; app logging is silenced in replay; the data-protection policy is a safety net. |
| CloudTrail | Management events only | DynamoDB data events stay off. |
| BtmTable | Captured tickets, sent or not, until "Delete" or "Delete now" (7-day TTL backstop); pending capsules hidden after 15 minutes and expire after 1 day; pinned playground samples until `btm-live` is deleted (by May 15, 2027) | Stand-ins, fingerprints, yes/no scene facts, and real amounts and IDs (they identify nobody). |
| Bedrock | One call (refused on the live stack so far) | Property names, counts and fingerprints only; model-invocation logging is off. |
| GitHub issue | Forever | Fingerprints, causes and links only. |
| Repo, CI artifacts, laptop replay files | Until deleted (CI artifacts 1–3 days) | Fixtures come only from our own fictional test accounts, and `.btm/` files are git-ignored. |

On `btm-live`, CloudWatch's data-protection audit found personal data in 2 log events from the unwrapped ControlFn and in none from the BTM-wrapped AppFn (Dec 19–20).

## How "possible causes" works

We change one property at a time, replay the failing request, and count.

This is Delta Debugging (Zeller & Hildebrandt, IEEE TSE 2002) and DDSET (Gopinath et al., ISSTA 2020), applied to privacy-safe capsules. It is not a new algorithm.

- First, 3 control replays with no change must give the recorded error signature before we call the bug reproduced.
- The flips are chosen from the capsule, one family per capsule. An email gets shape flips, which change only the typed copy (casing, edge spaces, accents), and identity flips, which change the stand-in and every linked copy, database rows included. An amount gets number flips: commas removed, Western or Indian grouping, spaces as separators, a ₹ prefix, or `.00`. A route with an expectation and no email or amount gets clock flips: they sweep the 24 hours of the recorded day, hourly in the app's time zone, then narrow each change to the minute, and two more replays set the server's time zone to UTC and to IST. Otherwise, state flips add or remove one attribute on a recorded `USER#` row. If the request read none, script flips rewrite one stored text in another script at the same length (ASCII, Latin-1 accents, Devanagari, Tamil, one Latin Extended-A letter), try an ASCII copy with one ₹ or one emoji added, or halve or double it.
- Each flip is replayed with 8 stand-in names; each clock point and each server time-zone row is replayed once.
- Every run uses a fresh in-memory table, and a read of an unknown key is "inconclusive", never "pass".
- The template sentence built from the table is the source of truth. Bedrock (Amazon Nova Micro) only rewords it, and only for reproduced bugs. The template is used instead if the call fails or takes over 4 seconds, or if a checker finds the reply empty, over 600 characters, using a banned word such as "proven" or "root cause", or naming a number or a property (capitals, spaces, length, script, midnight, ...) that is not in the table.

## Bug provenance

Darwaza has six bugs we built on purpose. Each one copies a kind of mistake real users have reported in public. In the table, "same line" means a public report shows the same kind of code line, and "same class" the same kind of mistake. Details and code locations: [docs/bug-provenance.md](docs/bug-provenance.md).

| # | Bug | Reports | How close |
|---|---|---|---|
| 1 | #1 Capital letters in the email: 'No account' | [supabase/auth-js#435](https://github.com/supabase/auth-js/issues/435), [danilop/LambdAuth#31](https://github.com/danilop/LambdAuth/issues/31), [Reactive-Resume#1740](https://github.com/reactive-resume/reactive-resume/issues/1740) | same class |
| 2 | #2 '1,00,000' saved as ₹1 | [actualbudget/actual#6794](https://github.com/actualbudget/actual/issues/6794), [CiviCRM CRM-17647](https://issues.civicrm.org/jira/browse/CRM-17647) | same class |
| 3 | #3 A pass for tomorrow gets today's date after midnight | [react-big-scheduler#268](https://github.com/StephenChou1017/react-big-scheduler/issues/268), [SO 10830357](https://stackoverflow.com/questions/10830357/javascript-toisostring-ignores-timezone-offset), [react-datepicker#1018](https://github.com/Hacker0x01/react-datepicker/issues/1018) | same class |
| 4 | #4 Imported residents crash Home | [Rocket.Chat#26365](https://github.com/RocketChat/Rocket.Chat/issues/26365), [wekan#1703](https://github.com/wekan/wekan/issues/1703) | same line |
| 5 | #5 A Hindi guest name crashes the QR pass | [stenciljs/core#6643](https://github.com/stenciljs/core/issues/6643), [medplum#5160](https://github.com/medplum/medplum/issues/5160), [SO 23223718](https://stackoverflow.com/questions/23223718/failed-to-execute-btoa-on-window-the-string-to-be-encoded-contains-characte), [backstage#4276](https://github.com/backstage/backstage/issues/4276) | same line |
| 6 | #6 A company domain rejected as disposable | [disposable-email-domains#980](https://github.com/ivolo/disposable-email-domains/issues/980), [#993](https://github.com/ivolo/disposable-email-domains/issues/993), [Figma forum thread](https://forum.figma.com/report-a-problem-6/false-positive-domain-block-signups-from-this-email-domain-are-forbidden-for-zamana-com-legitimate-corporate-domain-56448) | same line |

All six are in the live playground, each with a pinned ticket. BTM reproduces #1 to #5 with stand-ins. #6 depends on the real domain, which BTM never stores, so its ticket says it needs the real value. In the demo, `someone@mailinator.com`, which really is disposable, stands in for a company domain that is wrongly listed.

## What existed before the event

- Darwaza, the demo app, was built before the event by Yuvraj with Claude Code as the demo target for Bug Time Machine, in its own public repo (https://github.com/Yuvii2109/darwaza). That repo was created on Dec 16, 2026 and has one commit, `619c1d8`, pushed that day at 23:28 IST. Nothing has been pushed to it since, and this repo mounts it read-only at that commit.
- Feasibility research (kept outside this repo) and the planning documents were also written before the event; the planning documents are this repo's first commit, `4481850` ("docs: plans written before the event"). `docs/CONTRACTS.md` already spelled out the shared TypeScript types and constants and the hero sample fixtures, which `packages/shared/src/types.ts`, `constants.ts` and `fixtures/*/hero.sample.json` copy. All other Bug Time Machine code, and every line that connects it to Darwaza, was written Dec 17–20.
- The planning documents (`AGENTS.md`, `docs/PLAN-*.md`, `docs/CONTRACTS.md`, `docs/START-HERE.md`, `docs/REPO-SETUP.md`) and `docs/DEPLOY.md` (written at the event) are kept as written for the event, and parts of them describe things that changed or were never built. In particular, they mention a `demo/fixed` branch, tags `pre-event-2026-12-16` and `demo-fixed-2026-12-17`, a Dec 9–16 build window, the stacks `btm-a`, `btm-b` and `btm-fixed`, CloudFront hosting and a log formatter; Darwaza's own README and `docs/BUGS.md` also mention the `demo/fixed` branch. The branch, tags and those stacks were never created, CloudFront was never deployed (the template's optional CDN block stays off), the formatter was not built, and git shows only the Dec 16 commit for Darwaza. This README describes what was built.

## Replay on your laptop

Clone with `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git`, then run `npm ci` (Node 24, version 24.12 or later). `<ref>` is the 32-character id at the end of a ticket URL.

```bash
npm run btm -- pull <ref> --api https://uicx164h4a.execute-api.ap-southeast-2.amazonaws.com
npm run btm -- replay <ref>
sam build --build-in-source AppFn && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json
```

`pull` writes `events/<ref>.json` and `.btm/<ref>.ticket.json` (both git-ignored). `replay` re-runs the request in plain Node. The last line re-runs it in a Lambda container (SAM CLI with Docker or Finch), with DynamoDB pointed at `127.0.0.1:9` so it cannot reach AWS.

## Add it to your app

```ts
// Browser, once at startup (same origin as the API)
init({ endpoint: '/api/btm', app: 'darwaza' });

// Lambda
const btmOptions = {
  app: 'darwaza',
  captureCodes: ['NO_SUCH_ID'],
  tables: { AppTable: process.env.APP_TABLE ?? 'AppTable' },
};
instrumentDynamo(ddb, btmOptions.tables);
export const handler = withTimeMachine(app, btmOptions);
```

- Browser (same origin): `init` from `@btm/browser`, called once at startup with `endpoint` and `app`.
- Lambda: `instrumentDynamo` and `withTimeMachine` from `@btm/node`. `instrumentDynamo` attaches BTM's recorder and replay middleware to the app's low-level DynamoDB client, which the DocumentClient wraps. `app`, `captureCodes` and `tables` are required. Darwaza's full options (header allow-list, probes, value kinds, expectations) are in `apps/darwaza-btm/src/btm-options.ts`, wired in `apps/darwaza-btm/src/handler.ts`.
- The packages are workspaces in this repo, not published to npm.

## Honesty / Known limits

- Bedrock does not work on the live stack yet: this account's Amazon Nova quotas are 0, so every call so far was refused, and tickets show the causes table and template sentence without the product-team wording. We did not request a quota increase, to stay on the Free plan.
- Stand-ins are pseudonyms, not anonymity. The key is destroyed, so a stand-in cannot be reversed or linked across tickets. But it keeps each name part's length and the link between the name and the email, so a rare shape (a very long name, an unusual script) can narrow down a person.
- BTM does not scrub log lines. Its own lines carry no values: one `BTM_CRASH` line per capture (fingerprints and the error signature), a `BTM_ERROR` line with only an error signature if BTM's own code fails, and a `BTM_REPLAY` line in local replay. A log scrubber and formatter were planned but not built. Whatever the app logs itself reaches CloudWatch as written (Darwaza logs nothing), where only the data-protection policy masks it.
- Some paths bypass BTM: `console.error(err)` in app code (Darwaza has no `console` call and its own lint rule forbids one; BTM's lint rule does the same for BTM's code), and errors that escape the promise chain, which the Lambda runtime logs itself.
- CloudWatch masking is only a safety net: AWS keeps the raw value and admins can unmask it. Its Name detector understands Latin script only, and it has no detectors for Indian IDs or phone numbers.
- TTL is a backstop, not deletion: DynamoDB removes an expired item within days, not at the moment it expires.
- The demo is open by design: the ticket page is public and shows the database tape (other rows' stand-ins, real IDs and amounts), and "Delete now" works for anyone holding the link. In real use the ticket page sits behind developer sign-in, and end users see only the consent preview. Demo sign-in has no password.
- Probes can find the wrong person: where emails are stored case-sensitively, a shadow probe could find a different person's row, and that row's stand-ins would appear on the reporter's ticket.
- Pending capsules on `keepRecent` routes cover every user's successful requests, not just reporters'.
- Capture supports the DynamoDB DocumentClient only on the server. In the browser it wraps `fetch` only (not XMLHttpRequest) and records navigation only from hash changes; the consent preview and ticket page are React components.
- Silent bugs (a wrong answer with no error) need an expectation: a short rule per route (Darwaza's two are in `apps/darwaza-btm/src/expectations.ts`).
- The fake database supports a few operations; anything else is reported as "unsupported".
- Counts over 8 stand-in names are evidence, not proof. Combinations of two changes are not tested, except lowercase plus a space at one end, and each identity flip with the typed email lowercased.
- The frozen clock cannot reach libraries that captured `Date` at startup.
- uuid and random values are not replayed.
- AnalyzeFn bundles the app handler (in real use, CI would publish it).
- Engine limits: each capsule gets only one family of flips (email, amount, clock, stored row, or stored text, chosen in that order). The clock sweep runs only on routes with an expectation and assumes no daylight-saving change on the recorded day. State flips change only the first `USER#` row the request read, and the only attribute they can add is `vehicles`. Script flips change one stored text value per capsule.

## Cost so far

Bills: ₹0.00 as of Sun Dec 20 (AWS Free plan, no invoices). Credits used: under $0.01 of $140 ($100 at sign-up plus $40 that AWS gave for first-time activities when our first deploy created a Lambda web app and a DynamoDB table).

- AWS Free plan, active until June 17, 2027. AWS says it "ensures you won't incur any charges": when the credits run out or the plan ends, the account closes instead of billing.
- Throttles and caps: a throttle on every route. The 12 `/api/*` routes allow 5.75 requests per second in total during the event and 2.0 while judging, and the two web-page routes allow 5 each (2 each while judging). Capsules are 16 KB or less and episodes 8 KB or less. Daily caps (per UTC day) are 2,000 capsules, 2,000 episodes and 300 analyses. Past the episode or analysis cap, BTM answers "Demo quota reached, try tomorrow"; past the capsule cap, it stores nothing and marks the response `x-btm-status: quota`. Darwaza keeps working either way. The account runs at most 10 Lambda calls at once.
- Logs, alarms and kill switch: 1-day log retention on every log group; two request-count alarms (over 5,000 requests in an hour, or 50,000 in a day) that email us; and a kill switch (`npm run kill-switch`) that sets every function's concurrency and every route's limit to 0.

## Teardown

Everything is in one AWS account, in ap-southeast-2 (Sydney). The Free plan cannot bill, but it closes the account on June 17, 2027, so we tear down first:

1. **Sun Dec 20, after submitting:** freeze. No more deploys.
2. **Mon Dec 21:** `sam delete --stack-name btm-yuvraj` (the only dev stack), then redeploy `btm-live` in judging mode: `npm run deploy -- --stack btm-live --mode judging`.
3. **During judging:** keep `btm-live`. Check billing weekly. Take a "Bills: ₹0" screenshot monthly and keep it private, because the page shows the owner's name and address.
4. **No later than May 15, 2027:** four steps.
   1. `sam delete --stack-name btm-live`. It removes the functions, tables, log groups, alarms and the SNS topic.
   2. Empty the versioned SAM bucket (every object version), then delete the `aws-sam-cli-managed-default` stack.
   3. Delete the `btm-deployer` IAM role.
   4. Check Resource Explorer (no `btm-` resources left) and "Bills: ₹0". Keep the screenshots until the Free plan ends on June 17, 2027.

The BTM repo, the Darwaza repo (https://github.com/Yuvii2109/darwaza, which every ticket's code permalink opens) and the video stay up, for free.

Yuvraj does all of it: the account is his, `btm-yuvraj` is the only dev stack, and he deploys `btm-live`.

## AI tools used

| Tool | Who | Used for |
|---|---|---|
| Claude Code | Yuvraj | Before the event: Darwaza, the demo app, and the planning documents. At the event: Yuvraj's PRs and the follow-ups on teammates' PRs, reviews of teammates' PRs, the AWS deploys, and the demo video's screen recordings and edit (the voice-over is Yuvraj's own) |
| Google Antigravity (Gemini) | Sachin, Samarth | Code for their tasks |
| GitHub Copilot | Sachin, Samarth, Yuvraj | Code help and PR review comments; resolving the merge conflict in #78 |
| ChatGPT | Sachin, Samarth | Questions and code help |
| whisper.cpp (open-source speech-to-text, run locally) | Yuvraj | Checking the video's captions against the voice-over |
| Amazon Nova Micro on Amazon Bedrock | The product (AnalyzeFn) | Meant to reword the causes table, never to decide a cause; refused on the live stack so far (see Known limits) |

## Who built what

| Who | Built |
|---|---|
| Yuvraj | Before the event: Darwaza (the demo app) and the planning documents. At the event: the repo and CI (he merged every PR); capture (`withTimeMachine`, the DynamoDB recorder, shadow probes, the capsule writer and daily caps) and Darwaza's AppFn wiring; `template.yaml` and the deploy, seed, canary and kill-switch scripts; the `btm-live` deploys; CloudWatch data protection and ControlFn; fingerprint and describe; the browser SDK's capture (steps, fetch wrapper, send and discard); the web shell, the mock API and the episodes, tickets and reports routes; web hosting (WebFn); the clock, number, state and script flips and the bug #2 and #3 expectations; the design pass on the BTM screens; follow-up fixes on Sachin's and Samarth's PRs |
| Sachin | The stand-in engine (fake table, fake capsule, refake, replay run); the core of the causes engine (variants, analysis, rules, sentences, email shape and identity flips); AnalyzeFn; the Bedrock call and its checker; the replay clock, code sites and permalinks. With follow-ups by Yuvraj |
| Samarth | The web app's API client; consent preview; ticket page; causes view and Bedrock chip; delete flows; honest card; "Report a problem"; GitHub issue link; the playground (route, page, pin script); CLI (pull, replay and the browser spec generator); the README skeleton and the bug provenance doc. With follow-ups by Yuvraj |

License: MIT
