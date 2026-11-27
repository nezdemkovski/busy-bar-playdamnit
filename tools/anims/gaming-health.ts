import type { AnimSpec } from "./build";
import { mix, TAU, Canvas, type RGBA } from "./canvas";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const tween = (t: number, from: number, to: number) => ease((t - from) / (to - from));

const flask = [
  "..CCC..",
  "..LGL..",
  "..l.l..",
  ".ll.ll.",
  "LrrrrrL",
  "LrrrrrL",
  "lrrrrrl",
  ".LLLLL.",
];
const glass: Record<string, string> = {
  C: "#C98C61",
  L: "#D6A199",
  l: "#874B51",
  G: "#F3CE9B",
};

function bottle(c: Canvas, x: number, y: number, angle: number, liquid: number, opacity: number) {
  const ca = Math.cos(angle),
    sa = Math.sin(angle);
  for (let sy = 0; sy < c.h; sy++) {
    for (let sx = 7; sx < c.w; sx++) {
      const dx = sx - x,
        dy = sy - y;
      const px = Math.round(ca * dx + sa * dy + 3);
      const py = Math.round(-sa * dx + ca * dy + 1);
      const k = flask[py]?.[px] ?? ".";
      const color =
        k === "r"
          ? mix("#40242C", "#F45147", clamp(liquid * 6 + py - 6.8) * (px === 2 ? 1 : 0.72))
          : glass[k];
      if (!color) continue;
      const rgb = parseInt(color.slice(1), 16);
      c.set(sx, sy, [rgb >> 16, (rgb >> 8) & 255, rgb & 255, Math.round(opacity * 255)]);
    }
  }
}

const hood = [
  ".............",
  "....hhh......",
  "..hhHHHhh....",
  ".hHHHHHHHh...",
  ".hHHHssshh...",
  "hHHHssssh....",
  "hHHHsLsns....",
  "hHHHsssssn...",
  "hHHHsssss....",
  "hHHHssssn....",
  "hHHHHsss.....",
  ".hHHHHhh.....",
  ".hHHHHHhh....",
  "hhHHHHHHhh...",
  "hHHHHHHHHhh..",
  "hHHHHHHHHhhh.",
];
const cloth: Record<string, string> = {
  h: "#462733",
  H: "#281925",
  s: "#9F5F4F",
  n: "#BC7962",
  L: "#E0A284",
};

const hurt = [
  { at: 1.0, loss: 0.25 },
  { at: 1.94, loss: 0.31 },
  { at: 2.92, loss: 0.35 },
];

function orb(c: Canvas, t: number) {
  const hits = hurt;
  const healing = tween(t, 6.68, 7.96);
  const hp = clamp(
    1 - hits.reduce((lost, h) => lost + h.loss * tween(t, h.at, h.at + 0.56), 0) + 0.91 * healing,
  );
  const strike = Math.max(...hits.map((h) => (t < h.at ? 0 : Math.exp(-(t - h.at) * 11))));
  const critical = tween(t, 3.42, 3.75) * (1 - tween(t, 6.48, 6.93));
  const refill = tween(t, 6.58, 6.86) * (1 - tween(t, 7.82, 8.44));
  const meniscus = 13 - hp * 12.5;
  const wave = 0.28 + 0.65 * strike + 0.37 * refill;
  const pulse = critical * (0.45 + 0.55 * Math.sin(t * TAU * 1.35) ** 2);

  for (let y = 1; y < 15; y++) {
    for (let x = 0; x < 15; x++) {
      const dx = x - 7.5,
        dy = y - 7.5;
      const d = Math.hypot(dx, dy);
      if (d > 6.45) continue;
      if (d > 5.77) {
        let rim = mix("#281321", "#683B42", clamp(0.36 + dx * 0.06 - dy * 0.08));
        rim = mix(rim, "#ED8979", clamp(0.28 * pulse + 0.54 * refill + 0.37 * strike));
        c.set(x, y, rim);
        continue;
      }
      const surface = meniscus + Math.sin(x * 0.58 + (t * TAU) / 1.8) * wave;
      const coverage = clamp(y - surface + 0.52);
      const shine = clamp(1 - Math.hypot((x - 9.4) * 0.75, y - 5.4) / 10);
      const lip = clamp(1 - Math.abs(y - surface) * 0.77);
      const body = mix("#35081A", "#EC4144", clamp(shine * 0.9 + refill * 0.19));
      const fluid = mix(body, "#FF9580", lip * 0.46 + refill * 0.15);
      const empty = mix(
        "#180F1B",
        "#411721",
        clamp(0.25 + pulse * 0.5 + strike * 0.15 - dy * 0.04),
      );
      c.set(x, y, mix(empty, fluid, coverage));
    }
  }
  for (const [x, y, light] of [
    [10, 4, 222],
    [9, 4, 134],
    [10, 5, 94],
    [11, 4, 89],
  ]) {
    c.set(x!, y!, [250, 183, 161, Math.round(light! + 70 * refill)]);
  }
}

function character(c: Canvas, t: number) {
  const rise = tween(t, 4.24, 4.7);
  const duck = tween(t, 5.84, 6.24);
  const crouch = 1 - rise + duck;
  const yOffset = Math.round(16 * crouch);
  const xOffset = Math.round(-4 * crouch - 2 * duck);
  const lean = tween(t, 4.6, 4.96) * (1 - tween(t, 5.6, 5.87));

  for (let y = 0; y < hood.length && y + yOffset < c.h; y++) {
    const headShift = Math.round(lean * clamp((11 - y) / 4));
    for (let x = 3; x < hood[y]!.length; x++) {
      const shade = cloth[hood[y]![x]!];
      if (shade) c.set(x - 3 + xOffset + headShift, y + yOffset, shade);
    }
  }
}

