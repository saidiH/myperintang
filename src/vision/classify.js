// Colour reference model: standard band colours in HSV with tolerance bands.
// Tunable only against fixture metrics (AMSVS 11.2).
import { COLOURS } from "../data/colours.js";

// Reference HSV per band colour [h 0-360, s 0-1, v 0-1].
export const REFERENCE_HSV = {
  black:  { h: -1, s: 0.35, v: 0.09 },   // achromatic low value
  brown:  { h: 20, s: 0.67, v: 0.42 },
  red:    { h: 5,  s: 0.78, v: 0.75 },
  orange: { h: 27, s: 0.85, v: 0.90 },
  yellow: { h: 51, s: 0.94, v: 0.94 },
  green:  { h: 145, s: 0.77, v: 0.68 },
  blue:   { h: 207, s: 0.85, v: 0.85 },
  violet: { h: 282, s: 0.68, v: 0.68 },
  grey:   { h: -1, s: 0.11, v: 0.55 },
  white:  { h: -1, s: 0.02, v: 0.96 },
  gold:   { h: 46, s: 0.81, v: 0.79 },
  silver: { h: -1, s: 0.04, v: 0.77 },
};

// rgb [0-255] -> { h 0-360, s, v }
export function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, v };
}

/**
 * Weighted HSV distance between a sample and a reference colour.
 * Hue distance wraps at 360; achromatic references ignore hue.
 */
export function hsvDistance(hsv, refKey) {
  const ref = REFERENCE_HSV[refKey];
  const achromatic = ref.h < 0;
  const dv = Math.abs(hsv.v - ref.v);
  const ds = Math.abs(hsv.s - ref.s);
  if (achromatic) {
    return 0.6 * dv + 0.4 * ds;
  }
  let dh = Math.abs(hsv.h - ref.h);
  if (dh > 180) dh = 360 - dh;
  const dhNorm = dh / 180;
  return 0.55 * dhNorm + 0.25 * dv + 0.20 * ds;
}

/** Nearest standard colour for an RGB triple. Returns { colour, confidence, runnerUp, margin }. */
export function classifyColour(r, g, b, config) {
  const hsv = rgbToHsv(r, g, b);
  // Specular rejection: glare reads as near-white; return low confidence white.
  const keys = Object.keys(REFERENCE_HSV);
  let best = null, second = null;
  for (const key of keys) {
    const d = hsvDistance(hsv, key);
    if (!best || d < best.d) { second = best; best = { key, d }; }
    else if (!second || d < second.d) second = { key, d };
  }
  const dNorm = best.d; // 0..1 range
  const confidence = Math.max(0, 1 - dNorm / 0.55);
  const margin = second ? second.d - best.d : 1;
  return { colour: best.key, confidence, runnerUp: second?.key, margin, hsv };
}
