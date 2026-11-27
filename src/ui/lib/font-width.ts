import {
  capBox,
  lineHeight,
  registerFontMaps,
  textInk,
  textWidth as measure,
  type DeviceFont,
} from "@busy-app/busy-lib";
import { small, tiny } from "@busy-app/busy-lib/fonts";
import { Font } from "./elements";

// List layouts measure small and tiny. Home and card headings use firmware coordinates.
for (const map of [small, tiny]) registerFontMaps(map);

export type MeasuredFont = DeviceFont;

const SIDE_BEARING: Partial<Record<DeviceFont, Record<string, [number, number]>>> = {};
for (const font of [Font.normal, Font.bold, Font.condensed, Font.large, Font.superscript])
  SIDE_BEARING[font] = { "!": [1, 0], "|": [1, 0], ".": [1, 1] };

export const textWidth = (text: string, font: MeasuredFont = Font.small): number =>
  measure(text, font);

export function inkBox(text: string, font: MeasuredFont = Font.small) {
  const bearing = SIDE_BEARING[font];
  let x = 0,
    left = Infinity,
    right = 0;
  for (const ch of text) {
    const advance = measure(ch, font);
    if (ch.trim() && textInk(ch, font).height > 0) {
      const [l, r] = bearing?.[ch] ?? [0, 0];
      left = Math.min(left, x + l);
      right = x + advance - 1 - r;
    }
    x += advance;
  }
  if (left === Infinity) left = 0;
  const cap = capBox(font);
  return { left, right, width: right - left, capTop: cap.top, capHeight: cap.height };
}

export const fontMetrics = (font: MeasuredFont) => {
  const cap = capBox(font);
  return { lineHeight: lineHeight(font), capTop: cap.top, capHeight: cap.height };
};

export const plain = (v: string) => v.replace(/\s+/g, " ").trim();

export function wrapText(value: string, width: number, font: MeasuredFont = Font.small): string[] {
  const lines: string[] = [];
  let line = "";
  const push = () => {
    if (line) lines.push(line);
    line = "";
  };
  for (const word of plain(value).split(" ")) {
    if (!word) continue;
    const next = line ? `${line} ${word}` : word;
    if (inkBox(next, font).width <= width) {
      line = next;
      continue;
    }
    push();
    let rest = word;
    while (inkBox(rest, font).width > width) {
      let n = rest.length - 1;
      while (n > 1 && inkBox(rest.slice(0, n), font).width > width) n--;
      lines.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    line = rest;
  }
  push();
  return lines;
}
