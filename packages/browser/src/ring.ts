export interface Ring<T> { push(item: T): void; all(): T[] }

export function createRing<T>(max: number): Ring<T> {
  throw new Error('not implemented');
}
