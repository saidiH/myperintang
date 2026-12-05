// Verified State model per SDDD Table 4. Pure module.
// The single decoding input. Detection proposals never bypass this.
import { validate } from "../decode/validate.js";

export const Origin = Object.freeze({ DETECTED: "DETECTED", USER: "USER" });
export const ConfirmationStatus = Object.freeze({ PROVISIONAL: "PROVISIONAL", CONFIRMED: "CONFIRMED" });

/**
 * Create a Verified State from a detection proposal or from scratch.
 * @param {number} bandCount 3..6
 * @param {string[]} colourKeys per-band colour keys, ordered from band 1
 */
export function createVerifiedState(bandCount, colourKeys, origins = null) {
  const bands = colourKeys.map((colour, i) => ({
    colour,
    origin: origins ? origins[i] : Origin.USER,
    confirmed: false,
  }));
  return {
    bandCount,
    bands,
    orientation: "AUTO",
    confirmationStatus: ConfirmationStatus.PROVISIONAL,
    lastModified: 0,
  };
}

/** Set a band colour; marks origin USER and status PROVISIONAL. */
export function setBandColour(state, bandIndex, colourKey) {
  if (bandIndex < 0 || bandIndex >= state.bandCount) return state;
  state.bands[bandIndex] = { colour: colourKey, origin: Origin.USER, confirmed: false };
  state.confirmationStatus = ConfirmationStatus.PROVISIONAL;
  state.lastModified = bandIndex;
  return state;
}

/** Change band count; resets colours to placeholders and clears confirmation. */
export function setBandCount(state, bandCount) {
  if (bandCount < 3 || bandCount > 6) return state;
  const prev = state.bands.slice(0, bandCount).map(b => ({ ...b, confirmed: false }));
  while (prev.length < bandCount) {
    prev.push({ colour: "brown", origin: Origin.USER, confirmed: false });
  }
  state.bandCount = bandCount;
  state.bands = prev;
  state.confirmationStatus = ConfirmationStatus.PROVISIONAL;
  state.lastModified = -1;
  return state;
}

export function markAllConfirmed(state) {
  state.bands.forEach(b => { b.confirmed = true; });
  state.confirmationStatus = ConfirmationStatus.CONFIRMED;
  return state;
}

/**
 * Validation gate: confirmable only when no impossible combination exists.
 * @returns {{ confirmable: boolean, errors: Array }}
 */
export function checkConfirmable(state) {
  const colours = state.bands.map(b => b.colour);
  const v = validate(state.bandCount, colours);
  return { confirmable: v.valid, errors: v.errors };
}
