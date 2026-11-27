import { anim, bitmap, id, rect } from "./lib/elements";
import { cornerMask } from "./lib/mask";
import { xpmSize } from "./lib/xpm";
import type { Element } from "./lib/screen";
import { color as colors, grid, layer, type Status } from "./lib/theme";
import { skeleton } from "./skeleton";
import { statusDot, statusDotAt, type Corner, type StatusDotSize } from "./status-dot";

export type Picture =
  | { kind: "bitmap"; data: string }
  | { kind: "anim"; name: string }
  | { kind: "loading" }
  | { kind: "empty" };

export const Picture = {
  bitmap: (data: string): Picture => ({ kind: "bitmap", data }),
  anim: (name: string): Picture => ({ kind: "anim", name }),
  loading: { kind: "loading" } as Picture,
  empty: { kind: "empty" } as Picture,
};

export const pictureOf = (data: string | null | undefined, fallback: Picture): Picture =>
  data ? Picture.bitmap(data) : fallback;

export type PictureProps = {
  picture: Picture;
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  radius?: number;
  maskColor?: string;
  status?: Status | null;
  statusSize?: StatusDotSize;
  statusCorner?: Corner;
  statusColor?: string;
  outlineColor?: string;
  z?: number;
  key?: string;
};

export function picture({
  picture: p,
  x = grid.picture.x,
  y = grid.picture.y,
  size = grid.picture.size,
  color = colors.empty,
  radius = 0,
  maskColor = colors.background,
  status,
  statusSize,
  statusCorner,
  statusColor,
  outlineColor = colors.background,
  z = layer.picture,
  key,
}: PictureProps): Element[] {
  const real = p.kind === "bitmap" ? xpmSize(p.data) : null;
  const width = real?.width ?? size,
    height = real?.height ?? size;
  const els: Element[] = [];
  if (p.kind === "loading")
    els.push(...skeleton({ width: size, height: size, x, y, radius, maskColor, z, key }));
  else if (p.kind === "empty")
    els.push(rect(id(key, "picture.empty"), x, y, size, size, color, z, radius ? { radius } : {}));
  else {
    els.push(
      p.kind === "bitmap"
        ? bitmap(id(key, "picture"), p.data, x, y, z)
        : anim(id(key, "picture.anim"), p.name, x, y, z),
    );
    const mask = radius
      ? cornerMask({
          x,
          y,
          width,
          height,
          radius,
          color: maskColor,
          z: z + 1,
          key: id(key, "picture"),
        })
      : null;
    if (mask) els.push(mask);
  }
  if (status) {
    const at = statusDotAt({
      box: { x, y, width, height },
      corner: statusCorner,
      size: statusSize,
    });
    els.push(
      ...statusDot({
        status,
        ...at,
        color: statusColor,
        outlineColor,
        z: z + 2,
        key: id(key, "picture"),
      }),
    );
  }
  return els;
}
