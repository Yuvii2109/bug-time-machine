function readProperty<T extends object, K extends keyof T>(object: T, key: K): T[K] {
  return Reflect.get(object, key);
}

export function silenceLogs(): () => void {
  const saved = {
    log: readProperty(console, 'log'),
    info: readProperty(console, 'info'),
    warn: readProperty(console, 'warn'),
    error: readProperty(console, 'error'),
    debug: readProperty(console, 'debug'),
    trace: readProperty(console, 'trace'),
    stdoutWrite: readProperty(process.stdout, 'write'),
    stderrWrite: readProperty(process.stderr, 'write'),
  };
  const noop = (): void => undefined;
  const noopWrite = (
    _buffer: string | Uint8Array,
    _encodingOrCallback?: BufferEncoding | ((error?: Error | null) => void),
    _callback?: (error?: Error | null) => void,
  ): boolean => true;

  console.log = noop;
  console.info = noop;
  console.warn = noop;
  console.error = noop;
  console.debug = noop;
  console.trace = noop;
  process.stdout.write = noopWrite;
  process.stderr.write = noopWrite;

  return () => {
    console.log = saved.log;
    console.info = saved.info;
    console.warn = saved.warn;
    console.error = saved.error;
    console.debug = saved.debug;
    console.trace = saved.trace;
    process.stdout.write = saved.stdoutWrite;
    process.stderr.write = saved.stderrWrite;
  };
}
