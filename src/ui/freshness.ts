import { shade } from "./lib/color";
import { id } from "./lib/elements";
import type { Element } from "./lib/screen";
import { color as colors, layer } from "./lib/theme";
import { pixels } from "./lib/xpm";

export const Freshness = { live: "live", stale: "stale", lost: "lost" } as const;
export type Freshness = (typeof Freshness)[keyof typeof Freshness];

export function freshnessOf(
  lastOk: number | null | undefined,
  now: number,
  { staleAfter = 60_000, lostAfter = 300_000 } = {},
): Freshness {
  if (!lastOk) return Freshness.lost;
  const age = now - lastOk;
  return age >= lostAfter ? Freshness.lost : age >= staleAfter ? Freshness.stale : Freshness.live;
}

export function dim(elements: Element[], amount = 0.6): Element[] {
  if (amount <= 0) return elements;
  return elements.map((e) => {
    if (e.type === "text" || e.type === "countdown")
      return { ...e, color: shade(e.color ?? colors.foreground, amount) };
    if (e.type === "rectangle")
      return {
        ...e,
        ...(e.fill_colors ? { fill_colors: e.fill_colors.map((c) => shade(c, amount)) } : {}),
        ...(e.border_color ? { border_color: shade(e.border_color, amount) } : {}),
      };
    if (e.type === "xpmbitmap")
      return { ...e, opacity: Math.round((e.opacity ?? 100) * (1 - amount)) };
    return e;
  });
}

export const freshDim = { [Freshness.live]: 0, [Freshness.stale]: 0.35, [Freshness.lost]: 0.6 };

export const withFreshness = (elements: Element[], freshness: Freshness) =>
  dim(elements, freshDim[freshness]);

const badges = new Map<string, string>();

function cross(size: number, color: string, background: string | null) {
  const k = `${size}|${color}|${background}`;
  let data = badges.get(k);
  if (!data) {
    if (badges.size >= 4) badges.clear();
    const px = pixels(size, size);
    if (background) px.rect(0, 0, size, size, background);
    for (let i = 0; i < size; i++) {
      px.set(i, i, color);
      px.set(size - 1 - i, i, color);
    }
    data = px.xpm();
    badges.set(k, data);
  }
  return data;
}

export type OfflineBadgeProps = {
  x: number;
  y: number;
  size?: number;
  color?: string;
  background?: string | null;
  z?: number;
  key?: string;
};

export const offlineBadge = ({
  x,
  y,
  size = 5,
  color = colors.error,
  background = null,
  z = layer.badge,
  key,
}: OfflineBadgeProps): Element[] => [
  {
    id: id(key, "offline"),
    type: "xpmbitmap",
    data: cross(size, color, background),
    x,
    y,
    z_index: z,
  },
];
