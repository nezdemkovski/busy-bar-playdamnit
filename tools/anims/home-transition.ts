import type { AnimSpec } from "./build";

const frames = 20;

function smoothstep(from: number, to: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

export const homeTransitions: AnimSpec[] = (["cover", "reveal"] as const).map((phase) => ({
  name: `home_${phase}`,
  w: 72,
  h: 16,
  fps: 30,
  frames,
  mode: "argb8888",
  draw(c, progress) {
    const t = (progress * frames) / (frames - 1);
    const rise = smoothstep(0, 1, t);
    const height = c.h + 14 - rise * (c.h + 28);
    for (let y = 0; y < c.h; y++) {
      for (let x = 0; x < c.w; x++) {
        const drift = x + t * 9;
        const curl =
          3.8 * Math.sin(drift * 0.13 + y * 0.17) + 1.5 * Math.sin(drift * 0.29 - y * 0.34);
        const depth = y - height + curl;
        const fog = smoothstep(-7, 6, depth);
        const opacity = phase === "cover" ? fog : 1 - fog;
        if (opacity === 0) continue;

        const lowGlow = (y / (c.h - 1)) ** 2 * 7;
        const filament = Math.exp(-((depth + 0.8) ** 2) / 13);
        const texture = 0.62 + 0.38 * Math.sin(drift * 0.21 + y * 0.41);
        const red = 37 * filament * texture;
        c.set(x, y, [
          Math.round(7 + lowGlow + red),
          Math.round(4 + red * 0.21),
          Math.round(7 + red * 0.15),
          Math.round(opacity * 255),
        ]);
      }
    }
  },
}));
