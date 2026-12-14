#!/usr/bin/env node
/**
 * Zero-dependency PWA icon generator for Internship Compass.
 * Renders the brand compass identity (Deep Forest #214C3A, Warm Cream #F7F5EF,
 * Terracotta #D47A58, Soft Sage #E6EEE7) with 4x4 supersampled anti-aliasing
 * and encodes valid RGBA PNG files using Node's built-in zlib.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

const COLORS = {
  forest: [0x21, 0x4c, 0x3a, 0xff], // #214C3A
  cream: [0xf7, 0xf5, 0xef, 0xff],  // #F7F5EF
  sage: [0xe6, 0xee, 0xe7, 0xff],   // #E6EEE7
  terracotta: [0xd4, 0x7a, 0x58, 0xff], // #D47A58
  white: [0xff, 0xff, 0xff, 0xff],  // #FFFFFF
};

// Precompute CRC32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter type 0 (None)
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const idat = pngChunk('IDAT', compressed);
  const iend = pngChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, pngChunk('IHDR', ihdr), idat, iend]);
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Sample the Internship Compass emblem at normalised coordinates (nx, ny) in [0, 1].
 * Matches CompassLogo identity:
 *  - Full-bleed Deep Forest (#214C3A) background
 *  - Cream (#F7F5EF) outer compass ring
 *  - Subtle Soft Sage (#E6EEE7) inner compass dial accent / cardinal ticks
 *  - Two-tone diamond needle (Cream #F7F5EF north, Terracotta #D47A58 south)
 *  - Crisp center pivot pin
 */
function sampleIconColor(nx, ny, safeScale = 1.0) {
  const cx = 0.5;
  const cy = 0.5;
  const dx = (nx - cx) / safeScale;
  const dy = (ny - cy) / safeScale;
  const dist = Math.hypot(dx, dy);

  // Rotate slightly (-28 deg) or keep classic upright compass needle matching CompassLogo
  // CompassLogo uses upright diamond needle pointing North/South with subtle diagonal trail
  // North needle polygon (in logo coordinates centred at 0,0, radius ~0.36)
  const northNeedle = [
    [0, -0.255],
    [0.095, 0.0],
    [0, -0.052],
    [-0.095, 0.0],
  ];
  const southNeedle = [
    [0, 0.255],
    [0.095, 0.0],
    [0, 0.052],
    [-0.095, 0.0],
  ];

  // Center pivot pin
  if (dist <= 0.036) {
    return COLORS.forest;
  }
  if (dist <= 0.054) {
    return COLORS.white;
  }

  // Compass needle
  if (pointInPolygon(dx, dy, northNeedle)) {
    return COLORS.cream;
  }
  if (pointInPolygon(dx, dy, southNeedle)) {
    return COLORS.terracotta;
  }

  // Four subtle cardinal tick marks inside the ring
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (
    (absX < 0.014 && dist >= 0.295 && dist <= 0.345) ||
    (absY < 0.014 && dist >= 0.295 && dist <= 0.345)
  ) {
    return COLORS.cream;
  }

  // Outer compass ring (Cream)
  if (dist >= 0.345 && dist <= 0.395) {
    return COLORS.cream;
  }

  // Subtle terracotta highlight arc at north-east quadrant edge
  const angle = Math.atan2(dy, dx);
  if (
    dist >= 0.345 &&
    dist <= 0.395 &&
    angle >= -Math.PI * 0.4 &&
    angle <= -Math.PI * 0.1
  ) {
    return COLORS.terracotta;
  }

  // Deep forest background
  return COLORS.forest;
}

function renderIcon(size, safeScale) {
  const rgba = Buffer.alloc(size * size * 4);
  const sub = 4; // 4x4 supersampling (16 samples per pixel)
  const invTotal = 1 / (sub * sub);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      for (let sy = 0; sy < sub; sy += 1) {
        const ny = (y + (sy + 0.5) / sub) / size;
        for (let sx = 0; sx < sub; sx += 1) {
          const nx = (x + (sx + 0.5) / sub) / size;
          const col = sampleIconColor(nx, ny, safeScale);
          r += col[0];
          g += col[1];
          b += col[2];
          a += col[3];
        }
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(r * invTotal);
      rgba[idx + 1] = Math.round(g * invTotal);
      rgba[idx + 2] = Math.round(b * invTotal);
      rgba[idx + 3] = Math.round(a * invTotal);
    }
  }

  return encodePng(size, size, rgba);
}

function readPngDimensions(buf) {
  const magic = buf.subarray(0, 8).toString('hex');
  if (magic !== '89504e470d0a1a0a') {
    throw new Error('Invalid PNG signature');
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

const specs = [
  { filename: 'icon-192.png', size: 192, safeScale: 0.96 },
  { filename: 'icon-512.png', size: 512, safeScale: 0.96 },
  // Maskable keeps logo inside central ~72% safe zone (0.72 * 0.79 diameter) with full-bleed background
  { filename: 'icon-maskable-512.png', size: 512, safeScale: 0.74 },
  { filename: 'apple-touch-icon.png', size: 180, safeScale: 0.92 },
];

fs.mkdirSync(PUBLIC_DIR, { recursive: true });

for (const spec of specs) {
  const pngBuffer = renderIcon(spec.size, spec.safeScale);
  const outPath = path.join(PUBLIC_DIR, spec.filename);
  fs.writeFileSync(outPath, pngBuffer);
  const verified = readPngDimensions(fs.readFileSync(outPath));
  if (verified.width !== spec.size || verified.height !== spec.size) {
    throw new Error(`Dimension mismatch for ${spec.filename}`);
  }
  console.log(
    `Generated ${spec.filename}: ${verified.width}x${verified.height} (${pngBuffer.length} bytes)`
  );
}

// Generate matching public/favicon.svg
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <rect width="32" height="32" rx="8" fill="#214C3A"/>
  <circle cx="16" cy="16" r="11.5" stroke="#F7F5EF" stroke-width="1.8"/>
  <polygon points="16,8 18.9,16 16,14.4 13.1,16" fill="#F7F5EF"/>
  <polygon points="16,24 18.9,16 16,17.6 13.1,16" fill="#D47A58"/>
  <circle cx="16" cy="16" r="1.4" fill="#FFFFFF" stroke="#214C3A" stroke-width="0.9"/>
</svg>
`;
fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), faviconSvg);
console.log(`Generated favicon.svg (${Buffer.byteLength(faviconSvg)} bytes)`);
