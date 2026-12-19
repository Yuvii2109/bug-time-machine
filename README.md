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

<!-- B-T23 (Samarth): problem and comparison -->

## Architecture

<!-- B-T23 (Samarth): diagram; A-T25a (Sachin): service table -->

## Privacy design

<!-- A-T25a (Sachin) -->

## How "possible causes" works

<!-- A-T25b (Sachin) -->

## Bug provenance

Each bug is the same line or the same class of mistake as a public report. Details: [docs/bug-provenance.md](docs/bug-provenance.md).

Darwaza (the demo app) was built Dec 9–16 by Yuvraj with Claude Code in its own repo (https://github.com/Yuvii2109/darwaza, tag pre-event-2026-12-16). All Bug Time Machine code and every integration line were written Dec 17–20. The demo/fixed branch was made at the event.

| # | Bug | Reports | How close |
|---|---|---|---|
| 1 | #1 Capital letters in the email: 'No account' | [supabase/auth-js#435](https://github.com/supabase/auth-js/issues/435), [danilop/LambdAuth#31](https://github.com/danilop/LambdAuth/issues/31), [Reactive-Resume#1740](https://github.com/reactive-resume/reactive-resume/issues/1740) | same class |

## Replay on your laptop

```bash
npm run btm -- pull <ref>
npm run btm -- replay <ref>
sam build --build-in-source AppFn && sam local invoke AppFn -e events/<ref>.json --env-vars replay.env.json
```

## Add it to your app

<!-- B-T23 (Samarth): the three install lines -->

## Honesty / Known limits

<!-- A-T25a (Sachin) -->

## Cost so far

<!-- A-T25b (Sachin) -->

## AI tools used

<!-- JOB-README (Yuvraj, Sun 17:00): AI tools table (plan §11 item 12) and the research line (item 13) -->

## Who built what

| Who | Built |
|---|---|
| Yuvraj | capture (withTimeMachine), AWS plumbing, deploy scripts, CloudWatch privacy proof; fingerprint and describe; the browser SDK's capture (steps, fetch wrapper, send and discard); the BTM web shell, the mock API and the episodes and tickets routes; CloudFront hosting; the Darwaza demo app, built Dec 9–16 before the event with Claude Code in its own repo (tag pre-event-2026-12-16) |
| Sachin | stand-in engine, causes engine, AnalyzeFn, Bedrock wording, the live stack |
| Samarth | consent preview, ticket page, causes view, delete flows, GitHub issue link, CLI (pull and replay) |

License: MIT
