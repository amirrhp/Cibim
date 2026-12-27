#!/usr/bin/env node
/**
 * Generate Cibim PNG icons/splash from the design in assets/icon.svg.
 *
 * Pure Node, zero dependencies (only node:zlib + node:fs) so it runs
 * anywhere Node runs — including EAS build machines, where python3
 * has no pip. Binary assets are NOT committed to git (repo stays
 * text-only); run once after cloning and before any EAS/store build:
 *
 *     node scripts/generate-icons.mjs
 *
 * Outputs (gitignored): assets/icon.png, splash-icon.png, favicon.png,
 * android-icon-{foreground,background,monochrome}.png
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
// Emir's logo palette (2026-12-27): navy pocket, crimson band, gold coin.
const NAVY = [18, 39, 90, 255]; // #12275A
const CRIMSON = [166, 25, 46, 255]; // #A6192E
const GOLD = [227, 179, 65, 255]; // #E3B341
const GOLD_DARK = [184, 134, 11, 255];
const WHITE = [255, 255, 255, 255];
const TRANSPARENT = [0, 0, 0, 0];

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** Encode raw RGBA pixels (width*height*4) as a PNG buffer. */
function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------- drawing
// Shapes are evaluated in the 1024x1024 design space of assets/icon.svg
// with supersampling for anti-aliased edges.

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** Logo mark in 1024 design space, approximating assets/icon.svg. */
function inPocketBody(x, y) {
  if (x < 172 || x > 852 || y < 360) return false;
  if (y <= 610) return true;
  return ((x - 512) / 340) ** 2 + ((y - 610) / 260) ** 2 <= 1;
}
function inBand(x, y) {
  // crimson trapezoid band across pocket top, V bottom edge
  if (!inPocketBody(x, y) || y > 640) return false;
  const vEdge = 450 + (1 - Math.abs(x - 512) / 340) * 190;
  return y <= vEdge;
}
function inCoin(x, y) { return Math.hypot(x - 512, y - 350) <= 150; }
function inCoinRing(x, y) { const d = Math.hypot(x - 512, y - 350); return d <= 125 && d >= 104; }
function inFold(x, y) {
  // navy fold wrapping coin bottom
  return x >= 362 && x <= 662 && y >= 430 && y <= 560 &&
    Math.hypot((x - 512) / 150, (y - 430) / 130) <= 1.15 && y >= 430 + Math.abs(x - 512) * 0.25;
}
function logoShade(x, y) {
  if (inFold(x, y)) return NAVY;
  if (inCoinRing(x, y)) return GOLD_DARK;
  if (inCoin(x, y)) return GOLD;
  if (inBand(x, y)) {
    const vEdge = 450 + (1 - Math.abs(x - 512) / 340) * 190;
    return Math.abs(y - vEdge) <= 9 ? GOLD : CRIMSON;
  }
  if (inPocketBody(x, y)) return NAVY;
  return TRANSPARENT;
}
function inMark(x, y) { return logoShade(x, y) !== TRANSPARENT; }

function inRoundedRect(x, y) {
  const r = 224;
  const cx = Math.max(r, Math.min(1024 - r, x));
  const cy = Math.max(r, Math.min(1024 - r, y));
  return Math.hypot(x - cx, y - cy) <= r;
}

/**
 * Render `size`x`size` RGBA. `shade(x, y)` receives design-space
 * coordinates (0..1024) and returns an [r,g,b,a] color.
 */
function render(size, shade) {
  const ss = size <= 64 ? 8 : 3; // supersamples per axis
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const x = ((px + (sx + 0.5) / ss) / size) * 1024;
          const y = ((py + (sy + 0.5) / ss) / size) * 1024;
          const [cr, cg, cb, ca] = shade(x, y);
          // premultiply so transparent pixels don't bleed black
          r += cr * ca; g += cg * ca; b += cb * ca; a += ca;
        }
      }
      const i = (py * size + px) * 4;
      if (a > 0) {
        rgba[i] = Math.round(r / a);
        rgba[i + 1] = Math.round(g / a);
        rgba[i + 2] = Math.round(b / a);
      }
      rgba[i + 3] = Math.round(a / (ss * ss));
    }
  }
  return rgba;
}

const iconShade = (x, y) => {
  const c = logoShade(x, y);
  return c !== TRANSPARENT ? c : inRoundedRect(x, y) ? WHITE : TRANSPARENT;
};

// Adaptive-icon foreground: mark inside the safe zone (66%), transparent bg.
const foregroundShade = (x, y) => {
  const dx = (x - 512) / 0.66 + 512;
  const dy = (y - 512) / 0.66 + 512;
  return logoShade(dx, dy);
};

function save(name, size, shade) {
  writeFileSync(join(ASSETS, name), encodePng(size, size, render(size, shade)));
}

mkdirSync(ASSETS, { recursive: true });
save("icon.png", 1024, iconShade);
save("splash-icon.png", 512, iconShade);
save("favicon.png", 48, iconShade);
save("android-icon-foreground.png", 1024, foregroundShade);
save("android-icon-background.png", 1024, () => WHITE);
save("android-icon-monochrome.png", 1024, (x, y) => {
  const dx = (x - 512) / 0.66 + 512, dy = (y - 512) / 0.66 + 512;
  return inMark(dx, dy) ? NAVY : TRANSPARENT;
});
console.log(`icons written to ${ASSETS}`);
