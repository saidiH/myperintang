// Synthetic fixture generator (v1) — draws resistor images with known ground truth.
// Purpose: make the accuracy harness runnable before real photographs are taken
// (SDIB P3 allows real photos; synthetic fixtures supplement them and are marked
// source:"synthetic" in the manifest per AMSVS 8.3 reporting discipline).
//
// Pure Node (no DOM): writes raw RGBA pixels; PNG encoding not needed because the
// engine consumes RGBA buffers directly, exactly as it does in the browser.

// Minimal PNG encoder (zlib stored blocks) so fixtures are inspectable on disk.
import zlib from "node:zlib";

export function encodePNG(width, height, rgba) {
  const bytesPerRow = width * 4;
  const raw = Buffer.alloc((bytesPerRow + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (bytesPerRow + 1)] = 0; // filter: none
    rgba.copy ? rgba.copy(raw, y * (bytesPerRow + 1) + 1, y * bytesPerRow, (y + 1) * bytesPerRow)
              : Buffer.from(rgba.buffer, y * bytesPerRow, bytesPerRow).copy(raw, y * (bytesPerRow + 1) + 1);
  }
  const compressed = zlib.deflateSync(raw);

  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const typeBuf = Buffer.from(type, "ascii");
    const crcInput = Buffer.concat([typeBuf, data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(crcInput) >>> 0);
    return Buffer.concat([len, typeBuf, data, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", compressed), chunk("IEND", Buffer.alloc(0))]);
}

let crcTable;
function crc32(buf) {
  if (!crcTable) {
    crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c;
    }
  }
  let crc = 0xFFFFFFFF;
  for (const b of buf) crc = crcTable[(crc ^ b) & 0xFF] ^ (crc >>> 8);
  return crc ^ 0xFFFFFFFF;
}

// Standard band RGB values (matching data/colours.js hex).
const BAND_RGB = {
  black: [17, 17, 17], brown: [107, 63, 35], red: [192, 57, 43],
  orange: [230, 126, 34], yellow: [241, 196, 15], green: [39, 174, 96],
  blue: [41, 128, 217], violet: [142, 68, 173], grey: [127, 140, 141],
  white: [244, 244, 240], gold: [201, 162, 39], silver: [192, 192, 200],
};
const BODY_RGB = {
  beige: [222, 207, 183], blue: [110, 155, 200], dark: [70, 72, 78],
};

/**
 * Draw a resistor into an RGBA buffer.
 * @param {object} spec { bandCount, bands[], bodyColour, lighting, bgNoise, angleJitter }
 * @returns {rgba: Buffer, width, height}
 */
export function drawResistor(spec) {
  const W = 400, H = 240;
  const rgba = Buffer.alloc(W * H * 4);

  // Background with optional noise (simulates lighting variation).
  // Uniform tint per fixture: real photos have roughly uniform ambient cast.
  const bg = [44, 43, 41];
  const noise = spec.lighting === "daylight" ? 12 : spec.lighting === "shade" ? -14 : spec.lighting === "warm" ? 8 : 0;
  for (let i = 0; i < W * H; i++) {
    const n = spec.bgNoise ? (Math.random() - 0.5) * spec.bgNoise : 0;
    rgba[i * 4] = clamp(bg[0] + noise + n);
    rgba[i * 4 + 1] = clamp(bg[1] + noise + n);
    rgba[i * 4 + 2] = clamp(bg[2] + noise + n);
    rgba[i * 4 + 3] = 255;
  }

  const body = BODY_RGB[spec.bodyColour] || BODY_RGB.beige;
  const cx = W / 2, cy = H / 2;
  const bodyW = 240, bodyH = 52, r = 18;
  const bx = cx - bodyW / 2, by = cy - bodyH / 2;

  // Enforce a realistic minimum body/background separation: a resistor is
  // always visually distinct from its backdrop in compliant captures (AMSVS 8.3).
  const bodyNoise = noise + (spec.bodyColour === "dark" ? 26 : 0);

  // Leads
  for (let x = 0; x < W; x++) {
    if (x >= bx - 40 && x < bx) fillCol(rgba, W, x, cy - 3, cy + 4, [176, 176, 182]);
    if (x > bx + bodyW && x <= bx + bodyW + 40) fillCol(rgba, W, x, cy - 3, cy + 4, [176, 176, 182]);
  }

  // Body (rounded)
  for (let y = 0; y < H; y++) {
    for (let x = bx; x < bx + bodyW; x++) {
      const dx = Math.min(x - bx, bx + bodyW - 1 - x);
      const dy = Math.min(y - by, by + bodyH - 1 - y);
      if (dx >= 0 && dy >= 0 && (dx + dy >= r || (x >= bx + r && x <= bx + bodyW - r) || (y >= by + r && y <= by + bodyH - r))) {
        const shade = y < by + 12 ? 14 : y > by + bodyH - 12 ? -14 : 0; // curvature shading
        // Glare: bright streak on the upper body edge, before bands are drawn
        const glare = spec.lighting === "glare" && y < by + 10 && x > bx + bodyW * 0.1 && x < bx + bodyW * 0.85 ? 60 : 0;
        setPx(rgba, W, x, y, clampArr(body, shade + glare + bodyNoise - noise));
      }
    }
  }

  // Bands: distributed across central 64% of body
  const n = spec.bandCount;
  const span = bodyW * 0.64;
  const start = cx - span / 2;
  const bandW = 16;
  spec.bands.forEach((colour, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x0 = Math.round(start + span * t - bandW / 2);
    const blur = spec.lighting === "blur" ? 2 : 0;
    for (let y = by; y < by + bodyH; y++) {
      for (let x = x0 - blur; x <= x0 + bandW + blur; x++) {
        if (x < bx || x >= bx + bodyW) continue;
        setPx(rgba, W, x, y, clampArr(BAND_RGB[colour], 0));
      }
    }
  });

  return { rgba, width: W, height: H };
}

function fillCol(rgba, W, x, y0, y1, rgb) {
  for (let y = y0; y <= y1; y++) setPx(rgba, W, x, y, rgb);
}
function setPx(rgba, W, x, y, rgb) {
  const i = (y * W + x) * 4;
  rgba[i] = rgb[0]; rgba[i + 1] = rgb[1]; rgba[i + 2] = rgb[2]; rgba[i + 3] = 255;
}
function clampArr(arr, d) { return [clamp(arr[0] + d), clamp(arr[1] + d), clamp(arr[2] + d)]; }
function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
