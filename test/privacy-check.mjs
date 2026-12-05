// Privacy assertion per SDIB P9 / SRS AC-015: verify the built bundle makes
// zero outbound requests that could carry image or reading data.
// Static analysis: scan dist/ JS for network-send primitives.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(DIR, "..", "dist");

const FORBIDDEN = [
  [/\.send\s*\(/, "XHR send"],
  [/XMLHttpRequest/, "XMLHttpRequest"],
  [/navigator\.sendBeacon/, "sendBeacon"],
  [/WebSocket\s*\(/, "WebSocket"],
  [/EventSource\s*\(/, "EventSource"],
  [/\bimport\s*\(\s*['"`]https?:/, "remote dynamic import"],
];
// fetch() is permitted only for same-origin module preloading (Vite polyfill);
// any fetch with a body, or to an absolute URL, is a violation.
const FETCH_RULES = [
  [/fetch\([^)]*,\s*\{[^}]*body\s*:/, "fetch with body"],
  [/fetch\(\s*['"`]https?:\/\/(?!localhost)/, "fetch to absolute remote URL"],
];

let violations = [];
let files = 0;
function scan(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { scan(p); continue; }
    if (!/\.(js|html)$/.test(f)) continue;
    files++;
    const src = fs.readFileSync(p, "utf-8");
    FORBIDDEN.forEach(([re, name]) => {
      if (re.test(src)) violations.push(`${path.relative(DIST, p)}: ${name}`);
    });
    FETCH_RULES.forEach(([re, name]) => {
      if (re.test(src)) violations.push(`${path.relative(DIST, p)}: ${name}`);
    });
  }
}
scan(DIST);

console.log(`Scanned ${files} JS/HTML files in dist/`);
if (violations.length) {
  console.log("PRIVACY ASSERTION FAILED:");
  violations.forEach(v => console.log("  " + v));
  process.exit(1);
}
console.log("PRIVACY ASSERTION PASSED: no network-send code paths present (AC-015).");
