// App animations, built into src/animations with lazybar-ui's builder (tools/anims/*), next to the
// components' skeletons and status dots. Run: bun tools/anims/index.ts (needs uv and zip).
import { join } from "node:path";
import { auroraAnims } from "./aurora";
import { buildAnims, type AnimSpec } from "./build";
import { cropped, mix, pick, ramp, type Canvas } from "./canvas";
import { gamingAnim } from "./gaming";
import { gamingD20 } from "./gaming-d20";
import { gamingHealth } from "./gaming-health";
import { gamingIcon } from "./gaming-icon";
import { homeTransitions } from "./home-transition";
import { idleGlow } from "./idle-glow";
import { skeletonAnims } from "./skeleton";
import { statusDotAnims } from "./status-dot";

/**
 * A price tag in Steam's sale greens with a lime "%" on it, its point and hole on the left: a band of light passes
 * over it, like the trophy. For the Sales tab's first screen.
 */
function saleTag(c: Canvas, p: number) {
  const green = ramp("#9FCB3A", "#2F4512", 6);
  // the body from x 6 to 14, the point narrowing to x 1 on the middle rows
  for (let y = 2; y < 14; y++) {
    const left = Math.min(6, 1 + Math.floor(Math.abs(y - 7.5)));
    for (let x = left; x < 15; x++) {
      // lit from the top right: lighter towards the right and the top
      c.set(x, y, pick(green, ((14 - x) / 13) * 0.6 + ((y - 2) / 11) * 0.4));
    }
  }
  // the hole by the point
  c.set(4, 7, [0, 0, 0, 0]);
  c.set(4, 8, [0, 0, 0, 0]);
  // "%": two dots and a slash between them
  const lime = "#D8FF3C";
  c.rect(7, 4, 2, 2, lime);
  c.rect(11, 10, 2, 2, lime);
  for (let y = 4; y < 12; y++) c.set(Math.round(13 - ((y - 4) * 6) / 7), y, lime);
  // a band of light across the tag, the % kept
  const sweep = p * 30 - 8;
  for (let y = 2; y < 14; y++)
    for (let x = 1; x < 15; x++) {
      const d = x + y * 0.6 - sweep;
      const px = c.px.subarray((y * c.w + x) * 4, (y * c.w + x) * 4 + 4);
      const isLime = px[0] === 0xd8 && px[1] === 0xff;
      if (d >= 0 && d < 2 && c.get(x, y) && !isLime) c.set(x, y, "#E6FFB0");
    }
}

function trophy(c: Canvas, p: number) {
  const gold = ramp("#FFE9A3", "#9A6A1E", 6);
  for (let y = 1; y < 9; y++) {
    const half = y < 7 ? 5 : 5 - (y - 6) * 2;
    for (let x = 8 - half; x < 8 + half; x++)
      c.set(x, y, pick(gold, ((x - (8 - half)) / (2 * half - 1)) * 0.6 + y / 20));
  }
  c.set(1, 2, gold[3]);
  c.set(1, 3, gold[3]);
  c.set(2, 4, gold[3]);
  c.set(14, 2, gold[4]);
  c.set(14, 3, gold[4]);
  c.set(13, 4, gold[4]);
  c.rect(7, 9, 2, 3, gold[4]);
  c.rect(5, 12, 6, 1, gold[3]);
  c.rect(4, 13, 8, 2, "#5A3A1A");
  c.rect(5, 13, 6, 1, "#7A5228");
  const sweep = p * 30 - 8;
  for (let y = 1; y < 12; y++)
    for (let x = 2; x < 14; x++) {
      const d = x + y * 0.6 - sweep;
      if (d >= 0 && d < 2 && c.get(x, y)) c.set(x, y, "#FFF8DC");
    }
}

/** A gamepad, its face buttons lighting up in turn, a slight bob. */
function gamepad(c: Canvas, p: number) {
  const body = ramp("#6E7888", "#363D48", 5),
    bob = p < 0.5 ? 0 : 1;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 16; x++)
      if (!((y === 0 || y === 7) && (x === 0 || x === 15)))
        c.set(x, 4 + y + bob, pick(body, y / 7));
  c.rect(1, 12 + bob, 4, 2, body[4]);
  c.rect(11, 12 + bob, 4, 2, body[4]);
  c.rect(0, 4 + bob, 16, 1, "#8E98A8");
  c.rect(2, 7 + bob, 5, 1, "#15181D");
  c.rect(4, 5 + bob, 1, 5, "#15181D");
  const btn: [number, number, string][] = [
    [12, 6, "#F2C14E"],
    [14, 8, "#E5534B"],
    [12, 10, "#5FD068"],
    [10, 8, "#4FA3FF"],
  ];
  const on = Math.floor(p * 4) % 4;
  btn.forEach(([x, y, col], k) => c.set(x, y + bob - 1, k === on ? col : mix(col, "#15181D", 0.6)));
}

/** Background colours for the detail screens. */
const AURORA: Record<string, string> = {
  green: "#90BA3C",
  gold: "#F2C14E",
  blue: "#57CBDE",
  red: "#E5534B",
  orange: "#E8A33A",
  grey: "#6B7480",
};

const icon = (name: string, frames: number, draw: (c: Canvas, p: number) => void): AnimSpec => ({
  name,
  w: 14,
  h: 14,
  fps: 25,
  frames,
  mode: "argb8888",
  draw: cropped(draw),
});

const root = join(import.meta.dir, "../..");
await buildAnims(
  [
    ...skeletonAnims(),
    ...statusDotAnims(),
    icon("trophy", 65, trophy),
    icon("sale", 65, saleTag),
    icon("gamepad", 26, gamepad),
    gamingAnim,
    gamingIcon,
    gamingD20,
    gamingHealth,
    idleGlow,
    ...homeTransitions,
    ...auroraAnims(AURORA),
  ],
  join(root, "src/animations"),
  join(root, "tools/.cache"),
);
