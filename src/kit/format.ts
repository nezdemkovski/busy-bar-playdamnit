export function groupThousands(value: number, separator = ","): string {
  const sign = value < 0 ? "-" : "";
  const [whole, fraction] = Math.abs(value).toString().split(".");
  const grouped = whole!.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return sign + grouped + (fraction ? `.${fraction}` : "");
}

const UNITS = [
  { at: 1e12, suffix: "T" },
  { at: 1e9, suffix: "B" },
  { at: 1e6, suffix: "M" },
  { at: 1e3, suffix: "k" },
];

export function compact(value: number, digits = 1): string {
  const abs = Math.abs(value);
  for (let i = 0; i < UNITS.length; i++) {
    const { at, suffix } = UNITS[i]!;
    if (abs < at) continue;
    const n = Number((abs / at).toFixed(digits));
    if (n >= 1000 && i > 0) {
      const up = UNITS[i - 1]!;
      return `${value < 0 ? "-" : ""}${Number((abs / up.at).toFixed(digits))}${up.suffix}`;
    }
    return `${value < 0 ? "-" : ""}${n}${suffix}`;
  }
  return String(Math.round(value));
}

export const signed = (value: number, digits = 0): string =>
  `${value > 0 ? "+" : value < 0 ? "-" : ""}${Math.abs(value).toFixed(digits)}`;

export const percent = (ratio: number, digits = 0): string => `${(ratio * 100).toFixed(digits)}%`;

const pad = (n: number) => (n < 10 ? `0${n}` : String(n));

export const Hours = { auto: "auto", always: "always" } as const;
export type Hours = (typeof Hours)[keyof typeof Hours];

export function clockTime(seconds: number, hours: Hours = Hours.auto): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return h > 0 || hours === Hours.always
    ? `${pad(h)}:${pad(m)}:${pad(s % 60)}`
    : `${pad(m)}:${pad(s % 60)}`;
}

const SPANS = [
  { size: 86400, unit: "d" },
  { size: 3600, unit: "h" },
  { size: 60, unit: "m" },
  { size: 1, unit: "s" },
];

export function duration(seconds: number, parts = 2, separator = " "): string {
  let s = Math.max(0, Math.floor(seconds));
  const out: string[] = [];
  for (const { size, unit } of SPANS) {
    if (out.length === parts) break;
    const n = Math.floor(s / size);
    s -= n * size;
    if (n > 0 || (out.length > 0 && unit !== "s")) out.push(`${n}${unit}`);
  }
  while (out.length > 1 && out[out.length - 1]!.startsWith("0")) out.pop();
  return out.length ? out.join(separator) : "0s";
}

export function overtime(seconds: number, hours: Hours = Hours.auto): string {
  return seconds < 0 ? `+${clockTime(-seconds, hours)}` : clockTime(seconds, hours);
}

export function timeAgo(thenMs: number, nowMs: number, { now = "now", suffix = "" } = {}): string {
  const s = Math.floor((nowMs - thenMs) / 1000);
  if (s < 60) return now;
  for (const { size, unit } of SPANS)
    if (s >= size) return `${Math.floor(s / size)}${unit}${suffix}`;
  return now;
}
