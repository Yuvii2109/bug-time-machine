import { createServer } from 'node:http';
import { eventFromCapsule, replayBlockOf, runReplay } from '@btm/replay';
import type { Capsule } from '@btm/shared';

export type ReplayTarget = Parameters<typeof runReplay>[0];

const JSON_TYPE = 'application/json; charset=utf-8';

export interface ReplayRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  body: string;
}

export interface ReplayResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export async function answerReplay(
  capsule: Capsule,
  req: ReplayRequest,
  target: ReplayTarget,
): Promise<ReplayResponse> {
  if (req.method !== capsule.request.method || req.path !== capsule.request.rawPath) {
    return {
      status: 404,
      headers: { 'content-type': JSON_TYPE },
      body: JSON.stringify({ code: 'NOT_FOUND', message: 'No such route' }),
    };
  }
  const event = {
    ...eventFromCapsule(capsule),
    body: req.body,
  };
  const outcome = await runReplay(target, event, replayBlockOf(capsule));
  if (outcome.kind === 'failure' || outcome.kind === 'pass') {
    return {
      status: outcome.response.statusCode,
      headers: { ...outcome.response.headers, 'content-type': JSON_TYPE },
      body: outcome.response.body,
    };
  }
  return {
    status: 500,
    headers: { 'content-type': JSON_TYPE },
    body: JSON.stringify({ message: 'Something went wrong' }),
  };
}

export function startReplayServer(
  capsule: Capsule,
  target: ReplayTarget,
  port: number,
): Promise<{ close(): Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        const headers: Record<string, string> = {};
        for (const [key, value] of Object.entries(req.headers)) {
          if (typeof value === 'string') headers[key] = value;
          else if (Array.isArray(value)) headers[key] = value.join(', ');
        }
        const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
        void answerReplay(capsule, { method: req.method ?? 'GET', path, headers, body }, target).then(
          (reply) => {
            res.writeHead(reply.status, reply.headers);
            res.end(reply.body);
          },
          () => {
            res.writeHead(500, { 'content-type': JSON_TYPE });
            res.end(JSON.stringify({ message: 'Something went wrong' }));
          },
        );
      });
    });

    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({
        close: () =>
          new Promise<void>((res, rej) => {
            server.close((err) => (err ? rej(err) : res()));
          }),
      });
    });
  });
}
