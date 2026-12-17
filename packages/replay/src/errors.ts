export class ReplayUnknownKeyError extends Error {
  readonly table: string;
  readonly key: string;

  constructor(table: string, key: string) {
    super('unknown key');
    this.name = 'ReplayUnknownKeyError';
    this.table = table;
    this.key = key;
  }
}

export class ReplayUnsupportedError extends Error {
  readonly op: string;

  constructor(op: string) {
    super('unsupported operation');
    this.name = 'ReplayUnsupportedError';
    this.op = op;
  }
}
