/**
 * Generates the PWA PNG icons procedurally (no image dependencies).
 * Run: node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '..', 'public', 'icons');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer) => {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
};

const encodePng = (size, rgba) => {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const mix = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const shade = (nx, ny) => {
  // Radial background glow.
  const dist = Math.hypot(nx, ny);
  const glow = clamp01(1 - dist / 0.85);
  let r = mix(4, 16, glow);
  let g = mix(6, 30, glow);
  let b = mix(15, 68, glow);

  const ringOuter = 0.4;
  const ringInner = 0.345;
  const edge = 0.012;
  if (dist < ringOuter + edge && dist > ringInner - edge) {
    const k = clamp01(1 - Math.abs(dist - (ringOuter + ringInner) / 2) / ((ringOuter - ringInner) / 2 + edge));
    const cyan = clamp01(k);
    r = mix(r, 57, cyan);
    g = mix(g, 232, cyan);
    b = mix(b, 255, cyan);
  }

  // Purple accent arc on the upper-left.
  const angle = Math.atan2(ny, nx);
  if (dist > 0.235 && dist < 0.31 && angle > -2.6 && angle < -0.6) {
    r = mix(r, 157, 0.85);
    g = mix(g, 77, 0.85);
    b = mix(b, 255, 1);
  }

  const core = clamp01(1 - dist / 0.16);
  if (core > 0) {
    const k = Math.pow(core, 0.55);
    r = mix(r, 235, k);
    g = mix(g, 250, k);
    b = mix(b, 255, k);
  }

  return [r, g, b, 255];
};

const makeIcon = (size) => {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x + 0.5) / size * 2 - 1;
      const ny = (y + 0.5) / size * 2 - 1;
      const [r, g, b, a] = shade(nx, ny);
      const index = (y * size + x) * 4;
      rgba[index] = r;
      rgba[index + 1] = g;
      rgba[index + 2] = b;
      rgba[index + 3] = a;
    }
  }
  return encodePng(size, rgba);
};

mkdirSync(outDir, { recursive: true });
for (const size of [192, 512]) {
  const file = resolve(outDir, `icon-${size}.png`);
  writeFileSync(file, makeIcon(size));
  console.log(`wrote ${file}`);
}
