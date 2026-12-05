# Change Log

Per the methodology guide (METH-GEN-001 v1.0) every deviation from approved
documents is recorded here, with reason and date.

| Date | Phase | Change | Reason | Type |
|------|-------|--------|--------|------|
| 2026-12-05 | P2 | 3-band decoding assumes ±20% tolerance when no tolerance band is present | SDDD 4.4.2 did not define tolerance for 3-band variant; standard colour code convention applied | Document update required: add note to SDDD 4.4.2 at next revision |
| 2026-12-05 | P2 | E-series matcher normalises mantissa with 0.1/1/10 decade factors | Initial single-decade scan missed 3-digit E96 mantissas at decade edges | Implementation fix (within frozen design) |
| 2026-12-05 | P2 | formatOhms unit switch points set at 999.95 / 999950 for 3-sig-fig rounding | Prevents "1000 kΩ" display artifact at the kΩ→MΩ boundary | Implementation fix (within frozen design) |
| 2026-12-05 | P1 | Verification screen seeded with manual state (no detection) | Detection engine is Phase P5; seeding allows end-to-end verification loop testing per SDIB P6 plan | Planned placeholder, removed at P5 |
| 2026-12-05 | P1 | Framing pre-check implemented as row-scan approximation | Full localisation belongs to vision engine (P5); pre-check needs only sufficient gating signal | Planned placeholder, refined at P5 |
| 2026-12-05 | P3 | Vision engine config `bandBodyDistance` 0.16 → 0.12 | Grey band on dark body at 0.148 distance was misread as body; measured against 130-fixture harness (92.8% → 100% per-band) | Tuning per AMSVS 11.2, SDDD Table 5 deviation recorded |
| 2026-12-05 | P3 | Localisation uses bg-relative column scoring + 8% gap bridging, threshold 0.12 | Original dark-body threshold inverted for light bodies; dark bands split the body run | Engine design refinement within SDDD 4.2.2 pipeline structure |
| 2026-12-05 | P3 | Segmentation: per-row body reference + specular glare rejection | Global body reference corrupted by glare rows; specular shift fused bands into body | Engine design refinement within SDDD 4.2.2 pipeline structure |
| 2026-12-05 | P3 | Generator: dark-body contrast boost, blue body lightened, glare confined to body edge | Fixtures must satisfy minimum body/background separation (AMSVS 8.3); glare on band unrealistic | Fixture set v1 correction |
| 2026-12-05 | P5 | Vision worker + engine bridge implemented (SDDD 5.1) | P5 phase work | On-plan |
| 2026-12-05 | P9 | Privacy-check fetch() rule refined | Vite module-preload polyfill fetches own chunks; assertion now targets fetch-with-body / absolute-URL patterns | Tooling clarification, assertion still enforces AC-015 |
| 2026-12-05 | P8 | Model Gate: CONDITIONALLY PASSED on synthetic evidence | Real-photo fixtures pending Project Owner (see model-gate-report.md) | Gate status record |
| 2026-12-05 | P8 | Localisation v2: edge-anchored strip + thickness profile + contiguous extent expansion | Real photo (720×1280, resistor ~3% of frame) defeated full-height column scoring; wood-grain texture defeated global bg reference. Multi-candidate strips handle top/bottom edge peaks | Engine redesign within SDDD 4.2.2 stage-1 |
| 2026-12-05 | P8 | Segmentation v2: 1-D column-luminance-profile segmentation with two-sided band predicate (dip <75% bodyLum, bright >130%, or colour shift >0.2) | Per-row colour refs failed on real photos (margins sit on leads/wood); luminance profile is robust to specular rows. Gold detected via bright/hue-shift rule | Engine redesign within SDDD 4.2.2 stage-3 |
| 2026-12-05 | P8 | Sampling: darkest-60% median per band box, y-extent passed explicitly | Region objects lack y-coords; sampling full column height included wood → all bands classified black | Bug fix |
| 2026-12-05 | P8 | Upscale-of-small-bodies approach abandoned | Bilinear upscale smoothed away 1-3px inter-band dips; native-resolution 1-D profiling measured better (3 vs 2 regions on real photo) | Measured decision, reverse of earlier plan |
| 2026-12-05 | P8 | Synthetic harness: 85/130 exact (up from 0 during rework); remaining failures = colour-model tuning under warm/shadow tints | Deferred to P8 tuning per AMSVS 11.2; structural pipeline validated | Status record |
| 2026-12-05 | P9 | Capture screen stream lifecycle hardened | Phone bugs: camera froze after repeated captures (orphaned rAF loop + stopped stream reuse); upload showed black screen (no still displayed). Fixes: single-owner stream with cleanup(), draw loop dies with stream, captured still replaces video element, busy-guard, EXIF-free still via data URL | Bug fixes (SDDD 9.4 reliability) |
| 2026-12-05 | P9 | Framing pre-check v3: soft gate (blank/black frames only) | v1/v2 false "TOO CLOSE" at all distances: v1 measured absolute darkness (dark backgrounds = full-width run), v2 inflated distinct-column fractions on textured backgrounds. Size/quality guidance now comes from the vision engine result and the alignment overlay, per SDDD 4.1.4 intent | Design correction; v1/v2 misfired on real scenes |
| 2026-12-05 | P9 | Upload decode: EXIF-aware via createImageBitmap(from-image) + 2000px decode scaling | Phone photos carry EXIF orientation that drawImage ignores → rotated frames; 12MP photos decoded to smaller working size | Bug fix (SDDD 4.1.5) |
| 2026-12-05 | P8 | detect() restructured: segment-validated localisation candidates (horizontal first, then 90°-rotated) | Vertical resistors (portrait phone photos) were undetectable; a wood-gradient region could also fool the localiser unchallenged. Each candidate's body is now validated by requiring ≥3 band runs before acceptance | Engine redesign within SDDD 4.2.2; fixes "detection fail" loop on imported phone photos |
| 2026-12-05 | P9 | Detection-failure fallback: "Enter Colours Manually" button on the capture screen | Real-world photos can defeat detection; the user was stuck with only Retake. Manual entry seeds a fresh Verified State (all bands user-set, 4-band default) and reuses the existing Verify screen with its swatch palette — fulfilling the SRS C01 human-verification design | Feature (within SRS verification workflow) |

