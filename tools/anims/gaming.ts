import type { AnimSpec } from "./build";
import { TAU, type RGBA } from "./canvas";

const sparks = [
  { x: 50, phase: 0.66, height: 6, drift: 5 },
  { x: 56, phase: 0.08, height: 9, drift: 6 },
  { x: 62, phase: 0.37, height: 13, drift: 4 },
  { x: 66, phase: 0.82, height: 10, drift: 4 },
  { x: 69, phase: 0.54, height: 7, drift: 2 },
];

export const gamingAnim: AnimSpec = {
  name: "gaming",
  w: 72,
  h: 16,
  fps: 24,
  frames: 108,
  mode: "rgb888",
  draw(c, progress) {
    const phase = progress * TAU;
    const particles = sparks.map(({ x, phase: offset, height, drift }) => {
      const age = (progress + offset) % 1;
      return {
        x: x + age * drift,
        y: 15 - age * height,
        light: Math.sin(age * Math.PI) ** 2 * 0.85,
      };
    });

    for (let y = 0; y < c.h; y++) {
      const low = (y / 15) ** 1.65;
      for (let x = 0; x < c.w; x++) {
        const edge = Math.max(0, (x - 32) / 39);
        const plumeY = 19 - 12 * edge + 2 * Math.sin(x * 0.25 - phase);
        const plume = Math.exp(-((y - plumeY) ** 2) / (3 + 6 * edge)) * edge ** 1.5;
        const flow = 0.6 + 0.3 * Math.sin(x * 0.48 - phase * 2 + y * 0.57);
        let heat = plume * flow * 0.54;
        for (const spark of particles) {
          const dx = x - spark.x;
          const dy = y - spark.y;
          if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
            heat += spark.light * Math.exp(-(dx * dx * 2.6 + dy * dy * 1.9));
          }
        }
        const amp = Math.min(1, heat);
        const rgb: RGBA = [
          Math.round(8 + 59 * low + 165 * amp),
          Math.round(4 + 21 * low + 54 * amp ** 1.6),
          Math.round(8 + 29 * low + 11 * amp),
          255,
        ];
        c.set(x, y, rgb);
      }
    }
  },
};
