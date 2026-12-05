// Colour code decoding engine per SDDD 4.4.2. Pure module.
import { COLOURS, MULTIPLIERS, TOLERANCES, TEMPCO } from "../data/colours.js";
import { rolesFor, BandRoles } from "./validate.js";

/**
 * Decode verified band colours into resistance, tolerance and per-band contributions.
 * Assumes validate() has passed. Throws on structurally invalid input.
 */
export function decode(bandCount, colourKeys) {
  const roles = rolesFor(bandCount);
  if (!roles) throw new Error(`Unsupported band count: ${bandCount}`);

  let digits = "";
  let multiplier = null;
  let toleranceColour = null;
  let tempcoColour = null;
  const contributions = [];

  colourKeys.forEach((colour, i) => {
    const role = roles[i];
    if (role === BandRoles.DIGIT_1 || role === BandRoles.DIGIT_2 || role === BandRoles.DIGIT_3) {
      const d = COLOURS[colour].digit;
      digits += String(d);
      contributions.push({ band: i + 1, colour, role, text: `digit ${d}` });
    } else if (role === BandRoles.MULTIPLIER) {
      multiplier = MULTIPLIERS[colour];
      contributions.push({ band: i + 1, colour, role, text: `\u00d7 ${formatMultiplier(multiplier)}` });
    } else if (role === BandRoles.TOLERANCE) {
      toleranceColour = colour;
      contributions.push({ band: i + 1, colour, role, text: `\u00b1 ${TOLERANCES[colour]}%` });
    } else if (role === BandRoles.TEMPCO) {
      tempcoColour = colour;
      contributions.push({ band: i + 1, colour, role, text: `${TEMPCO[colour]} ppm/\u00b0C` });
    }
  });

  if (multiplier === null) {
    throw new Error("Incomplete band sequence for decoding.");
  }

  // 3-band resistors carry no tolerance band: assume the standard \u00b120%.
  const ohms = parseInt(digits, 10) * multiplier;
  const tolerancePct = toleranceColour ? TOLERANCES[toleranceColour] : 20;
  const tolMin = ohms * (1 - tolerancePct / 100);
  const tolMax = ohms * (1 + tolerancePct / 100);

  return {
    ohms,
    display: formatOhms(ohms),
    tolerancePct,
    tolerance: `\u00b1 ${tolerancePct}%`,
    tolMin,
    tolMax,
    toleranceRange: `${formatOhms(tolMin)} \u2013 ${formatOhms(tolMax)}`,
    tempcoPpm: tempcoColour ? TEMPCO[tempcoColour] : null,
    contributions,
  };
}

export function formatMultiplier(m) {
  if (m >= 1) return m.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return String(m);
}

export function formatOhms(ohms) {
  if (ohms >= 999950) return trim3(ohms / 1e6) + " M\u03a9";
  if (ohms >= 999.95) return trim3(ohms / 1e3) + " k\u03a9";
  return trim3(ohms) + " \u03a9";
}

function trim3(n) {
  // Three significant figures, no trailing zeros.
  return Number(n.toPrecision(3)).toString();
}
