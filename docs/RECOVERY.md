# Recovery

What to do when a stack or the AWS account breaks. Each step names who runs it. Use only the commands in this file and in `docs/DEPLOY.md`. Never paste an account id, a key or anything from `.env.local` into the chat, a PR or this file.

## 1. When to use this file

Use it in exactly these cases:
- A stack is in `ROLLBACK_COMPLETE` or `UPDATE_ROLLBACK_FAILED`, so `npm run deploy` cannot update it.
- The AWS account is closed (credits used up, or the plan ended).
- The README's live link is dead.
- `btm-live` was deleted after a failed kill switch. The kill switch sets reserved concurrency to 0 on every function and redeploys with `Mode=paused`. If that fails, `btm-live` is deleted with `sam delete`, and this file is followed when it is safe to bring it back.

For anything else (a deploy that refuses, a failing check), use `docs/DEPLOY.md` section 6 first.

## 2. Never upgrade to recover

Zero-rupee rule 4 of `docs/START-HERE.md` section 12: "Never upgrade to recover a closed account; follow `RECOVERY.md`."

If the account closes (the credits are used up, or the Free plan ends), AWS offers an upgrade to a paid plan within 90 days. The team refuses it, adds no card or UPI, and follows section 4 instead.

## 3. A stack is broken

1. The stack's owner deletes it. For `btm-live` and `btm-fixed`, only Sachin does this, and only after saying so in the team chat. This is the one written exception to AGENTS R32:
   ```
   sam delete --stack-name <stack> --profile btm --region ap-southeast-2
   ```
2. The owner deploys it again from a clean, up-to-date `main` (`docs/DEPLOY.md` section 2):
   ```
   npm run deploy -- --stack <stack>
   ```
   `btm-live` is Sachin's (`docs/DEPLOY.md` section 9).
3. Only for `btm-live`, each person then runs their own step (AGENTS R32):
   - Samarth: `npm run deploy-web -- --stack btm-live`, then the playground pins with `npm run pin` (B-T21c).
   - Yuvraj: `npm run seed -- --stack btm-live` (after Y-T14).
4. Tickets on the old stack are gone. Re-capture the hero bug on the new stack.

If a step says your sign-in expired, run `aws login --profile btm` (or `aws sso login --profile btm` for an SSO profile) and run the step again.

## 4. The AWS account is closed

1. **New account.** The backup owner opens a new AWS account on the Free plan, but only if they have never had an AWS account before. Then everyone:
   - sets the new `TEAM_ACCOUNT_ID` in their own `.env.local` (it is sent privately, never in the team chat);
   - signs in to profile `btm` again with `aws login --profile btm`, or `aws configure sso` (profile name `btm`, region `ap-southeast-2`). Fallback: an IAM user access key for the CLI only, kept only in `~/.aws/credentials` under `[btm]`.
2. **Rebuild `btm-live`.** Section 3, steps 2 and 3: deploy, deploy-web, the hero seed and the pins, each by its owner.
3. **Fix the link.** Update the README link (section 5). Until then, the README points judges to the video.

## 5. The README link

Update the live URL in the README in a PR. Until it merges, the README points judges to the video. Only Yuvraj can update `main` (ruleset `main`), so he merges that PR. This is the one merge allowed after the Sunday freeze.
