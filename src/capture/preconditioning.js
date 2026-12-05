// Image preconditioning per SDDD 4.1.5: downscale + framing pre-check.
import { config } from "../core/config.js";

function medianRGB(samples) {
  if (!samples.length) return [0, 0, 0];
  const med = ch => {
    const s = samples.map(x => x[ch]).sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  return [med(0), med(1), med(2)];
}

function colourDist(a, b) {
  const dr = (a[0] - b[0]) / 255, dg = (a[1] - b[1]) / 255, db = (a[2] - b[2]) / 255;
  return Math.sqrt(0.3 * dr * dr + 0.45 * dg * dg + 0.25 * db * db);
}

/**
 * @param {HTMLCanvasElement} canvas raw capture
 * @returns {{ image: {data: Uint8ClampedArray, width, height}, precheck: {pass, code?} }}
 */
export function conditionImage(canvas) {
  const longEdge = Math.max(canvas.width, canvas.height);
  const scale = Math.min(1, config.targetLongEdge / longEdge);
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));

  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").drawImage(canvas, 0, 0, w, h);
  const data = c.getContext("2d").getImageData(0, 0, w, h);

  return { image: { data: data.data, width: w, height: h }, precheck: framingPrecheck(data) };
}

/**
 * Framing pre-check per SDDD 4.1.4, v3 (soft gate).
 *
 * v1/v2 gated on body size (TOO_SMALL/TOO_CLOSE) using dark-run or column-run
 * heuristics; both misfired on real scenes — dark backgrounds formed full-width
 * runs (v1) and textured backgrounds inflated distinct-column fractions (v2) —
 * producing permanent false "TOO CLOSE" regardless of distance.
 *
 * v3 blocks only genuinely unusable frames: no distinct region at all (lens
 * covered, pitch black, pure flat surface). Size and quality problems are left
 * to the vision engine, which reports NOT_VISIBLE with actionable guidance, and
 * to the alignment overlay, which communicates the expected framing.
 */
export function framingPrecheck(imageData) {
  const { data, width: W, height: H } = imageData;

  // Background reference: median of left/right margins.
  const marginW = Math.max(4, Math.floor(W * 0.05));
  const bgSamples = [];
  for (let x = 0; x < marginW; x++)
    for (let y = 0; y < H; y += 4) bgSamples.push([data[(y * W + x) * 4], data[(y * W + x) * 4 + 1], data[(y * W + x) * 4 + 2]]);
  for (let x = W - marginW; x < W; x++)
    for (let y = 0; y < H; y += 4) bgSamples.push([data[(y * W + x) * 4], data[(y * W + x) * 4 + 1], data[(y * W + x) * 4 + 2]]);
  const bg = medianRGB(bgSamples);
  const differs = (x, y) => colourDist([data[(y * W + x) * 4], data[(y * W + x) * 4 + 1], data[(y * W + x) * 4 + 2]], bg) > 0.15;

  // Any column with a meaningful distinct fraction indicates structure.
  for (let x = 0; x < W; x++) {
    let n = 0;
    for (let y = 0; y < H; y++) if (differs(x, y)) n++;
    if (n / H > 0.08) return { pass: true };
  }
  return { pass: false, code: "NOT_VISIBLE" };
}
