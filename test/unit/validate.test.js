// Unit tests for decode/validate.js — SDIB P2.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, rolesFor } from "../../src/decode/validate.js";

test("valid 4-band sequence passes", () => {
  const r = validate(4, ["yellow", "violet", "red", "gold"]);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
});

test("gold as significant digit is rejected with explanation", () => {
  const r = validate(4, ["gold", "violet", "red", "gold"]);
  assert.equal(r.valid, false);
  assert.ok(r.errors.some(e => e.band === 1 && /gold/.test(e.message)));
});

test("silver as significant digit is rejected", () => {
  const r = validate(5, ["silver", "red", "black", "orange", "gold"]);
  assert.equal(r.valid, false);
});

test("gold in multiplier position is valid", () => {
  const r = validate(4, ["yellow", "violet", "gold", "gold"]); // 4.7 ohm 5%
  assert.equal(r.valid, true);
});

test("invalid tolerance colour rejected", () => {
  const r = validate(4, ["brown", "black", "red", "orange"]);
  assert.equal(r.valid, false);
  assert.ok(r.errors.some(e => e.band === 4));
});

test("wrong band count rejected", () => {
  const r = validate(4, ["brown", "red", "black"]);
  assert.equal(r.valid, false);
});

test("unsupported band count rejected", () => {
  const r = validate(7, ["brown", "red", "black", "gold", "gold", "gold", "gold"]);
  assert.equal(r.valid, false);
  assert.equal(rolesFor(7), null);
});

test("6-band valid with tempco", () => {
  const r = validate(6, ["brown", "black", "black", "red", "brown", "red"]);
  assert.equal(r.valid, true, JSON.stringify(r.errors));
});

test("6-band invalid tempco colour rejected", () => {
  const r = validate(6, ["brown", "black", "black", "red", "brown", "white"]);
  assert.equal(r.valid, false);
  assert.ok(r.errors.some(e => e.band === 6));
});

test("3-band valid without tolerance", () => {
  const r = validate(3, ["brown", "red", "orange"]);
  assert.equal(r.valid, true);
});
