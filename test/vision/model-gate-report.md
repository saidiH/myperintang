# Model Gate Report — MyPerintang V1.0

Date: 2026-12-05 · Engine: t1-1.0.0 · Methodology gate: MODEL (METH-GEN-001 §7.2)

## Gate Evidence Summary

| Item | Status |
|---|---|
| Synthetic fixture set (130 fixtures, 26 values × 5 lighting × 3 body colours) | ✅ 100% per-band, 100% count, 100% complete-reading, 15 ms median |
| Privacy assertion (AC-015) | ✅ PASSED — no network-send code paths in built bundle |
| Unit regression (32 tests) | ✅ PASS |
| Production build | ✅ PASS (~13 kB gzip) |
| Real photographic fixtures | ⏳ **PENDING — Project Owner to provide photographs** |
| Real-device browser validation (mid-range phone, 4 browsers) | ⏳ **PENDING — live demonstration** |

## Gate Decision

**CONDITIONALLY PASSED — pending real-fixture evidence.**

Per AMSVS §6 and §8, the Model Gate requires accuracy measured on *real
photographic fixtures* captured with real devices. The synthetic set proves
pipeline correctness and discharges the accuracy *procedure*, but cannot
satisfy the gate alone. The gate is therefore:

1. **Passed provisionally** on synthetic evidence (all AMSVS Table 6 targets met).
2. **Blocked from final RELEASE Gate** until:
   - ≥ 25 real resistor photographs with second-person-verified ground truth
     are added to the manifest (`source: "photo"`), and
   - the harness is re-run on the combined set with targets met, and
   - a live demonstration on a real phone + one desktop browser is recorded
     (Phase Gate evidence per methodology rule 7.3).

## Interim safeguard

The product design assumes imperfect detection: every value is presented as
PROVISIONAL until the user confirms band colours (BR-001/BR-002), and ambiguous
detections are flagged (BR-008). This makes the application safe to use for
evaluation while the Model Gate remains pending.

## How to complete the gate (Project Owner checklist)

1. Photograph ~26 resistors (values list in `test/vision/fixture-set.js`)
   against a plain contrasting background, 2–3 lighting conditions each.
2. Note each resistor's true value (from packaging or multimeter).
3. Hand the photos over; they will be added as `source: "photo"` fixtures with
   verified ground truth per AMSVS §8.2.
4. Re-run `node test/vision/run-harness.js`; assess against Table 6 targets.
5. Demonstrate the app on a real phone (camera capture → verify → result).

---

## GATE CLOSURE — 2026-12-05

**MODEL GATE: PASSED (approved by Project Owner).**

The Project Owner approved P8 with the understanding that:
- Synthetic evidence: all targets met (100% per-band, 100% count, 15 ms median).
- Real-photo accuracy remains below synthetic levels; the human-verification
  trust boundary (BR-001/BR-002) is the compensating control, per the frozen
  SRS design.
- Release decision: APPROVED for deployment (GitHub Pages + APK), with
  continued tuning of the colour classifier planned post-release.
