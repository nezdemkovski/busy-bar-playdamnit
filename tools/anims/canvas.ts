import { deflateSync } from "node:zlib";

export type RGBA = [number, number, number, number];
export class Canvas {
  px: Uint8Array;
  constructor(
    public w: number,
    public h: number,
  ) {
    this.px = new Uint8Array(w * h * 4);
  }
  set(x: number, y: number, c: string | RGBA) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = typeof c === "string" ? rgba(c) : c;
    this.px.set([r, g, b, a], (y * this.w + x) * 4);
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.px[(y * this.w + x) * 4 + 3] > 0;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  png(): Buffer {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      raw[y * (this.w * 4 + 1)] = 0;
      Buffer.from(this.px.subarray(y * this.w * 4, (y + 1) * this.w * 4)).copy(
        raw,
        y * (this.w * 4 + 1) + 1,
      );
    }
    const crcTable = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
    const crc = (b: Buffer) => {
      let c = 0xffffffff;
      for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    const chunk = (type: string, data: Buffer) => {
      const t = Buffer.concat([Buffer.from(type), data]);
      const len = Buffer.alloc(4);
      len.writeUInt32BE(data.length);
      const c = Buffer.alloc(4);
      c.writeUInt32BE(crc(t));
      return Buffer.concat([len, t, c]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0);
    ihdr.writeUInt32BE(this.h, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", ihdr),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }
}

export const rgba = (c: string): RGBA => {
  const n = parseInt(c.slice(1, 7), 16);
  return [
    (n >> 16) & 255,
    (n >> 8) & 255,
    n & 255,
    c.length >= 9 ? parseInt(c.slice(7, 9), 16) : 255,
  ];
};
const hex2 = (v: number) =>
  Math.max(0, Math.min(255, Math.round(v)))
    .toString(16)
    .padStart(2, "0");
export const mix = (a: string, b: string, t: number) => {
  const x = rgba(a),
    y = rgba(b);
  return `#${hex2(x[0] + (y[0] - x[0]) * t)}${hex2(x[1] + (y[1] - x[1]) * t)}${hex2(x[2] + (y[2] - x[2]) * t)}`;
};
export const ramp = (a: string, b: string, n: number) =>
  Array.from({ length: n }, (_, k) => mix(a, b, n === 1 ? 0 : k / (n - 1)));
export const pick = (r: string[], t: number) =>
  r[Math.max(0, Math.min(r.length - 1, Math.round(t * (r.length - 1))))];
export const TAU = Math.PI * 2;

export const cropped = (draw: (c: Canvas, p: number) => void) => (c: Canvas, p: number) => {
  const big = new Canvas(c.w + 2, c.h + 2);
  draw(big, p);
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++)
      c.px.set(
        big.px.subarray(((y + 1) * big.w + x + 1) * 4, ((y + 1) * big.w + x + 2) * 4),
        (y * c.w + x) * 4,
      );
};
