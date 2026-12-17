export interface Ring<T> { push(item: T): void; all(): T[] }

// Keeps the newest `max` items, oldest first.
export function createRing<T>(max: number): Ring<T> {
  const items: T[] = [];
  return {
    push(item: T): void {
      items.push(item);
      if (items.length > max) items.splice(0, items.length - max);
    },
    all(): T[] {
      return items.slice();
    },
  };
}
