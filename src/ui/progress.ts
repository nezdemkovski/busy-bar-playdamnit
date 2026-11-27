import type { RectangleElement } from "@busy-app/busy-lib";
import { id, Orientation, rect } from "./lib/elements";
import type { Element } from "./lib/screen";
import { color as colors, grid, layer } from "./lib/theme";

export type ProgressProps = {
  value: number;
  x: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
  trackColor?: string;
  orientation?: Orientation;
  reverse?: boolean;
  to?: string;
  frame?: string;
  radius?: number;
  z?: number;
  key?: string;
};

export function progress({
  value,
  x,
  y = grid.line[1]!.caps + Math.floor((grid.caps - 2) / 2),
  width = grid.text.x + grid.text.width - x,
  height = 2,
  color = colors.success,
  trackColor = colors.track,
  orientation = Orientation.horizontal,
  reverse = false,
  to,
  frame,
  radius = 0,
  z = layer.content,
  key,
}: ProgressProps): Element[] {
  width = Math.floor(width);
  height = Math.floor(height);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) return [];
  const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  const extra: Partial<RectangleElement> = radius ? { radius } : {};
  const vertical = orientation === Orientation.vertical;
  const fill: Partial<RectangleElement> = to
    ? {
        fill: vertical ? "gradient_v" : "gradient_h",
        fill_colors: vertical ? [to, color] : [color, to],
      }
    : {};
  // A border needs a pixel on each side and at least one inside.
  if (frame && width > 2 && height > 2) {
    const inner = progress({
      value,
      x: x + 1,
      y: y + 1,
      width: width - 2,
      height: height - 2,
      color,
      trackColor: "#00000000",
      orientation,
      reverse,
      to,
      z: z + 1,
      key,
    });
    return [
      rect(id(key, "progress.frame"), x, y, width, height, "#00000000", z, {
        fill: "none",
        border_width: 1,
        border_color: frame,
        ...extra,
      }),
      ...inner,
    ];
  }
  const track = rect(id(key, "progress.track"), x, y, width, height, trackColor, z, extra);
  if (vertical) {
    const done = Math.round(height * v);
    const fy = reverse ? y : y + height - done;
    return [
      track,
      rect(id(key, "progress.bar"), x, fy, width, Math.max(1, done), color, z + 1, {
        ...extra,
        ...fill,
      }),
    ].slice(0, done ? 2 : 1);
  }
  const done = Math.round(width * v);
  const fx = reverse ? x + width - done : x;
  return [
    track,
    rect(id(key, "progress.bar"), fx, y, Math.max(1, done), height, color, z + 1, {
      ...extra,
      ...fill,
    }),
  ].slice(0, done ? 2 : 1);
}

export const thresholdColor = (
  value: number,
  steps: [limit: number, color: string][],
  over: string,
) => {
  for (const [limit, c] of steps) if (value < limit) return c;
  return over;
};
