import { skeleton } from "../../src/ui/lib/theme";
import type { AnimSpec } from "./build";
import { mix, TAU, type Canvas } from "./canvas";

const breathe = (c: Canvas, p: number) => {
  const grey = mix(skeleton.from, skeleton.to, (1 - Math.cos(TAU * p)) / 2);
  c.rect(0, 0, c.w, c.h, grey);
};

export const skeletonAnims = (): AnimSpec[] =>
  Object.entries(skeleton.sizes).map(([name, [w, h]]) => ({
    name: `skeleton_${name}`,
    w,
    h,
    fps: skeleton.fps,
    frames: skeleton.frames,
    mode: "argb8888",
    draw: breathe,
  }));
