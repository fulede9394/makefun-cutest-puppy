// Draw the Cutest Puppy — entry generator.
// Paints one original golden-retriever puppy illustration (big eyes,
// floppy ears, tongue out, sitting in a sunny garden) and writes it to
// entry.png inside the output directory make.fun provides. Pure Node
// standard library: a tiny software painter plus a hand-rolled PNG
// encoder. No packages, no network, no downloaded assets. The picture
// is fully deterministic.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// Everything tunable about the portrait lives in one settings object,
// so the canvas, the palette, the output name and the gate limits are
// easy to audit together.
const picture = {
  side: 1024,
  zoom: 2, // paint at 2048x2048, then average down for smooth edges
  outName: "entry.png",
  byteCap: 1048576,
  paint: {
    skyHigh: [150, 205, 240] as const,
    skyLow: [255, 238, 205] as const,
    sunCore: [255, 205, 75] as const,
    cloud: [255, 255, 255] as const,
    lawnHigh: [150, 205, 110] as const,
    lawnLow: [105, 175, 85] as const,
    dirt: [190, 150, 105] as const,
    gold: [232, 178, 92] as const,
    goldDeep: [205, 145, 70] as const,
    cream: [252, 228, 178] as const,
    ear: [190, 130, 62] as const,
    eyeDark: [46, 30, 20] as const,
    nose: [52, 36, 30] as const,
    tongue: [240, 130, 145] as const,
    tongueDark: [215, 95, 115] as const,
    cheek: [245, 160, 140] as const,
    petal: [255, 255, 255] as const,
    petalCore: [255, 205, 60] as const,
    leafGreen: [80, 150, 80] as const,
    wing: [255, 175, 90] as const,
    ball: [220, 70, 70] as const,
  },
};

type Triple = readonly [number, number, number];
type Spot = readonly [number, number];

// The paint buffer: three bytes per pixel at zoomed resolution.
const big = picture.side * picture.zoom;
const sheet = Buffer.alloc(big * big * 3);

