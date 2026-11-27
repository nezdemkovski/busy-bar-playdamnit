import type { AnimSpec } from "./build";
import { rgba, TAU } from "./canvas";

type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const m = Math.hypot(...a);
  return [a[0] / m, a[1] / m, a[2] / m];
};
const phi = (1 + Math.sqrt(5)) / 2;
const vertices: V[] = [];
for (const s of [-1, 1]) {
  for (const t of [-phi, phi]) {
    vertices.push([0, s, t], [s, t, 0], [t, 0, s]);
  }
}
const edge = (a: V, b: V) => Math.abs(Math.hypot(...sub(a, b)) - 2) < 0.0001;
const faces: [V, V, V][] = [];
vertices.forEach((a, i) => {
  vertices.slice(i + 1).forEach((b, j) => {
    if (!edge(a, b)) return;
    vertices.slice(i + j + 2).forEach((c) => {
      if (!edge(a, c) || !edge(b, c)) return;
      const front = dot(cross(sub(b, a), sub(c, a)), a);
      faces.push(front > 0 ? [a, b, c] : [a, c, b]);
    });
  });
});
type Matrix = [V, V, V];
const basis = ([a, b, c]: [V, V, V]): Matrix => {
  const front = unit(cross(sub(b, a), sub(c, a)));
  const up = unit(sub(a, [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2, (b[2] + c[2]) / 2]));
  return [cross(up, front), up, front];
};
const bases = faces.map(basis);
const toView = (m: Matrix, v: V): V => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const scale = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k];
function rotation(from: Matrix, to: Matrix) {
  const m = to.map((row) => toView(from, row)) as Matrix;
  const cosine = Math.max(-1, Math.min(1, (m[0][0] + m[1][1] + m[2][2] - 1) / 2));
  const skew: V = [m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1]];
  const angle = Math.acos(cosine);
  if (Math.hypot(...skew) > 1e-5) return { axis: unit(skew), angle };
  const a = m.map((row, i) => row.map((value, j) => value + (i === j ? 1 : 0)) as V);
  const longest = a.reduce((best, row) => (dot(row, row) > dot(best, best) ? row : best));
  return { axis: unit(longest), angle };
}

