import type {
  AnimationElement,
  DeviceFont,
  RectangleElement,
  TextElement,
  XpmBitmapElement,
} from "@busy-app/busy-lib";

export const Font = {
  tiny: "tiny",
  small: "small",
  normal: "normal",
  bold: "bold",
  condensed: "condensed",
  large: "large",
  extraLarge: "extra_large",
  superscript: "superscript",
  global: "global",
} as const satisfies Record<string, DeviceFont>;
export type Font = (typeof Font)[keyof typeof Font];

export const Align = { start: "start", center: "center", end: "end" } as const;
export type Align = (typeof Align)[keyof typeof Align];

export const Side = { front: "front", back: "back" } as const;
export type Side = (typeof Side)[keyof typeof Side];

export type Offset = { x?: number; y?: number };

export const offsetOf = (o: Offset | undefined) => ({ dx: o?.x ?? 0, dy: o?.y ?? 0 });

export const Orientation = { horizontal: "horizontal", vertical: "vertical" } as const;
export type Orientation = (typeof Orientation)[keyof typeof Orientation];

export const aligned = (start: number, box: number, size: number, align: Align) =>
  align === Align.end
    ? start + box - size
    : align === Align.center
      ? start + Math.floor((box - size) / 2)
      : start;

export const id = (key: string | undefined, name: string) => (key ? `${key}.${name}` : name);

export const rect = (
  elementId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  z: number,
  extra: Partial<RectangleElement> = {},
): RectangleElement => ({
  id: elementId,
  type: "rectangle",
  x,
  y,
  width: Math.max(1, w),
  height: h,
  fill: "solid",
  fill_colors: [color],
  border_width: 0,
  z_index: z,
  ...extra,
});

export const anim = (
  elementId: string,
  name: string,
  x: number,
  y: number,
  z: number,
): AnimationElement => ({
  id: elementId,
  type: "animation",
  path: `animations/${name}.anim`,
  section: "loop",
  loop: true,
  x,
  y,
  z_index: z,
});

export const bitmap = (
  elementId: string,
  data: string,
  x: number,
  y: number,
  z: number,
): XpmBitmapElement => ({
  id: elementId,
  type: "xpmbitmap",
  data,
  x,
  y,
  z_index: z,
});

export const text = (
  elementId: string,
  value: string,
  font: Font,
  color: string,
  x: number,
  y: number,
  z: number,
  width?: number,
): TextElement => ({
  id: elementId,
  type: "text",
  text: value || " ",
  font,
  color,
  x,
  y,
  align: "top_left",
  ...(width === undefined ? {} : { width }),
  z_index: z,
});
