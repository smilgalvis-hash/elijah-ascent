import { test } from "node:test";
import assert from "node:assert/strict";
import { fullEnergy, spendEnergy, restoreEnergy, energyCost, MAXIMUM_ENERGY } from "../../src/combat/energy.js";

test("each power starts with 28 energy, and costs 3, 1 and 4 a use; the Light Bolt costs nothing", () => {
  assert.equal(MAXIMUM_ENERGY, 28);
  assert.deepEqual(fullEnergy(), { whirlwind: 28, "living-coal": 28, "trumpet-call": 28 });
  assert.deepEqual(["light-bolt", "whirlwind", "living-coal", "trumpet-call"].map(energyCost), [0, 3, 1, 4]);
});

test("AC5.2 — with 2 energy left, Whirlwind does not fire and energy stays 2", () => {
  const energy = { ...fullEnergy(), whirlwind: 2 };
  const result = spendEnergy(energy, "whirlwind");
  assert.equal(result.fired, false);
  assert.equal(result.energy.whirlwind, 2);
});

test("a shot that costs exactly what is left fires and leaves 0, never below", () => {
  const result = spendEnergy({ ...fullEnergy(), "trumpet-call": 4 }, "trumpet-call");
  assert.equal(result.fired, true);
  assert.equal(result.energy["trumpet-call"], 0);
  const again = spendEnergy(result.energy, "trumpet-call");
  assert.deepEqual([again.fired, again.energy["trumpet-call"]], [false, 0]);
});

test("spending drains only the power that fired, and the Light Bolt always fires without draining", () => {
  const start = fullEnergy();
  const coal = spendEnergy(start, "living-coal");
  assert.deepEqual(coal.energy, { ...start, "living-coal": 27 });
  assert.deepEqual(start, fullEnergy(), "the energy given is not changed");
  const bolt = spendEnergy({ whirlwind: 0, "living-coal": 0, "trumpet-call": 0 }, "light-bolt");
  assert.equal(bolt.fired, true);
});

test("restoring tops up one power and never above 28", () => {
  const low = { ...fullEnergy(), whirlwind: 5 };
  assert.equal(restoreEnergy(low, "whirlwind", 2).whirlwind, 7);
  assert.equal(restoreEnergy({ ...low, whirlwind: 27 }, "whirlwind", 2).whirlwind, 28);
  assert.deepEqual(restoreEnergy(low, "light-bolt", 2), low, "the Light Bolt has no energy to restore");
});
