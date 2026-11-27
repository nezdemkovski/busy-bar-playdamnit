import { Key, Press, type App } from "./app";

export type NavProps<T extends string> = {
  tabs: readonly T[];
  count: (tab: T) => number;
  canOpen?: (tab: T, index: number) => boolean;
  openCount?: (tab: T, index: number) => number;
  wrapTabs?: boolean;
  onChange?: () => void;
};

export type Nav<T extends string> = ReturnType<typeof createNav<T>>;

const clamp = (i: number, n: number) => Math.max(0, Math.min(Math.max(0, n - 1), i));

export function createNav<T extends string>({
  tabs,
  count,
  canOpen = () => false,
  openCount = () => 1,
  wrapTabs = true,
  onChange,
}: NavProps<T>) {
  let tab = tabs[0]!;
  let index = 0;
  let opened: { at: number; index: number } | null = null;
  const changed = () => onChange?.();

  const nav = {
    get tab() {
      return tab;
    },
    get index() {
      return opened ? clamp(opened.index, openCount(tab, opened.at)) : clamp(index, count(tab));
    },
    get listIndex() {
      return clamp(index, count(tab));
    },
    get opened() {
      return opened ? opened.at : null;
    },
    get count() {
      return opened ? openCount(tab, opened.at) : count(tab);
    },
    setTab(next: T) {
      if (next === tab && !opened) return;
      tab = next;
      index = 0;
      opened = null;
      changed();
    },
    nextTab() {
      const i = tabs.indexOf(tab);
      const n = wrapTabs ? (i + 1) % tabs.length : Math.min(tabs.length - 1, i + 1);
      nav.setTab(tabs[n]!);
    },
    step(delta: number) {
      const size = nav.count;
      const current = clamp(opened?.index ?? index, size);
      const next = clamp(current + delta, size);
      if (opened) opened.index = next;
      else index = next;
      if (next !== current) changed();
    },
    select(at: number) {
      const size = count(tab);
      const next = clamp(at, size);
      const notify = opened !== null || next !== clamp(index, size);
      opened = null;
      index = next;
      if (notify) changed();
    },
    open() {
      const at = clamp(index, count(tab));
      if (opened || !canOpen(tab, at)) return false;
      opened = { at, index: 0 };
      changed();
      return true;
    },
    close() {
      if (!opened) return false;
      opened = null;
      changed();
      return true;
    },
    bind(app: App) {
      const off = [
        app.on(Key.start, Press.short, () => nav.nextTab()),
        app.onWheel((d) => nav.step(d)),
        app.on(Key.ok, Press.short, () => {
          if (!nav.open()) nav.step(1);
        }),
        app.on(Key.back, Press.short, () => nav.close()),
      ];
      return () => off.forEach((f) => f());
    },
  };
  return nav;
}