function drink(c: Canvas, t: number) {
  const raise = tween(t, 4.68, 5.07);
  const lower = tween(t, 5.61, 5.92);
  const hold = raise * (1 - lower);
  const tilt = tween(t, 4.78, 5.15) * (1 - lower);
  const dose = 1 - tween(t, 5.1, 5.58);

  // The neck reaches the mouth and remains there while the level in the glass falls.
  const x = 11.9 - 4.3 * hold;
  const y = 6.1 + 1.5 * hold;

  const grip = tween(t, 4.41, 4.68) * (1 - tween(t, 5.92, 6.09));
  const handX = Math.round(lerp(7, x + 1 + 3.4 * tilt, grip));
  const handY = Math.round(lerp(c.h, y + 4.1 - 5.5 * tilt, grip));
  const sleeveY = lerp(c.h, 13, grip);
  for (let sx = 4; sx < handX; sx++) {
    const sy = Math.round(lerp(sleeveY, handY, (sx - 4) / (handX - 4)));
    c.set(sx, sy, "#633840");
    c.set(sx, sy + 1, "#35212D");
  }

  bottle(c, x, y, -2.09 * tilt, dose, 1);
  c.set(handX, handY, "#AE7062");
  c.set(handX + 1, handY, "#6D3B42");
  c.set(handX, handY + 1, "#79454A");
}

type Slice = { y: number; left: number; right: number };
function profile(image: Canvas): Slice[] {
  const slices: Slice[] = [];
  for (let y = 0; y < image.h; y++) {
    const solid = Array.from({ length: image.w }, (_, x) => x).filter((x) => image.get(x, y));
    if (solid.length) slices.push({ y, left: solid[0]!, right: solid[solid.length - 1]! });
  }
  return slices;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function sample(image: Canvas, slice: Slice, u: number): RGBA {
  const x = Math.round(lerp(slice.left, slice.right, u));
  const index = (slice.y * image.w + x) * 4;
  if (!image.px[index + 3]) return [31, 15, 24, 255];
  return Array.from(image.px.subarray(index, index + 4)) as RGBA;
}

// Map both outlines onto the same row coordinates and interpolate the glass contours.
function morph(c: Canvas, a: Canvas, b: Canvas, t: number) {
  const old = profile(a),
    next = profile(b);
  const top = lerp(old[0]!.y, next[0]!.y, t);
  const bottom = lerp(old[old.length - 1]!.y, next[next.length - 1]!.y, t);
  for (let y = Math.round(top); y <= Math.round(bottom); y++) {
    const v = clamp((y - top) / (bottom - top));
    const sa = old[Math.round(v * (old.length - 1))]!;
    const sb = next[Math.round(v * (next.length - 1))]!;
    const left = lerp(sa.left - 0.5, sb.left - 0.5, t);
    const right = lerp(sa.right + 0.5, sb.right + 0.5, t);
    for (let x = Math.ceil(left); x < right; x++) {
      const u = clamp((x - left) / (right - left));
      const from = sample(a, sa, u),
        to = sample(b, sb, u);
      const color = from.map((channel, i) => Math.round(lerp(channel, to[i]!, t))) as RGBA;
      color[3] = 255;
      c.set(x, y, color);
    }
  }
}

function health(t: number) {
  const art = new Canvas(16, 16);
  orb(art, t);
  return art;
}
function vial(full: boolean) {
  const art = new Canvas(16, 16);
  bottle(art, 11.9, 6.1, 0, full ? 1 : 0, 1);
  return art;
}

const fullVial = vial(true);
const emptyVial = vial(false);

// Both claws bend inward over the glass. The highlights stay on the upper surfaces.
// The carving follows the lower contour and shares its silhouette with the glass.
// An uneven carved plinth holds the orb from below and leaves the glass outline clear.
const plinth = [
  "..ID............",
  ".ISD............",
  ".SDD............",
  ".SSD............",
  ".DSD........DDD.",
  "..DSSDDDDDDSSD..",
  "...DSSSSSSSSD...",
  "....DDDDDDDD....",
];
const stone: Record<string, string> = {
  I: "#AAA7AE",
  S: "#626171",
  D: "#34313D",
};
function carvedOrb(t: number) {
  const art = health(t);
  const support = new Canvas(16, 16);
  for (let y = 0; y < plinth.length; y++) {
    for (let x = 0; x < plinth[y]!.length; x++) {
      const shade = stone[plinth[y]![x]!];
      if (shade) support.set(x, 8 + y, shade);
    }
  }
  for (let y = 0; y < art.h; y++) {
    for (let x = 0; x < art.w; x++) {
      if (art.get(x, y) || !support.get(x, y)) continue;
      const k = (y * art.w + x) * 4;
      art.px.set(support.px.subarray(k, k + 4), k);
    }
  }
  return art;
}

export const gamingHealth: AnimSpec = {
  name: "gaming_health",
  w: 16,
  h: 16,
  fps: 24,
  frames: 232,
  mode: "argb8888",
  draw(c, progress) {
    const t = (progress * 232) / 24;
    if (t < 3.59 || t >= 6.6) {
      c.px.set(carvedOrb(t).px);
    } else {
      character(c, t);
      if (t < 4.38) {
        const open = tween(t, 3.59, 4.38);
        morph(c, carvedOrb(t), fullVial, open);
      } else if (t < 6.09) {
        drink(c, t);
      } else {
        const close = tween(t, 6.09, 6.6);
        morph(c, emptyVial, carvedOrb(t), close);
      }
    }
  },
};
