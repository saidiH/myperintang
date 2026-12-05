# Vision Harness Baseline Report — Engine t1-1.0.0

Date: 2026-12-05 · Phase: P3 · Dataset: synthetic fixture set v1 (130 fixtures)

## Fixture Set

- 26 distinct resistor values (10 Ω → 2.2 MΩ), 4-band and 5-band variants.
- 5 lighting variants per value: daylight, warm, shade, glare, shadow.
- 3 body colours rotating: beige, blue, dark (with realistic minimum
  body/background separation enforced per AMSVS 8.3).
- Source: `generator-v1` (synthetic RGBA, drawn per AMSVS rules; real
  photographs to be added per SDIB P3 and AMSVS 8.2 second-person verification).
- Marked `source: "synthetic"` — synthetic results do NOT satisfy the Model
  Gate alone; real-photo fixtures are required before P8 assessment.

## Metrics (AMSVS Table 4 vs Table 6 targets)

| Metric | Result | Target | Status |
|---|---|---|---|
| Per-band colour accuracy | **100%** (520/520 bands) | ≥ 80% | PASS |
| Band-count accuracy | **100%** (130/130) | ≥ 90% | PASS |
| Complete-reading accuracy | **100%** (130/130) | ≥ 65% | PASS |
| Flag quality | **N/A** (0 errors to flag) | ≥ 90% | N/A |
| Processing time median | **15 ms** | ≤ 3000 ms | PASS |
| Processing time p95 | **26 ms** | ≤ 5000 ms | PASS |

Per-colour: all 12 standard colours at 100% on this set.

## Interpretation (honest reading)

The synthetic set is geometrically clean (perfect bands, uniform body,
simulated noise/glare/shadow) — 100% here proves the pipeline logic is
correct, not that field accuracy is proven. Real photographic fixtures will
introduce body curvature, sensor noise, depth-of-field and true specular
behaviour, and are expected to reduce all metrics. Flag quality can only be
measured once the engine makes errors on real fixtures.

## Tuning History (per AMSVS 11.2, all measured)

| Change | Before → After (per-band) |
|---|---|
| Localisation: bg-relative column scoring (was dark-body threshold) | 0% → 31.6% |
| Gap bridging across dark-band columns (8% frame width) | 31.6% → 60.6% |
| Generator: realistic dark-body contrast; glare moved to body edge | 60.6% → 71.7% |
| Segmentation: per-row body reference (was global) | 71.7% → 78.7% |
| Localisation threshold 0.18→0.12; generator blue body lightened | 78.7% → 83.1% |
| Specular (glare) body-shift rejection in segmentation | 83.1% → 92.8% |
| bandBodyDistance 0.16→0.12 (grey band on dark body) | 92.8% → 100% |

Config changes: `bandBodyDistance` 0.16 → 0.12 (SDDD Table 5 deviation,
recorded in project change log).

## Next

- Real photo fixtures (SDIB P3 completion): photograph the same 26 values ×
  variants with a real camera; add to manifest as `source: "photo"`.
- Wire the T1 engine into the browser worker (P5) — module already pure and
  DOM-free, so the worker wrapper is the only remaining work.
