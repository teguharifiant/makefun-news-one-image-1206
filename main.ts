// THE WORLD TODAY — Sunday 6 December 2026.
// A program that draws one newspaper front page (1024x1024 PNG) summing up
// the world news of Sunday 6 December 2026, from the facts embedded below.
// Node 22 standard library only. No network, no randomness, no clock:
// two runs write byte-identical PNG files.
//
// How it works: a tiny canvas (rectangles, lines, circles, polygons) plus a
// hand-drawn 5x7 bitmap font, rendered at integer scales, then a from-scratch
// PNG encoder (CRC32 + zlib deflate). The page is laid out like a broadsheet:
// masthead, one lead story with an illustration, then five smaller stories
// in two rows, each with its own small scene, headline, sourced facts and a
// source line naming the outlet and the date, 6 December 2026.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 cells; '#' is ink, '.' is paper.
// Every glyph below was drawn by hand for this page. The font covers A-Z,
// a-z, 0-9 and the punctuation the copy needs.
// ---------------------------------------------------------------------------

type Glyph = readonly string[];

const FONT: Record<string, Glyph> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],

  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],

  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".....", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".#...", "#...."],
  "'": [".....", "..#..", "..#..", "..#..", ".....", ".....", "....."],
  '"': [".....", ".#.#.", ".#.#.", ".#.#.", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", ".#..#", "#...#"],
  "&": [".##..", "#..#.", "#..#.", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "*": [".....", "..#..", "#.#.#", ".###.", "#.#.#", "..#..", "....."],
  "[": [".###.", ".#...", ".#...", ".#...", ".#...", ".#...", ".###."],
  "]": [".###.", "...#.", "...#.", "...#.", "...#.", "...#.", ".###."],
};

// Lowercase letters sit on rows 2-6 (x-height), with descenders on row 6.
const LOWER: Record<string, Glyph> = {
  a: [".....", ".....", ".###.", "....#", ".####", "#...#", ".###."],
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".###.", "#....", "#....", "#....", ".###."],
  d: ["....#", "....#", ".####", "#...#", "#...#", "#...#", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
  f: ["..##.", ".#...", ".#...", "####.", ".#...", ".#...", ".#..."],
  g: [".....", ".....", ".####", "#...#", "#...#", ".###.", "..##."],
  h: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "#...#"],
  i: [".....", "..#..", ".....", ".##..", "..#..", "..#..", ".###."],
  j: [".....", "...#.", ".....", "..##.", "...#.", "...#.", ".##.."],
  k: ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
  l: [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  m: [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  p: [".....", ".....", "####.", "#...#", "#...#", "####.", "#...."],
  q: [".....", ".....", ".####", "#...#", "#...#", ".####", "....#"],
  r: [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
  s: [".....", ".....", ".####", "#....", ".###.", "....#", "####."],
  t: ["..#..", "..#..", ".###.", "..#..", "..#..", "..#..", "..##."],
  u: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".###."],
  v: [".....", ".....", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  w: [".....", ".....", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", ".#.#.", "..#..", "..#.."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
};

for (const key of Object.keys(LOWER)) FONT[key] = LOWER[key];

// ---------------------------------------------------------------------------
// Canvas: an RGB image with simple flat-colour drawing primitives.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const PAPER: RGB = [247, 242, 231];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 22, 33];
const BLUE: RGB = [31, 58, 95];
const GREY: RGB = [107, 101, 92];
const LIGHT_GREY: RGB = [214, 207, 194];
const SKY: RGB = [183, 211, 230];
const SEA: RGB = [64, 110, 150];
const SAND: RGB = [222, 196, 148];
const GREEN: RGB = [96, 128, 84];
const ORANGE: RGB = [224, 122, 40];
const GOLD: RGB = [212, 175, 55];
const DARK: RGB = [48, 48, 48];

class Canvas {
  readonly w: number;
  readonly h: number;
  readonly buf: Uint8Array;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0];
      this.buf[i * 3 + 1] = bg[1];
      this.buf[i * 3 + 2] = bg[2];
    }
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }

  hline(x: number, y: number, w: number, c: RGB, t = 1): void {
    this.rect(x, y, w, t, c);
  }

  vline(x: number, y: number, h: number, c: RGB, t = 1): void {
    this.rect(x, y, t, h, c);
  }

  // Bresenham line, with a square brush of side `t` for thick strokes.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
      }
    }
  }

  // Filled triangle by scanline.
  triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: Array<[number, number, number, number]> = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.ceil(Math.min(xs[0], xs[1]));
        const hi = Math.floor(Math.max(xs[0], xs[1]));
        for (let x = lo; x <= hi; x++) this.set(x, y, c);
      }
    }
  }

  // Filled polygon (convex or concave) by scanline.
  polygon(pts: Array<[number, number]>, c: RGB): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of pts) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) {
          this.set(x, y, c);
        }
      }
    }
  }

  // Draw one glyph cell block at integer scale.
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "#") {
          this.rect(x + col * s, y + r * s, s, s, c);
        }
      }
    }
  }

  text(str: string, x: number, y: number, s: number, c: RGB): number {
    let cx = x;
    for (const ch of str) {
      this.glyph(ch, cx, y, s, c);
      cx += 6 * s;
    }
    return cx;
  }

  textWidth(str: string, s: number): number {
    return str.length * 6 * s - s;
  }

  textCentered(str: string, cx: number, y: number, s: number, c: RGB): void {
    this.text(str, cx - Math.floor(this.textWidth(str, s) / 2), y, s, c);
  }
}

