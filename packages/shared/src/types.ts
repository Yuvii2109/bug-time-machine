// ---------- 3.1 Primitives ----------

/** Any JSON value. Never `undefined`, never a function, never NaN (NaN is stored as the string "NaN"). */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** A DynamoDB DocumentClient item as plain JS. An attribute that is absent is simply not a key (never null, never undefined). */
export type Item = { [attribute: string]: JsonValue };

/** W3C trace-id: exactly 32 lowercase hex characters, not all zeros. Also the ticket id and the ref. */
export type TraceId = string;

/** W3C parent-id of one request: exactly 16 lowercase hex characters, not all zeros. */
export type SpanId = string;

/** The value of the x-btm-ref header. DECIDED HERE: always equal to the capsule's traceId. */
export type Ref = string;

/** HTTP API route key: "<METHOD> <path template>", e.g. "POST /api/app/signin", "GET /api/btm/tickets/{id}". */
export type RouteKey = string;

/**
 * Where a failure happened, e.g. "NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14".
 * Exact grammar in 3.8. NEVER contains an error message.
 */
export type ErrorSignature = string;

/** A source-mapped location in the app's source. `path` is relative to the Darwaza repo root (the BTM repo mounts Darwaza as the submodule darwaza/), uses forward slashes and has NO "darwaza/" prefix, e.g. "apps/darwaza-api/src/auth/signin.ts". permalink() appends it to https://github.com/Yuvii2109/darwaza/blob/<sha>/. `line` is 1-based. */
export interface SourceSite {
  fn: string;      // function name from the stack frame, e.g. "signIn"; "<anonymous>" when the frame has none
  path: string;    // e.g. "apps/darwaza-api/src/auth/signin.ts"
  line: number;    // e.g. 14
}

// ---------- 3.1b HTTP (API Gateway HTTP API, payload format 2.0) ----------

/** The subset of the HTTP API v2 event that BTM and Darwaza use. API Gateway sends more; withTimeMachine deletes it (4.2). */
export interface HttpApiEvent {
  version: '2.0';
  routeKey: RouteKey;                              // "POST /api/app/signin"
  rawPath: string;                                 // "/api/app/signin"
  rawQueryString: string;                          // always "" in our routes (no query strings anywhere)
  headers: Record<string, string>;                 // lowercase names
  cookies?: string[];                              // deleted by withTimeMachine
  pathParameters?: Record<string, string>;         // e.g. { id: "p_1a2b3c4d5e6f7a8b" }
  body?: string;                                   // raw body text; JSON for /api/app/*, JSON-as-text/plain for episodes
  isBase64Encoded: boolean;                        // always false for our routes
  requestContext: {
    routeKey: RouteKey;
    requestId: string;
    timeEpoch: number;                             // request instant, epoch ms (THE recorded instant)
    http: { method: string; path: string; sourceIp?: string; userAgent?: string };
  };
  /** Replay block. Only honoured when BTM_REPLAY_ALLOWED === "true" (4.2). */
  __btm?: ReplayBlock;
}

/** What every handler returns. `body` is a JSON string. */
export interface HttpResult {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
}

/** The only Lambda context fields we read. */
export interface LambdaContextLike {
  awsRequestId: string;
  functionName: string;
}

/** A raw app handler (no BTM wrapping). Darwaza's `app` (import { app } from '@darwaza/api') fits this type as is. It may throw Darwaza's AppError; detect it with the structural check of 3.8 rule 1. */
export type AppHandler = (event: HttpApiEvent) => Promise<HttpResult>;

/** What Lambda calls. Every exported `handler` has this type. It NEVER throws or rejects. */
export type LambdaHandler = (event: HttpApiEvent, context: LambdaContextLike) => Promise<HttpResult>;

// ---------- 3.2 Fingerprint (computed by fingerprint() in 4.1; identical in the browser and in Node) ----------

/** The kind passed to fingerprint(). Secrets (passwords, OTPs, card numbers, tokens) are NEVER fingerprinted. */
export type FieldKind = 'email' | 'number-like' | 'text';

/**
 * 'none'  = no cased letters (e.g. Devanagari, digits only)
 * 'lower' = cased letters, no capitals
 * 'UPPER' = no lowercase letters and at least 2 capitals
 * 'Title' = at least 1 capital and every capital is at a word start
 * 'mixed' = anything else
 */