const digits = [
  ["###", "#.#", "#.#", "#.#", "###"],
  [".#.", "##.", ".#.", ".#.", "###"],
  ["###", "..#", "###", "#..", "###"],
  ["###", "..#", ".##", "..#", "###"],
  ["#.#", "#.#", "###", "..#", "..#"],
  ["###", "#..", "###", "..#", "###"],
  ["###", "#..", "###", "#.#", "###"],
  ["###", "..#", ".#.", ".#.", ".#."],
  ["###", "#.#", "###", "#.#", "###"],
  ["###", "#.#", "###", "..#", "###"],
];
const values = [20, 7, 12, 4, 16, 3, 11, 9, 15, 14, 6, 18, 10, 2, 17, 1, 13, 19, 8, 5];
const landings = [20, 7, 14, 3, 18, 11, 5].map((n) => values.indexOf(n));
const faceText = values.map((n) => {
  const run = [...String(n)].map((d) => digits[Number(d)]!);
  return Array.from({ length: 5 }, (_, y) => run.map((g) => g[y]!).join("."));
});
const trajectories = landings.map((face, i) => {
  const from = bases[landings[(i + landings.length - 1) % landings.length]!]!;
  const to = bases[face]!;
  return { from, to, ...rotation(from, to) };
});
const edgeAt = (a: V, b: V, x: number, y: number) =>
  (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

const framesPerThrow = 65;
const firstImpact = 17;
const secondImpact = 25;
const finalImpact = 29;
const settled = 34;
const hop = (frame: number, from: number, to: number, height: number) => {
  const t = (frame - from) / (to - from);
  return t > 0 && t < 1 ? height * 4 * t * (1 - t) : 0;
};
const turnKeys = [
  [0, 0],
  [3, 0.015],
  [firstImpact, 0.83],
  [secondImpact, 1.022],
  [finalImpact, 0.994],
  [settled, 1],
] as const;
function turnAt(frame: number): number {
  for (let i = 1; i < turnKeys.length; i++) {
    const [end, to] = turnKeys[i]!;
    if (frame > end) continue;
    const [start, from] = turnKeys[i - 1]!;
    const t = (frame - start) / (end - start);
    const easing = i < 3 ? t : 1 - (1 - t) ** 2;
    return from + (to - from) * easing;
  }
  return 1;
}
export const gamingD20: AnimSpec = {
  name: "gaming_d20",
  w: 14,
  h: 14,
  fps: 24,
  frames: framesPerThrow * landings.length,
  mode: "argb8888",
  draw(canvas, progress) {
    const absoluteFrame = Math.round(progress * framesPerThrow * landings.length);
    const { axis, angle, from, to } = trajectories[Math.floor(absoluteFrame / framesPerThrow)]!;
    const frame = absoluteFrame % framesPerThrow;
    const bounce =
      hop(frame, 3, firstImpact, 4.8) +
      hop(frame, firstImpact, secondImpact, 1.85) +
      hop(frame, secondImpact, finalImpact, 0.6);
    const turn = (angle + TAU) * turnAt(frame);
    const cs = Math.cos(turn),
      sn = Math.sin(turn);
    const rotate = (v: V): V => {
      if (frame >= settled) return toView(to, v);
      const w = toView(from, v);
      return add(
        add(scale(w, cs), scale(cross(axis, w), sn)),
        scale(axis, dot(axis, w) * (1 - cs)),
      );
    };
    const radius = 3.82 - bounce * 0.19;
    const floor = Math.max(...vertices.map((point) => -toView(to, point)[1])) * 3.82;
    const lowest = Math.max(...vertices.map((point) => -rotate(point)[1])) * radius;
    const centerY = 7 + floor - lowest - bounce;
    const centerX = 7 - hop(frame, 0, firstImpact, 2.3) + hop(frame, firstImpact, finalImpact, 0.8);
    const contactY = 7 + floor;
    const shadow = Math.max(20, 108 - bounce * 17);
    for (let dx = -3; dx <= 3; dx++) {
      canvas.set(Math.round(centerX) + dx, Math.floor(contactY), [
        26,
        3,
        12,
        Math.round(shadow * (1 - Math.abs(dx) / 4)),
      ]);
    }
    const polygons = faces.flatMap((face, index) => {
      const [a, b, c] = face.map(rotate) as [V, V, V];
      const normal = unit(cross(sub(b, a), sub(c, a)));
      if (normal[2] < 0.001) return [];
      const transform = ([x, y, z]: V): V => [centerX + radius * x, centerY - radius * y, z];
      const p = transform(a),
        r = transform(b),
        s = transform(c);
      const area = edgeAt(p, r, s[0], s[1]);
      const light = Math.max(
        0,
        Math.min(1, 0.46 + normal[0] * 0.15 + normal[1] * 0.31 + normal[2] * 0.21),
      );
      const color: V = [76 + 125 * light, 28 + 60 * light, 41 + 39 * light];
      return [{ p, r, s, area, color, normal, index }];
    });

    for (let y = 0; y < 14; y++) {
      for (let x = 0; x < 14; x++) {
        let samples = 0,
          red = 0,
          green = 0,
          blue = 0;
        for (const sy of [-0.31, 0, 0.31])
          for (const sx of [-0.31, 0, 0.31]) {
            for (const { p, r, s, area, color } of polygons) {
              const u = edgeAt(r, s, x + sx, y + sy) / area;
              const v = edgeAt(s, p, x + sx, y + sy) / area;
              const w = 1 - u - v;
              if (u < 0 || v < 0 || w < 0) continue;
              red += color[0];
              green += color[1];
              blue += color[2];
              samples++;
              break;
            }
          }
        if (samples)
          canvas.set(x, y, [
            Math.round(red / samples),
            Math.round(green / samples),
            Math.round(blue / samples),
            Math.round((samples * 255) / 9),
          ]);
      }
    }
    // Brief sparks follow the first and second contacts. The rest frame has no glow.
    const age = frame - (frame < secondImpact ? firstImpact : secondImpact);
    if (age >= 0 && age < 5) {
      const weight = 1 - age / 5;
      const power = frame < secondImpact ? 1 : 0.51;
      const ground = Math.min(13, Math.round(contactY));
      for (const [x, y, drift] of [
        [3, 0, -0.67],
        [10, 0, 0.72],
        [11, -1, 0.42],
        [5, -1, -0.41],
      ]) {
        const px = Math.max(0, Math.min(13, Math.round(x! + age * drift!)));
        const py = ground + y! - Math.floor(age / 2);
        if (!canvas.get(px, py))
          canvas.set(px, py, [255, 151, 73, Math.round(236 * weight * power)]);
      }
    }
    // Keep numbers attached to the faces as they turn. At a crossover
    // neither face is readable, so the previous number can finish fading.
    const marks = new Float32Array(14 * 14);
    for (const face of polygons) {
      const facing = face.normal[2];
      const rival = Math.max(
        ...polygons.filter((other) => other !== face).map((other) => other.normal[2]),
      );
      const visibility = smooth((facing - 0.69) / 0.31) * smooth((facing - rival) / 0.17);
      if (visibility === 0) continue;

      const [fa, fb, fc] = faces[face.index]!;
      const center = scale(add(add(fa, fb), fc), 1 / 3);
      const [right, up] = bases[face.index]!;
      const glyph = faceText[face.index]!;
      const width = glyph[0]!.length;
      glyph.forEach((line, y) =>
        [...line].forEach((mark, x) => {
          if (mark !== "#") return;
          const world = add(
            add(center, scale(right, (x - (width - 1) / 2 + 0.32) / 3.82)),
            scale(up, (2 - y - 0.29) / 3.82),
          );
          const [vx, vy] = rotate(world);
          const px = centerX + radius * vx,
            py = centerY - radius * vy;
          for (let sy = Math.floor(py); sy <= Math.ceil(py); sy++) {
            for (let sx = Math.floor(px); sx <= Math.ceil(px); sx++) {
              if (sx < 0 || sx >= 14 || sy < 0 || sy >= 14) continue;
              const strength = (1 - Math.abs(sx - px)) * (1 - Math.abs(sy - py)) * visibility;
              const i = sy * 14 + sx;
              marks[i] = Math.max(marks[i]!, strength);
            }
          }
        }),
      );
    }
    const ink = rgba("#E8AC80");
    const at = (x: number, y: number) =>
      x < 0 || x >= 14 || y < 0 || y >= 14 ? 0 : marks[y * 14 + x]!;
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < 14; x++) {
        const neighborCoverage = (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 4;
        const light = 0.77 * at(x, y) + neighborCoverage * 0.12;
        if (light <= 0 || !canvas.get(x, y)) continue;
        const i = (y * 14 + x) * 4;
        const [r, g, b, a] = canvas.px.subarray(i, i + 4);
        canvas.set(x, y, [
          Math.round(r! + (ink[0] - r!) * light),
          Math.round(g! + (ink[1] - g!) * light),
          Math.round(b! + (ink[2] - b!) * light),
          a!,
        ]);
      }
  },
};