function toBig(v: number): number {
  return Math.round(v * picture.zoom);
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function dot(ix: number, iy: number, c: Triple, a = 1): void {
  if (ix < 0 || iy < 0 || ix >= big || iy >= big) return;
  const at = (iy * big + ix) * 3;
  if (a >= 1) {
    sheet[at] = c[0];
    sheet[at + 1] = c[1];
    sheet[at + 2] = c[2];
    return;
  }
  sheet[at] = clamp255(sheet[at] * (1 - a) + c[0] * a);
  sheet[at + 1] = clamp255(sheet[at + 1] * (1 - a) + c[1] * a);
  sheet[at + 2] = clamp255(sheet[at + 2] * (1 - a) + c[2] * a);
}

function shade(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function blend(a: Triple, b: Triple, t: number): Triple {
  return [shade(a[0], b[0], t), shade(a[1], b[1], t), shade(a[2], b[2], t)];
}

// Vertical gradient rectangle, in 1024-space coordinates.
function wash(x0: number, y0: number, x1: number, y1: number, top: Triple, bottom: Triple): void {
  const bx0 = toBig(x0);
  const bx1 = toBig(x1);
  const by0 = toBig(y0);
  const by1 = toBig(y1);
  for (let y = by0; y < by1; y++) {
    const t = (y - by0) / Math.max(1, by1 - by0 - 1);
    const c = blend(top, bottom, t);
    for (let x = bx0; x < bx1; x++) dot(x, y, c);
  }
}

function block(x0: number, y0: number, x1: number, y1: number, c: Triple, a = 1): void {
  for (let y = toBig(y0); y < toBig(y1); y++) {
    for (let x = toBig(x0); x < toBig(x1); x++) dot(x, y, c, a);
  }
}

function disc(cx: number, cy: number, r: number, c: Triple, a = 1): void {
  const ix = toBig(cx);
  const iy = toBig(cy);
  const ir = toBig(r);
  const r2 = ir * ir;
  for (let y = iy - ir; y <= iy + ir; y++) {
    for (let x = ix - ir; x <= ix + ir; x++) {
      const dx = x - ix;
      const dy = y - iy;
      if (dx * dx + dy * dy <= r2) dot(x, y, c, a);
    }
  }
}

function oval(cx: number, cy: number, rx: number, ry: number, c: Triple, a = 1): void {
  const ix = toBig(cx);
  const iy = toBig(cy);
  const irx = toBig(rx);
  const iry = toBig(ry);
  for (let y = iy - iry; y <= iy + iry; y++) {
    for (let x = ix - irx; x <= ix + irx; x++) {
      const dx = (x - ix) / irx;
      const dy = (y - iy) / iry;
      if (dx * dx + dy * dy <= 1) dot(x, y, c, a);
    }
  }
}

function side(ax: number, ay: number, bx: number, by: number, px: number, py: number): number {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax);
}

function tri(p: Spot, q: Spot, r: Spot, c: Triple, a = 1): void {
  const xs = [toBig(p[0]), toBig(q[0]), toBig(r[0])];
  const ys = [toBig(p[1]), toBig(q[1]), toBig(r[1])];
  const x0 = Math.max(0, Math.min(...xs));
  const x1 = Math.min(big - 1, Math.max(...xs));
  const y0 = Math.max(0, Math.min(...ys));
  const y1 = Math.min(big - 1, Math.max(...ys));
  const d = side(xs[0], ys[0], xs[1], ys[1], xs[2], ys[2]);
  if (d === 0) return;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const w0 = side(xs[1], ys[1], xs[2], ys[2], x, y);
      const w1 = side(xs[2], ys[2], xs[0], ys[0], x, y);
      const w2 = side(xs[0], ys[0], xs[1], ys[1], x, y);
      if ((d > 0 && w0 >= 0 && w1 >= 0 && w2 >= 0) || (d < 0 && w0 <= 0 && w1 <= 0 && w2 <= 0)) {
        dot(x, y, c, a);
      }
    }
  }
}

// A thick line segment, drawn as a chain of discs.
function stroke(x0: number, y0: number, x1: number, y1: number, w: number, c: Triple, a = 1): void {
  const dx = (x1 - x0) * picture.zoom;
  const dy = (y1 - y0) * picture.zoom;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c, a);
  }
}

function chain(points: Spot[], w: number, c: Triple, a = 1): void {
  for (let i = 0; i + 1 < points.length; i++) {
    stroke(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], w, c, a);
  }
}

// --- Backdrop: sunny garden -----------------------------------------------

function paintGarden(): void {
  const p = picture.paint;
  wash(0, 0, picture.side, picture.side, p.skyHigh, p.skyLow);
  // Sun with rays, top left.
  disc(185, 165, 52, p.sunCore);
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4 + Math.PI / 8;
    stroke(
      185 + Math.cos(ang) * 66,
      165 + Math.sin(ang) * 66,
      185 + Math.cos(ang) * 90,
      165 + Math.sin(ang) * 90,
      8,
      p.sunCore,
    );
  }
  // Two soft clouds.
  disc(640, 150, 34, p.cloud);
  disc(685, 140, 42, p.cloud);
  disc(730, 152, 32, p.cloud);
  disc(330, 260, 26, p.cloud);
  disc(368, 250, 32, p.cloud);
  disc(405, 262, 24, p.cloud);
  // Lawn with a gentle hill and a dirt patch for the puppy.
  wash(0, 700, picture.side, picture.side, p.lawnHigh, p.lawnLow);
  oval(512, 760, 560, 90, p.lawnHigh);
  oval(512, 960, 420, 70, p.dirt, 0.55);
  // Grass blades along the bottom edge.
  for (let x = 30; x < picture.side; x += 46) {
    stroke(x, 1024, x + 10, 985, 5, p.leafGreen);
    stroke(x + 22, 1024, x + 14, 990, 5, p.leafGreen);
  }
}

