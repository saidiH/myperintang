// E-series nearest-value matcher per SDDD 4.4.2 / SRS FR. Pure module.
import { E_SERIES } from "../data/eseries-data.js";
import { config } from "../core/config.js";

/**
 * Find the nearest standard value in each series.
 * @param {number} ohms
 * @returns {{ nearest: { value, series, deviation }, warning: boolean, matches: Array }}
 */
export function nearestSeries(ohms) {
  if (!Number.isFinite(ohms) || ohms <= 0) {
    return { nearest: null, warning: false, matches: [] };
  }
  // Normalise to mantissa in [10, 100).
  const decade = Math.floor(Math.log10(ohms)) - 1;
  const base = 10 ** decade;
  const mantissa = ohms / base;

  const matches = Object.entries(E_SERIES).map(([series, values]) => {
    let best = null;
    for (const m of values) {
      // Series use 2- or 3-digit mantissas; scale by 0.1/1/10 to cover decade edges.
      for (const factor of [0.1, 1, 10]) {
        const candidate = m * base * factor;
        const dev = Math.abs(candidate - ohms) / ohms;
        if (!best || dev < best.deviation) {
          best = { value: candidate, series, deviation: dev };
        }
      }
    }
    return best;
  });

  matches.sort((a, b) => a.deviation - b.deviation);
  const nearest = matches[0] || null;
  const warning = !nearest || nearest.deviation > config.eSeriesDeviationWarn;
  return { nearest, warning, matches };
}

export function formatSeriesValue(v) {
  if (v >= 1e6) return Number((v / 1e6).toPrecision(3)) + " M\u03a9";
  if (v >= 1e3) return Number((v / 1e3).toPrecision(3)) + " k\u03a9";
  return Number(v.toPrecision(3)) + " \u03a9";
}
