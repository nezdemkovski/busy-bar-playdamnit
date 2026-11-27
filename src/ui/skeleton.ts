import { anim, id, rect } from "./lib/elements";
import { mix } from "./lib/color";
import { cornerMask } from "./lib/mask";
import type { Element } from "./lib/screen";
import { color as colors, layer, skeleton as theme } from "./lib/theme";

export const SkeletonShape = {
  picture: "picture",
  lineLong: "line_long",
  lineShort: "line_short",
  avatar: "avatar",
} as const satisfies Record<string, keyof typeof theme.sizes>;
export type SkeletonShape = (typeof SkeletonShape)[keyof typeof SkeletonShape];

export type SkeletonProps = {
  shape?: SkeletonShape;
  width?: number;
  height?: number;
  x: number;
  y: number;
  radius?: number;
  color?: string;
  maskColor?: string;
  z?: number;
  key?: string;
};

const shapeFor = (width: number, height: number) =>
  (Object.keys(theme.sizes) as SkeletonShape[]).find(
    (s) => theme.sizes[s][0] === width && theme.sizes[s][1] === height,
  );

export function skeleton({
  shape,
  width = shape ? theme.sizes[shape][0] : theme.sizes.picture[0],
  height = shape ? theme.sizes[shape][1] : theme.sizes.picture[1],
  x,
  y,
  radius = 0,
  color = `${mix(`${theme.from}FF`, `${theme.to}FF`, 0.5).slice(0, 7)}FF`,
  maskColor = colors.background,
  z = layer.content,
  key,
}: SkeletonProps): Element[] {
  const animated = shapeFor(width, height);
  const els: Element[] = [];
  if (animated) {
    els.push(anim(id(key, `skeleton.${animated}`), `skeleton_${animated}`, x, y, z));
    const mask = radius
      ? cornerMask({
          x,
          y,
          width,
          height,
          radius,
          color: maskColor,
          z: z + 1,
          key: id(key, `skeleton.${animated}`),
        })
      : null;
    if (mask) els.push(mask);
  } else {
    els.push(
      rect(id(key, "skeleton.box"), x, y, width, height, color, z, radius ? { radius } : {}),
    );
  }
  return els;
}
