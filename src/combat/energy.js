/** A full energy bar, in units; each unit is one segment of the bar. */
export const MAXIMUM_ENERGY = 28;

const COSTS = Object.freeze({ "light-bolt": 0, whirlwind: 3, "living-coal": 1, "trumpet-call": 4 });
const POWERS = Object.freeze(["whirlwind", "living-coal", "trumpet-call"]);

/** The energy one use of a weapon costs; the Light Bolt never drains (FR9). */
export function energyCost(weaponId) {
  return COSTS[weaponId] ?? 0;
}

/** Every power's energy at the start of a stage: full. */
export function fullEnergy() {
  return Object.fromEntries(POWERS.map((power) => [power, MAXIMUM_ENERGY]));
}

/**
 * One use of a weapon, counted: it fires only if its cost is no more than what is left, and then
 * drains exactly that cost (BR5.3). Returns the new energy and whether it fired; never changes `energy`.
 */
export function spendEnergy(energy, weaponId) {
  const cost = energyCost(weaponId);
  if (cost === 0) return { energy, fired: true };
  const left = energy[weaponId] ?? 0;
  if (cost > left) return { energy, fired: false };
  return { energy: { ...energy, [weaponId]: left - cost }, fired: true };
}

/** Tops one power up by `amount`, never past a full bar; the Light Bolt has none to top up. */
export function restoreEnergy(energy, weaponId, amount) {
  if (!(weaponId in energy)) return energy;
  return { ...energy, [weaponId]: Math.max(0, Math.min(MAXIMUM_ENERGY, energy[weaponId] + amount)) };
}
