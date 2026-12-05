// Export a test-friendly subset of synthetic fixtures as PNGs for browser testing.
// Usage: node test/vision/export-pngs.js [count]  (default 12, one per value group)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildFixtureSpecs } from "./fixture-set.js";
import { drawResistor, encodePNG } from "./lib/generator.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, "png-export");

const count = Math.min(parseInt(process.argv[2] || "12", 10) || 12, 130);
const specs = buildFixtureSpecs();

// Pick varied fixtures: one per value from the first `count` values, varied lighting.
const seen = new Set();
const picked = [];
for (const s of specs) {
  const key = s.ohms;
  if (seen.has(key)) continue;
  seen.add(key);
  picked.push(s);
  if (picked.length >= count) break;
}

fs.mkdirSync(OUT, { recursive: true });
const manifest = [];
for (const s of picked) {
  const { rgba, width, height } = drawResistor({
    bandCount: s.bandCount,
    bands: s.bands,
    bodyColour: s.bodyColour,
    lighting: s.lighting,
    bgNoise: s.gen.bgNoise,
  });
  const png = encodePNG(width, height, rgba);
  const file = `${s.id}.png`;
  fs.writeFileSync(path.join(OUT, file), png);
  manifest.push({ file, bands: s.bands.join(","), ohms: s.ohms, tolerance: s.tolerancePct, lighting: s.lighting, body: s.bodyColour });
}
fs.writeFileSync(path.join(OUT, "README.txt"),
  "MyPerintang synthetic test fixtures (generator-v1).\n" +
  "Upload these in the app (Capture screen -> Upload) to see the full\n" +
  "detection -> verification -> result pipeline. Ground truth:\n\n" +
  manifest.map(m => `${m.file}: ${m.bands} = ${m.ohms} ohm +/-${m.tolerance}% (${m.lighting}/${m.body})`).join("\n") + "\n");
console.log(`Exported ${picked.length} PNGs to ${OUT}`);
