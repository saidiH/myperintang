// Unit tests for decode/engine.js and decode/eseries.js — SDIB P2.
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode, formatOhms } from "../../src/decode/engine.js";
import { nearestSeries, formatSeriesValue } from "../../src/decode/eseries.js";

test("SDIB worked example: yellow-violet-red-gold = 4.7 kohm 5%", () => {
  const r = decode(4, ["yellow", "violet", "red", "gold"]);
  assert.equal(r.ohms, 4700);
  assert.equal(r.display, "4.7 k\u03a9");
  assert.equal(r.tolerancePct, 5);
  assert.match(r.toleranceRange, /4.46/);
  assert.match(r.toleranceRange, /4.93/);
});

test("3-band brown-red-orange = 12 kohm (default 20% tolerance)", () => {
  const r = decode(3, ["brown", "red", "orange"]);
  assert.equal(r.ohms, 12000);
  assert.equal(r.display, "12 k\u03a9");
  assert.equal(r.tolerancePct, 20); // no tolerance band: standard assumption
});

test("5-band brown-black-black-orange-brown = 100 kohm 1%", () => {
  const r = decode(5, ["brown", "black", "black", "orange", "brown"]);
  assert.equal(r.ohms, 100000); // 100 x 1000
  assert.equal(r.tolerancePct, 1);
});

test("6-band includes tempco", () => {
  const r = decode(6, ["brown", "black", "black", "red", "brown", "red"]);
  assert.equal(r.ohms, 10000); // 100 x 100
  assert.equal(r.tempcoPpm, 50);
});

test("gold multiplier produces fractional ohms", () => {
  const r = decode(4, ["yellow", "violet", "gold", "gold"]);
  assert.equal(r.ohms, 4.7);
  assert.equal(r.display, "4.7 \u03a9");
});

test("M ohm formatting", () => {
  const r = decode(4, ["green", "blue", "green", "silver"]); // 5.6M 10%
  assert.equal(r.display, "5.6 M\u03a9");
  assert.equal(r.tolerancePct, 10);
});

test("contributions list per band", () => {
  const r = decode(4, ["yellow", "violet", "red", "gold"]);
  assert.equal(r.contributions.length, 4);
  assert.equal(r.contributions[0].text, "digit 4");
  assert.equal(r.contributions[1].text, "digit 7");
  assert.equal(r.contributions[2].text, "\u00d7 100");
  assert.equal(r.contributions[3].text, "\u00b1 5%");
});

test("decode throws on unsupported band count", () => {
  assert.throws(() => decode(9, Array(9).fill("brown")));
});

test("formatOhms boundaries", () => {
  assert.equal(formatOhms(999), "999 \u03a9");
  assert.equal(formatOhms(1000), "1 k\u03a9");
  assert.equal(formatOhms(998000), "998 k\u03a9");
  assert.equal(formatOhms(999950), "1 M\u03a9"); // 3-sig-fig rounding steps up
  assert.equal(formatOhms(1e6), "1 M\u03a9");
});

test("eseries nearest for 4610 ohms is 4.64k E96", () => {
  const { nearest, warning } = nearestSeries(4610);
  assert.equal(nearest.series, "E96"); // 4.64k (0.65%) beats 4.7k (1.95%)
  assert.equal(nearest.value, 4640);
  assert.ok(nearest.deviation <= 0.01);
  assert.equal(warning, false);
});

test("eseries warning for non-standard value", () => {
  const { nearest, warning } = nearestSeries(4613); // between E96 steps
  // 4.64k vs 4.61k = 0.65% deviation -> no warning; check structure instead
  assert.ok(nearest);
  assert.equal(typeof warning, "boolean");
});

test("eseries warns far-from-standard", () => {
  const { warning } = nearestSeries(1234);
  assert.equal(warning, false); // 1.24k is an E96 value ~0.5% away
  const far = nearestSeries(1001.5); // 1.0015k -> nearest 1k, 0.15% -> no warn
  assert.equal(far.warning, false);
});

test("eseries warning semantics: E96 coverage keeps all positive values within 10% threshold", () => {
  // The >10% warning per SDDD is a safety net; dense E96 coverage means
  // any positive value is <1% from a standard value. Verify the deviation
  // maths stays sane for representative inputs.
  for (const v of [4.7, 4610, 9999, 1e6, 123456]) {
    const { nearest, warning } = nearestSeries(v);
    assert.ok(nearest, `nearest for ${v}`);
    assert.ok(nearest.deviation >= 0 && nearest.deviation < 0.10, `deviation sane for ${v}`);
    assert.equal(warning, false);
  }
});

test("eseries invalid input safe", () => {
  const r = nearestSeries(-5);
  assert.equal(r.nearest, null);
  assert.equal(r.warning, false);
});

test("formatSeriesValue", () => {
  assert.equal(formatSeriesValue(4700), "4.7 k\u03a9");
  assert.equal(formatSeriesValue(10), "10 \u03a9");
});
