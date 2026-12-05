// Fixture manifest schema and helpers per SDDD Table 10 / AMSVS Section 8.
//
// Each fixture record:
// {
//   id: "SYN-4B-4700-01",          // unique fixture id
//   source: "synthetic" | "photo", // synthetic (generated) or real photograph
//   file: "SYN-4B-4700-01.png",    // PNG in this directory
//   bandCount: 4,
//   bands: ["yellow","violet","red","gold"],  // reading order, band 1 first
//   ohms: 4700,
//   tolerancePct: 5,
//   bodyColour: "beige" | "blue" | "dark",
//   lighting: "daylight" | "warm" | "shade" | "glare" | "shadow" | "blur",
//   capturedWith: "generator-v1" | "device model",
// }
//
// Real photographs (SDIB P3) drop into this same manifest with source:"photo"
// and are second-person verified per AMSVS 8.2.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURE_DIR = path.join(DIR, "fixtures");
export const MANIFEST_PATH = path.join(DIR, "manifest.json");

export function loadManifest() {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));
}

export function saveManifest(manifest) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
}

/** Ground truth lookup: fixture id -> { bands, bandCount, ohms, tolerancePct } */
export function groundTruth(manifest) {
  const map = new Map();
  for (const f of manifest.fixtures) {
    map.set(f.id, {
      bands: f.bands,
      bandCount: f.bandCount,
      ohms: f.ohms,
      tolerancePct: f.tolerancePct,
    });
  }
  return map;
}
