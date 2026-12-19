import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderWebEntry, webAssetsOf, webHandler } from '../src/web.ts';
import type { WebAssets, WebFile } from '../src/web.ts';

const INDEX = '<!doctype html><div id="root"></div>';
const JS = 'export const a = 1;\n';
const ASSETS: WebAssets = {
  '/index.html': { contentType: 'text/html; charset=utf-8', body: INDEX, base64: false },
  '/assets/index-AbC123.js': { contentType: 'text/javascript; charset=utf-8', body: JS, base64: false },
  '/favicon.png': { contentType: 'image/png', body: 'iVBORw0K', base64: true },
};
const handle = webHandler(ASSETS);

const INDEX_RESULT = {
  statusCode: 200,
  headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
  body: INDEX,
  isBase64Encoded: false,
};
const JS_RESULT = {
  statusCode: 200,
  headers: {
    'content-type': 'text/javascript; charset=utf-8',
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  },
  body: JS,
  isBase64Encoded: false,
};
const API_404 = {
  statusCode: 404,
  headers: { 'content-type': 'application/json', 'x-content-type-options': 'nosniff' },
  body: '{"message":"Not Found"}',
  isBase64Encoded: false,
};
const TEXT_404 = {
  statusCode: 404,
  headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' },
  body: 'Not Found',
  isBase64Encoded: false,
};

/** An HTTP API payload v2 GET event, as API Gateway sends it to WebFn. */
function get(rawPath: string, rawQueryString = '') {
  return {
    version: '2.0' as const,
    routeKey: rawPath === '/' ? 'GET /' : 'GET /{proxy+}',
    rawPath,
    rawQueryString,
    headers: { accept: '*/*' },
    isBase64Encoded: false,
    requestContext: { requestId: 'test-1', timeEpoch: 1797517900000, http: { method: 'GET', path: rawPath } },
  };
}

function file(path: string, text: string): WebFile {
  return { path, bytes: new TextEncoder().encode(text) };
}

test('WF1 / serves index.html with no-cache', async () => {
  assert.deepEqual(await handle(get('/')), INDEX_RESULT);
});

test('WF2 a hashed asset is served with the immutable cache header', async () => {
  assert.deepEqual(await handle(get('/assets/index-AbC123.js')), JS_RESULT);
});

test('WF3 a path whose last segment has no dot falls back to index.html', async () => {
  for (const path of ['/signin', '/ticket/abc', '/deep/path/']) {
    assert.deepEqual(await handle(get(path)), INDEX_RESULT, path);
  }
});

test('WF4 a path under /api/ is API Gateway\'s own 404 JSON', async () => {
  for (const path of ['/api/x', '/api/btm/nope', '/api']) {
    assert.deepEqual(await handle(get(path)), API_404, path);
  }
});

test('WF5 an unknown file is 404 text', async () => {
  for (const path of ['/missing.js', '/assets/index-Old999.js', '/index.html.bak']) {
    assert.deepEqual(await handle(get(path)), TEXT_404, path);
  }
});

test('WF6 dot-dot segments, encoded or not, and bad encodings are 404', async () => {
  for (const path of [
    '/assets/../index.html',
    '/..',
    '/%2e%2e/index.html',
    '/assets/%2E%2E%2Findex.html',
    '/assets/..%5Cindex.html',
    '/api/../index.html',
    '/%E0%A4%A',
  ]) {
    assert.deepEqual(await handle(get(path)), TEXT_404, path);
  }
});

test('WF7 the query string is ignored', async () => {
  assert.deepEqual(await handle(get('/assets/index-AbC123.js', 'v=2')), JS_RESULT);
  assert.deepEqual(await handle(get('/', 'next=/signin')), INDEX_RESULT);
  assert.deepEqual(await handle(get('/api/x', 'a=b')), API_404);
});

