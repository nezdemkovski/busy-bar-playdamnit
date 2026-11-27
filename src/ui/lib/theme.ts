import { SCREEN } from "@busy-app/busy-lib";
import { Font } from "./elements";

export const color = {
  foreground: "#FFFFFFFF",
  muted: "#9AA4B0FF",
  background: "#000000FF",
  empty: "#2A3340FF",
  track: "#2A2F36FF",
  success: "#90BA3CFF",
  info: "#57CBDEFF",
  warning: "#E8A33AFF",
  error: "#E5534BFF",
  body: "#D5DCE3FF",
};

export const status = {
  active: "#90BA3CFF",
  online: "#57CBDEFF",
  busy: "#E5534BFF",
  away: "#E8A33AFF",
  offline: "#6B7480FF",
};

export const chart = ["#57CBDEFF", "#E8A33AFF", "#90BA3CFF", "#E5534BFF", "#C78BFFFF"];

export type Status = keyof typeof status;
export const Status = Object.fromEntries(Object.keys(status).map((k) => [k, k])) as {
  [K in Status]: K;
};

export const grid = {
  width: SCREEN.width,
  height: SCREEN.height,
  picture: { x: 1, y: 1, size: 14 },
  text: { x: 18, width: 49 },
  line: [
    { y: -1, caps: 1 },
    { y: 7, caps: 9 },
  ],
  caps: 5,
  avatar: { size: 7, gap: 3, y: 8, max: 5 },
  arrows: { x: 69 },
  full: { x: 1, width: 66 },
  back: { width: 160, height: 80, content: 148 },
};

export const typography = {
  title: Font.bold,
  body: Font.small,
  caption: Font.tiny,
  value: Font.extraLarge,
};

export const layer = {
  background: 0,
  content: 2,
  mask: 3,
  picture: 4,
  badge: 5,
  chrome: 6,
  scrim: 8,
  overlay: 9,
};

export const motion = {
  slideRestMs: 1500,
  slideStepMs: 250,
};

export const skeleton = {
  from: "#252C36",
  to: "#3A4452",
  fps: 25,
  frames: 40,
  sizes: {
    picture: [14, 14],
    line_long: [40, 5],
    line_short: [26, 5],
    avatar: [7, 7],
  },
} as const;
