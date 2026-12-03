/* Zero-dependency PNG encoder & Hi-Bit pixel-art sculpting library for tools/build_assets.js */
'use strict';
const zlib = require('zlib');

/* ---------- CRC32 & PNG Encoder ---------- */
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    const rowOff = y * (1 + w * 4);
    raw[rowOff] = 0; // filter None
    rgba.copy ? rgba.copy(raw, rowOff + 1, y * w * 4, (y + 1) * w * 4)
      : Buffer.from(rgba.subarray(y * w * 4, (y + 1) * w * 4)).copy(raw, rowOff + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/* ---------- Color & Hue-Shifted Ramp Helpers ---------- */
function hex2rgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = Array.isArray(a) ? a : hex2rgb(a);
  const B = Array.isArray(b) ? b : hex2rgb(b);
  return [
    Math.round(A[0] + (B[0] - A[0]) * t),
    Math.round(A[1] + (B[1] - A[1]) * t),
    Math.round(A[2] + (B[2] - A[2]) * t),
  ];
}
/** Hue-shifted Hi-Bit ramp: warm highlights (#fff1cf), cool indigo-plum shadows (#231838) */
function makeRamp(baseHex, hiTarget, shTarget) {
  const base = hex2rgb(baseHex);
  const warm = hiTarget ? hex2rgb(hiTarget) : [255, 241, 207];
  const cool = shTarget ? hex2rgb(shTarget) : [35, 24, 56];
  return {
    hi2: mix(base, warm, 0.48),
    hi1: mix(base, warm, 0.24),
    mid: base,
    sh1: mix(base, cool, 0.34),
    sh2: mix(base, cool, 0.62),
    out: mix(base, [24, 18, 34], 0.80),
    outHi: mix(base, [38, 28, 52], 0.62),
  };
}

/* ---------- Hi-Bit Pixel Buffer ---------- */
class PixBuf {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = Buffer.alloc(w * h * 4);
  }

  set(x, y, rgb, a) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const alpha = a !== undefined ? a : 255;
    if (alpha === 255) {
      this.d[i] = rgb[0];
      this.d[i + 1] = rgb[1];
      this.d[i + 2] = rgb[2];
      this.d[i + 3] = 255;
    } else if (alpha > 0) {
      const sa = alpha / 255;
      const da = this.d[i + 3] / 255;
      const oa = sa + da * (1 - sa);
      if (oa > 0) {
        this.d[i] = Math.round((rgb[0] * sa + this.d[i] * da * (1 - sa)) / oa);
        this.d[i + 1] = Math.round((rgb[1] * sa + this.d[i + 1] * da * (1 - sa)) / oa);
        this.d[i + 2] = Math.round((rgb[2] * sa + this.d[i + 2] * da * (1 - sa)) / oa);
        this.d[i + 3] = Math.round(oa * 255);
      }
    }
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    if (this.d[i + 3] < 20) return null;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }

  rect(x, y, w, h, rgb) {
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) this.set(px, py, rgb);
    }
  }

  /** Checkerboard or 2x2 dither between two colors */
  ditherRect(x, y, w, h, rgbA, rgbB, mode) {
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = x0 + Math.round(w), y1 = y0 + Math.round(h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const useB = mode === 'sparse'
          ? (((px + py * 2) & 3) === 0 && ((px ^ py) & 1) === 1)
          : ((px + py) & 1) === 1;
        this.set(px, py, useB ? rgbB : rgbA);
      }
    }
  }

  /** Filled ellipse with optional top-left directional ramp shading */
  ellipse(cx, cy, rx, ry, colOrRamp) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const isRamp = colOrRamp && colOrRamp.mid;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const nx = (px - cx) / rx, ny = (py - cy) / ry;
        if (nx * nx + ny * ny <= 1.0) {
          if (!isRamp) {
            this.set(px, py, colOrRamp);
          } else {
            const light = (-nx * 0.55 - ny * 0.65);
            const col = light > 0.42 ? colOrRamp.hi2
              : light > 0.12 ? colOrRamp.hi1
              : light > -0.22 ? colOrRamp.mid
              : light > -0.52 ? colOrRamp.sh1 : colOrRamp.sh2;
            this.set(px, py, col);
          }
        }
      }
    }
  }

  /** Sculpted tapered limb / capsule from (x0,y0) with radius r0 to (x1,y1) with radius r1 */
  capsule(x0, y0, r0, x1, y1, r1, ramp) {
    const minX = Math.floor(Math.min(x0 - r0, x1 - r1)) - 1;
    const maxX = Math.ceil(Math.max(x0 + r0, x1 + r1)) + 1;
    const minY = Math.floor(Math.min(y0 - r0, y1 - r1)) - 1;
    const maxY = Math.ceil(Math.max(y0 + r0, y1 + r1)) + 1;
    const vx = x1 - x0, vy = y1 - y0;
    const len2 = vx * vx + vy * vy || 1;
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        let t = ((px - x0) * vx + (py - y0) * vy) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = x0 + vx * t, cy = y0 + vy * t;
        const r = r0 + (r1 - r0) * t;
        const dx = px - cx, dy = py - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r * r) {
          if (!ramp.mid) {
            this.set(px, py, ramp);
          } else {
            const nx = dx / (r || 1), ny = dy / (r || 1);
            const light = -nx * 0.65 - ny * 0.45 - (t - 0.5) * 0.25;
            const col = light > 0.48 ? ramp.hi1
              : light > -0.15 ? ramp.mid
              : light > -0.5 ? ramp.sh1 : ramp.sh2;
            this.set(px, py, col);
          }
        }
      }
    }
  }

  /** Filled polygon (scanline) */
  poly(pts, rgb) {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) {
        if (xs[i + 1] === undefined) break;
        const xStart = Math.round(xs[i]), xEnd = Math.round(xs[i + 1]);
        for (let px = xStart; px <= xEnd; px++) this.set(px, y, rgb);
      }
    }
  }

  /** Blit another PixBuf into this one */
  blit(src, dx, dy) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const c = src.get(x, y);
        if (c) this.set(dx + x, dy + y, c, c[3]);
      }
    }
  }

  /** Selective outlining (sel-out): derives dark outline color from adjacent pixel,
   *  slightly warmer/lighter on top-left lit edges and deep cool plum on bottom-right! */
  applySelOut() {
    const out = Buffer.from(this.d);
    const dirs = [[0, -1], [-1, 0], [1, 0], [0, 1]];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const idx = (y * this.w + x) * 4;
        if (this.d[idx + 3] >= 20) continue;
        let sample = null, topLit = false;
        for (let k = 0; k < 4; k++) {
          const nx = x + dirs[k][0], ny = y + dirs[k][1];
          const c = this.get(nx, ny);
          if (c) {
            sample = c;
            // Pixel sits ABOVE or LEFT of a solid pixel -> top-left lit edge
            if (k >= 2) topLit = true;
            break;
          }
        }
        if (sample) {
          const darkCol = topLit
            ? mix(sample, [36, 26, 52], 0.68)
            : mix(sample, [22, 16, 32], 0.84);
          out[idx] = darkCol[0];
          out[idx + 1] = darkCol[1];
          out[idx + 2] = darkCol[2];
          out[idx + 3] = 255;
        }
      }
    }
    this.d = out;
  }

  toPNG() {
    return encodePNG(this.w, this.h, this.d);
  }
}

module.exports = { PixBuf, hex2rgb, mix, makeRamp, encodePNG };
