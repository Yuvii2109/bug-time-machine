/// <reference types="node" />
import type { CauseReport, Episode, JsonValue, Ticket } from '@btm/shared';

export interface MockFixtures { ticket: Ticket; report: CauseReport; episode: Episode }
export interface MockState { deleted: boolean; analysed: boolean; episode: Episode }
export interface MockRequest { method: string; path: string; headers: Record<string, string | undefined>; body: string }
export interface MockReply { status: number; headers: Record<string, string>; body: JsonValue; delayMs: number }
export interface UpstreamReply { status: number; headers: Record<string, string>; body: string }

export const HERO_REF = '4bf92f3577b34da6a3ce929d0e0e4736';
export const DARWAZA_LOCAL_ORIGIN = 'http://127.0.0.1:8780';

export function createMockState(fixtures: MockFixtures): MockState {
  throw new Error('not implemented');
}

export function mockAnswer(state: MockState, fixtures: MockFixtures, req: MockRequest, nowEpochMs: number): MockReply {
  throw new Error('not implemented');
}

export function isAppPath(path: string): boolean {
  throw new Error('not implemented');
}

export function decorateAppReply(req: MockRequest, upstream: UpstreamReply): UpstreamReply {
  throw new Error('not implemented');
}
