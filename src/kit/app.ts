import type { RequestClient } from "@busy-app/busy-lib";
import { createScreen } from "../ui/lib/screen";

export const Key = { ok: "ok", start: "start", back: "back", encoder: "encoder" } as const;
export type Key = (typeof Key)[keyof typeof Key];

export const Press = {
  short: "short",
  long: "long",
  press: "press",
  release: "release",
  repeat: "repeat",
} as const;
export type Press = (typeof Press)[keyof typeof Press];

export type InputEvent = { key: string; action?: string; delta?: number };
type Listen = (type: "input", handler: (event: InputEvent) => void) => () => void;

export type AppProps = {
  id: string;
  client: RequestClient;
  priority?: number;
  backExits?: boolean;
  onExit?: () => void;
  listen?: Listen;
};

export type App = ReturnType<typeof createApp>;

export function createApp({
  id,
  client,
  priority = 50,
  backExits = true,
  onExit,
  listen = (globalThis as unknown as { listen: Listen }).listen,
}: AppProps) {
  const screen = createScreen(id, client, priority);
  const handlers: { key: Key; action: Press | null; fn: (e: InputEvent) => boolean | void }[] = [];
  const timeouts = new Set<ReturnType<typeof setTimeout>>();
  const intervals = new Set<ReturnType<typeof setInterval>>();
  let exited = false;

  const unbind = listen("input", (event) => {
    if (exited) return;
    let handled = false;
    for (const h of handlers.slice())
      if (
        h.key === event.key &&
        (h.action === null || h.action === event.action) &&
        h.fn(event) === true
      )
        handled = true;
    if (backExits && !handled && event.key === Key.back && event.action === Press.short) app.exit();
  });

  const app = {
    screen,
    get exited() {
      return exited;
    },
    on(key: Key, action: Press | null, fn: (e: InputEvent) => boolean | void) {
      const h = { key, action, fn };
      handlers.push(h);
      return () => {
        const i = handlers.indexOf(h);
        if (i >= 0) handlers.splice(i, 1);
      };
    },
    onWheel(fn: (delta: number) => void) {
      return app.on(Key.encoder, null, (e) =>
        fn(e.delta ?? (e.action === "counterclockwise" ? -1 : 1)),
      );
    },
    after(ms: number, fn: () => void) {
      if (exited) return () => {};
      const t = setTimeout(() => {
        timeouts.delete(t);
        if (!exited) fn();
      }, ms);
      timeouts.add(t);
      return () => {
        if (timeouts.delete(t)) clearTimeout(t);
      };
    },
    every(ms: number, fn: () => void) {
      if (exited) return () => {};
      const t = setInterval(() => {
        if (!exited) fn();
      }, ms);
      intervals.add(t);
      return () => {
        if (intervals.delete(t)) clearInterval(t);
      };
    },
    exit() {
      if (exited) return;
      exited = true;
      for (const t of timeouts) clearTimeout(t);
      for (const t of intervals) clearInterval(t);
      timeouts.clear();
      intervals.clear();
      handlers.length = 0;
      onExit?.();
      setTimeout(unbind, 0);
    },
  };
  return app;
}
