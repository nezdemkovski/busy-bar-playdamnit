import { id, Orientation, rect } from "./lib/elements";
import type { Element } from "./lib/screen";
import { color as colors, grid, layer } from "./lib/theme";

export const step = (index: number, delta: number, count: number): number =>
  Math.max(0, Math.min(count - 1, index + delta));

export const within = (index: number, count: number): number => step(index, 0, count);

export type ScrollArrowsProps = {
  index: number;
  count: number;
  orientation?: Orientation;
  x?: number;
  y?: number;
  start?: number;
  end?: number;
  color?: string;
  z?: number;
  key?: string;
};

export function scrollArrows({
  index,
  count,
  orientation = Orientation.vertical,
  x = grid.arrows.x,
  y = Math.floor(grid.height / 2),
  start = 1,
  end,
  color = colors.muted,
  z = layer.chrome,
  key,
}: ScrollArrowsProps): Element[] {
  const px = (name: string, ax: number, ay: number) => rect(id(key, name), ax, ay, 1, 1, color, z);
  const els: Element[] = [];
  if (orientation === Orientation.horizontal) {
    const last = end ?? grid.width - 2;
    if (index > 0)
      els.push(px("up0", start, y), px("up1", start + 1, y - 1), px("up2", start + 1, y + 1));
    if (index < count - 1)
      els.push(px("down0", last - 1, y - 1), px("down1", last - 1, y + 1), px("down2", last, y));
    return els;
  }
  const last = end ?? grid.height - 2;
  if (index > 0)
    els.push(px("up0", x, start), px("up1", x - 1, start + 1), px("up2", x + 1, start + 1));
  if (index < count - 1)
    els.push(px("down0", x - 1, last - 1), px("down1", x + 1, last - 1), px("down2", x, last));
  return els;
}
