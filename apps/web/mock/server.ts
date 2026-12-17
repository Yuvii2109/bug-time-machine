/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import type { CauseReport, Episode, Ticket } from '@btm/shared';
import { DARWAZA_LOCAL_ORIGIN, createMockState, decorateAppReply, isAppPath, mockAnswer } from './routes.ts';
import type { MockFixtures, MockRequest } from './routes.ts';

const HOST = '127.0.0.1';
const PORT = 8787;
const JSON_TYPE = 'application/json; charset=utf-8';
const FORWARDED_HEADERS = ['content-type', 'x-darwaza-user'];

function readFixture(folder: string): unknown {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../../fixtures/${folder}/hero.sample.json`, import.meta.url)), 'utf8'));
}

const fixtures: MockFixtures = {
  ticket: readFixture('tickets') as Ticket,
  report: readFixture('reports') as CauseReport,
  episode: readFixture('episodes') as Episode,
};
const state = createMockState(fixtures);

// Node gives header names in lower case; an array value is reduced to its first item.
function headersOf(req: IncomingMessage): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [name, value] of Object.entries(req.headers)) out[name] = Array.isArray(value) ? value[0] : value;
  return out;
}

function write(res: ServerResponse, status: number, headers: Record<string, string>, body: string): void {
  if (res.headersSent) return;
  res.writeHead(status, headers);
  res.end(body);
}

// /api/app/* goes to Darwaza's local API; never prints a forwarded body or header value.
function forward(mockReq: MockRequest, url: string, res: ServerResponse): void {
  const headers: Record<string, string> = {};
  for (const name of FORWARDED_HEADERS) {
    const value = mockReq.headers[name];
    if (value !== undefined) headers[name] = value;
  }
  const hasBody = mockReq.method !== 'GET' && mockReq.method !== 'HEAD';
  fetch(DARWAZA_LOCAL_ORIGIN + url, { method: mockReq.method, headers, ...(hasBody ? { body: mockReq.body } : {}) })
    .then(async (upstream) => {
      const body = await upstream.text();
      const out = decorateAppReply(mockReq, {
        status: upstream.status,
        headers: { 'content-type': upstream.headers.get('content-type') ?? JSON_TYPE },
        body,
      });
      write(res, out.status, out.headers, out.body);
      console.log(`${mockReq.method} ${mockReq.path} -> ${out.status}`);
    })
    .catch(() => {
      write(res, 502, { 'content-type': JSON_TYPE }, JSON.stringify({ message: 'Bad Gateway' }));
      console.log(`${mockReq.method} ${mockReq.path} -> 502 (start Darwaza: npm run local -w @darwaza/api)`);
    });
}

const server = createServer((req, res) => {
  const chunks: string[] = [];
  req.setEncoding('utf8');
  req.on('data', (chunk: string) => {
    chunks.push(chunk);
  });
  req.on('end', () => {
    const url = req.url ?? '/';
    const mockReq: MockRequest = {
      method: req.method ?? 'GET',
      path: new URL(url, `http://${HOST}`).pathname,
      headers: headersOf(req),
      body: chunks.join(''),
    };
    if (isAppPath(mockReq.path)) {
      forward(mockReq, url, res);
      return;
    }
    const reply = mockAnswer(state, fixtures, mockReq, Date.now());
    setTimeout(() => {
      write(res, reply.status, reply.headers, JSON.stringify(reply.body));
      console.log(`${mockReq.method} ${mockReq.path} -> ${reply.status}`);
    }, reply.delayMs);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`mock API on http://${HOST}:${PORT}`);
});
