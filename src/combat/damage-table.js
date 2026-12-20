/** The weapons of contract C7, in table order: the order the menu lists them and Q/E cycle through them. */
export const WEAPON_IDS = Object.freeze(["light-bolt", "whirlwind", "living-coal", "trumpet-call"]);
/** The angels whose weaknesses the table holds. */
export const ANGEL_IDS = Object.freeze(["kerubiel", "seraphiel", "gabriel"]);

const LIGHT_BOLT = Object.freeze({ light: 1, medium: 2, great: 3 });

/** What an ordinary enemy takes from each weapon; the Light Bolt by its charge. */
const BASE_DAMAGE = Object.freeze({ whirlwind: 2, "living-coal": 2, "trumpet-call": 3 });

/** The weakness cycle (FR10): what each power deals each angel. A weakness is marked by its reaction. */
const ANGEL_DAMAGE = Object.freeze({
  whirlwind: { kerubiel: 0, seraphiel: 4, gabriel: 1 },
  "living-coal": { kerubiel: 1, seraphiel: 0, gabriel: 4 },
  "trumpet-call": { kerubiel: 4, seraphiel: 1, gabriel: 0 },
});
const WEAKNESS = Object.freeze({ seraphiel: "whirlwind", gabriel: "living-coal", kerubiel: "trumpet-call" });

/**
 * One hit's outcome: the damage a weapon deals a target, and whether it struck the target's weakness,
 * which makes an angel react. `targetId` is an angel id, or anything else for an ordinary enemy;
 * `level` is the Light Bolt's charge.
 */
export function hitAgainst(weaponId, targetId, level = "light") {
  if (weaponId === "light-bolt") return { damage: LIGHT_BOLT[level] ?? 0, reaction: false };
  const againstAngel = ANGEL_DAMAGE[weaponId]?.[targetId];
  if (againstAngel !== undefined) return { damage: againstAngel, reaction: WEAKNESS[targetId] === weaponId };
  return { damage: BASE_DAMAGE[weaponId] ?? 0, reaction: false };
}

/** The C7 damage a weapon deals a target: every weapon and angel reads it here, and none hard-codes its own. */
export function damageAgainst(weaponId, targetId, level = "light") {
  return hitAgainst(weaponId, targetId, level).damage;
}
