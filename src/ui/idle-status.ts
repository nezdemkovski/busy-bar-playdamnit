import { mix } from "./lib/color";
import { bitmap } from "./lib/elements";
import { layer } from "./lib/theme";
import { pixels } from "./lib/xpm";

const WIDTH = 72;
const glyphs: Record<string, readonly string[]> = {
  Y: [
    "##..##",
    ".#..#.",
    ".#..#.",
    "..##..",
    "..##..",
    "..##..",
    "..##..",
    "..##..",
    "..##..",
    ".####.",
  ],
  O: [
    ".####.",
    "##..##",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "##..##",
    ".####.",
  ],
  U: [
    "##..##",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "#....#",
    "##..##",
    ".####.",
  ],
  D: [
    "#####.",
    ".#..##",
    ".#...#",
    ".#...#",
    ".#...#",
    ".#...#",
    ".#...#",
    ".#...#",
    ".#..##",
    "#####.",
  ],
  I: ["####", ".##.", ".##.", ".##.", ".##.", ".##.", ".##.", ".##.", ".##.", "####"],
  E: [
    "######",
    ".#...#",
    ".#....",
    ".#....",
    ".####.",
    ".#....",
    ".#....",
    ".#....",
    ".#...#",
    "######",
  ],
};

function makeTitle() {
  const phrase = ["YOU", "DIED"];
  const wordGap = 5;
  const gap = 1;
  const wordWidth = (word: string) =>
    [...word].reduce((sum, letter) => sum + glyphs[letter]![0]!.length + gap, -gap);
  const width = phrase.reduce((sum, word) => sum + wordWidth(word) + wordGap, -wordGap);
  const p = pixels(width, 10);
  let x = 0;
  for (const word of phrase) {
    for (const letter of word) {
      const glyph = glyphs[letter]!;
      for (let y = 0; y < glyph.length; y++) {
        for (let col = 0; col < glyph[y]!.length; col++) {
          if (glyph[y]![col] === "#") {
            p.set(x + col, y, mix("#C24D4C", "#84252E", y / 9));
          }
        }
      }
      x += glyph[0]!.length + gap;
    }
    x += wordGap - gap;
  }
  return bitmap("home.idle.you-died", p.xpm(), Math.floor((WIDTH - width) / 2), 3, layer.content);
}

export const idleTitle = makeTitle();