export type CasePattern = 'none' | 'lower' | 'UPPER' | 'Title' | 'mixed';

/** number-like only. Exact regexes in 3.12 (GROUPING_RES). */
export type Grouping = 'indian' | 'western' | 'spaces' | 'irregular' | 'none';

export interface Fingerprint {
  v: 1;
  kind: FieldKind;
  graphemes: number;        // user-visible characters: Intl.Segmenter('en', { granularity: 'grapheme' }) count. Shown as "N chars"
  codePoints: number;       // [...value].length
  utf16: number;            // value.length
  utf8Bytes: number;        // new TextEncoder().encode(value).length
  letters: number;          // code points matching \p{L}
  capitals: number;         // code points matching \p{Lu} or \p{Lt}
  digits: number;           // code points matching \p{Nd}
  casePattern: CasePattern;
  shape: string;            // collapsed shape, grammar in 3.2.1, e.g. "Xx+.Xx+@Xx+.x+"
  leadingSpaces: number;    // "space" = matches /\s/u and is not U+FEFF
  trailingSpaces: number;   // 0 when the value is all spaces (they count as leading)
  innerSpaces: number;      // all spaces minus leading minus trailing
  nbsp: number;             // count of U+00A0, U+2007, U+202F (these are also counted as spaces)
  zeroWidth: number;        // count of U+200B, U+200C, U+200D, U+2060, U+FEFF
  scripts: string[];        // scripts of \p{L} code points in order of first appearance; names from SCRIPT_NAMES (3.12), else "Other"
  mixedScript: boolean;     // scripts.length > 1
  normalization: 'ascii' | 'NFC' | 'NFD' | 'neither'; // ascii: max code point <= 0x7F; NFC: value === NFC(value); NFD: value === NFD(value) and not NFC; neither: otherwise
  maxCodePoint: number;     // highest code point (0 for ""). NOT compared by fingerprintsMatch
  codePointClass: 'ascii' | 'latin1' | 'above-latin1'; // maxCodePoint <= 0x7F | <= 0xFF | above
  commas: number;           // count of ","
  dots: number;             // count of "."
  grouping?: Grouping;      // number-like only (absent for other kinds)
  numberResult?: string;    // number-like only: String(Number(value)), e.g. "NaN", "100000"
  parseFloatResult?: string;// number-like only: String(parseFloat(value)), e.g. "1"
}

// ---------- 3.3 Steps and Episode ----------

/** What an element looks like to BTM. Never contains typed values. */
export interface Target {
  role: string;            // ARIA role: explicit role attribute, else input/textarea → "textbox", button or input[type=submit] → "button", a → "link", select → "combobox", input[type=checkbox] → "checkbox"
  label: string;           // aria-label, else "(unlabelled)". Never innerText (it can hold personal data). Darwaza has NO data-btm-* attributes; every Darwaza link, button, input and select has aria-label (= its visible text or label) and data-testid
  name: string | null;     // the element's name attribute. DECIDED HERE: Darwaza sets it to the JSON body field it fills, e.g. "email"
  testId: string | null;   // data-testid, else null
}

/** `t` in every step = Math.round(performance.now()) in the tab: ms since the page loaded. Never Date.now(). */
export interface NavStep { kind: 'nav'; t: number; route: string }          // hash route template, e.g. "/signin", "/ticket/:id"
export interface ClickStep { kind: 'click'; t: number; target: Target }
export interface InputStep {
  kind: 'input';
  t: number;
  target: Target;
  fp: Fingerprint | null;               // null exactly when `secret` is not null
  secret: 'filled' | 'empty' | null;    // password, one-time-code and card fields only; then fp is null
  pasted: number;                       // count of input events with inputType insertFromPaste or insertFromDrop
  edits: number;                        // count of all input events on this field since the last input step for it
}
export interface RequestStep {
  kind: 'request';
  t: number;                            // when the request started
  method: string;                       // "POST"
  route: string;                        // path template: every path segment not matching /^[a-z-]+$/ becomes ":param", e.g. "/api/app/guests/:param/pass"
  status: number;                       // HTTP status; 0 when fetch rejected (network error)
  ms: number;                           // duration, rounded
  spanId: SpanId;                       // the span sent in traceparent
  ref: Ref | null;                      // value of the x-btm-ref response header, else null
}
export interface FlagStep { kind: 'flag'; t: number; code: string }          // from btm.flag(code), or added by the SDK's own fetch wrapper for the code of a 4xx response (autoFlag, 4.7 B12a). Darwaza never calls btm.flag
export interface ReportStep { kind: 'report'; t: number }                    // from btm.report() (stretch 2)

