// Standard resistor colour code table (immutable reference data).
// Colour keys are stable identifiers used across vision, verify and decode.
export const COLOURS = Object.freeze({
  black:  { digit: 0, hex: "#111111" },
  brown:  { digit: 1, hex: "#6B3F23" },
  red:    { digit: 2, hex: "#C0392B" },
  orange: { digit: 3, hex: "#E67E22" },
  yellow: { digit: 4, hex: "#F1C40F" },
  green:  { digit: 5, hex: "#27AE60" },
  blue:   { digit: 6, hex: "#2980D9" },
  violet: { digit: 7, hex: "#8E44AD" },
  grey:   { digit: 8, hex: "#7F8C8D" },
  white:  { digit: 9, hex: "#F4F4F0" },
  gold:   { hex: "#C9A227" },
  silver: { hex: "#C0C0C8" },
});

export const MULTIPLIERS = Object.freeze({
  black: 1,
  brown: 10,
  red: 100,
  orange: 1e3,
  yellow: 1e4,
  green: 1e5,
  blue: 1e6,
  violet: 1e7,
  grey: 1e8,
  white: 1e9,
  gold: 0.1,
  silver: 0.01,
});

export const TOLERANCES = Object.freeze({
  brown: 1,
  red: 2,
  green: 0.5,
  blue: 0.25,
  violet: 0.1,
  grey: 0.01,
  gold: 5,
  silver: 10,
});

export const TEMPCO = Object.freeze({
  // ppm/°C (6-band resistors)
  black: 250,
  brown: 100,
  red: 50,
  orange: 15,
  yellow: 25,
  blue: 10,
  violet: 5,
});

// Colour-code order used by the swatch palette (SDDD 6.5).
export const SWATCH_ORDER = Object.freeze([
  "brown", "red", "orange", "yellow", "green", "blue",
  "violet", "grey", "white", "black", "gold", "silver",
]);
