import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Entity } from "../../src/world/entity.js";
import { Input } from "../../src/engine/input.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Walker } from "../../src/stages/test/test-entities.js";
import { Elijah } from "../../src/player/elijah.js";
import { elijahSheet, paletteFor, TUNIC_SLOTS, MANTLE_SLOTS } from "../../src/player/elijah-sheet.js";
import { APPEAR_STEPS } from "../../src/player/constants.js";
import { Whirlwind, RING_RADIUS } from "../../src/combat/whirlwind.js";
import { LivingCoal, FLAME_STEPS } from "../../src/combat/living-coal.js";
import { TrumpetCall, SHAKE_STEPS } from "../../src/combat/trumpet-call.js";
import { spiralSheet, coalSheet, waveSheet, hornSheet, iconSheet } from "../../src/combat/power-sprites.js";
import { WEAPON_IDS } from "../../src/combat/damage-table.js";

const blank = "................";
const room = new TileMap([...Array(12).fill(blank), "################", "################"]);
const wideRoom = new TileMap([...Array(12).fill(blank.repeat(2)), "#".repeat(32), "#".repeat(32)]);

/** Elijah on the floor of an open room at the left, facing right, done appearing, owning `powers`. */
const setUp = ({ powers = ["whirlwind", "living-coal", "trumpet-call"], map = room } = {}) => {
  const effects = [];
  const player = new Elijah({ ownsPower: (id) => id === "light-bolt" || powers.includes(id) });
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) }, random: () => 0.9 });
  world.enterRoom(map);
  player.reset(16, 176);
  const input = new Input();
  steps(world, input, APPEAR_STEPS + 2);
  effects.length = 0;
  return { world, player, input, effects };
};

function steps(world, input, count, keys = []) {
  for (const key of keys) input.keyDown(key);
  for (let step = 0; step < count; step += 1) {
    input.step();
    world.step(input);
  }
  for (const key of keys) input.keyUp(key);
}

const of = (world, Kind) => world.entities.filter((entity) => entity instanceof Kind);

test("FR8 — Q and E cycle through the owned powers in table order, sounding `weapon-switch`", () => {
  const { world, player, input, effects } = setUp({ powers: ["living-coal", "trumpet-call"] });
  const seen = [];
  for (let press = 0; press < 3; press += 1) {
    steps(world, input, 1, ["KeyE"]);
    steps(world, input, 1);
    seen.push(player.weaponId);
  }
  assert.deepEqual(seen, ["living-coal", "trumpet-call", "light-bolt"]);
  steps(world, input, 1, ["KeyQ"]);
  assert.equal(player.weaponId, "trumpet-call");
  assert.deepEqual(effects, Array(4).fill("weapon-switch"));
});

test("with no power owned, Q and E change nothing and make no sound", () => {
  const { world, player, input, effects } = setUp({ powers: [] });
  steps(world, input, 1, ["KeyE"]);
  assert.equal(player.weaponId, "light-bolt");
  assert.deepEqual(effects, []);
});

test("BR5.2 — each power recolours only his tunic and mantle: sky blue and silver, ember and dark red, gold and purple", () => {
  assert.equal(paletteFor("light-bolt"), elijahSheet.palette);
  const expected = {
    whirlwind: ["#78c8f8", "#3c88c8", "#d0d8e4", "#8890a4"],
    "living-coal": ["#f89038", "#c05818", "#8c1c1c", "#4c0c10"],
    "trumpet-call": ["#f8d850", "#c89820", "#6a30b0", "#3c1870"],
  };
  const slots = [...TUNIC_SLOTS, ...MANTLE_SLOTS];
  for (const [weaponId, colours] of Object.entries(expected)) {
    const palette = paletteFor(weaponId);
    assert.deepEqual(slots.map((slot) => palette[slot]), colours, weaponId);
    palette.forEach((colour, slot) => {
      if (!slots.includes(slot)) assert.equal(colour, elijahSheet.palette[slot], `${weaponId} keeps slot ${slot}`);
    });
    assert.equal(new Set(palette.slice(1)).size, 15, `${weaponId} keeps 15 distinct colours`);
  }
});

test("he is drawn in the equipped power's palette", () => {
  const { world, player, input } = setUp();
  steps(world, input, 1, ["KeyE"]);
  const drawn = [];
  player.draw({ drawSprite: (...call) => drawn.push(call), fillRectangle() {} }, { x: 0, y: 0 });
  const [sheet, , , , options] = drawn[0];
  assert.equal(sheet, elijahSheet);
  assert.equal(options.palette, paletteFor("whirlwind"));
});

test("AC5.2 — with 2 energy left, pressing fire with Whirlwind raises no ring and energy stays 2", () => {
  const { world, player, input, effects } = setUp();
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1);
  player.energies.whirlwind = 2;
  effects.length = 0;
  steps(world, input, 1, ["KeyX"]);
  assert.equal(of(world, Whirlwind).length, 0);
  assert.equal(player.energy, 2);
  assert.deepEqual(effects, []);
});