// --- Props: daisies and a butterfly ---------------------------------------

function daisy(cx: number, cy: number, s: number): void {
  const p = picture.paint;
  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3;
    oval(cx + Math.cos(ang) * 15 * s, cy + Math.sin(ang) * 15 * s, 11 * s, 7 * s, p.petal);
  }
  disc(cx, cy, 8 * s, p.petalCore);
  stroke(cx, cy + 8 * s, cx, cy + 42 * s, 5, p.leafGreen);
}

function paintProps(): void {
  daisy(150, 830, 1);
  daisy(880, 860, 1.1);
  daisy(930, 790, 0.8);
  daisy(95, 920, 0.9);
  // Butterfly drifting above the puppy's nose.
  const wing = picture.paint.wing;
  oval(700, 300, 18, 24, wing);
  oval(734, 300, 18, 24, wing);
  disc(717, 306, 5, [90, 60, 40]);
  stroke(715, 298, 704, 282, 2, [90, 60, 40]);
  stroke(719, 298, 730, 282, 2, [90, 60, 40]);
  // A red ball on the grass by the puppy's paw, waiting to be chased.
  disc(775, 945, 34, picture.paint.ball);
  disc(763, 933, 12, [255, 255, 255], 0.35);
  stroke(745, 925, 805, 965, 6, [255, 255, 255], 0.5);
}

// --- The puppy -------------------------------------------------------------

function paintTail(): void {
  const p = picture.paint;
  chain(
    [
      [700, 830],
      [790, 880],
      [860, 850],
      [895, 780],
      [880, 710],
    ],
    52,
    p.gold,
  );
  disc(800, 878, 26, p.goldDeep, 0.85);
  disc(868, 838, 26, p.goldDeep, 0.85);
  disc(880, 710, 24, p.cream);
}

function paintBody(): void {
  const p = picture.paint;
  // Soft shadow under the puppy.
  oval(512, 945, 300, 34, [90, 70, 40], 0.18);
  oval(512, 800, 235, 185, p.gold);
  oval(512, 800, 140, 145, p.cream);
  // Front paws with toe lines.
  oval(432, 935, 66, 44, p.gold);
  oval(592, 935, 66, 44, p.gold);
  stroke(420, 925, 420, 952, 4, p.goldDeep);
  stroke(444, 925, 444, 952, 4, p.goldDeep);
  stroke(580, 925, 580, 952, 4, p.goldDeep);
  stroke(604, 925, 604, 952, 4, p.goldDeep);
}

function paintEars(): void {
  const p = picture.paint;
  // Long floppy ears hanging beside the head, darker golden brown.
  oval(330, 470, 58, 130, p.ear);
  oval(694, 470, 58, 130, p.ear);
  oval(330, 480, 34, 100, p.goldDeep, 0.7);
  oval(694, 480, 34, 100, p.goldDeep, 0.7);
}

function paintHead(): void {
  const p = picture.paint;
  disc(512, 470, 185, p.gold);
  // Soft highlight on the top-left of the head.
  oval(450, 360, 70, 40, [255, 255, 255], 0.12);
  // Cream muzzle patch.
  oval(512, 560, 120, 85, p.cream);
  // Blush cheeks.
  oval(392, 548, 36, 18, p.cheek, 0.5);
  oval(632, 548, 36, 18, p.cheek, 0.5);
}

