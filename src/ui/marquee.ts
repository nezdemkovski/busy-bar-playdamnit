import { Align, aligned, id, rect, text } from "./lib/elements";
import { plain, textWidth, type MeasuredFont } from "./lib/font-width";
import type { Element } from "./lib/screen";
import { color as colors, grid, layer, motion, typography } from "./lib/theme";

export const MarqueeMode = { bounce: "bounce", firmware: "firmware" } as const;
export type MarqueeMode = (typeof MarqueeMode)[keyof typeof MarqueeMode];

function offset(full: number, box: number, t: number, rest: number, step: number): number {
  const dist = full - box;
  if (dist <= 0) return 0;
  const move = dist * step,
    p = t % (2 * (rest + move));
  if (p < rest) return 0;
  if (p < rest + move) return Math.floor((p - rest) / step);
  if (p < 2 * rest + move) return dist;
  return dist - Math.floor((p - 2 * rest - move) / step);
}

export const overflows = (value: string, width: number, font: MeasuredFont = typography.body) =>
  textWidth(plain(value), font) > width;

export type MarqueeProps = {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  t?: number;
  mode?: MarqueeMode;
  rate?: number;
  startDelayMs?: number;
  repeatDelayMs?: number;
  color?: string;
  font?: MeasuredFont;
  align?: Align;
  restMs?: number;
  stepMs?: number;
  z?: number;
};

export function marquee({
  id: elementId,
  text: value,
  x,
  y,
  width,
  t = 0,
  mode = MarqueeMode.bounce,
  rate = 240,
  startDelayMs = motion.slideRestMs,
  repeatDelayMs = 2200,
  color = colors.foreground,
  font = typography.body,
  align = Align.start,
  restMs = motion.slideRestMs,
  stepMs = motion.slideStepMs,
  z = layer.content,
}: MarqueeProps): Element {
  const s = plain(value) || " ";
  const full = textWidth(s, font);
  if (full <= width)
    return text(elementId, s, font, color, aligned(x, width, full, align), y, z, full);
  if (mode === MarqueeMode.firmware)
    return {
      ...text(elementId, s, font, color, x, y, z, width),
      scroll_rate: rate,
      scroll_start_delay: startDelayMs,
      scroll_repeat_delay: repeatDelayMs,
    };
  const off = offset(full, width, t, restMs, stepMs);
  return text(elementId, s, font, color, x - off, y, z, width + off);
}

export type MarqueeMaskProps = {
  x: number;
  side?: typeof Align.start | typeof Align.end;
  color?: string;
  z?: number;
  key?: string;
};

export const marqueeMask = ({
  x,
  side = Align.start,
  color = colors.background,
  z = layer.mask,
  key,
}: MarqueeMaskProps): Element =>
  side === Align.end
    ? rect(id(key, "mask"), x, 0, grid.width - x, grid.height, color, z)
    : rect(id(key, "mask"), 0, 0, x, grid.height, color, z);
