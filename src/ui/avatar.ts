import { Align, bitmap, id, offsetOf, rect, text, type Offset } from "./lib/elements";
import { inkBox, type MeasuredFont } from "./lib/font-width";
import { cornerMask } from "./lib/mask";
import type { Element } from "./lib/screen";
import {
  color as colors,
  grid,
  layer,
  skeleton as skeletonTheme,
  type Status,
  typography,
} from "./lib/theme";
import { xpmSize } from "./lib/xpm";
import { skeleton } from "./skeleton";
import { statusDot, statusDotAt, type Corner, type StatusDotSize } from "./status-dot";

export type AvatarProps = {
  image: string | null;
  status?: Status | null;
  x: number;
  y: number;
  size?: number;
  radius?: number;
  color?: string;
  statusSize?: StatusDotSize;
  statusCorner?: Corner;
  statusColor?: string;
  outlineColor?: string;
  maskColor?: string;
  z?: number;
  key?: string;
};

const sizeOf = (image: string | null, size: number) => {
  const s = image ? xpmSize(image) : null;
  return s ?? { width: size, height: size };
};

export function avatar({
  image,
  status,
  x,
  y,
  size = grid.avatar.size,
  radius = 0,
  color = colors.empty,
  statusSize,
  statusCorner,
  statusColor,
  outlineColor = colors.background,
  maskColor = colors.background,
  z = layer.content,
  key,
}: AvatarProps): Element[] {
  const { width, height } = sizeOf(image, size);
  const els: Element[] = [];
  if (image) {
    els.push(bitmap(id(key, "avatar"), image, x, y, z));
    const mask = radius
      ? cornerMask({
          x,
          y,
          width,
          height,
          radius,
          color: maskColor,
          z: z + 1,
          key: id(key, "avatar"),
        })
      : null;
    if (mask) els.push(mask);
  } else {
    els.push(
      rect(id(key, "avatar.empty"), x, y, width, height, color, z, radius ? { radius } : {}),
    );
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
        key: id(key, "avatar"),
      }),
    );
  }
  return els;
}

type AvatarData = Omit<AvatarProps, "x" | "y" | "key" | "size" | "z" | "radius">;

type RowLayout = {
  x?: number;
  y?: number;
  size?: number;
  gap?: number;
  max?: number;
  align?: typeof Align.start | typeof Align.end;
  radius?: number;
  z?: number;
  key?: string;
};

const cellOf = (avatars: AvatarData[], size: number) =>
  Math.max(0, ...avatars.map((a) => sizeOf(a.image, size).width));

const rowXs = (count: number, x: number, cell: number, step: number, align: Align) =>
  Array.from({ length: count }, (_, k) =>
    align === Align.end ? x - cell - k * step : x + k * step,
  );

export type AvatarRowProps = RowLayout & { avatars: AvatarData[] };

export function avatarRow({
  avatars,
  x = grid.text.x,
  y = grid.avatar.y,
  size = grid.avatar.size,
  gap = grid.avatar.gap,
  max = grid.avatar.max,
  align = Align.start,
  radius = 0,
  z,
  key,
}: AvatarRowProps): Element[] {
  const shown = avatars.slice(0, max);
  const cell = cellOf(shown, size);
  const xs = rowXs(shown.length, x, cell, cell + gap, align);
  return shown.flatMap((a, k) =>
    avatar({ ...a, x: xs[k]!, y, size, radius, z, key: id(key, `${k}`) }),
  );
}

export type AvatarRowSkeletonProps = RowLayout & { count: number };

export function avatarRowSkeleton({
  count,
  x = grid.text.x,
  y = grid.avatar.y,
  size = skeletonTheme.sizes.avatar[0],
  gap = grid.avatar.gap,
  max = grid.avatar.max,
  align = Align.start,
  radius = 0,
  z,
  key,
}: AvatarRowSkeletonProps): Element[] {
  const xs = rowXs(Math.min(count, max), x, size, size + gap, align);
  return xs.flatMap((ax, k) =>
    skeleton({ width: size, height: size, x: ax, y, radius, z, key: id(key, `${k}`) }),
  );
}

export type AvatarStackProps = Omit<RowLayout, "gap"> & {
  avatars: AvatarData[];
  overlap?: number;
  ringWidth?: number;
  ringColor?: string;
  front?: typeof Align.start | typeof Align.end;
  more?: boolean;
  moreFont?: MeasuredFont;
  moreColor?: string;
  moreGap?: number;
  moreOffset?: Offset;
};

export function avatarStack({
  avatars,
  x = grid.text.x,
  y = grid.avatar.y,
  size = grid.avatar.size,
  max = 4,
  align = Align.start,
  radius = 0,
  overlap,
  ringWidth = 1,
  ringColor = colors.background,
  front = Align.start,
  more = true,
  moreFont = typography.body,
  moreColor = colors.muted,
  moreGap = 2,
  moreOffset,
  z = layer.content,
  key,
}: AvatarStackProps): Element[] {
  const shown = avatars.slice(0, max);
  const n = shown.length;
  const cell = cellOf(shown, size);
  const step = cell - (overlap ?? Math.round(cell / 3));
  const xs = rowXs(n, x, cell, step, align);
  const els = shown.flatMap((a, k) => {
    const zk = z + (front === Align.start ? n - 1 - k : k) * 5;
    const ring = rect(
      id(key, `stack${k}.ring`),
      xs[k]! - ringWidth,
      y - ringWidth,
      cell + 2 * ringWidth,
      cell + 2 * ringWidth,
      ringColor,
      zk,
      radius ? { radius: radius + ringWidth } : {},
    );
    return [
      ring,
      ...avatar({
        ...a,
        x: xs[k]!,
        y,
        size: cell,
        radius,
        maskColor: ringColor,
        z: zk + 1,
        key: id(key, `stack${k}`),
      }),
    ];
  });
  const rest = avatars.length - n;
  if (more && rest > 0 && n > 0) {
    const label = `+${rest}`;
    const ink = inkBox(label, moreFont);
    const { dx, dy } = offsetOf(moreOffset);
    const edge =
      align === Align.end
        ? Math.min(...xs) - ringWidth - moreGap - ink.width
        : Math.max(...xs) + cell + ringWidth + moreGap;
    const ty = y + Math.floor((cell - ink.capHeight) / 2) - ink.capTop;
    els.push(
      text(id(key, "stack.more"), label, moreFont, moreColor, edge - ink.left + dx, ty + dy, z),
    );
  }
  return els;
}
