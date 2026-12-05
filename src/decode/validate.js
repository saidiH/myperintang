// Combination validator per SDDD 4.4.2. Pure module.
// Validates the band colour sequence structure for the selected band count.
import { MULTIPLIERS, TOLERANCES, TEMPCO } from "../data/colours.js";

export const BandRoles = Object.freeze({
  DIGIT_1: "DIGIT_1",
  DIGIT_2: "DIGIT_2",
  DIGIT_3: "DIGIT_3",
  MULTIPLIER: "MULTIPLIER",
  TOLERANCE: "TOLERANCE",
  TEMPCO: "TEMPCO",
});

const ROLE_LAYOUTS = Object.freeze({
  3: [BandRoles.DIGIT_1, BandRoles.DIGIT_2, BandRoles.MULTIPLIER],
  4: [BandRoles.DIGIT_1, BandRoles.DIGIT_2, BandRoles.MULTIPLIER, BandRoles.TOLERANCE],
  5: [BandRoles.DIGIT_1, BandRoles.DIGIT_2, BandRoles.DIGIT_3, BandRoles.MULTIPLIER, BandRoles.TOLERANCE],
  6: [BandRoles.DIGIT_1, BandRoles.DIGIT_2, BandRoles.DIGIT_3, BandRoles.MULTIPLIER, BandRoles.TOLERANCE, BandRoles.TEMPCO],
});

export function rolesFor(bandCount) {
  return ROLE_LAYOUTS[bandCount] || null;
}

/**
 * Validate a colour sequence for a band count.
 * @returns {{ valid: boolean, errors: Array<{band: number, message: string}> }}
 */
export function validate(bandCount, colourKeys) {
  const errors = [];
  const roles = rolesFor(bandCount);
  if (!roles) {
    return { valid: false, errors: [{ band: 0, message: `Unsupported band count: ${bandCount}` }] };
  }
  if (!Array.isArray(colourKeys) || colourKeys.length !== bandCount) {
    return { valid: false, errors: [{ band: 0, message: `Expected ${bandCount} colours, received ${colourKeys?.length ?? 0}.` }] };
  }

  colourKeys.forEach((colour, i) => {
    const role = roles[i];
    if (role === BandRoles.DIGIT_1 || role === BandRoles.DIGIT_2 || role === BandRoles.DIGIT_3) {
      if (colour === "gold" || colour === "silver") {
        errors.push({
          band: i + 1,
          message: `Band ${i + 1} (${colour}) cannot be a significant digit. Gold and silver are only used for multiplier, tolerance or temperature coefficient.`,
        });
      }
    }
    if (role === BandRoles.MULTIPLIER && !(colour in MULTIPLIERS)) {
      errors.push({ band: i + 1, message: `Band ${i + 1}: ${colour} has no multiplier value.` });
    }
    if (role === BandRoles.TOLERANCE && !(colour in TOLERANCES)) {
      errors.push({ band: i + 1, message: `Band ${i + 1}: ${colour} is not a valid tolerance colour.` });
    }
    if (role === BandRoles.TEMPCO && !(colour in TEMPCO)) {
      errors.push({ band: i + 1, message: `Band ${i + 1}: ${colour} is not a valid temperature coefficient colour.` });
    }
  });

  return { valid: errors.length === 0, errors };
}
