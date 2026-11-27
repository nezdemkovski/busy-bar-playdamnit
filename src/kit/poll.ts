import type { App } from "./app";

export type PollTask = {
  every: number;
  run: () => Promise<unknown>;
  fresh?: number;
};

export type PollProps<K extends string> = {
  app: Pick<App, "after">;
  tasks: Record<K, PollTask>;
  backoff?: number[];
  now?: () => number;
  coalesce?: boolean;
  onError?: (key: K, error: unknown) => void;
};

export function createPoller<K extends string>({
  app,
  tasks,
  backoff = [3000, 6000, 12000, 24000, 48000],
  now = () => Date.now(),
  coalesce = false,
  onError,
}: PollProps<K>) {
  let active: K | null = null;
  let generation = 0;
  let cancel: (() => void) | null = null;
  const lastOk = new Map<K, number>();
  const failures = new Map<K, number>();
  const pending = new Map<K, Promise<unknown>>();

  const run = (key: K) => {
    if (!coalesce) return tasks[key].run();
    const queued = pending.get(key);
    if (queued) return queued;
    const request = Promise.resolve().then(() => tasks[key].run());
    pending.set(key, request);
    const release = () => pending.delete(key);
    void request.then(release, release);
    return request;
  };

  const schedule = (key: K, gen: number, ms: number) => {
    cancel = app.after(ms, () => void tick(key, gen));
  };

  const tick = async (key: K, gen: number) => {
    if (gen !== generation) return;
    const task = tasks[key];
    let delay = task.every;
    try {
      await run(key);
      if (coalesce && gen !== generation) return;
      lastOk.set(key, now());
      failures.set(key, 0);
    } catch (e) {
      if (coalesce && gen !== generation) return;
      const n = (failures.get(key) ?? 0) + 1;
      failures.set(key, n);
      delay = Math.min(task.every, backoff[Math.min(n, backoff.length) - 1] ?? task.every);
      onError?.(key, e);
    }
    if (gen === generation) schedule(key, gen, delay);
  };

  const poller = {
    get active() {
      return active;
    },
    switchTo(key: K) {
      generation += 1;
      cancel?.();
      cancel = null;
      active = key;
      const task = tasks[key];
      const age = now() - (lastOk.get(key) ?? -Infinity);
      if (task.fresh !== undefined && age < task.fresh) schedule(key, generation, task.every - age);
      else void tick(key, generation);
    },
    refresh() {
      if (active !== null) {
        lastOk.delete(active);
        poller.switchTo(active);
      }
    },
    stop() {
      generation += 1;
      cancel?.();
      cancel = null;
      active = null;
    },
  };
  return poller;
}