test('WF8 a binary file is answered base64 with isBase64Encoded true', async () => {
  assert.deepEqual(await handle(get('/favicon.png')), {
    statusCode: 200,
    headers: { 'content-type': 'image/png', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' },
    body: 'iVBORw0K',
    isBase64Encoded: true,
  });
});

test('WF9 every answer carries nosniff, and no index.html means 404', async () => {
  for (const path of ['/', '/signin', '/assets/index-AbC123.js', '/favicon.png', '/api/x', '/missing.js', '/..']) {
    const res = await handle(get(path));
    assert.equal(res.headers['x-content-type-options'], 'nosniff', path);
  }
  const empty = webHandler({});
  assert.deepEqual(await empty(get('/')), TEXT_404);
  assert.deepEqual(await empty(get('/signin')), TEXT_404);
});

test('WE1 webAssetsOf picks the content type by extension', () => {
  const assets = webAssetsOf([
    file('index.html', 'h'),
    file('assets/a.js', 'j'),
    file('assets/a.css', 'c'),
    file('i.svg', 's'),
    { path: 'p.png', bytes: new Uint8Array([1]) },
    { path: 'favicon.ico', bytes: new Uint8Array([2]) },
    file('d.json', '{}'),
    { path: 'assets/w.woff2', bytes: new Uint8Array([3]) },
    file('robots.txt', 't'),
    { path: 'x.bin', bytes: new Uint8Array([4]) },
  ]);
  const types = Object.fromEntries(Object.entries(assets).map(([path, a]) => [path, [a.contentType, a.base64]]));
  assert.deepEqual(types, {
    '/assets/a.css': ['text/css; charset=utf-8', false],
    '/assets/a.js': ['text/javascript; charset=utf-8', false],
    '/assets/w.woff2': ['font/woff2', true],
    '/d.json': ['application/json; charset=utf-8', false],
    '/favicon.ico': ['image/x-icon', true],
    '/i.svg': ['image/svg+xml; charset=utf-8', false],
    '/index.html': ['text/html; charset=utf-8', false],
    '/p.png': ['image/png', true],
    '/robots.txt': ['text/plain; charset=utf-8', false],
    '/x.bin': ['application/octet-stream', true],
  });
});

test('WE2 .map files are skipped and keys are sorted /-prefixed POSIX paths', () => {
  const assets = webAssetsOf([file('index.html', 'h'), file('assets\\a.js', 'j'), file('assets/a.js.map', '{}')]);
  assert.deepEqual(Object.keys(assets), ['/assets/a.js', '/index.html']);
});

test('WE3 text is embedded as UTF-8 text, binary and non-UTF-8 text as base64', () => {
  const assets = webAssetsOf([
    file('index.html', 'héllo ✓'),
    { path: 'p.png', bytes: new Uint8Array([0, 1, 2, 255]) },
    { path: 'bad.txt', bytes: new Uint8Array([0xff, 0xfe]) },
  ]);
  assert.deepEqual(assets, {
    '/bad.txt': { contentType: 'text/plain; charset=utf-8', body: '//4=', base64: true },
    '/index.html': { contentType: 'text/html; charset=utf-8', body: 'héllo ✓', base64: false },
    '/p.png': { contentType: 'image/png', body: 'AAEC/w==', base64: true },
  });
});

test('WE4 renderWebEntry writes the exact WebFn entry module', () => {
  const files = [file('index.html', '<p>"hi"</p>\n'), file('assets/a.js', 'export {};\n'), file('assets/a.js.map', '{}')];
  const text = renderWebEntry(files);
  assert.equal(
    text,
    [
      '// Generated by scripts/embed-web.ts during npm run deploy (B-T11c). Do not edit: it is git-ignored.',
      "import { webHandler } from './web.ts';",
      '',
      'export const handler = webHandler({',
      '  "/assets/a.js": {',
      '    "contentType": "text/javascript; charset=utf-8",',
      '    "body": "export {};\\n",',
      '    "base64": false',
      '  },',
      '  "/index.html": {',
      '    "contentType": "text/html; charset=utf-8",',
      '    "body": "<p>\\"hi\\"</p>\\n",',
      '    "base64": false',
      '  }',
      '});',
      '',
    ].join('\n'),
  );
  const literal = text.slice(text.indexOf('webHandler(') + 'webHandler('.length, text.lastIndexOf(');'));
  assert.deepEqual(JSON.parse(literal), webAssetsOf(files));
});

test('WE5 a leading UTF-8 BOM stays in the embedded text, so the body is the file byte for byte', () => {
  const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('body{content:"✓"}')]);
  const assets = webAssetsOf([{ path: 'assets/bom.css', bytes }]);
  assert.deepEqual(assets, {
    '/assets/bom.css': { contentType: 'text/css; charset=utf-8', body: '\uFEFFbody{content:"✓"}', base64: false },
  });
  assert.deepEqual(new TextEncoder().encode(assets['/assets/bom.css']?.body ?? ''), bytes);
});
