# Bug Time Machine

Re-run your users' bugs, with fake values that still break the same way. Built on AWS.

Live: <WebUrl>

Video:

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

<!-- B-T23 (Samarth): diagram, docs/architecture.drawio + docs/architecture.png (rule 1, by hand), then the image link in place of this comment -->

One SAM template deploys everything; CloudFront serves the page and `/api/*` from one origin.

| Service | Job |
|---|---|
| S3 + CloudFront | S3 holds the web build (Darwaza, the ticket page and the playground); CloudFront serves it and forwards `/api/*` to the API, so the browser talks to one origin. Only `btm-live` and `btm-fixed` have it. |
| API Gateway HTTP API | One API, `/api/app/*` for Darwaza and `/api/btm/*` for episodes, tickets, analysis and delete, with a throttle on every route. |
| Lambda (`nodejs24.x`, arm64), four functions | AppFn runs Darwaza wrapped by `withTimeMachine` and writes capsules; BtmApiFn serves episodes, tickets, delete and the playground list; AnalyzeFn, the "replay twin", re-runs capsules with flips and has no IAM access to the app's table; ControlFn (`btm-live` only, no route) is an unwrapped copy of the sign-in failure with a stock logger, to show what CloudWatch catches without BTM. |
| DynamoDB ×2 | AppTable holds Darwaza's own data; BtmTable holds capsules, episodes, analyses and daily counters as separate small items, where personal values appear only as stand-ins and fingerprints. |
| Bedrock (Amazon Nova Micro, Converse) | Rewords the confirmed causes table for the product team; the role may call Nova only. |
| CloudWatch | JSON logs with 1-day retention and a data-protection policy (EmailAddress, Name) on every log group; in `btm-live` also a findings alarm, a `BTM_CRASH` metric filter and an API request-count alarm. |
| SAM CLI + CloudFormation | One `template.yaml` builds (with esbuild) and deploys everything; one stack per person. |
| SAM CLI + Finch | Runs AppFn on a Mac in a Lambda-identical container, with the capsule as input. |

Three AWS details:

- We never rethrow, because the Lambda runtime logs raw errors.
- Lambda runs in UTC, not the society's time zone, which is what bug #3 trips over.
- AnalyzeFn has no IAM access to the app's table.

Darwaza, the demo app, is a separate repo (`Yuvii2109/darwaza`) mounted read-only as the git submodule `darwaza/` at commit `619c1d8` (tag `pre-event-2026-12-16`); see the disclosure section for who built what and when.

## Privacy design