export type Step = NavStep | ClickStep | InputStep | RequestStep | FlagStep | ReportStep;

export interface EpisodeEnv {
  lang: string;                         // navigator.language, e.g. "en-IN"
  tz: string;                           // Intl.DateTimeFormat().resolvedOptions().timeZone, e.g. "Asia/Kolkata"
  viewport: { w: number; h: number };   // window.innerWidth / innerHeight
  // DECIDED HERE: no user agent (it fingerprints people and the server drops it anyway)
}

/** POSTed as text/plain JSON to /api/btm/episodes after the user clicks "Send to developers". At most 8,192 UTF-8 bytes. */
export interface Episode {
  v: 1;
  app: string;                          // "darwaza"
  release: string;                      // web build git SHA (VITE_GIT_SHA), "dev" in the dev server
  tabId: string;                        // 16 lowercase hex, random per tab
  traceId: TraceId;                     // equals the ref of the capture it joins
  trigger: RequestStep | ReportStep;    // a copy of the step that triggered it (also present in `steps` unless trimmed)
  steps: Step[];                        // oldest first, at most 50; oldest dropped first to fit 8,192 bytes
  env: EpisodeEnv;
}

// ---------- 3.4 Stand-ins (made by fakeCapsule in @btm/replay; plan §4.2) ----------

/** Value kinds used by the fake engine. Fingerprint kinds are separate (FieldKind). */
export type ValueKind =
  | 'email'    // faked, linked, shape kept (MVP)
  | 'text'     // names, phones, flat numbers: faked per character class (Sat, A-T17). Before A-T17 lands: replaced by "[DROPPED]"
  | 'secret'   // passwords, OTPs, tokens, cookies: replaced by "[DROPPED]", never fingerprinted
  | 'amount'   // kept real
  | 'id';      // UUID, ULID, u_…, p_…, pay_…, ALL-CAPS tokens, enum-like strings: kept real

/** How one segment of a copy was cased. A "segment" is a run between separators . _ + - and space. */
export type SegmentCase =
  | { c: 'lower' }                 // no capitals (also used when the segment has no cased letters)
  | { c: 'upper' }                 // every cased letter upper, at least 2 cased letters
  | { c: 'title' }                 // first cased letter upper, all other cased letters lower
  | { c: 'mask'; mask: string };   // anything else: one character per cased letter, "U" upper or "l" lower

/** Everything needed to re-apply one copy's surface to a (new) canonical stand-in. */
export interface CopyShape {
  prefix: string;                  // ALL-CAPS key prefix kept verbatim, e.g. "ACCT#"; "" if none (regex KEY_PREFIX_RE)
  lead: string;                    // exact leading spaces, e.g. "" or " "
  trail: string;                   // exact trailing spaces
  form: 'NFC' | 'NFD';             // 'NFD' only when the copy equals its NFD form and differs from its NFC form
  parts: SegmentCase[][];          // email: [localPartSegments, domainSegments]; text: [segments]. Missing entries re-apply as lower
}

/** Where a copy lives. 'input' = request (body or path parameter); 'lookup' = a key the app or a probe asked for; 'stored' = inside an item the database returned. */
export type CopyRole = 'input' | 'lookup' | 'stored';

export interface StandInCopy {
  path: string;                    // JSON path inside the capsule, grammar in 3.5.1, e.g. "request.body.email", "dbTape[0].input.Key.pk"
  role: CopyRole;
  value: string;                   // the stand-in text at that place, e.g. "Ashok.Bhadra@Example.com", "ACCT#ashok.bhadra@example.com"
  shape: CopyShape | null;         // null for kind 'secret'
}

/** One real value (one person's email, one name...) and every place it appeared in this capture. */
export interface StandIn {
  id: string;                      // "v1", "v2", ... in order of first appearance
  kind: 'email' | 'text' | 'secret';
  canonical: string;               // canonical stand-in, e.g. "ashok.bhadra@example.com"; "[DROPPED]" for secret
  kept: string[];                  // STAND_IN_KEPT[kind] (3.12)
  notKept: string[];               // STAND_IN_NOT_KEPT[kind] (3.12)
  copies: StandInCopy[];           // at least one
}

