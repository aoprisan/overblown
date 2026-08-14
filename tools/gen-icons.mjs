// Generates the PWA icon set into public/.
//
// PLAN.md asked for "generate icon set from a single SVG source". There is no
// dependency-free way to rasterize SVG in node, and CLAUDE.md forbids adding
// dependencies without asking, so the single source is ICON below — one spec,
// drawn procedurally at every size. The shape mirrors drawBubble() in the
// prototype: translucent disc, thick ring, offset specular highlight.
//
// Run: node tools/gen-icons.mjs

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

/* ---------- the single icon source ---------- */
const ICON = {
  ink: [3, 20, 28],        // --ink
  deep: [10, 39, 51],      // --deep
  mid: [6, 32, 41],
  bubble: [70, 232, 214],  // --glacial
  // radius of the bubble ring, as a fraction of icon size
  ringR: 0.30,
  // maskable icons must keep content inside the middle 80%, so shrink the ring
  ringRMaskable: 0.24,
};

/* ---------- PNG encoding (no deps) ---------- */
const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // colour type: RGBA
  // 10..12 = compression, filter, interlace — all 0

  const stride = w * 4;
  const raw = Buffer.alloc(h * (stride + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- drawing ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// analytic 1px-feather coverage, so we get clean edges without supersampling
const discCov = (d, r) => clamp01(0.5 - (d - r));
const ringCov = (d, r, hw) => clamp01(0.5 + (hw - Math.abs(d - r)));

function gradient(t) {
  // matches makeBg(): deep -> mid -> ink
  if (t < 0.55) {
    const k = t / 0.55;
    return ICON.deep.map((c, i) => lerp(c, ICON.mid[i], k));
  }
  const k = (t - 0.55) / 0.45;
  return ICON.mid.map((c, i) => lerp(c, ICON.ink[i], k));
}

function over(dst, i, rgb, a) {
  if (a <= 0) return;
  dst[i] = lerp(dst[i], rgb[0], a);
  dst[i + 1] = lerp(dst[i + 1], rgb[1], a);
  dst[i + 2] = lerp(dst[i + 2], rgb[2], a);
}

function render(size, maskable) {
  const px = new Float64Array(size * size * 4);
  const c = size / 2;
  const R = size * (maskable ? ICON.ringRMaskable : ICON.ringR);
  const lw = Math.max(1.5, R * 0.16);
  const specR = R * 0.17;
  const specX = c - R * 0.35;
  const specY = c - R * 0.4;
  const bgMax = size * 0.72;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const d = Math.hypot(dx, dy);

      const bg = gradient(clamp01(d / bgMax));
      px[i] = bg[0]; px[i + 1] = bg[1]; px[i + 2] = bg[2]; px[i + 3] = 255;

      // translucent interior, then the ring, then the specular dot
      over(px, i, ICON.bubble, discCov(d, R) * 0.16);
      over(px, i, ICON.bubble, ringCov(d, R, lw / 2));
      over(px, i, [255, 255, 255],
        discCov(Math.hypot(x + 0.5 - specX, y + 0.5 - specY), specR) * 0.55);
    }
  }

  const out = Buffer.alloc(size * size * 4);
  for (let i = 0; i < px.length; i++) out[i] = Math.round(clamp01(px[i] / 255) * 255);
  return encodePng(size, size, out);
}

/* ---------- emit ---------- */
mkdirSync(OUT, { recursive: true });
const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true], // iOS crops corners, so use the safe layout
];

for (const [name, size, maskable] of targets) {
  const buf = render(size, maskable);
  writeFileSync(join(OUT, name), buf);
  console.log(`${name.padEnd(24)} ${size}x${size}  ${(buf.length / 1024).toFixed(1)} KB`);
}
