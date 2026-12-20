# Bug provenance

Darwaza (the demo app) was built before the event by Yuvraj with Claude Code in its own repo (https://github.com/Yuvii2109/darwaza), whose only commit, `619c1d8`, was pushed on Dec 16, 2026. All Bug Time Machine code and every integration line were written Dec 17–20, apart from the shared types, constants and hero samples first spelled out in the pre-event planning docs (see the README, "What existed before the event"). The `demo/fixed` branch that Darwaza's docs mention was never created.

| # | Our bug | Upstream reports | Upstream code or behaviour | Upstream fix | How close |
|---|---|---|---|---|---|
| 1 | #1 Capital letters in the email: 'No account' | [supabase/auth-js#435](https://github.com/supabase/auth-js/issues/435), [danilop/LambdAuth#31](https://github.com/danilop/LambdAuth/issues/31), [Reactive-Resume#1740](https://github.com/reactive-resume/reactive-resume/issues/1740) | email compared with different casing on two paths | no fix linked in the report | same class |
| 2 | #2 '1,00,000' saved as ₹1 | [actualbudget/actual#6794](https://github.com/actualbudget/actual/issues/6794), [CiviCRM CRM-17647](https://issues.civicrm.org/jira/browse/CRM-17647) | `parseFloat` of a grouped number | [PR #6795](https://github.com/actualbudget/actual/pull/6795) | same class |
| 3 | #3 A pass for tomorrow gets today's date after midnight | [react-big-scheduler#268](https://github.com/StephenChou1017/react-big-scheduler/issues/268), [SO 10830357](https://stackoverflow.com/questions/10830357/javascript-toisostring-ignores-timezone-offset), [react-datepicker#1018](https://github.com/Hacker0x01/react-datepicker/issues/1018) | `toISOString()` date used as the local date | no fix linked in the report | same class |
| 4 | #4 Imported residents crash Home | [Rocket.Chat#26365](https://github.com/RocketChat/Rocket.Chat/issues/26365), [wekan#1703](https://github.com/wekan/wekan/issues/1703) | imported rows lack a field new code assumes | fixed by #26652 (no link given) | same line |
| 5 | #5 A Hindi guest name crashes the QR pass | [stenciljs/core#6643](https://github.com/stenciljs/core/issues/6643), [medplum#5160](https://github.com/medplum/medplum/issues/5160), [SO 23223718](https://stackoverflow.com/questions/23223718/failed-to-execute-btoa-on-window-the-string-to-be-encoded-contains-characte), [backstage#4276](https://github.com/backstage/backstage/issues/4276) | `btoa(JSON.stringify(...))` on text above U+00FF | no fix linked in the report | same line |
| 6 | #6 A company domain rejected as disposable | [disposable-email-domains#980](https://github.com/ivolo/disposable-email-domains/issues/980), [#993](https://github.com/ivolo/disposable-email-domains/issues/993), [Figma forum thread](https://forum.figma.com/report-a-problem-6/false-positive-domain-block-signups-from-this-email-domain-are-forbidden-for-zamana-com-legitimate-corporate-domain-56448) | `disposable.includes(domain)` on a stale list | no fix linked in the report | same line |

Shown live with BTM: #1 to #6, each pinned in the playground. BTM reproduces #1 to #5 with stand-ins; #6 depends on the real domain, which BTM never stores, so its ticket says it needs the real value.

Where each bug lives in Darwaza: https://github.com/Yuvii2109/darwaza/blob/619c1d80cf2df67ee763d3699155ec40bcad1699/docs/BUGS.md

All under `apps/darwaza-api/src/`: #1 `auth/signin.ts:10` and `:14`, #2 `dues/pay.ts:17`, #3 `guests/preapprove.ts:21`, #4 `me.ts:23`, #5 `guests/pass.ts:24`, #6 `auth/signup.ts:17`.