// ---------- 3.5 Capsule ----------

export type CaptureTrigger =
  | { kind: 'capture-code'; code: string }   // handler threw AppError whose code is in options.captureCodes (hero: NO_SUCH_ID)
  | { kind: 'exception' }                    // handler threw anything else
  | { kind: 'status-5xx'; status: number }   // handler returned statusCode >= 500 without throwing
  | { kind: 'pending' };                     // stretch 2: success on a keepRecent route

export type CapsuleStatus = 'saved' | 'pending' | 'reported';

export interface CapsuleRequest {
  method: string;                            // "POST"
  routeKey: RouteKey;                        // "POST /api/app/signin"
  rawPath: string;                           // "/api/app/signin"
  pathParameters: Record<string, string>;    // {} when none; IDs only (no personal data in paths)
  headers: Record<string, string>;           // allow-listed headers only (DEFAULT_ALLOWED_HEADERS + options.allowHeaders)
  body: JsonValue | null;                    // parsed JSON body WITH STAND-INS; null when there was no body
}

export interface CapsuleResponse {
  statusCode: number;                        // what the wrapper returned, e.g. 404
  code: string | null;                       // AppError code, e.g. "NO_SUCH_ID"; null for exceptions and 5xx
}

/** The one recorded instant (plan §2.2 cut: no per-call clock tape). */
export interface Instant {
  timeEpoch: number;                         // requestContext.timeEpoch, epoch ms
  tz: string;                                // process.env.TZ at capture time (":UTC" on Lambda)
}

export interface DbTapeEntry {
  i: number;                                 // 0-based order within the invocation
  op: string;                                // SDK command name without "Command": "GetItem", "PutItem", "Query", "UpdateItem", "DeleteItem", ...
  table: string;                             // LOGICAL table name from options.tables, e.g. "AppTable" (never the physical name)
  input: { [key: string]: JsonValue };       // DocumentClient input WITHOUT TableName, stand-ins applied. GetItem: { Key }; PutItem: { Item, ConditionExpression? }
  outcome: DbOutcome;
}

export type DbOutcome =
  | { kind: 'found'; item: Item }            // GetItem returned an item (stand-ins applied; absent attributes stay absent)
  | { kind: 'not-found' }                    // GetItem returned no item
  | { kind: 'written' }                      // PutItem / UpdateItem / DeleteItem succeeded
  | { kind: 'items'; items: Item[] }         // Query / Scan answer (recorded for the ticket; replay treats Query/Scan as unsupported)
  | { kind: 'error'; name: string };         // SDK exception name, e.g. "ConditionalCheckFailedException". Never the message

export type ProbeOperator = 'lower' | 'trim' | 'nfc' | 'canonical';  // canonical = NFC, then trim, then lowercase (DECIDED HERE: added so "space + capitals" users are found)

/** A read-only re-lookup at crash time with another spelling (plan §3.3 step 4.1). */
export interface ShadowProbe {
  ofCall: number;                            // dbTape index of the GetItem that missed
  operator: ProbeOperator;
  table: string;                             // logical table name
  key: Item;                                 // the probed key, stand-ins applied
  found: boolean;
  item: Item | null;                         // key + declared attributes only (ProbeRule.attributes), stand-ins applied; null when not found
}

/** Generic yes/no facts computed on the REAL value in memory at capture time (plan §4.4). Absent = not computed. */
export interface SceneFacts {
  domainIsPublicWebmail?: boolean;           // domain (lowercased) is in PUBLIC_WEBMAIL_DOMAINS
  domainIsReservedOrTest?: boolean;          // domain ends with .test, .example, .invalid or .localhost, or is example.com/.net/.org
  matchedAppValueList?: boolean;             // some options.valueLists rule returned true
  exactLookupHit?: boolean;                  // the app's own lookup found a row
  lowercaseLookupHit?: boolean;              // a 'lower' or 'canonical' probe found a row
}