test("FR14 — the first Whirlwind press raises a ring of four spirals around him for 3 energy; the next sends it off free", () => {
  const { world, player, input, effects } = setUp();
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1);
  effects.length = 0;
  steps(world, input, 1, ["KeyX"]);
  const [ring] = of(world, Whirlwind);
  assert.equal(player.energy, 25);
  assert.deepEqual(effects, ["whirlwind"]);
  assert.equal(ring.spirals().length, 4);
  for (const spiral of ring.spirals()) {
    const distance = Math.hypot(spiral.x + 4 - player.centreX, spiral.y + 4 - player.centreY);
    assert.ok(Math.abs(distance - RING_RADIUS) < 0.001, `a spiral orbits at ${distance}`);
  }
  steps(world, input, 1);
  steps(world, input, 1, ["KeyX"]);
  assert.equal(ring.launched, true);
  assert.equal(player.energy, 25, "the launch costs nothing");
  const from = ring.centre.x;
  steps(world, input, 10);
  assert.equal(ring.centre.x, from + 30, "it flies forward at 3 pixels a step");
  assert.ok(ring.radius > RING_RADIUS, "spreading as it goes");
});

test("the Whirlwind's ring hurts what it touches and blocks a hostile projectile", () => {
  const { world, input } = setUp();
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1);
  const walker = world.spawn(new Walker({ x: 40, y: 176 }));
  walker.health = 10;
  const shot = world.spawn(Object.assign(new Entity({ x: 30, y: 160, width: 6, height: 6 }), { hostileProjectile: true }));
  steps(world, input, 1, ["KeyX"]);
  steps(world, input, 40);
  assert.equal(walker.health, 8, "it took the Whirlwind's 2 once");
  assert.equal(shot.isAlive, false);
});

test("FR14 — Living Coal is lobbed in an arc for 1 energy and bursts into three flames that burn for 40 steps; two at most", () => {
  const { world, player, input, effects } = setUp();
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1, ["KeyE"]);
  assert.equal(player.weaponId, "living-coal");
  effects.length = 0;
  steps(world, input, 1, ["KeyX"]);
  const [coal] = of(world, LivingCoal);
  assert.deepEqual([coal.vx, effects], [2, ["living-coal"]]);
  assert.ok(coal.vy < 0, "it rises first");
  steps(world, input, 1);
  steps(world, input, 1, ["KeyX"]);
  steps(world, input, 1);
  steps(world, input, 1, ["KeyX"]);
  assert.equal(of(world, LivingCoal).length, 2, "a third is not thrown");
  assert.equal(player.energy, 26);
  let burst = 0;
  while (!coal.flames) {
    steps(world, input, 1);
    burst += 1;
    assert.ok(burst < 120, "it lands");
  }
  assert.equal(coal.flames.length, 3);
  steps(world, input, FLAME_STEPS - 1);
  assert.equal(coal.isAlive, true);
  steps(world, input, 1);
  assert.equal(coal.isAlive, false);
});

test("FR14 — Trumpet Call sends one tall wave through walls for 4 energy, and shakes the screen 2 pixels for 8 steps", () => {
  const walled = new TileMap([...Array(6).fill(blank), ...Array(6).fill("........#......."), "################", "################"]);
  const { world, player, input, effects } = setUp({ map: walled });
  steps(world, input, 1, ["KeyQ"]);
  effects.length = 0;
  steps(world, input, 1, ["KeyX"]);
  const [wave] = of(world, TrumpetCall);
  assert.deepEqual([wave.width, wave.height, wave.vx], [16, 64, 3.5]);
  assert.deepEqual(effects, ["trumpet-call"]);
  assert.equal(player.energy, 24);
  const shakes = [world.shakeOffset()];
  for (let step = 1; step <= SHAKE_STEPS; step += 1) {
    steps(world, input, 1, step === 1 ? ["KeyX"] : []);
    shakes.push(world.shakeOffset());
  }
  assert.equal(of(world, TrumpetCall).length, 1, "one at a time");
  assert.deepEqual(shakes.map(Math.abs), [2, 2, 2, 2, 2, 2, 2, 2, 0]);
  steps(world, input, 30);
  assert.ok(wave.isAlive && wave.x > 9 * 16, "it passed through the wall");
});

test("an energy orb tops up the equipped power; the Light Bolt still fires with every power empty", () => {
  const { world, player, input } = setUp();
  steps(world, input, 1, ["KeyQ"]);
  player.energies["trumpet-call"] = 3;
  player.restoreEnergy(2);
  assert.equal(player.energy, 5);
  steps(world, input, 1, ["KeyE"]);
  assert.equal(player.weaponId, "light-bolt");
  player.energies = { whirlwind: 0, "living-coal": 0, "trumpet-call": 0 };
  steps(world, input, 1, ["KeyX"]);
  assert.equal(world.entities.length, 1, "a Light Bolt left his hand");
});

test("the power sheets and icons are well formed, with an icon per weapon", () => {
  for (const sheet of [spiralSheet, coalSheet, waveSheet, hornSheet, iconSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet), sheet.name);
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
  assert.deepEqual(Object.keys(iconSheet.frames), [...WEAPON_IDS]);
});

test("a whirlwind ring dissolves when he switches away from it", () => {
  const { world, player, input } = setUp({ map: wideRoom });
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1);
  steps(world, input, 1, ["KeyX"]);
  steps(world, input, 1);
  steps(world, input, 1, ["KeyE"]);
  steps(world, input, 1);
  assert.equal(player.weaponId, "living-coal");
  assert.equal(of(world, Whirlwind).length, 0);
});
