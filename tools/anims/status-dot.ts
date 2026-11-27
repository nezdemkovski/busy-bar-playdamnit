import { status } from "../../src/ui/lib/theme";
import type { AnimSpec } from "./build";
import { mix, TAU, type Canvas } from "./canvas";

const dot = (color: string) => (c: Canvas, p: number) => {
  const b = (1 - Math.cos(TAU * p)) / 2;
  c.rect(0, 0, 6, 6, "#000000");
  c.rect(1, 1, 4, 4, mix(color, "#000000", 0.2 - b * 0.2));
  c.rect(2, 2, 2, 2, mix(color, "#FFFFFF", b * 0.15));
};

export const statusDotAnims = (): AnimSpec[] =>
  Object.entries(status).map(([name, color]) => ({
    name: `dot_${name}`,
    w: 6,
    h: 6,
    fps: 15,
    frames: 48,
    mode: "argb8888",
    draw: dot(color.slice(0, 7)),
  }));
