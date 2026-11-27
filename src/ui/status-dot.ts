import { anim, id, rect } from "./lib/elements";
import type { Element } from "./lib/screen";
import { color as colors, grid, layer, status as statuses, type Status } from "./lib/theme";

export const StatusDotSize = { small: "small", regular: "regular" } as const;
export type StatusDotSize = (typeof StatusDotSize)[keyof typeof StatusDotSize];

export const Corner = {
  topLeft: "topLeft",
  topRight: "topRight",
  bottomLeft: "bottomLeft",
  bottomRight: "bottomRight",
} as const;
export type Corner = (typeof Corner)[keyof typeof Corner];

const SIDE: Record<StatusDotSize, number> = { small: 3, regular: 6 };

export const statusDotSide = (size: StatusDotSize) => SIDE[size];

export const statusDotSizeFor = (box: number): StatusDotSize =>
  box >= 12 ? StatusDotSize.regular : StatusDotSize.small;

export type StatusDotAtProps = {
  box: { x: number; y: number; width: number; height: number };
  corner?: Corner;
  size?: StatusDotSize;
};

export function statusDotAt({
  box,
  corner = Corner.bottomRight,
  size = statusDotSizeFor(Math.min(box.width, box.height)),
}: StatusDotAtProps) {
  const side = SIDE[size];
  const right = corner === Corner.topRight || corner === Corner.bottomRight;
  const bottom = corner === Corner.bottomLeft || corner === Corner.bottomRight;
  return {
    x: right ? box.x + box.width - side : box.x,
    y: bottom ? box.y + box.height - side : box.y,
    size,
  };
}

export type StatusDotProps = {
  status: Status;
  x?: number;
  y?: number;
  size?: StatusDotSize;
  color?: string;
  outlineColor?: string;
  z?: number;
  key?: string;
};

export function statusDot({
  status,
  size = StatusDotSize.regular,
  x = grid.picture.x + grid.picture.size - SIDE[size],
  y = grid.picture.y + grid.picture.size - SIDE[size],
  color = statuses[status],
  outlineColor = colors.background,
  z = layer.badge,
  key,
}: StatusDotProps): Element[] {
  if (size === StatusDotSize.regular) return [anim(id(key, "status"), `dot_${status}`, x, y, z)];
  return [
    rect(id(key, "status.outline"), x, y, 3, 3, outlineColor, z),
    rect(id(key, "status.dot"), x + 1, y + 1, 2, 2, color, z + 1),
  ];
}
