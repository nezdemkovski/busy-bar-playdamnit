// A calm background for the whole front display: two soft bands of a colour drifting past each other, darker at
// the left where the picture and the words are, seamless over one loop. Put it at layer.background:
// anim("aurora", "aurora_green", 0, 0, layer.background). One animation per colour you give.
import type { AnimSpec } from "./build";
import { mix, pick, ramp, TAU, type Canvas } from "./canvas";

const aurora = (color: string) => (c: Canvas, p: number) => {
  const shades = ramp("#000000", mix(color, "#000000", 0.35), 12);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const a = Math.sin(x / 9 + TAU * p) * 0.5 + 0.5,
        b = Math.sin((x + y * 3) / 14 - TAU * p) * 0.5 + 0.5;
      c.set(x, y, pick(shades, Math.min(1, Math.max(0, a * b * (x / c.w) * 1.6 - y / 40))));
    }
};

/** `colors`: name to #RRGGBB, as aurora_<name>. */
export const auroraAnims = (colors: Record<string, string>): AnimSpec[] =>
  Object.entries(colors).map(([name, color]) => ({
    name: `aurora_${name}`,
    w: 72,
    h: 16,
    fps: 15,
    frames: 120,
    mode: "rgb888",
    draw: aurora(color.slice(0, 7)),
  }));
