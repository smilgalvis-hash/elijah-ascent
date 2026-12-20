import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Input } from "../../src/engine/input.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Walker } from "../../src/stages/test/test-entities.js";
import { Elijah } from "../../src/player/elijah.js";
import { LightBolt, BOLTS, boltSheet } from "../../src/player/light-bolt.js";
import { stepCharge, chargeLevel } from "../../src/player/charge.js";
import { APPEAR_STEPS, MEDIUM_CHARGE_STEPS, GREAT_CHARGE_STEPS, MAXIMUM_BOLTS } from "../../src/player/constants.js";

const blank = "................";
const room = new TileMap([...Array(12).fill(blank), "################", "################"]);

/** Elijah on the floor of an open room at the left, facing right, done appearing. */
const setUp = () => {
  const effects = [];
  const player = new Elijah();
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) }, random: () => 0.9 });
  world.enterRoom(room);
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
}

const release = (input, key) => input.keyUp(key);
const bolts = (world) => world.entities.filter((entity) => entity instanceof LightBolt);

test("pressing fire shoots a Light Bolt from his palm in the direction he faces, with the fire pose", () => {
  const { world, player, input, effects } = setUp();
  steps(world, input, 1, ["KeyX"]);
  const [bolt] = bolts(world);
  assert.equal(bolt.level, "light");
  assert.deepEqual([bolt.width, bolt.height, bolt.damage], [8, 6, 1]);
  assert.ok(bolt.x >= player.x + player.width, "it leaves from in front of him");
  assert.ok(bolt.vx > 0);
  assert.equal(player.frameName(), "idle-fire");
  assert.deepEqual(effects, ["fire"]);
  release(input, "KeyX");
  steps(world, input, 14);
  assert.equal(player.frameName(), "idle-fire", "the pose is held 15 steps");
  steps(world, input, 1);
  assert.equal(player.frameName(), "idle-1");
});

test("AC4.3 — a fourth bolt cannot be fired while three are on screen", () => {
  const { world, input, effects } = setUp();
  for (let shot = 0; shot < MAXIMUM_BOLTS + 1; shot += 1) {
    steps(world, input, 1, ["KeyX"]);
    release(input, "KeyX");
    steps(world, input, 1);
  }
  assert.equal(bolts(world).length, MAXIMUM_BOLTS);
  assert.equal(effects.filter((name) => name === "fire").length, MAXIMUM_BOLTS);
  steps(world, input, 80);
  assert.equal(bolts(world).length, 0, "they left the screen and disappeared");
  steps(world, input, 1, ["KeyX"]);
  assert.equal(bolts(world).length, 1, "and he may fire again");
});

/** Holds fire `held` steps, puts two 2-health walkers ahead of him, and lets go. */
const chargeAndRelease = (held) => {
  const setup = setUp();
  const { world, input } = setup;
  steps(world, input, held, ["KeyX"]);
  assert.equal(bolts(world).length, 0, "the press's own bolt has left the screen");
  const walkers = [world.spawn(new Walker({ x: 120, y: 176 })), world.spawn(new Walker({ x: 160, y: 176 }))];
  release(input, "KeyX");
  steps(world, input, 1);
  return { ...setup, walkers, bolt: bolts(world)[0] };
};

test("AC4.4 — holding fire 80 steps and releasing fires a Great Bolt that kills a 2-health enemy and continues", () => {
  const { world, input, walkers, bolt, effects } = chargeAndRelease(GREAT_CHARGE_STEPS);
  assert.equal(bolt.level, "great");
  assert.deepEqual([bolt.width, bolt.height, bolt.damage], [20, 16, 3]);
  assert.ok(effects.includes("charge"), "the charge sounded");
  assert.equal(effects.at(-1), "charged-fire");
  steps(world, input, 40);
  assert.deepEqual(walkers.map((walker) => walker.isAlive), [false, false], "it killed both walkers in its path");
});

test("a medium bolt, charged 40 steps or more but under 80, kills the first 2-health enemy and is spent on it", () => {
  const { world, input, walkers, bolt } = chargeAndRelease(GREAT_CHARGE_STEPS - 1);
  assert.equal(bolt.level, "medium");
  assert.deepEqual([bolt.width, bolt.height, bolt.damage], [12, 10, 2]);
  steps(world, input, 40);
  assert.deepEqual(walkers.map((walker) => walker.isAlive), [false, true]);
  assert.equal(bolts(world).length, 0);
});

test("a Light Bolt deals 1 damage and is spent on the enemy it strikes", () => {
  const { world, input } = setUp();
  const walker = world.spawn(new Walker({ x: 80, y: 176 }));
  steps(world, input, 1, ["KeyX"]);
  steps(world, input, 20);
  assert.equal(walker.health, 1);
  assert.equal(bolts(world).length, 0);
});

test("BR4.3 — charging plays `charge` at 40 steps, and the release fires by the charge built", () => {
  const press = stepCharge(0, { firePressed: true, fireHeld: true });
  assert.deepEqual(press, { steps: 1, shot: "light", charged: false });
  let steps = press.steps;
  const sounded = [];
  for (let step = 2; step <= GREAT_CHARGE_STEPS; step += 1) {
    const held = stepCharge(steps, { firePressed: false, fireHeld: true });
    if (held.charged) sounded.push(held.steps);
    assert.equal(held.shot, null);
    steps = held.steps;
  }
  assert.deepEqual(sounded, [MEDIUM_CHARGE_STEPS]);
  assert.equal(stepCharge(steps, { firePressed: false, fireHeld: false }).shot, "great");
  assert.equal(stepCharge(GREAT_CHARGE_STEPS - 1, { firePressed: false, fireHeld: false }).shot, "medium");
  assert.equal(stepCharge(MEDIUM_CHARGE_STEPS - 1, { firePressed: false, fireHeld: false }).shot, null);
  assert.deepEqual([chargeLevel(0), chargeLevel(40), chargeLevel(79), chargeLevel(80)], [0, 1, 1, 2]);
});

test("his hands glow while he charges", () => {
  const { world, player, input } = setUp();
  steps(world, input, GREAT_CHARGE_STEPS, ["KeyX"]);
  const drawn = [];
  player.draw({ drawSprite: (...call) => drawn.push(call), fillRectangle() {} }, { x: 0, y: 0 });
  assert.ok(drawn.some(([sheet]) => sheet.name === "elijah-glow"), "a glow is drawn at his palm");
});

test("the bolt sheet is well formed and has a frame per size", () => {
  validateSheet(boltSheet);
  assert.deepEqual(Object.keys(boltSheet.frames), Object.keys(BOLTS));
});
