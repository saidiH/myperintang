// Fixture set definition per SDDD Table 10 / AMSVS Table 7.
// Synthetic baseline: 26 distinct values x 5 lighting variants = 130 fixtures.
import { COLOURS, MULTIPLIERS, TOLERANCES } from "../../src/data/colours.js";

// Map a value+tolerance to band colours (4- or 5-band).
export function valueToBands(ohms, tolerancePct, bandCount = 4) {
  const tolColour = Object.entries(TOLERANCES).find(([, v]) => v === tolerancePct)?.[0];
  if (!tolColour) throw new Error(`No tolerance colour for ${tolerancePct}`);
  // mantissa + decade
  let digitsStr = String(ohms);
  // find multiplier: ohms = digits * mult
  for (const [colour, mult] of Object.entries(MULTIPLIERS)) {
    if (mult <= 0) continue;
    const d = ohms / mult;
    if (Number.isInteger(d) && d >= 10 && d <= 999) {
      const ds = String(d);
      if (bandCount === 4 && ds.length === 2) {
        return [keyOfDigit(+ds[0]), keyOfDigit(+ds[1]), colour, tolColour];
      }
      if (bandCount === 5 && ds.length === 3) {
        return [keyOfDigit(+ds[0]), keyOfDigit(+ds[1]), keyOfDigit(+ds[2]), colour, tolColour];
      }
    }
  }
  throw new Error(`Cannot encode ${ohms} ohms as ${bandCount}-band`);
}

function keyOfDigit(d) {
  return Object.keys(COLOURS).find(k => COLOURS[k].digit === d);
}

export const LIGHTING_VARIANTS = ["daylight", "warm", "shade", "glare", "shadow"];

// 26 real resistor values covering common E-series readings.
export const FIXTURE_VALUES = [
  { ohms: 10, tol: 5, bc: 4 }, { ohms: 100, tol: 5, bc: 4 }, { ohms: 220, tol: 5, bc: 4 },
  { ohms: 330, tol: 5, bc: 4 }, { ohms: 470, tol: 5, bc: 4 }, { ohms: 680, tol: 5, bc: 4 },
  { ohms: 1000, tol: 1, bc: 5 }, { ohms: 1500, tol: 1, bc: 5 }, { ohms: 2200, tol: 5, bc: 4 },
  { ohms: 3300, tol: 5, bc: 4 }, { ohms: 4700, tol: 5, bc: 4 }, { ohms: 6800, tol: 5, bc: 4 },
  { ohms: 10000, tol: 1, bc: 5 }, { ohms: 15000, tol: 5, bc: 4 }, { ohms: 22000, tol: 5, bc: 4 },
  { ohms: 33000, tol: 5, bc: 4 }, { ohms: 47000, tol: 5, bc: 4 }, { ohms: 68000, tol: 1, bc: 5 },
  { ohms: 100000, tol: 5, bc: 4 }, { ohms: 150000, tol: 5, bc: 4 }, { ohms: 220000, tol: 5, bc: 4 },
  { ohms: 330000, tol: 5, bc: 4 }, { ohms: 470000, tol: 1, bc: 5 }, { ohms: 680000, tol: 5, bc: 4 },
  { ohms: 1000000, tol: 5, bc: 4 }, { ohms: 2200000, tol: 5, bc: 4 },
];

const BODY_COLOURS = ["beige", "blue", "dark"];

export function buildFixtureSpecs() {
  const specs = [];
  let seq = 0;
  for (const v of FIXTURE_VALUES) {
    const bands = valueToBands(v.ohms, v.tol, v.bc);
    LIGHTING_VARIANTS.forEach((lighting, li) => {
      seq++;
      specs.push({
        id: `SYN-${v.bc}B-${v.ohms}-${String(li + 1).padStart(2, "0")}`,
        source: "synthetic",
        file: null,
        bandCount: v.bc,
        bands,
        ohms: v.ohms,
        tolerancePct: v.tol,
        bodyColour: BODY_COLOURS[seq % BODY_COLOURS.length],
        lighting,
        capturedWith: "generator-v1",
        // generator knobs per lighting variant
        gen: { bgNoise: lighting === "glare" ? 24 : lighting === "shadow" ? 16 : 10 },
      });
    });
  }
  return specs;
}