function paintFace(): void {
  const p = picture.paint;
  // Big round eyes: dark brown with a white sparkle.
  for (const ex of [440, 584]) {
    disc(ex, 452, 44, [255, 255, 255]);
    disc(ex, 452, 32, p.eyeDark);
    disc(ex - 11, 440, 10, [255, 255, 255]);
    disc(ex + 8, 462, 5, [255, 255, 255], 0.8);
  }
  // Big shiny nose.
  oval(512, 528, 42, 30, p.nose);
  disc(500, 518, 9, [255, 255, 255], 0.7);
  // Open happy mouth with the tongue sticking out.
  stroke(512, 556, 512, 574, 5, [120, 70, 60]);
  chain(
    [
      [512, 574],
      [490, 594],
      [468, 590],
    ],
    5,
    [120, 70, 60],
  );
  chain(
    [
      [512, 574],
      [534, 594],
      [556, 590],
    ],
    5,
    [120, 70, 60],
  );
  // The tongue: pink, rounded, hanging below the mouth.
  oval(512, 625, 42, 52, p.tongue);
  stroke(512, 600, 512, 660, 6, p.tongueDark);
  // Whisker dots on the muzzle.
  for (const [wx, wy] of [
    [410, 540],
    [410, 565],
    [614, 540],
    [614, 565],
  ] as Spot[]) {
    disc(wx, wy, 4, [150, 110, 80], 0.8);
  }
}

function renderPuppy(): void {
  paintGarden();
  paintProps();
  paintTail();
  paintBody();
  paintEars();
  paintHead();
  paintFace();
}

// Average each zoom x zoom block down to one output pixel.
function shrink(): Buffer {
  const out = Buffer.alloc(picture.side * picture.side * 3);
  const z = picture.zoom;
  for (let y = 0; y < picture.side; y++) {
    for (let x = 0; x < picture.side; x++) {
      const oi = (y * picture.side + x) * 3;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < z; sy++) {
        for (let sx = 0; sx < z; sx++) {
          const ii = ((y * z + sy) * big + x * z + sx) * 3;
          r += sheet[ii];
          g += sheet[ii + 1];
          b += sheet[ii + 2];
        }
      }
      const n = z * z;
      out[oi] = Math.round(r / n);
      out[oi + 1] = Math.round(g / n);
      out[oi + 2] = Math.round(b / n);
    }
  }
  return out;
}

// --- PNG encoding (hand-rolled, stdlib only) -------------------------------

const crcTable: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(rgb: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(picture.side, 0);
  ihdr.writeUInt32BE(picture.side, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 (truecolour RGB)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const rowBytes = picture.side * 3;
  const raw = Buffer.alloc(picture.side * (rowBytes + 1));
  for (let y = 0; y < picture.side; y++) {
    raw[y * (rowBytes + 1)] = 0; // filter: none
    rgb.copy(raw, y * (rowBytes + 1) + 1, y * rowBytes, (y + 1) * rowBytes);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// The gate: the file must be a whole PNG, 1024x1024, under the byte cap.
function validate(png: Buffer): { ok: boolean; reason: string } {
  if (png.length > picture.byteCap) {
    return { ok: false, reason: `file is ${png.length} bytes, over the ${picture.byteCap} cap` };
  }
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    if (png[i] !== sig[i]) return { ok: false, reason: "bad PNG signature" };
  }
  if (png.length < 33 || png.toString("ascii", 12, 16) !== "IHDR") {
    return { ok: false, reason: "missing IHDR chunk" };
  }
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  if (w !== picture.side || h !== picture.side) {
    return { ok: false, reason: `dimensions ${w}x${h}, expected 1024x1024` };
  }
  if (png[24] !== 8 || png[25] !== 2) {
    return { ok: false, reason: "expected 8-bit truecolour RGB" };
  }
  return { ok: true, reason: "valid 1024x1024 PNG" };
}

async function main(): Promise<void> {
  const outDir =
    process.env.MAKEFUN_OUTPUT_DIR ??
    process.env.OUTPUT_DIR ??
    "/output";
  renderPuppy();
  const png = encodePng(shrink());
  const check = validate(png);
  if (!check.ok) throw new Error(`Entry failed validation: ${check.reason}`);
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, picture.outName), png);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
