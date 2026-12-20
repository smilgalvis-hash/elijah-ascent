import { WEAPON_IDS, hitAgainst } from "./damage-table.js";

/** Each weapon's name as the pause menu shows it, in table order. */
export const WEAPONS = Object.freeze([
  Object.freeze({ id: "light-bolt", name: "LIGHT BOLT" }),
  Object.freeze({ id: "whirlwind", name: "WHIRLWIND" }),
  Object.freeze({ id: "living-coal", name: "LIVING COAL" }),
  Object.freeze({ id: "trumpet-call", name: "TRUMPET CALL" }),
]);

/** The weapons Elijah may equip, in table order; `ownsPower` is C9's `progress.ownsPower`. */
export function ownedWeapons(ownsPower) {
  return WEAPON_IDS.filter((weaponId) => weaponId === "light-bolt" || ownsPower(weaponId));
}

/** The owned weapon after `current` in table order (`direction` 1) or before it (-1), wrapping around. */
export function cycleWeapon(current, direction, ownsPower) {
  const owned = ownedWeapons(ownsPower);
  const index = owned.indexOf(current);
  if (index < 0) return owned[0];
  return owned[(index + direction + owned.length) % owned.length];
}

/**
 * Lands one hit of a weapon on a C6 target, with the damage the table gives against it. An angel names
 * itself by `angelId`; the hit's `reaction` tells it a weakness was struck. Answers whether it absorbed it.
 */
export function strike(target, weaponId, level = "light") {
  const hit = hitAgainst(weaponId, target.angelId ?? null, level);
  return target.takeHit(weaponId, hit.damage, { ...hit, level });
}