// Word-wrap plain text to lines that fit `maxWidth` pixels at scale `s`.
function wrap(text: string, maxWidth: number, s: number): string[] {
  const maxChars = Math.max(1, Math.floor((maxWidth + s) / (6 * s)));
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : cur + " " + w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// Draw wrapped text; returns the y just below the last line.
function paragraph(
  cv: Canvas,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  s: number,
  c: RGB,
  lineGap = 4,
): number {
  const lines = wrap(text, maxWidth, s);
  const lh = 7 * s + lineGap;
  for (let i = 0; i < lines.length; i++) {
    cv.text(lines[i], x, y + i * lh, s, c);
  }
  return y + lines.length * lh;
}

// ---------------------------------------------------------------------------
// PNG encoder: 8-bit RGB, filter 0 on every row, zlib level 9. Deterministic:
// no timestamps, no ancillary chunks, same bytes for the same pixels.
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePng(cv: Canvas): Buffer {
  const raw = Buffer.alloc((cv.w * 3 + 1) * cv.h);
  for (let y = 0; y < cv.h; y++) {
    const off = y * (cv.w * 3 + 1);
    raw[off] = 0; // filter: none
    Buffer.from(cv.buf.buffer, y * cv.w * 3, cv.w * 3).copy(raw, off + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Small scenes, one per story. All flat shapes, drawn from scratch.
// Each takes the scene's top-left corner and its width/height.
// ---------------------------------------------------------------------------

function drawFlagScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, SKY);
  cv.circle(x + w - 52, y + 30, 18, GOLD); // sun
  // Distant hills.
  cv.polygon(
    [
      [x, y + h - 58],
      [x + 90, y + h - 92],
      [x + 190, y + h - 58],
      [x + 260, y + h - 84],
      [x + w, y + h - 58],
      [x + w, y + h],
      [x, y + h],
    ],
    GREEN,
  );
  // Ground.
  cv.rect(x, y + h - 58, w, 58, [122, 110, 84]);
  // Base building with the Fort Hood sign.
  const bx = x + 24;
  const by = y + h - 118;
  cv.rect(bx, by, 210, 60, [168, 158, 140]);
  cv.rect(bx, by - 8, 210, 8, DARK);
  for (let i = 0; i < 5; i++) {
    cv.rect(bx + 14 + i * 40, by + 14, 24, 18, BLUE);
  }
  cv.text("FORT HOOD", bx + 52, by + 38, 2, INK);
  // Flag pole and the Stars and Stripes.
  const px = x + w - 96;
  cv.rect(px, y + 26, 4, h - 84, DARK);
  const fx = px + 4;
  const fy = y + 26;
  const fw = 84;
  const fh = 48;
  for (let s = 0; s < 7; s++) {
    cv.rect(fx, fy + s * 7, fw, 7, s % 2 === 0 ? RED : [255, 255, 255]);
  }
  cv.rect(fx, fy, 34, 28, BLUE);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      cv.rect(fx + 5 + c * 8, fy + 5 + r * 8, 3, 3, [255, 255, 255]);
    }
  }
  // Fence posts along the ground.
  for (let i = 0; i < 9; i++) {
    cv.rect(x + 8 + i * 42, y + h - 44, 3, 26, DARK);
  }
  cv.hline(x + 8, y + h - 40, w - 16, DARK, 2);
}

function drawTunnelScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [96, 88, 78]); // hillside
  cv.triangle(x, y + h, x + w * 0.3, y + 6, x + w * 0.62, y + h, [70, 66, 58]);
  cv.triangle(x + w * 0.55, y + h, x + w * 0.8, y + 14, x + w, y + h, [70, 66, 58]);
  // Tunnel mouth: a dark arch (semicircle on a rectangle) that fits the
  // scene. The arc is built from points so nothing spills past the scene.
  const tw = 64;
  const tx = x + Math.floor((w - tw) / 2);
  const archTop = y + 8;
  const archR = tw / 2;
  const archCx = tx + archR;
  const archCy = archTop + archR;
  const archPts: Array<[number, number]> = [];
  for (let a = 180; a >= 0; a -= 10) {
    const rad = (a * Math.PI) / 180;
    archPts.push([
      Math.round(archCx + archR * Math.cos(rad)),
      Math.round(archCy + archR * Math.sin(rad)),
    ]);
  }
  archPts.push([tx + tw, y + h]);
  archPts.push([tx, y + h]);
  cv.polygon(archPts, [30, 30, 30]);
  // Flames inside the tunnel.
  const fy = y + h - 22;
  cv.triangle(tx + 6, fy, tx + 18, fy - 20, tx + 30, fy, ORANGE);
  cv.triangle(tx + 26, fy, tx + 38, fy - 15, tx + 50, fy, GOLD);
  cv.triangle(tx + 44, fy, tx + 54, fy - 18, tx + 60, fy, ORANGE);
  // Smoke curling out of the mouth.
  cv.circle(tx + 8, y + 6, 6, [200, 200, 200]);
  cv.circle(tx + 30, y + 2, 8, [220, 220, 220]);
  cv.circle(tx + 54, y + 6, 6, [200, 200, 200]);
  // Road and a stopped truck.
  cv.rect(x, y + h - 12, w, 12, [52, 52, 52]);
  for (let i = 0; i < 6; i++) {
    cv.rect(x + 10 + i * Math.floor(w / 6), y + h - 7, 18, 2, [255, 255, 255]);
  }
  cv.rect(x + 8, y + h - 30, 44, 18, [150, 40, 30]);
  cv.rect(x + 52, y + h - 26, 16, 14, [180, 180, 180]);
  cv.circle(x + 18, y + h - 12, 4, DARK);
  cv.circle(x + 42, y + h - 12, 4, DARK);
  cv.circle(x + 60, y + h - 12, 4, DARK);
}

function drawJetScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, SKY);
  cv.circle(x + 40, y + 16, 12, GOLD);
  // Sea.
  const seaY = y + Math.floor(h * 0.55);
  cv.rect(x, seaY, w, h - (seaY - y), SEA);
  cv.line(x + 8, seaY + 10, x + 90, seaY + 10, [255, 255, 255], 2);
  cv.line(x + 150, seaY + 22, x + 260, seaY + 22, [255, 255, 255], 2);
  cv.line(x + 300, seaY + 12, x + 420, seaY + 12, [255, 255, 255], 2);
  // F-16 silhouette, slim and nose to the right, banking down.
  const jx = x + w - 190;
  const jy = y + 14;
  cv.polygon(
    [
      [jx, jy + 18],
      [jx + 128, jy + 22],
      [jx + 148, jy + 26],
      [jx + 128, jy + 28],
      [jx + 34, jy + 28],
      [jx + 8, jy + 32],
      [jx + 22, jy + 24],
    ],
    [70, 74, 78],
  );
  cv.triangle(jx + 92, jy + 22, jx + 108, jy + 10, jx + 114, jy + 24, [70, 74, 78]);
  cv.triangle(jx + 40, jy + 28, jx + 56, jy + 40, jx + 62, jy + 28, [70, 74, 78]);
  // Faint smoke trail behind the jet.
  cv.circle(jx - 6, jy + 20, 3, [220, 220, 220]);
  cv.circle(jx - 18, jy + 18, 4, [210, 210, 210]);
  cv.circle(jx - 32, jy + 16, 3, [220, 220, 220]);
  // The unmanned rescue boat on the water.
  const bx = x + 36;
  const by = seaY + 6;
  cv.polygon(
    [
      [bx, by + 12],
      [bx + 74, by + 12],
      [bx + 62, by + 24],
      [bx + 12, by + 24],
    ],
    [210, 210, 210],
  );
  cv.line(bx + 36, by + 12, bx + 36, by - 8, DARK, 2);
  cv.circle(bx + 36, by - 10, 3, RED);
  cv.rect(bx + 8, by + 4, 20, 6, ORANGE);
  // A small orange life raft beside it.
  cv.circle(bx + 96, by + 18, 7, ORANGE);
  cv.circle(bx + 96, by + 18, 4, [255, 255, 255]);
}

function drawMineScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, SAND);
  cv.circle(x + w - 34, y + 14, 11, GOLD);
  // Desert mountains.
  cv.triangle(x, y + h, x + 70, y + 12, x + 150, y + h, [176, 138, 96]);
  cv.triangle(x + 110, y + h, x + 190, y + 22, x + 260, y + h, [158, 120, 82]);
  cv.triangle(x + 210, y + h, x + 268, y + 26, x + w, y + h, [176, 138, 96]);
  // Mine headframe.
  const hx = x + 26;
  const hy = y + h - 40;
  cv.line(hx, hy, hx + 12, y + 6, DARK, 3);
  cv.line(hx + 26, hy, hx + 14, y + 6, DARK, 3);
  cv.line(hx + 4, y + 16, hx + 22, y + 16, DARK, 2);
  cv.line(hx, hy, hx + 26, hy, DARK, 3);
  cv.line(hx + 13, y + 6, hx + 13, y - 2, DARK, 2);
  // Spoil heap.
  cv.triangle(x + w - 70, y + h, x + w - 40, y + h - 22, x + w - 10, y + h, [140, 108, 74]);
  // Ground shadow.
  cv.rect(x, y + h - 6, w, 6, [120, 96, 66]);
}

function drawRiyadhScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [226, 214, 188]); // dusk sky
  cv.circle(x + 36, y + 12, 10, GOLD);
  // Skyline: Kingdom Centre tower with its open arch.
  const tx = x + Math.floor(w * 0.42);
  cv.rect(tx, y + 8, 34, h - 8, [90, 96, 110]);
  cv.triangle(tx + 4, y + 8, tx + 17, y + 22, tx + 30, y + 8, [226, 214, 188]);
  cv.rect(tx + 14, y + 22, 6, 10, [226, 214, 188]);
  // Neighbouring towers.
  cv.rect(x + 14, y + 26, 22, h - 26, [120, 124, 132]);
  cv.rect(x + 44, y + 34, 18, h - 34, [104, 110, 120]);
  cv.rect(x + w - 70, y + 22, 26, h - 22, [120, 124, 132]);
  cv.rect(x + w - 38, y + 32, 18, h - 32, [104, 110, 120]);
  // Windows.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      cv.rect(tx + 6 + c * 14, y + 34 + r * 8, 5, 4, GOLD);
    }
  }
  // Incoming missile streak and the interceptor's burst.
  cv.line(x + w - 8, y + 4, x + w - 60, y + 26, [255, 255, 255], 2);
  cv.circle(x + w - 60, y + 26, 6, ORANGE);
  cv.circle(x + w - 60, y + 26, 3, GOLD);
  cv.circle(x + w - 76, y + 18, 5, [220, 220, 220]);
  // Ground.
  cv.rect(x, y + h - 6, w, 6, [90, 84, 70]);
}

function drawFlagsScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [232, 228, 218]);
  // Union Jack, simplified: blue field, white diagonals, red cross.
  const ux = x + 18;
  const uy = y + 10;
  const uw = 96;
  const uh = 34;
  cv.rect(ux, uy, uw, uh, [28, 48, 110]);
  cv.line(ux, uy, ux + uw, uy + uh, [255, 255, 255], 4);
  cv.line(ux + uw, uy, ux, uy + uh, [255, 255, 255], 4);
  cv.rect(ux + Math.floor(uw / 2) - 4, uy, 8, uh, [255, 255, 255]);
  cv.rect(ux, uy + Math.floor(uh / 2) - 4, uw, 8, [255, 255, 255]);
  cv.rect(ux + Math.floor(uw / 2) - 2, uy, 4, uh, [200, 16, 46]);
  cv.rect(ux, uy + Math.floor(uh / 2) - 2, uw, 4, [200, 16, 46]);
  // Ukraine: blue over yellow.
  const kx = x + w - 114;
  const ky = y + 10;
  cv.rect(kx, ky, 96, 17, [0, 91, 187]);
  cv.rect(kx, ky + 17, 96, 17, [255, 213, 0]);
  // A lectern with a microphone between the flags.
  const lx = x + Math.floor(w / 2) - 14;
  cv.rect(lx, y + h - 20, 28, 20, [90, 70, 52]);
  cv.line(lx + 14, y + h - 20, lx + 14, y + h - 34, DARK, 2);
  cv.circle(lx + 14, y + h - 36, 4, DARK);
  // Ground line.
  cv.hline(x, y + h - 2, w, DARK, 2);
}

// ---------------------------------------------------------------------------
// The page. One lead story plus five smaller stories, each with a scene,
// a headline, sourced facts and a source line naming the outlet and the
// date, Sunday 6 December 2026. All facts below were verified against
// Reuters, AP, CNN, the Wall Street Journal, CCTV/Xinhua and the Saudi
// Press Agency before this page was drawn.
// ---------------------------------------------------------------------------

interface Story {
  headline: string;
  body: string;
  source: string;
  scene: (cv: Canvas, x: number, y: number, w: number, h: number) => void;
}

const LEAD_BODY =
  "Former Army Major Nidal Hasan, who killed 13 people at Fort Hood in 2009, " +
  "was executed by a 14-soldier firing squad on Saturday. " +
  "He was pronounced dead at 1:17 p.m. local time.";

const ROW2: Story[] = [
  {
    headline: "TUNNEL FIRE KILLS 26 IN CHINA",
    body:
      "A truck tyre caught fire in the Jikeng Tunnel in Fujian, trapping a bus " +
      "behind it. Twenty-six people died and 10 were hurt, state media said.",
    source: "CCTV, Xinhua, AFP - 6 December 2026",
    scene: drawTunnelScene,
  },
  {
    headline: "F-16 DOWN NEAR HORMUZ; PILOT SAVED BY DRONE BOAT",
    body:
      "A U.S. F-16 went down near the Strait of Hormuz on Friday. The pilot " +
      "ejected and was picked up by an unmanned boat. The cause is under inquiry.",
    source: "CNN, Reuters, CENTCOM - 6 December 2026",
    scene: drawJetScene,
  },
];

const ROW3: Story[] = [
  {
    headline: "GUNMEN STORM PAKISTAN MINE",
    body:
      "Militants seized hostages at Barrick's Reko Diq mine in Balochistan. " +
      "Eight died, three of them foreigners.",
    source: "AP, CNN - 6 December 2026",
    scene: drawMineScene,
  },
  {
    headline: "SAUDI HITS BACK AT HOUTHI THREAT",
    body:
      "The coalition launched a 'decisive military response' after Houthi " +
      "missiles and drones hit Riyadh and a Red Sea port.",
    source: "Reuters - 6 December 2026",
    scene: drawRiyadhScene,
  },
  {
    headline: "MI6: 600,000 RUSSIANS KILLED",
    body:
      "MI6 chief Blaise Metreweli told the Doha Forum that over 600,000 " +
      "Russian troops have been killed in Ukraine.",
    source: "CNN, AP - 6 December 2026",
    scene: drawFlagsScene,
  },
];

