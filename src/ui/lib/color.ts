const parse = (c: string): [number, number, number, number] => {
  const n = parseInt(c.slice(1, 7), 16);
  return [
    (n >> 16) & 255,
    (n >> 8) & 255,
    n & 255,
    c.length >= 9 ? parseInt(c.slice(7, 9), 16) : 255,
  ];
};
const hex = (v: number) =>
  Math.max(0, Math.min(255, Math.round(v)))
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();

export const withAlpha = (color: string, a: number) => `${color.slice(0, 7)}${hex(a * 255)}`;

export const mix = (a: string, b: string, t: number) => {
  const x = parse(a),
    y = parse(b);
  return `#${[0, 1, 2, 3].map((i) => hex(x[i]! + (y[i]! - x[i]!) * t)).join("")}`;
};

export const shade = (color: string, t: number) => mix(withAlpha(color, 1), "#000000FF", t);

export const tint = (color: string, t: number) => mix(withAlpha(color, 1), "#FFFFFFFF", t);