/** Labels used in sentences (link diff). Copied from options.labels at capture time. */
export interface CapsuleLabels {
  route: string;                             // e.g. "sign-in"; "this request" when the route has no label
  storedBy: Record<string, string>;          // key prefix → label of the route that writes it, e.g. { "ACCT#": "sign-up" }
}

/** Stretch: result of the route's one-line expectation (silent bugs #2, #3). */
export interface ExpectationRecord {
  id: string;                                // e.g. "stored-amount-equals-screen"
  text: string;                              // e.g. "The stored amount equals the amount on screen"
  held: boolean;                             // false = the silent bug happened
}

/** Stretch 0: a log line the app wrote during the invocation, scrubbed by BtmFormatter (4.2). */
export interface CapsuleLogLine {
  t: number;                                 // ms since the invocation started
  level: string;                             // "INFO", "WARN", "ERROR", ...
  message: string;                           // scrubbed (4.2 scrubber.ts, Y-T11b): registered values as ‹kind: n chars · m capitals› tokens; other emails, phones, PANs, 12-digit numbers as ‹email›, ‹phone›, ‹PAN›, ‹12-digit number›
  attrs: JsonValue;                          // scrubbed the same way; keys matching SECRET_FIELD_RE "[DROPPED]"
}

export interface Capsule {
  v: 1;
  ref: Ref;                                  // === traceId
  traceId: TraceId;
  spanId: SpanId;
  app: string;                               // "darwaza"
  status: CapsuleStatus;                     // 'saved' for every MVP capture
  trigger: CaptureTrigger;
  createdAt: string;                         // ISO 8601 UTC of instant.timeEpoch, e.g. "2026-12-17T14:30:00.000Z"
  expiresAt: number;                         // TTL, epoch seconds: floor(timeEpoch/1000) + CAPSULE_TTL_SECONDS (pending: + PENDING_TTL_SECONDS)
  hiddenAfter: number | null;                // pending only: floor(timeEpoch/1000) + PENDING_VISIBLE_SECONDS; else null
  gitSha: string;                            // GIT_SHA of the function that captured it = the Darwaza submodule commit (git -C darwaza rev-parse HEAD), 40 hex, or "unknown". Never the BTM repo commit
  instant: Instant;
  request: CapsuleRequest;
  response: CapsuleResponse;
  signature: ErrorSignature;                 // 3.8
  site: SourceSite | null;                   // parsed form of the signature's site; null when "@ unknown"
  labels: CapsuleLabels;
  standIns: StandIn[];
  fingerprints: Record<string, Fingerprint>; // request-body path → fingerprint of the REAL value (email, text and amount fields only)
  dbTape: DbTapeEntry[];
  probes: ShadowProbe[];                     // at most PROBES_MAX
  sceneFacts: Record<string, SceneFacts>;    // request-body path → facts; {} when none
  expectation: ExpectationRecord | null;     // null in the MVP
  logs: CapsuleLogLine[];                    // [] until stretch 0 (BtmFormatter)
}

/**
 * What withTimeMachine builds in memory before faking. Same shape as Capsule with RAW values,
 * without standIns and fingerprints. Exists only inside one invocation; never stored, logged or returned.
 */
export interface RawCapture extends Omit<Capsule, 'standIns' | 'fingerprints'> {
  raw: true;
}

// ---------- 3.6 Replay ----------

/** The `__btm` block inside events/<ref>.json and inside every in-process variant run. */
export interface ReplayBlock {
  v: 1;
  ref: Ref;
  signature: ErrorSignature;                 // the recorded signature to compare against
  gitSha: string;
  instant: Instant;                          // Date is frozen at instant.timeEpoch and process.env.TZ = instant.tz during the run
  dbTape: DbTapeEntry[];
  probes: ShadowProbe[];
  expectation: ExpectationRecord | null;
}

export type ReplayOutcome =
  | { kind: 'failure'; signature: ErrorSignature; statusCode: number; response: HttpResult; assumptions: string[]; ms: number }
  | { kind: 'pass'; statusCode: number; response: HttpResult; assumptions: string[]; ms: number }
  | { kind: 'unknown-key'; table: string; key: string; ms: number }   // the app READ a key the capture never saw
  | { kind: 'unsupported'; op: string; ms: number };                  // the app used an operation FakeTable does not support

/** One answer the FakeTable can give for a key. */
export type KeyState = 'row' | 'absent' | 'unknown';

