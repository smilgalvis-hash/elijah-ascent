import { test } from "node:test";
import assert from "node:assert/strict";
import { damageAgainst, hitAgainst, WEAPON_IDS, ANGEL_IDS } from "../../src/combat/damage-table.js";

// The weakness table of U5's specification, written out cell by cell: [weapon, angel, damage, reaction].
const ANGEL_CELLS = [
  ["whirlwind", "kerubiel", 0, false],
  ["whirlwind", "seraphiel", 4, true],
  ["whirlwind", "gabriel", 1, false],
  ["living-coal", "kerubiel", 1, false],
  ["living-coal", "seraphiel", 0, false],
  ["living-coal", "gabriel", 4, true],
  ["trumpet-call", "kerubiel", 4, true],
  ["trumpet-call", "seraphiel", 1, false],
  ["trumpet-call", "gabriel", 0, false],
];

test("the weapons are listed in table order, and the angels are the three of the trials", () => {
  assert.deepEqual(WEAPON_IDS, ["light-bolt", "whirlwind", "living-coal", "trumpet-call"]);
  assert.deepEqual(ANGEL_IDS, ["kerubiel", "seraphiel", "gabriel"]);
});

for (const [weaponId, angelId, damage, reaction] of ANGEL_CELLS) {
  test(`AC5.1 — ${weaponId} deals ${damage} to ${angelId}${reaction ? ", with a reaction" : ""}`, () => {
    assert.equal(damageAgainst(weaponId, angelId), damage);
    assert.deepEqual(hitAgainst(weaponId, angelId), { damage, reaction });
  });
}

for (const angelId of ANGEL_IDS) {
  test(`AC5.1 — the Light Bolt deals 1, 2 and 3 to ${angelId} by its charge, with no reaction`, () => {
    assert.deepEqual(["light", "medium", "great"].map((level) => damageAgainst("light-bolt", angelId, level)), [1, 2, 3]);
    assert.equal(damageAgainst("light-bolt", angelId), 1, "an uncharged bolt by default");
    assert.equal(hitAgainst("light-bolt", angelId, "great").reaction, false);
  });
}

test("AC5.1 — every weapon-and-angel cell is asserted above, and no other cell exists", () => {
  const asserted = new Set(ANGEL_CELLS.map(([weapon, angel]) => `${weapon}/${angel}`));
  for (const angel of ANGEL_IDS) asserted.add(`light-bolt/${angel}`);
  const cells = WEAPON_IDS.flatMap((weapon) => ANGEL_IDS.map((angel) => `${weapon}/${angel}`));
  assert.deepEqual([...asserted].sort(), cells.sort());
});

test("each angel is immune to its own power and weak to exactly one other (FR10)", () => {
  const own = { kerubiel: "whirlwind", seraphiel: "living-coal", gabriel: "trumpet-call" };
  for (const angelId of ANGEL_IDS) {
    assert.equal(damageAgainst(own[angelId], angelId), 0, `${angelId} is immune to its own power`);
    const weaknesses = WEAPON_IDS.filter((weapon) => hitAgainst(weapon, angelId).reaction);
    assert.equal(weaknesses.length, 1, angelId);
  }
});

test("ordinary enemies take each weapon's base damage: Light Bolt 1/2/3, Whirlwind 2, Living Coal 2, Trumpet Call 3", () => {
  for (const target of [null, undefined, "walker"]) {
    assert.deepEqual(["light", "medium", "great"].map((level) => damageAgainst("light-bolt", target, level)), [1, 2, 3]);
    assert.deepEqual(["whirlwind", "living-coal", "trumpet-call"].map((weapon) => damageAgainst(weapon, target)), [2, 2, 3]);
    assert.equal(hitAgainst("trumpet-call", target).reaction, false);
  }
});

test("an unknown weapon deals nothing", () => {
  assert.equal(damageAgainst("sling", "kerubiel"), 0);
  assert.equal(damageAgainst("sling", null), 0);
});
