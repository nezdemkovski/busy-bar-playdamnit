import { $ } from "bun";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Canvas } from "./canvas";

export type AnimSpec = {
  name: string;
  w: number;
  h: number;
  fps: number;
  frames: number;
  mode: "argb8888" | "rgb888";
  draw: (c: Canvas, p: number) => void;
};

const FW =
  "https://raw.githubusercontent.com/busy-app/busybar-firmware/75d25df8cab7b9c749e7c958d60a81286abb489f/scripts";

export async function buildAnims(specs: AnimSpec[], out: string, cache: string): Promise<void> {
  const work = join(cache, "frames");
  mkdirSync(join(cache, "flipper"), { recursive: true });
  for (const f of ["seq2anim.py", "flipper/__init__.py", "flipper/app.py", "flipper/rle.py"]) {
    const to = join(cache, f);
    if (!existsSync(to)) writeFileSync(to, await (await fetch(`${FW}/${f}`)).text());
  }
  mkdirSync(out, { recursive: true });
  rmSync(work, { recursive: true, force: true });
  for (const s of specs) {
    const base = `${s.name}_${s.w}x${s.h}`,
      dir = join(work, base);
    mkdirSync(dir, { recursive: true });
    for (let k = 0; k < s.frames; k++) {
      const c = new Canvas(s.w, s.h);
      s.draw(c, k / s.frames);
      writeFileSync(join(dir, `frame_${k}.png`), c.png());
    }
    writeFileSync(
      join(dir, "meta.json"),
      JSON.stringify({
        fps: s.fps,
        color_mode: s.mode,
        sections: [
          { name: "loop", start: 0, end: s.frames - 1 },
          { name: "still", start: 0, end: 0 },
        ],
      }),
    );
    await $`cd ${work} && zip -qr ${base}.zip ${base}`;
    await $`cd ${cache} && uv run -q --with pillow --with colorlog python seq2anim.py -o ${join(out, `${s.name}.anim`)} ${join(work, `${base}.zip`)}`;
    console.log(`${s.name}.anim`);
  }
}