// ---------- 3.7 Causes engine (plan §5) ----------

export type Verdict =
  | 'reproduced'                 // control: 3 of 3 runs gave the recorded signature
  | 'code-changed'               // not reproduced AND capsule.gitSha !== analyzer GIT_SHA
  | 'unsupported-db-op'          // not reproduced because a control run used an unsupported operation
  | 'inconclusive-unknown-key'   // not reproduced because a control run read a key the capture never saw
  | 'flaky'                      // the 3 control runs disagreed with each other
  | 'needs-real-value';          // the 3 control runs agree, but none gave the recorded signature (the honest card)

/** Per run. Plan §5 step 6. */
export type Outcome = 'same-failure' | 'pass' | 'different-failure' | 'not-applicable' | 'inconclusive';

export type FlipGroup = 'as-reported' | 'shape' | 'identity' | 'number' | 'script' | 'clock' | 'tz' | 'state';

/** Every flip the plan names. MVP = 'as-reported', email shape and email identity flips. Exact behaviour in 5.6 of PLAN-A and in the table in 3.7.1. */
export type FlipId =
  // as reported (8 stand-in names, no change)
  | 'as-reported'
  // email/text shape flips: change only the input copy
  | 'lower' | 'upper' | 'first-capital-only' | 'domain-capitals-only'
  | 'lower-trailing-space' | 'lower-leading-space' | 'trim' | 'to-nfd' | 'to-nfc'
  // email identity flips: change the canonical stand-in and rebuild every linked copy; each runs with casing 'recorded' and 'lower'
  | 'shorter-local' | 'other-domain' | 'plus-tag' | 'digits'
  // number-like flips (bug #2, Sat)
  | 'strip-commas' | 'western-grouping' | 'indian-grouping' | 'space-separators' | 'rupee-prefix' | 'add-decimals'
  // script flips (bug #5, Sat)
  | 'script-ascii' | 'script-latin1' | 'script-devanagari' | 'script-tamil' | 'script-latin-ext-a'
  | 'add-rupee-sign' | 'add-emoji' | 'half-length' | 'double-length'
  // clock and TZ flips (bug #3, Sat): one run per point
  | 'clock-hour' | 'clock-minute' | 'tz'
  // state flips (bug #4, Sat)
  | 'add-attribute' | 'remove-attribute';

/** Property ids. MVP: 'capital', 'edge-space', 'nfd', 'length', 'domain', 'plus-tag', 'digits'. Sat adds e.g. 'group-separator', 'above-latin1', 'missing:vehicles'. */
export type PropertyId = string;

export interface CauseRow {
  flip: FlipId;
  label: string;                 // exact UI label, e.g. "All lowercase" (3.7.1)
  group: FlipGroup;
  casing: 'recorded' | 'lower' | null;   // identity flips only
  param: string | null;          // clock "05:00 IST", tz ":UTC", state "vehicles = []"; null otherwise
  runs: number;                  // runs executed: NAMES_PER_FLIP (8), 1 for clock/tz points, 0 when n/a
  failed: number;                // outcome 'same-failure'
  passed: number;                // outcome 'pass'
  differentFailure: number;
  inconclusive: number;
  outcome: 'fails' | 'passes' | 'fails-differently' | 'inconclusive' | 'mixed' | 'n/a';
  note: string;                  // UI note column: "fixes it", "also breaks it", "no effect", an n/a reason, or ""
  properties: PropertyId[];      // properties present in this row's input value
}

export interface PropertyRule {
  property: PropertyId;
  label: string;                 // used in the "made no difference" sentence, e.g. "length"
  presentRuns: number;           // runs (same-failure + pass only) where the property is present
  presentFails: number;          // ... of which same-failure
  absentRuns: number;
  absentPasses: number;
  kind: 'primary' | 'also-fails' | 'no-effect' | 'mixed' | 'not-tested';
}

/** Bug #3 only (Sat). */
export interface ClockFinding {
  zone: string;                                          // SOCIETY_TZ, "Asia/Kolkata"
  hours: { at: string; outcome: Outcome }[];             // 24 entries, at = "00:00" .. "23:00" (zone time)
  boundaries: { failsAt: string; passesAt: string; note: string }[]; // e.g. { failsAt: "05:29", passesAt: "05:30", note: "05:30 IST = 00:00 UTC" }
}

