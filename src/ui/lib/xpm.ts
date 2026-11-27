import { generateXpm2 } from "@busy-app/busy-lib";

const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcde";

export type Pixels = ReturnType<typeof pixels>;

export function pixels(width: number, height: number) {
  const px = new Uint8Array(width * height);
  const colors: string[] = [];
  const index = new Map<string, number>();
  const code = (color: string) => {
    let i = index.get(color);
    if (i === undefined) {
      if (colors.length >= 255) throw new Error("xpm: more than 255 colors drawn");
      i = colors.push(color);
      index.set(color, i);
    }
    return i;
  };
  return {
    set(x: number, y: number, color: string | null) {
      if (x >= 0 && y >= 0 && x < width && y < height)
        px[y * width + x] = color === null ? 0 : code(color);
    },
    get(x: number, y: number): string | null {
      if (x < 0 || y < 0 || x >= width || y >= height) return null;
      const i = px[y * width + x]!;
      return i ? colors[i - 1]! : null;
    },
    rect(x: number, y: number, w: number, h: number, color: string | null) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
    },
    line(x0: number, y0: number, x1: number, y1: number, color: string | null) {
      const dx = Math.abs(x1 - x0),
        dy = -Math.abs(y1 - y0),
        sx = x0 < x1 ? 1 : -1,
        sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.set(x0, y0, color);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    },
    disc(cx: number, cy: number, r: number, color: string | null) {
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++)
          if (i * i + j * j <= r * r + r) this.set(cx + i, cy + j, color);
    },
    sprite(
      grid: string[],
      palette: Record<string, string | null>,
      x: number,
      y: number,
      mirror = false,
    ) {
      grid.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = palette[row[i]!];
          if (c) this.set(x + (mirror ? row.length - 1 - i : i), y + j, c);
        }
      });
    },
    xpm(): string {
      const keyOf = new Map<string, string>();
      const palette: Record<string, string> = { ".": "none" };
      const keys: string[] = ["."];
      for (const c of colors) {
        const rgb = c.slice(0, 7);
        let k = keyOf.get(rgb);
        if (k === undefined) {
          if (keyOf.size >= KEYS.length) throw new Error(`xpm: more than ${KEYS.length} colors`);
          k = KEYS[keyOf.size]!;
          keyOf.set(rgb, k);
          palette[k] = rgb;
        }
        keys.push(k);
      }
      const grid: string[] = [];
      for (let y = 0; y < height; y++) {
        let row = "";
        for (let x = 0; x < width; x++) row += keys[px[y * width + x]!];
        grid.push(row);
      }
      return generateXpm2({ palette, grid });
    },
  };
}

export function xpmSize(data: string): { width: number; height: number } | null {
  const line = data.split("\n", 2)[1];
  if (!line) return null;
  const [width, height] = line.trim().split(/\s+/).map(Number);
  return width && height ? { width, height } : null;
}