| Where | How long | How |
|---|---|---|
| Browser tab | Until the tab closes | Only fingerprints leave the browser, and password, card and OTP fields record only "filled" or "empty". |
| URL paths and queries | n/a | No personal data in any path or query, and CloudFront logging is off. |
| Request extras (IP, user agent, cookies, authorization) | One invocation | Dropped first by the header allow-list, never stored; API access logs are off. |
| AppFn memory (raw body, database answers, the key) | One invocation | Dropped on success; on failure used to build the capsule, then dropped. The key is never stored or logged. |
| AppTable (Darwaza's users) | Judge sign-ups expire after 1 day (TTL removes them within days) | The demo app's own data: seeded residents are fictional, and a banner says to use a made-up email. |
| Shadow probes | The same invocation | Read-only, and faked before storage. |
| CloudWatch Logs | 1-day retention | We never rethrow; one `BTM_CRASH` line with fingerprints; derived parts are scrubbed too; app logging is silenced in replay; the data-protection policy is a safety net. |
| CloudTrail | Management events only | DynamoDB data events stay off. |
| BtmTable | Sent tickets until "Delete now" (7-day TTL backstop); pending capsules hidden after 15 minutes; pinned playground samples kept | Stand-ins, fingerprints, yes/no scene facts, and real amounts and IDs (they identify nobody). |
| Bedrock | One call | Property names, counts and fingerprints only; model-invocation logging is off. |
| GitHub issue | Forever | Fingerprints, causes and links only. |
| Repo, CI artifacts, laptop replay files | Until deleted (CI artifacts 1–3 days) | Fixtures come only from our own fictional test accounts, and `.btm/` files are git-ignored. |

## How "possible causes" works

We change one property at a time, replay the failing request, and count.

This is Delta Debugging (Zeller & Hildebrandt, IEEE TSE 2002) and DDSET (Gopinath et al., ISSTA 2020), applied to privacy-safe capsules. It is not a new algorithm.

- First, 3 control replays with no change must give the recorded error signature before we call the bug reproduced.
- The flips are chosen from the fingerprint. Shape flips change only the typed copy, such as casing, edge spaces or accents; identity flips change the stand-in and every linked copy, database rows included.
- Each input flip is replayed with 8 stand-in names.
- Every run uses a fresh in-memory table, and a read of an unknown key is "inconclusive", never "pass".
- The template sentence built from the table is the source of truth. Bedrock (Amazon Nova) only rewords it, and a checker shows the template instead if the reply adds anything.

<!-- A-T25b (Sachin): the flips line names only the flip groups merged on main (shape, identity). When A-T19, A-T20 or A-T21 merges on main, add its clause: "clock flips sweep the 24 hours of the recorded day, hourly in the app's time zone, then narrow each change to the minute"; "state flips add or remove one attribute on a recorded row"; "script flips keep a text's length and change only its script" -->

## Bug provenance

Each bug is the same line or the same class of mistake as a public report. Details: [docs/bug-provenance.md](docs/bug-provenance.md).

Darwaza (the demo app) was built Dec 9–16 by Yuvraj with Claude Code in its own repo (https://github.com/Yuvii2109/darwaza, tag pre-event-2026-12-16). All Bug Time Machine code and every integration line were written Dec 17–20. The demo/fixed branch was made at the event.

| # | Bug | Reports | How close |
|---|---|---|---|
| 1 | #1 Capital letters in the email: 'No account' | [supabase/auth-js#435](https://github.com/supabase/auth-js/issues/435), [danilop/LambdAuth#31](https://github.com/danilop/LambdAuth/issues/31), [Reactive-Resume#1740](https://github.com/reactive-resume/reactive-resume/issues/1740) | same class |

<!-- B-T23 (Samarth): one row per bug kept at S2, other than #1, above this comment (from the S2 line in the team chat) -->

## Replay on your laptop

Clone with: `git clone --recurse-submodules https://github.com/Yuvii2109/bug-time-machine.git`

```bash
npm run btm -- pull <ref>
npm run btm -- replay <ref>
sam build --build-in-source && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json
```

## Add it to your app

```ts
init({ endpoint: '/api/btm', app: 'darwaza' });
export const handler = withTimeMachine(app, { captureCodes: ['NO_SUCH_ID'] });
const logger = new Logger({ logFormatter: new BtmFormatter() });
```

- Browser (same origin): call `init` once at startup with `endpoint: '/api/btm'` and `app: 'darwaza'`.
- Lambda: wrap your handler with `withTimeMachine(app, { captureCodes: ['NO_SUCH_ID'] })`; this is the short form, and real calls also pass `app` and `tables` and attach BTM's DynamoDB recorder to the app's DynamoDB client, as `apps/darwaza-btm/src/handler.ts` does for Darwaza.
- Logs: pass `new BtmFormatter()` as the Powertools `Logger`'s `logFormatter` option (the logs line needs stretch 0; without it, app code does not log).

## Honesty / Known limits

- Stand-ins are pseudonyms, not anonymity. The key is destroyed, so a stand-in cannot be reversed or linked across tickets. But it keeps each name part's length and the link between the name and the email, so a rare shape (a very long name, an unusual script) can narrow down a person.
- Scrubbing covers only what BTM knows about: values the wrapper has seen, their derived parts, and the pattern detectors (email, +91 phone, PAN, 12-digit numbers). A value fetched from another API, or logged at cold start before the request context exists, can slip through.
- Some paths bypass BTM: `console.error(err)` in app code (Darwaza has no `console` call and its own lint rule forbids one; BTM's lint rule does the same for BTM's code), and errors that escape the promise chain, which the Lambda runtime logs itself.
- CloudWatch masking is only a safety net: AWS keeps the raw value and admins can unmask it. Its Name detector understands Latin script only, and it has no detectors for Indian IDs or phone numbers.
- TTL is a backstop, not deletion: DynamoDB removes an expired item within days, not at the moment it expires.
- The demo is open by design: the ticket page is public and shows the database tape (other rows' stand-ins, real IDs and amounts), and "Delete now" works for anyone holding the link. In real use the ticket page sits behind developer sign-in, and end users see only the consent preview. Demo sign-in has no password.
- Probes can find the wrong person: where emails are stored case-sensitively, a shadow probe could find a different person's row, and that row's stand-ins would appear on the reporter's ticket.
- Pending capsules on `keepRecent` routes cover every user's successful requests, not just reporters'.
- Capture supports the DynamoDB DocumentClient only on the server, and `fetch` and React only in the browser.
- Silent bugs (a wrong answer with no error) need a one-line expectation.
- The fake database supports a few operations; anything else is reported as "unsupported".
- Counts over 8 stand-in names are evidence, not proof. Combinations of two changes are not tested, except lowercase plus a space at one end.
- The frozen clock cannot reach libraries that captured `Date` at startup.
- uuid and random values are not replayed.
- AnalyzeFn bundles the app handler (in real use, CI would publish it).
- Engine limits: the clock sweep assumes no daylight-saving change on the recorded day; state flips know only the `vehicles` attribute of `USER#` rows; script flips change one stored text value per capsule.

<!-- A-T25a (Sachin): after the Sat 22:00 feature freeze, drop each Engine limits clause whose card is not merged on main (clock sweep A-T19, state flips A-T20, script flips A-T21), and add one bullet for each cut flip group (A-T20 or A-T21) -->

## Cost so far

Bills: ₹0.00 as of Sun Dec 20, <HH:MM> IST. Credits used: $<x>.

- Free plan with no payment method: AWS says it "ensures you won't incur any charges". When the credits run out or 6 months pass, the account closes instead of billing. We expect to spend about $1 of the $100 sign-up credits.
- Budgets and anomaly alerts: a budget that leaves credits out alerts at $1, $5 and $20; a budget that counts credits alerts at $0.01 and should never fire; Cost Anomaly Detection is on.
- Throttles and caps: a throttle on every API route (5.75 requests per second in total during the event, 2.0 while judging); capsules of 16 KB or less and episodes of 8 KB or less; daily caps of 2,000 capsules, 2,000 episodes and 300 analyses, after which BTM answers "Demo quota reached, try tomorrow" and Darwaza keeps working.
- Logs, alarm and kill switch: 1-day log retention on every log group, a request-count alarm (over 5,000 requests an hour or 50,000 a day), and a kill switch that sets every function's concurrency and every route's limit to 0.

## Teardown

The ₹0 guarantee ends with a teardown, on these dates:

1. **Sun Dec 20, after submitting:** freeze. No more deploys.
2. **Mon Dec 21:** empty the web bucket of `btm-fixed`, then `sam delete` every dev stack and `btm-fixed`. Delete stray log groups. Redeploy `btm-live` with `Mode=judging`.
3. **During judging:** keep `btm-live`. Check billing weekly. Take a "Bills: ₹0" screenshot monthly and keep it private, because the page shows the owner's name and address.
4. **No later than May 15, 2027:** six steps.
   1. Empty the web bucket, then `sam delete --stack-name btm-live`.
   2. Empty the versioned SAM bucket, then delete the `aws-sam-cli-managed-default` stack.
   3. Delete the SSM parameters, the GitHub tokens and the leftover log groups.
   4. Delete the Amplify app, if the fallback was used.
   5. Delete the IAM users, keys, group and policy.
   6. Check Resource Explorer in all regions and "Bills: ₹0". Keep the screenshots until the Free plan closes, about June 2027.

The BTM repo, the Darwaza repo (https://github.com/Yuvii2109/darwaza, which every ticket's code permalink opens) and the video stay up, for free.

Who does Monday:

- Each dev stack's owner deletes their own stack: `btm-yuvraj` Yuvraj, `btm-a` Sachin, `btm-b` Samarth.
- Sachin, who deploys `btm-live` and `btm-fixed`, empties the `btm-fixed` bucket, deletes `btm-fixed`, deletes stray log groups and redeploys `btm-live` in judging mode.

## AI tools used

<!-- JOB-README (Yuvraj, Sun 17:00): AI tools table (plan §11 item 12) and the research line (item 13) -->

## Who built what

| Who | Built |
|---|---|
| Yuvraj | capture (withTimeMachine), AWS plumbing, deploy scripts, CloudWatch privacy proof; fingerprint and describe; the browser SDK's capture (steps, fetch wrapper, send and discard); the BTM web shell, the mock API and the episodes and tickets routes; CloudFront hosting; the Darwaza demo app, built Dec 9–16 before the event with Claude Code in its own repo (tag pre-event-2026-12-16) |
| Sachin | stand-in engine, causes engine, AnalyzeFn, Bedrock wording, the live stack |
| Samarth | consent preview, ticket page, causes view, delete flows, GitHub issue link, CLI (pull and replay) |

License: MIT
