// ---------- 3.12 Constants: sizes, caps, times ----------
export const CAPSULE_MAX_BYTES = 16_384;          // UTF-8 bytes of JSON.stringify(capsule)
export const EPISODE_MAX_BYTES = 8_192;           // UTF-8 bytes of the POST body
export const EPISODE_MAX_STEPS = 50;
export const PROBES_MAX = 6;                      // per invocation
export const DAILY_CAPS = { capsules: 2_000, episodes: 2_000, analyses: 300 } as const;  // per UTC day, pending capsules count
export const CAPSULE_TTL_SECONDS = 604_800;       // 7 days (TTL backstop, not deletion)
export const PENDING_VISIBLE_SECONDS = 900;       // 15 minutes
export const PENDING_TTL_SECONDS = 86_400;        // 1 day
export const ACCOUNT_TTL_SECONDS = 86_400;        // judge sign-ups in AppTable
export const COUNTER_TTL_SECONDS = 259_200;       // 3 days after the start of the UTC day
export const NAMES_PER_FLIP = 8;
export const CONTROL_RUNS = 3;
export const ENGINE_BUDGET_MS = 3_000;            // stop starting new variants after this; unrun rows go to notTested
export const BEDROCK_TIMEOUT_MS = 4_000;
export const BEDROCK_MAX_TOKENS = 200;
export const BEDROCK_TEMPERATURE = 0;
export const WORDING_MAX_CHARS = 600;
export const TRIGGER_DEDUPE_MS = 10_000;          // browser: at most one onCapture per 10 s
export const EPISODE_MIN_INTERVAL_MS = 60_000;    // browser: at most one episode per tab per minute
export const LOG_RING_MAX_RECORDS = 50;           // stretch 0
export const LOG_RING_MAX_BYTES = 16_384;         // stretch 0

// ---------- headers and markers ----------
export const HEADER_REF = 'x-btm-ref';            // response: capsule stored; value = ref (traceId)
export const HEADER_STATUS = 'x-btm-status';      // response: capture wanted but not stored: "quota" | "not-stored"
export const HEADER_CACHE = 'x-btm-cache';        // analyze response: "hit" | "miss"
export const HEADER_USER = 'x-darwaza-user';      // request: Darwaza session (opaque userId). DECIDED HERE
export const HEADER_TRACEPARENT = 'traceparent';
export const DEFAULT_ALLOWED_HEADERS = ['content-type', 'traceparent'] as const;
export const DROPPED = '[DROPPED]';
export const SESSION_STORAGE_KEY = 'darwaza.userId';   // Darwaza's own key (same value as @darwaza/api/constants). BTM web code does not read or write sessionStorage for it: use getUserId / setUserId / clearUserId from '@darwaza/web/session'

// ---------- regexes ----------
export const TRACE_ID_RE = /^[0-9a-f]{32}$/;
export const SPAN_ID_RE = /^[0-9a-f]{16}$/;
export const TRACEPARENT_RE = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/;   // and neither id all zeros
export const SIGNATURE_RE = /^(\S+) @ (?:unknown|(.+?), (\S+):(\d+))$/;  // groups: code, fn, path, line
export const FLAG_CODE_RE = /^[A-Z][A-Z0-9_]{0,39}$/;          // btm.flag(code) and autoFlag codes
export const STACK_FRAME_RE = /^\s*at (?:(.*?) \()?(?:file:\/\/)?(.+?):(\d+):(\d+)\)?$/;  // groups: fn, file, line, column
/** Repo-relative path prefixes that siteFromStack skips by default (BTM's own code, not the app's). */
export const APP_SKIP_PREFIXES = ['packages/shared/src/', 'packages/node/src/', 'packages/replay/src/',
  'packages/causes/src/', 'services/', 'tools/cli/src/', 'apps/darwaza-btm/src/', 'apps/darwaza-api/src/errors.ts'] as const;
export const KEY_ATTRIBUTES = ['pk', 'sk'] as const;           // the key of every DynamoDB table in this project
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;          // tested on NFC + trim of the value
export const KEY_PREFIX_RE = /^[A-Z][A-Z0-9_]*#/;               // composite key prefix, e.g. "ACCT#"
export const SECRET_FIELD_RE = /pass(word)?|otp|token|secret|authorization|cookie/i;
export const ID_VALUE_RES = [
  /^[a-z]{1,4}_[0-9a-z]{8,32}$/,                                 // u_…, p_…, pay_…
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, // UUID
  /^[0-9A-HJKMNP-TV-Z]{26}$/,                                   // ULID
  /^[A-Z][A-Z0-9_]*$/,                                          // ALL-CAPS token, e.g. "ACCT"
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z)?$/,      // ISO date or UTC timestamp, e.g. "2026-12-17", "2026-12-17T14:30:00.000Z"
] as const;
export const USER_ID_RE = /^u_[0-9a-f]{16}$/;
export const PASS_ID_RE = /^p_[0-9a-f]{16}$/;
export const PAY_ID_RE = /^pay_[0-9a-f]{16}$/;
export const GROUPING_RES = {                                    // tested on value.trim() with one leading "₹" and following spaces removed
  indian: /^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/,
  western: /^\d{1,3}(,\d{3})+(\.\d+)?$/,
  spaces: /^\d+( \d+)+(\.\d+)?$/,
} as const;                                                      // else: contains "," → 'irregular'; else 'none'