/** Bug #6, the honest card (Sat). Lines are exact UI text. */
export interface HonestCard {
  title: string;                 // "Not reproduced with stand-ins (0/8). No flip changes anything."
  lines: string[];               // see 3.7.2
  facts: { label: string; value: 'yes' | 'no' }[];  // e.g. { label: "public webmail", value: "no" }
  kept: string[];                // e.g. ["length", "capitals", "dots", "script"]
  notKept: string[];             // e.g. ["the actual domain"]
  nextStep: string;              // "Next step: check value-based rules on this path (blocklists, allowlists)."
}

/** Exactly what is sent to Bedrock, and shown on the page under the chip. No values, only labels and counts. */
export interface BedrockInput {
  field: string;                 // last segment of CauseReport.field, e.g. "email"
  verdict: Verdict;
  rows: { change: string; failed: number; runs: number; note: string }[];  // CauseRow label/failed/runs/note, rows with runs > 0, same order
  headline: string[];
  linkDiff: string | null;
}

export interface BedrockWording {
  modelId: string;               // BEDROCK_MODEL_ID env value used
  input: BedrockInput;
  reply: string | null;          // raw model text; null on timeout or error
  accepted: boolean;             // checker result (4.6)
  rejectedBecause: string | null;// e.g. "number 12 is not in the table", "timeout after 4000 ms", "word 'proven' is not allowed"
  shown: string;                 // reply when accepted, else CauseReport.sentence
  ms: number;
}

export interface CauseReport {
  v: 1;
  traceId: TraceId;
  spanId: SpanId;
  field: string;                 // analysed path, e.g. "request.body.email"; "" when the request had no analysable input
  verdict: Verdict;
  verdictText: string;           // VERDICT_TEXT[verdict] (3.12)
  createdAt: string;             // ISO, real wall-clock time when the analysis finished (not the frozen clock)
  sha: { capsule: string; analyzer: string; same: boolean };
  control: { runs: number; sameFailure: number; signature: ErrorSignature };
  namesPerFlip: number;          // NAMES_PER_FLIP
  totalReplays: number;          // control runs + every executed variant run (hero: 3 + 120 = 123)
  rows: CauseRow[];              // executed rows + n/a rows of flips marked "show when n/a" (3.7.1), in catalogue order
  rules: PropertyRule[];
  headline: string[];            // template sentences in order (3.7.2)
  sentence: string;              // headline.join(' '): THE template sentence, the source of truth
  linkDiff: string | null;
  probeLine: string | null;
  notTested: string[];
  clock: ClockFinding | null;    // bug #3 only
  honest: HonestCard | null;     // verdict 'needs-real-value' only
  wording: BedrockWording | null;// null when Bedrock was not called (verdict not 'reproduced', or laptop CLI)
  ms: number;                    // engine wall time in ms
}

// ---------- 3.9 Ticket (GET /api/btm/tickets/{id}) and other BTM bodies ----------

export interface Ticket {
  v: 1;
  id: TraceId;                     // === capsule.traceId === capsule.ref
  capsule: Capsule;                // the newest visible capsule of the trace (6.3 rule T1)
  otherCapsules: number;           // how many other visible capsules the trace holds (normally 0)
  episode: Episode | null;         // null until the user clicks "Send to developers"
  analysis: CauseReport | null;    // null until "Find causes" ran for this capsule
  reported: boolean;               // stretch 2: a REPORT item exists
}

export interface EpisodeAccepted { ok: true; ticket: TraceId }   // 201 body of POST /api/btm/episodes
export interface Deleted { deleted: number }                     // 200 body of DELETE /api/btm/tickets/{id}

export interface PlaygroundCard {
  bug: number;                     // 1..6
  title: string;                   // e.g. "#1 Capital letters in the email: 'No account'"
  ticketId: TraceId;               // a pinned ticket
  tryIt: string;                   // one line telling the judge what to type
}
export interface Playground { v: 1; cards: PlaygroundCard[] }    // 200 body of GET /api/btm/playground

export interface ReportRequest { traceId: TraceId }              // POST /api/btm/reports body (stretch 2)
export interface ReportAccepted { ref: Ref }

