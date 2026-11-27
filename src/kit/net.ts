export type NetProps = {
  idle: () => Promise<void>;
  timeoutMs?: number;
};

export const errorText = (e: unknown) =>
  e instanceof Error
    ? e.message
    : typeof e === "string"
      ? e
      : String((e as { message?: unknown })?.message ?? e);

const nothing = () => {};

const notifyIdle = (fn: () => void) => {
  try {
    fn();
  } catch (error) {
    console.error(`Network idle callback failed: ${errorText(error)}`);
  }
};

export function createNet({ idle, timeoutMs = 15000 }: NetProps) {
  let chain: Promise<unknown> = Promise.resolve();
  let busy = 0;
  const waiting: (() => void)[] = [];

  const settle = () => {
    busy -= 1;
    if (busy === 0) for (const fn of waiting.splice(0)) notifyIdle(fn);
  };

  const withTimeout = <T>(task: Promise<T>) =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), timeoutMs);
      task.then(
        (v) => {
          clearTimeout(t);
          resolve(v);
        },
        (e: unknown) => {
          clearTimeout(t);
          reject(e);
        },
      );
    });

  const net = {
    get busy() {
      return busy > 0;
    },
    run<T>(task: () => Promise<T>): Promise<T> {
      busy += 1;
      let release = nothing;
      const before = chain;
      chain = new Promise<void>((resolve) => (release = resolve));
      const done = () => {
        release();
        settle();
      };
      let started = false;
      const result = before
        .then(() => idle())
        .then(() => {
          started = true;
          let running: Promise<T>;
          try {
            running = task();
          } catch (e) {
            running = Promise.reject(e);
          }
          running.then(done, done);
          return withTimeout(running);
        });
      result.catch(() => {
        if (!started) done();
      });
      return result;
    },
    runIf<T>(isCurrent: () => boolean, task: () => Promise<T>): Promise<T | undefined> {
      return net.run(async () => (isCurrent() ? task() : undefined));
    },
    async json<T>(url: string, init?: RequestInit): Promise<T> {
      return net.run(async () => {
        const res = await fetch(url, init);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as T;
      });
    },
    whenIdle(fn: () => void) {
      if (busy === 0) notifyIdle(fn);
      else waiting.push(fn);
    },
  };
  return net;
}
