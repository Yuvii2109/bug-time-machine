export { ReplayUnknownKeyError, ReplayUnsupportedError } from './errors.ts';
export { canonical, splitPrefix } from './fake/canonical.ts';
export { FakeTable, keyOf, familyOf, keyLabel } from './fake-table.ts';
export type { FakeTableSeed, PutCondition } from './fake-table.ts';
export {
  activeFakeTable,
  attachReplay,
  replayMiddleware,
  withFakeTable,
} from './replay-middleware.ts';
export type { MiddlewareArgs, MiddlewareNext } from './replay-middleware.ts';
export { eventFromCapsule, replayBlockOf } from './event.ts';
export { formatReplayLine, runReplay } from './run-replay.ts';
export type { RunReplayOptions } from './run-replay.ts';
export { freezeClock } from './clock.ts';
export { silenceLogs } from './silence.ts';
export { getAtPath, setAtPath } from './fake/paths.ts';
export { classifyLeaf, leafRoleOf } from './fake/classify.ts';
export type { LeafRole } from './fake/classify.ts';
export { applyShape, copyShapeOf } from './fake/shape.ts';
export { NAME_PARTS } from './fake/names.ts';
export { standInDomain } from './fake/domains.ts';
export { fakeCapsule } from './fake/fake-capsule.ts';
export type { FakeOptions } from './fake/fake-capsule.ts';
export { refake, rebuildCopies } from './fake/refake.ts';
export { textStandIn } from './fake/text.ts';