/** Every 4xx body from our own code (API Gateway's own 429 body is {"message":"Too Many Requests"}). */
export interface ApiError { code: string; message: string }
/** Every 500 body from our own code. `ref` is present only when a capsule was stored. */
export interface ApiCrash { message: 'Something went wrong'; ref?: Ref }

// ---------- 3.10 withTimeMachine options (plan §14 install line) ----------

export interface ProbeRule {
  table: string;          // logical name, e.g. "AppTable"
  keyAttribute: string;   // the key attribute whose string value is re-spelled, e.g. "pk"
  attributes: string[];   // what a probe may read: key + declared attributes only, e.g. ["pk", "sk", "userId"]
}

/** Sat (#6): the app registers value lists; BTM stores only whether one matched (scene fact). */
export interface ValueListRule {
  name: string;           // e.g. "disposable-domains"
  field: string;          // request body field name, e.g. "email"
  part: 'whole' | 'local' | 'domain';
  has: (canonicalPart: string) => boolean;   // called with the NFC+trim+lowercase part, in memory only
}

export interface ExpectationContext {
  body: JsonValue | null;                        // request body as the handler received it
  response: HttpResult;
  writes: { table: string; item: Item }[];       // PutItem items of this invocation, logical table names
  timeEpoch: number;                             // the (possibly frozen) request instant
  env: Record<string, string | undefined>;       // e.g. { SOCIETY_TZ: "Asia/Kolkata" }
}

/** Stretch (#2, #3): a one-line rule for a bug that never errors. */
export interface ExpectationRule {
  id: string;
  text: string;
  holds: (ctx: ExpectationContext) => boolean;
}

export interface WithTimeMachineOptions {
  app: string;                                   // "darwaza"
  captureCodes: string[];                        // AppError codes that trigger a capture
  allowHeaders?: string[];                       // extra lowercase header names the app may see and the capsule keeps
  tables: Record<string, string | undefined>;    // logical → physical table name, e.g. { AppTable: process.env.APP_TABLE }
  probes?: ProbeRule[];
  valueKinds?: Record<string, ValueKind>;        // field (JSON key) name → kind, for the fake engine
  valueLists?: ValueListRule[];
  labels?: { routes?: Record<RouteKey, string>; storedBy?: Record<string, string> };
  keepRecent?: RouteKey[];                       // stretch 2
  expectations?: Record<RouteKey, ExpectationRule>;
}

/** What @btm/causes and @btm/cli need to re-run the app. */
export interface ReplayTarget {
  app: AppHandler;                               // Darwaza's raw `app` (exported by @darwaza/api, file darwaza/apps/darwaza-api/src/router.ts); never Darwaza's `handler`
  btmOptions: WithTimeMachineOptions;            // BTM's options for Darwaza (exported as `btmOptions` by apps/darwaza-btm/src/btm-options.ts, package @btm/darwaza-btm)
}

// ---------- 3.11 The only lines BTM code writes to CloudWatch ----------

/** Written once per capture by withTimeMachine. `fingerprints` values are "‹" + describeShort(fp) + "›". */
export interface BtmCrashLine {
  tag: 'BTM_CRASH';
  ref: Ref | null;                 // null when the capsule was not stored
  signature: ErrorSignature;
  fingerprints: Record<string, string>;   // e.g. { "request.body.email": "‹email: 24 chars · 3 capitals›" }
  stored: boolean;
  reason: 'stored' | 'too-large' | 'daily-cap' | 'write-failed';  // 'write-failed' = probing, faking or the PutItem threw
}

/** Written by safeHandler (and by withTimeMachine for its own internal errors). Never a message, never a stack. */
export interface BtmErrorLine {
  tag: 'BTM_ERROR';
  fn: string;                      // "AppFn" | "BtmApiFn" | "AnalyzeFn" | "ControlFn"
  signature: ErrorSignature;
}

/** Written by withTimeMachine in replay mode only (sam local invoke with events/<ref>.json). `line` is formatReplayLine() (4.3). */
export interface BtmReplayLine {
  tag: 'BTM_REPLAY';
  result: 'reproduced' | 'not-reproduced' | 'inconclusive';
  line: string;                    // e.g. "Reproduced: same signature (NO_SUCH_ID @ signIn, apps/darwaza-api/src/auth/signin.ts:14)"
}

export type BtmLogLine = BtmCrashLine | BtmErrorLine | BtmReplayLine;