## Test Record

- Unit tests: 32 passing (validate 10, decode 15, bandstate 7) as of P2 completion.
- Build: `npm run build` succeeds, total bundle < 35 kB raw / ~13 kB gzip.

## Additional Entries — 2026-12-05 (phone field-testing)

| Date | Phase | Change | Reason | Type |
|------|-------|--------|--------|------|
| 2026-12-05 | P9 | Vision pipeline moved from Web Worker to main-thread (interface unchanged) | Android in-app browser/WebView lacked module-worker support → worker failed to load on EVERY capture ("Detection failed" loop). Measured detection time on conditioned images is 10–30 ms vs the 5 s budget, so the worker's responsiveness benefit is negligible | Compatibility fix; SDDD 5.1 worker design deferred (async interface preserved for reintroduction) |
| 2026-12-05 | P9 | Version badge in Settings updated to "V1.0 – P9 build (worker-free)" | Field-testing showed the phone serving a stale cached bundle (old failure message); visible version lets the user verify they are on the current build | Cache-busting aid |
| 2026-12-05 | P9 | Added Infaq & Support screen (/infaq) adapted from approved reference design | Project Owner request: funding/support page mirroring the reference app's structure — DuitNow QR support card, fund-raising objectives (A/C/D/E), user feedback with mailto action. Project names replaced with MyPerintang branding; QR is a clearly-labelled placeholder until the real DuitNow QR asset is supplied | Feature (SDDD 6.1 navigation addition) |
| 2026-12-05 | P9 | Replaced Infaq QR placeholder with the real DuitNow QR asset (public/assets/duitnow-qr.png, Project Owner-supplied) | Placeholder label removed; QR_PLACEHOLDER flag set false | Feature completion |
| 2026-12-05 | P9 | Feedback email wired to bitaralab@gmail.com | Project Owner supplied the real feedback address; placeholder removed | Feature completion |

## Deployment — 2026-12-05 (Release Gate)

| Item | Detail |
|------|--------|
| Repository | https://github.com/saidiH/myperintang (public, main branch) |
| Live URL | https://saidih.github.io/myperintang/ |
| Deployment | GitHub Actions workflow (build + Pages deploy on push to main) |
| Release Gate | PASSED — P8 approved by Project Owner; app deployed |
| Post-release | Colour-classifier tuning continues per AMSVS; changes follow the change-request rule |
| 2026-12-05 | Release | QR rendering confirmed working by Project Owner on dev environment; Vite asset-pipeline approach validated | Field verification | Gate evidence |
| 2026-12-05 | Release | APK build DEFERRED by Project Owner until all improvements complete | Decision recorded: PWA-style deployment (GitHub Pages) is the current delivery channel; true APK (TWA wrapper) planned post-improvements | Project decision |
