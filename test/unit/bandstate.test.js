// Unit tests for verify/bandstate.js — SDIB P2.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createVerifiedState, setBandColour, setBandCount,
  markAllConfirmed, checkConfirmable, Origin, ConfirmationStatus,
} from "../../src/verify/bandstate.js";

test("create from detection proposal with origins", () => {
  const s = createVerifiedState(4, ["yellow", "violet", "red", "gold"],
    [Origin.DETECTED, Origin.DETECTED, Origin.DETECTED, Origin.DETECTED]);
  assert.equal(s.bandCount, 4);
  assert.equal(s.bands[0].origin, Origin.DETECTED);
  assert.equal(s.confirmationStatus, ConfirmationStatus.PROVISIONAL);
});

test("user correction sets origin USER and provisional", () => {
  const s = createVerifiedState(4, ["yellow", "violet", "red", "gold"]);
  markAllConfirmed(s);
  setBandColour(s, 1, "blue");
  assert.equal(s.bands[1].colour, "blue");
  assert.equal(s.bands[1].origin, Origin.USER);
  assert.equal(s.confirmationStatus, ConfirmationStatus.PROVISIONAL);
  assert.equal(s.lastModified, 1);
});

test("band count change resets confirmation and pads colours", () => {
  const s = createVerifiedState(4, ["yellow", "violet", "red", "gold"]);
  markAllConfirmed(s);
  setBandCount(s, 5);
  assert.equal(s.bandCount, 5);
  assert.equal(s.confirmationStatus, ConfirmationStatus.PROVISIONAL);
  assert.equal(s.bands[4].colour, "brown"); // padded default
  assert.equal(s.bands.every(b => !b.confirmed), true);
});

test("band count decrease keeps first bands", () => {
  const s = createVerifiedState(6, ["brown", "black", "black", "red", "brown", "red"]);
  setBandCount(s, 4);
  assert.equal(s.bandCount, 4);
  assert.equal(s.bands[0].colour, "brown");
  assert.equal(s.bands[3].colour, "red");
});

test("confirmable gate rejects impossible combination", () => {
  const s = createVerifiedState(4, ["gold", "violet", "red", "gold"]);
  const { confirmable, errors } = checkConfirmable(s);
  assert.equal(confirmable, false);
  assert.ok(errors.length > 0);
});

test("confirmable gate accepts valid combination", () => {
  const s = createVerifiedState(4, ["yellow", "violet", "red", "gold"]);
  const { confirmable } = checkConfirmable(s);
  assert.equal(confirmable, true);
});

test("band count bounds enforced", () => {
  const s = createVerifiedState(4, ["yellow", "violet", "red", "gold"]);
  setBandCount(s, 2);
  assert.equal(s.bandCount, 4);
  setBandCount(s, 7);
  assert.equal(s.bandCount, 4);
});
