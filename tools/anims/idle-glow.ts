import type { AnimSpec } from "./build";
import { mix, TAU } from "./canvas";

export const idleGlow: AnimSpec = {
  name: "idle_glow",
  w: 72,
  h: 16,
  fps: 24,
  frames: 144,
  mode: "rgb888",
  draw(c, progress) {
    const pulse = (1 - Math.cos(progress * TAU)) / 2;
    const center = mix("#261017", "#401920", pulse);
    const shades = Array.from({ length: 11 }, (_, i) => mix("#050407", center, i / 10));
    for (let y = 0; y < c.h; y++) {
      for (let x = 0; x < c.w; x++) {
        const rx = (x - 35.5) / 33;
        const ry = (y - 8) / 6;
        const glow = Math.exp(-2 * rx * rx - 1.4 * ry * ry);
        c.set(x, y, shades[Math.round(glow * 10)]!);
      }
    }
    c.rect(8, 13, 13, 1, "#120A11");
    c.rect(53, 2, 12, 1, "#0D080E");
    for (const [x, y] of [
      [5, 10],
      [10, 12],
      [15, 3],
      [57, 12],
      [61, 5],
      [66, 11],
    ] as const) {
      c.set(x, y, mix("#4B191F", "#6D272B", pulse * 0.5));
    }
  },
};
