export function freezeClock(timeEpochMs: number): () => void {
  const savedDate = globalThis.Date;

  class FrozenDate extends savedDate {
    constructor(...args: ConstructorParameters<DateConstructor>) {
      if (arguments.length === 0) {
        super(timeEpochMs);
      } else {
        super(...args);
      }
    }

    static override now(): number {
      return timeEpochMs;
    }
  }

  globalThis.Date = FrozenDate as unknown as DateConstructor;
  return () => {
    globalThis.Date = savedDate;
  };
}
