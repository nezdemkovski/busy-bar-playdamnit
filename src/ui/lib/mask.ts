import { bitmap, id } from "./elements";
import type { Element } from "./screen";
import { pixels } from "./xpm";

const CUTS: Record<number, number[]> = {
  1: [1],
  2: [1],
  3: [2, 1],
  4: [2, 1],
  5: [3, 2, 1],
  6: [4, 2, 1, 1],
  7: [5, 3, 2, 1, 1],
};

export type CornerMaskProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color: string;
  z: number;
  key?: string;
};

export function cornerMask({
  x,
  y,
  width,
  height,
  radius,
  color,
  z,
  key,
}: CornerMaskProps): Element | null {
  const cuts = CUTS[Math.min(7, Math.max(0, Math.floor(radius)))];
  if (!cuts?.length) return null;
  const img = pixels(width, height);
  cuts.forEach((n, row) => {
    img.rect(0, row, n, 1, color);
    img.rect(width - n, row, n, 1, color);
    img.rect(0, height - 1 - row, n, 1, color);
    img.rect(width - n, height - 1 - row, n, 1, color);
  });
  return bitmap(id(key, "mask.corners"), img.xpm(), x, y, z);
}
