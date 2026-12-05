# MyPerintang

Resistor Value Reading Web Application — V1.0 (P1/P2 build).

**Capture Aligned. Verify Colours. Trust the Value.**

A pure client-side web app that reads axial through-hole resistor values from
photographs. Detection proposes band colours; the user verifies or corrects
them; decoding computes the resistance value, tolerance and nearest standard
E-series value. No backend, no accounts, no data leaves the device.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
```

## Test

```bash
npm test           # unit tests (decode, validate, bandstate)
```

## Structure (per SDDD v1.1 Section 2)

```
src/
  core/      session lifecycle, events, errors, config
  capture/   camera, overlay, upload, preconditioning
  vision/    band detection engine (P5)
  verify/    Verified State + correction logic
  decode/    deterministic colour code decoding + E-series
  data/      immutable reference tables
  ui/        screens + components (dark card design language)
```

## Status

- **P1 Project Foundation** — scaffold, theme, router, session, capture screen
  with alignment overlay, framing pre-check. Device validation (real phone
  camera / worker) pending demonstration.
- **P2 Decoding Engine** — complete: 32 unit tests passing; worked example
  yellow-violet-red-gold → 4.7 kΩ ± 5% verified.
- **P3–P9** — pending per SDIB.

## Documents

See parent folder: Problem Statement, SRS, SADD, SDDD, SDIB, AMSVS
(V-Model planning set, METH-GEN-001 v1.0 methodology).
