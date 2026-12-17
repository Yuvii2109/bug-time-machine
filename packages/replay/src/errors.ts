export class ReplayUnknownKeyError extends Error {
  readonly table: string;
  readonly key: string;

  constructor(table: string, key: string) {
    super('not implemented');
    this.table = '';
    this.key = '';
  }
}

export class ReplayUnsupportedError extends Error {
  readonly op: string;

  constructor(op: string) {
    super('not implemented');
    this.op = '';
  }
}
