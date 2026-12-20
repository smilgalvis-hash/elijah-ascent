import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleWeapon, ownedWeapons, WEAPONS } from "../../src/combat/weapons.js";

const owning = (...powers) => (weaponId) => weaponId === "light-bolt" || powers.includes(weaponId);

test("the owned weapons are listed in table order, the Light Bolt always first", () => {
  assert.deepEqual(ownedWeapons(owning("trumpet-call", "whirlwind")), ["light-bolt", "whirlwind", "trumpet-call"]);
  assert.deepEqual(ownedWeapons(owning()), ["light-bolt"]);
});

test("AC5.3 — cycling forward skips unowned powers and wraps around to the Light Bolt", () => {
  const owns = owning("whirlwind", "trumpet-call");
  assert.equal(cycleWeapon("light-bolt", 1, owns), "whirlwind");
  assert.equal(cycleWeapon("whirlwind", 1, owns), "trumpet-call", "Living Coal is skipped");
  assert.equal(cycleWeapon("trumpet-call", 1, owns), "light-bolt", "it wraps");
});

test("AC5.3 — cycling backward skips unowned powers and wraps around to the last owned", () => {
  const owns = owning("living-coal");
  assert.equal(cycleWeapon("light-bolt", -1, owns), "living-coal", "it wraps past the unowned Trumpet Call");
  assert.equal(cycleWeapon("living-coal", -1, owns), "light-bolt");
});

test("with only the Light Bolt owned, cycling stays on it", () => {
  assert.equal(cycleWeapon("light-bolt", 1, owning()), "light-bolt");
  assert.equal(cycleWeapon("light-bolt", -1, owning()), "light-bolt");
});

test("every weapon has a name for the menu", () => {
  assert.deepEqual(WEAPONS.map(({ id, name }) => [id, name]), [
    ["light-bolt", "LIGHT BOLT"], ["whirlwind", "WHIRLWIND"], ["living-coal", "LIVING COAL"], ["trumpet-call", "TRUMPET CALL"],
  ]);
});
