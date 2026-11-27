import type { AnimSpec } from "./build";
import { mix } from "./canvas";

const steel = ["#863437", "#D65C44", "#F99762", "#FFCE91"];
const blade = [
  [11, 12],
  [10, 12],
  [9, 12],
  [8, 11],
  [7, 10],
  [6, 9],
  [5, 8],
  [4, 7],
] as const;

const sparks = [
  { x: 10, y: 6, offset: 0.1 },
  { x: 12, y: 8, offset: 0.57 },
  { x: 7, y: 3, offset: 0.29 },
] as const;

export const gamingIcon: AnimSpec = {
  name: "gaming_icon",
  w: 14,
  h: 14,
  fps: 24,
  frames: 84,
  mode: "argb8888",
  draw(c, progress) {
    for (const { x, y, offset } of sparks) {
      const age = (progress + offset) % 1;
      const light = Math.round(190 * Math.sin(age * Math.PI) ** 2);
      c.set(x + Math.floor(age * 2), y - Math.floor(age * 3), [255, 103, 55, light]);
    }

    const shineAt = 11 - 14 * Math.min(progress * 2.5, 1);
    blade.forEach(([left, right], index) => {
      const y = index + 1;
      for (let x = left; x <= right; x++) {
        const tone = steel[Math.min(right - x, steel.length - 1)]!;
        const shine = Math.max(0, 1 - Math.abs(y - shineAt) / 2.4);
        c.set(x, y, mix(tone, "#FFF0C9", shine * 0.9));
      }
    });

    c.rect(2, 10, 3, 2, "#66363B");
    c.rect(1, 12, 3, 1, "#492C36");
    c.set(3, 11, "#B45942");
    c.set(2, 12, "#BB6446");
    c.rect(1, 13, 2, 1, "#AA533A");
    for (let i = 0; i < 6; i++) {
      c.set(3 + i, 6 + i, "#F29C58");
      c.set(3 + i, 7 + i, "#AB5239");
    }
  },
};
