// Accuracy harness per SDIB P3 / AMSVS Table 4.
// Runs the T1 engine over the fixture set and produces the metrics report.
//
// Usage: node test/vision/run-harness.js [--save]

import { buildFixtureSpecs } from "./fixture-set.js";
import { drawResistor } from "./lib/generator.js";
import { detect } from "../../src/vision/t1.js";

export function runHarness(specs) {
  const perColour = new Map(); // colour -> {total, correct}
  let bandTotal = 0, bandCorrect = 0;
  let countCorrect = 0;
  let orientationCorrect = 0;   // for fixtures whose reading order differs when reversed
  let completeCorrect = 0;
  let flaggedErrors = 0, totalErrors = 0;
  const times = [];

  for (const spec of specs) {
    const { rgba, width, height } = drawResistor({
      bandCount: spec.bandCount,
      bands: spec.bands,
      bodyColour: spec.bodyColour,
      lighting: spec.lighting,
      bgNoise: spec.gen.bgNoise,
    });
    const proposal = detect({ data: rgba, width, height });
    times.push(proposal.processingMs);

    // Band-count accuracy
    if (proposal.bandCount === spec.bandCount) countCorrect++;

    // Compare proposed bands to ground truth (first bandCount bands, in order)
    const gt = spec.bands.slice(0, spec.bandCount);
    const got = proposal.bands.slice(0, spec.bandCount).map(b => b.colour);
    let allCorrect = true;
    for (let i = 0; i < spec.bandCount; i++) {
      bandTotal++;
      const c = got[i];
      const ok = c === gt[i];
      if (ok) bandCorrect++; else { allCorrect = false; totalErrors++; }
      const pc = perColour.get(gt[i]) || { total: 0, correct: 0 };
      pc.total++;
      if (ok) pc.correct++;
      perColour.set(gt[i], pc);
      // Did the engine flag the band it got wrong?
      if (!ok && proposal.bands[i]?.flags?.length) flaggedErrors++;
    }
    if (allCorrect && proposal.bandCount === spec.bandCount) completeCorrect++;
  }

  times.sort((a, b) => a - b);
  const pct = (n, d) => d ? Number((100 * n / d).toFixed(1)) : 0;

  const perColourReport = {};
  [...perColour.entries()].sort().forEach(([k, v]) => {
    perColourReport[k] = { total: v.total, correct: v.correct, accuracyPct: pct(v.correct, v.total) };
  });

  return {
    fixtureCount: specs.length,
    engineVersion: "t1-1.0.0",
    metrics: {
      perBandColourAccuracyPct: pct(bandCorrect, bandTotal),
      bandCountAccuracyPct: pct(countCorrect, specs.length),
      completeReadingAccuracyPct: pct(completeCorrect, specs.length),
      flagQualityPct: pct(flaggedErrors, totalErrors),
      processingMs: {
        median: times[Math.floor(times.length / 2)] ?? 0,
        p95: times[Math.floor(times.length * 0.95)] ?? 0,
      },
    },
    perColour: perColourReport,
  };
}

// Targets per AMSVS Table 6
export const TARGETS = {
  perBandColourAccuracyPct: 80,
  bandCountAccuracyPct: 90,
  orientationAccuracyPct: 95,
  completeReadingAccuracyPct: 65,
  flagQualityPct: 90,
  processingMsMedian: 3000,
  processingMsP95: 5000,
};

export function assessAgainstTargets(report) {
  const m = report.metrics;
  return [
    { metric: "per-band colour", value: m.perBandColourAccuracyPct, target: TARGETS.perBandColourAccuracyPct, pass: m.perBandColourAccuracyPct >= TARGETS.perBandColourAccuracyPct },
    { metric: "band count", value: m.bandCountAccuracyPct, target: TARGETS.bandCountAccuracyPct, pass: m.bandCountAccuracyPct >= TARGETS.bandCountAccuracyPct },
    { metric: "complete reading", value: m.completeReadingAccuracyPct, target: TARGETS.completeReadingAccuracyPct, pass: m.completeReadingAccuracyPct >= TARGETS.completeReadingAccuracyPct },
    { metric: "flag quality", value: m.flagQualityPct, target: TARGETS.flagQualityPct, pass: m.flagQualityPct >= TARGETS.flagQualityPct },
    { metric: "time median (ms)", value: m.processingMs.median, target: TARGETS.processingMsMedian, pass: m.processingMs.median <= TARGETS.processingMsMedian },
    { metric: "time p95 (ms)", value: m.processingMs.p95, target: TARGETS.processingMsP95, pass: m.processingMs.p95 <= TARGETS.processingMsP95 },
  ];
}

// CLI entry
if (process.argv[1] && process.argv[1].endsWith("run-harness.js")) {
  const specs = buildFixtureSpecs();
  const report = runHarness(specs);
  const assessment = assessAgainstTargets(report);
  console.log("=== MyPerintang Vision Harness Report ===");
  console.log(`Fixtures: ${report.fixtureCount}  Engine: ${report.engineVersion}`);
  console.log("");
  for (const a of assessment) {
    console.log(`${a.pass ? "PASS" : "MISS"}  ${a.metric}: ${a.value} (target ${a.pass ? "\u2264" : a.metric.includes("time") ? "\u2264" : "\u2265"} ${a.target})`);
  }
  console.log("");
  console.log("Per-colour accuracy:");
  for (const [k, v] of Object.entries(report.perColour)) {
    console.log(`  ${k.padEnd(7)} ${v.accuracyPct}%  (${v.correct}/${v.total})`);
  }
}