// ---------- fingerprint helpers ----------
export const SCRIPT_NAMES = ['Latin', 'Devanagari', 'Tamil', 'Bengali', 'Telugu', 'Gujarati', 'Gurmukhi',
  'Kannada', 'Malayalam', 'Cyrillic', 'Greek', 'Arabic', 'Han'] as const;   // tested with \p{Script=<name>} in this order
export const NBSP_CHARS = ['\u00A0', '\u2007', '\u202F'] as const;            // no-break, figure and narrow no-break space
export const ZERO_WIDTH_CHARS = ['\u200B', '\u200C', '\u200D', '\u2060', '\uFEFF'] as const;  // ZWSP, ZWNJ, ZWJ, word joiner, BOM
export const PUBLIC_WEBMAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com',
  'yahoo.com', 'yahoo.co.in', 'icloud.com', 'proton.me', 'protonmail.com', 'rediffmail.com', 'aol.com',
  'zoho.com', 'gmx.com', 'mail.com', 'yandex.com'] as const;

// ---------- stand-in contracts (plan §4.4) ----------
export const STAND_IN_KEPT = {
  email: ['total length', "each part's length", 'capitals pattern', 'dots', 'plus-tag', 'digit count', 'script', 'name↔email link'],
  text: ['length', 'script of each character', 'capitals pattern', 'spaces and punctuation', 'combining marks', 'NFC/NFD form', 'zeros and the first digit of +91 mobiles'],
  secret: [],
} as const;
export const STAND_IN_NOT_KEPT = {
  email: ['actual letters', 'real provider'],
  text: ['actual letters and digits'],
  secret: ['everything (dropped)'],
} as const;

// ---------- UI text that several packages render ----------
export const VERDICT_TEXT = {
  'reproduced': 'Reproduced with stand-ins.',
  'code-changed': 'Not analysed: the code changed since this was captured.',
  'unsupported-db-op': 'Not analysed: the app used a database operation the replay does not support.',
  'inconclusive-unknown-key': 'Not analysed: the replay asked about a database row the capture never saw.',
  'flaky': 'Flaky: the 3 control replays did not agree, so we did not analyse it.',
  'needs-real-value': 'Not reproduced with stand-ins. This bug likely needs the real value, which we never stored.',
} as const;

// ---------- error codes and their exact messages (section 5.4). Every 4xx body is { code, message: ERROR_MESSAGES[code] } ----------
export const ERROR_MESSAGES = {
  // Darwaza (AppFn): the same 15 codes and texts as ERROR_MESSAGES in darwaza/apps/darwaza-api/src/constants.ts
  BAD_JSON: 'The request body is not valid JSON',
  BAD_EMAIL: 'Enter a valid email address',
  BAD_NAME: 'Enter your name (1 to 60 characters)',
  DISPOSABLE_EMAIL: 'Disposable email addresses are not allowed',
  ALREADY_REGISTERED: 'This email is already registered',
  NO_SUCH_ID: 'No account with this email',
  NO_SESSION: 'Please sign in again',
  BAD_HEAD: 'Choose what you are paying for',
  BAD_AMOUNT: 'Enter a valid amount',
  BAD_PHONE: 'Enter a +91 mobile number',
  BAD_WHEN: 'Choose today or tomorrow',
  BAD_ID: 'That id is not valid',
  NO_SUCH_PASS: 'No such guest pass',
  NOT_FOUND: 'No such route',
  TOO_LARGE: 'The request body is too large',            // Darwaza: body over 2,048 bytes (413); BTM's readJsonBody uses it too
  // BTM (withTimeMachine and runReplay; BtmApiFn; AnalyzeFn)
  REPLAY_NOT_ALLOWED: 'Replay is not allowed on this function',
  BAD_EPISODE: 'The episode does not match the contract',
  NO_SUCH_TICKET: 'No such ticket. It may have been deleted.',
  DEMO_QUOTA: 'Demo quota reached, try tomorrow',
  NOT_REPORTABLE: 'Nothing to report for this page yet',
} as const;
export type ErrorCode = keyof typeof ERROR_MESSAGES;

// ---------- the app's source repo: Darwaza, mounted in the BTM repo as the submodule darwaza/ (Y-T01a types 'Yuvii2109/darwaza' here) ----------
export const GITHUB_REPO = 'Yuvii2109/darwaza';            // "<owner>/<name>" of the APP's repo (not the BTM repo), used by permalink() and issueUrl()

// ---------- Darwaza demo constants ----------
export const SOCIETY_TZ_DEFAULT = 'Asia/Kolkata';
export const DEMO_IMPORTED_USER_ID = 'u_00000000000000a4';   // seeded fictional imported resident (bug #4, Sat)
