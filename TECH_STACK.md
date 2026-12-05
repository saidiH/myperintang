# Technology Stack — MyPerintang V1.0

Document ID: MYPERINTANG-TECH-001 · Version: 1.0 · Date: 2026-12-05
Traceability: SADD v1.0 Section 4 (Proposed Technology Stack), SDDD v1.1

## Overview

MyPerintang is a pure client-side single-page web application. All computation
(image conditioning, colour band detection, verification state, value
decoding) runs in the user's browser. There is no backend, no database, no
accounts and no data transmission — privacy by architecture (ADR-003/005).

## Runtime Stack

| Layer | Technology | Version | Responsibility |
|---|---|---|---|
| UI language | HTML5 | — | Page structure, semantic markup |
| Styling | CSS3 (custom properties) | — | Dark card-based design theme, responsive layout |
| Application logic | JavaScript (ES2020 modules) | Native | Session state machine, event bus, routing, orchestration |
| Camera access | W3C getUserMedia API | Native | Live capture with alignment overlay |
| Image handling | HTML Canvas / 2D context | Native | Frame capture, conditioning (downscale), overlay rendering |
| Computer vision | Custom T1 engine (pure JS pixel analysis) | t1-1.0.0 | Localisation, orientation, band segmentation, colour classification, confidence scoring |
| Colour science | Custom HSV colour model | in-app | Reference HSV table, weighted HSV distance, nearest-colour mapping |
| Value decoding | Custom deterministic modules (pure JS) | in-app | Colour code rules, tolerance/tempco, impossible-combination validation |
| E-series matching | Custom (pure JS) | in-app | E6/E12/E24/E96 nearest-value lookup, deviation warning |
| JPEG decoding | jpeg-js | 0.4.4 | Decode imported phone photos (EXIF handled via createImageBitmap) |
| Detection execution | Main thread (async interface) | — | T1 pipeline behind an async proposal API; worker deferred (compat, see change log) |
| State management | In-memory session objects | — | ReadingSession lifecycle, Verified State; nothing persists |

## Development Stack

| Layer | Technology | Version | Responsibility |
|---|---|---|---|
| Build tool / dev server | Vite | 5.4.21 | Bundling, HMR dev server, asset pipeline |
| Package manager | npm | ≥ 10 | Dependency and script management |
| Unit testing | Node.js built-in test runner (node:test + assert) | ≥ 20 | 32 unit tests (validate, decode, bandstate) |
| Vision accuracy harness | Custom Node harness | in-app | 130-fixture synthetic set, AMSVS metrics (per-band/count/complete/flag quality/latency) |
| Privacy assertion | Custom static-analysis script | in-app | Scans built bundle for network-send code paths (AC-015) |
| Source control | Git | 2.52 | Versioning (GitHub hosted) |
| CI/CD | GitHub Actions | — | Build + GitHub Pages deployment on push to main |
| Hosting | GitHub Pages (HTTPS static) | — | Production delivery; zero per-use cost |

## Deployment & Runtime Environment

| Aspect | Detail |
|---|---|
| Delivery | Static files (HTML/CSS/JS/PNG) from GitHub Pages |
| Requirements on client | Any modern browser: Chrome, Edge, Firefox, Safari (desktop + mobile); camera permission for live capture; upload path works everywhere |
| Camera requirement | Secure context (HTTPS — provided by GitHub Pages; localhost exempt) |
| Data storage | None — session memory only, discarded on page unload |
| Network usage | Initial asset load only; zero runtime requests with user data |
| Bundle size | ~13 kB gzip application code + QR image asset |

## Browser Compatibility Matrix (tested targets)

| Browser | Desktop | Android | iOS |
|---|---|---|---|
| Chrome | ✓ | ✓ | — |
| Edge | ✓ | ✓ | — |
| Firefox | ✓ | ✓ | — |
| Safari | ✓ | — | ✓ |

## Engine Design Decisions (SADD ADR summary)

| ADR | Decision |
|---|---|
| ADR-002/003 | All computation client-side; no backend |
| ADR-005 | No data transmission — photographs never leave the device |
| ADR-006 | Replaceable vision engine interface (T1 pixel analysis first; OpenCV.js / learned models deferred) |
| ADR-007 | Detection output = proposal only, always routed to user verification |
| ADR-008 | Decoding consumes user-confirmed colours exclusively |
| ADR-013 | Detection was designed for a Web Worker; moved inline for WebView compatibility (async interface preserved) — see change log |
| ADR-015 | HTTPS static hosting; no cloud services |

## Known Stack Limitations

- Detection accuracy depends on camera quality and lighting; the human
  verification step is the designed safeguard (SRS C01).
- No Web Worker in v1.0 (WebView compatibility); detection runs on the main
  thread (~10–30 ms per conditioned image — negligible).
- 3-digit precision on displayed values; E-series matching limited to E96 and
  below (covers all practical resistors).