function drawPage(): Canvas {
  const W = 1024;
  const H = 1024;
  const cv = new Canvas(W, H, PAPER);

  // Outer double border.
  cv.hline(10, 10, W - 20, INK, 3);
  cv.hline(10, H - 13, W - 20, INK, 3);
  cv.vline(10, 10, H - 20, INK, 3);
  cv.vline(W - 13, 10, H - 20, INK, 3);
  cv.hline(18, 18, W - 36, LIGHT_GREY, 1);
  cv.hline(18, H - 19, W - 36, LIGHT_GREY, 1);
  cv.vline(18, 18, H - 36, LIGHT_GREY, 1);
  cv.vline(W - 19, 18, H - 36, LIGHT_GREY, 1);

  // ---- Masthead ------------------------------------------------------------
  cv.textCentered("THE WORLD TODAY", W / 2, 28, 8, INK);
  cv.hline(28, 94, W - 56, RED, 3);
  cv.hline(28, 99, W - 56, INK, 1);
  cv.text("SUNDAY 6 DECEMBER 2026", 28, 106, 2, INK);
  const rightTag = "WORLD NEWS IN ONE PAGE";
  cv.text(rightTag, W - 28 - cv.textWidth(rightTag, 2), 106, 2, INK);
  cv.hline(28, 126, W - 56, INK, 2);

  // ---- Lead story ----------------------------------------------------------
  const leadX = 28;
  const leadW = 572;
  cv.rect(leadX, 142, 8, 8, RED);
  cv.text("UNITED STATES - FIRST EXECUTION SINCE 1961", leadX + 16, 140, 2, RED);
  let y = 166;
  for (const line of wrap("HASAN EXECUTED BY FIRING SQUAD AT FORT HOOD", leadW, 5)) {
    cv.text(line, leadX, y, 5, INK);
    y += 7 * 5 + 6;
  }
  paragraph(cv, LEAD_BODY, leadX, 296, leadW, 3, INK, 5);
  cv.text("Reuters, AP, CNN - 6 December 2026", leadX, 460, 2, GREY);

  // Lead illustration, caption and fact box on the right.
  const illX = 624;
  const illW = 372;
  drawFlagScene(cv, illX, 142, illW, 210);
  paragraph(
    cv,
    "The flag over Fort Hood, Texas, where the sentence was carried out. (Illustration)",
    illX,
    360,
    illW,
    2,
    INK,
    4,
  );
  cv.rect(illX, 424, illW, 64, INK);
  cv.rect(illX + 1, 425, illW - 2, 62, PAPER);
  paragraph(
    cv,
    "14 soldiers in the squad. 4 live rounds, 9 blanks. 55 victims and family saw it.",
    illX + 8,
    432,
    illW - 16,
    2,
    INK,
    4,
  );

  // ---- Divider -------------------------------------------------------------
  cv.hline(28, 500, W - 56, INK, 3);

  // ---- Row 2: two stories --------------------------------------------------
  const row2Y = 512;
  const cardW2 = 472;
  for (let i = 0; i < ROW2.length; i++) {
    const s = ROW2[i];
    const x = 28 + i * (cardW2 + 24);
    s.scene(cv, x, row2Y, cardW2, 70);
    let hy = row2Y + 78;
    for (const line of wrap(s.headline, cardW2, 3)) {
      cv.text(line, x, hy, 3, INK);
      hy += 7 * 3 + 6;
    }
    paragraph(cv, s.body, x, row2Y + 138, cardW2, 2, INK, 4);
    cv.text(s.source, x, row2Y + 216, 2, GREY);
    if (i === 0) cv.vline(x + cardW2 + 12, row2Y, 232, LIGHT_GREY, 1);
  }

  // ---- Divider -------------------------------------------------------------
  cv.hline(28, 752, W - 56, INK, 1);

  // ---- Row 3: three stories ------------------------------------------------
  const row3Y = 764;
  const cardW3 = 308;
  for (let i = 0; i < ROW3.length; i++) {
    const s = ROW3[i];
    const x = 28 + i * (cardW3 + 22);
    s.scene(cv, x, row3Y, cardW3, 55);
    let hy = row3Y + 63;
    for (const line of wrap(s.headline, cardW3, 3)) {
      cv.text(line, x, hy, 3, INK);
      hy += 7 * 3 + 6;
    }
    paragraph(cv, s.body, x, row3Y + 125, cardW3, 2, INK, 4);
    cv.text(s.source, x, row3Y + 220, 2, GREY);
    if (i < 2) cv.vline(x + cardW3 + 11, row3Y, 236, LIGHT_GREY, 1);
  }

  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outPath = path.join(outDir, "entry.png");
  fs.mkdirSync(outDir, { recursive: true });
  const png = encodePng(drawPage());
  fs.writeFileSync(outPath, png);
  // eslint-disable-next-line no-console
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
}

main();
