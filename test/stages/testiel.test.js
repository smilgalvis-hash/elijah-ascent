import { test } from "node:test";
import assert from "node:assert/strict";
import {
  testielDefinition, testielSheet, orbSheet, TestielOrb, HOP_WIND_UP, ORB_SPEED, ORB_DAMAGE,
} from "../../src/stages/test/testiel.js";
import { testStage } from "../../src/stages/test/test-stage.js";
import { Angel } from "../../src/angels/angel.js";
import { createSeededRandom } from "../../src/angels/seeded-random.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { createRooms } from "../../src/world/rooms.js";
import { World } from "../../src/world/world.js";
import { Input } from "../../src/engine/input.js";
import { Elijah } from "../../src/player/elijah.js";

const chamber = createRooms(testStage)[4];

const fight = () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(chamber);
  player.reset(32, 144);
  const angel = world.spawn(new Angel({ definition: testielDefinition, x: 112, y: 128, random: createSeededRandom(1) }));
  const input = new Input();
  const step = () => {
    input.step();
    world.step(input);
  };
  return { world, player, angel, step };
};

test("W2 — the test stage's chamber holds Testiel, a 32×32 grey winged placeholder that grants nothing", () => {
  assert.equal(testStage.angel, testielDefinition);
  const { id, name, title, power, maximumHealth, patterns } = testielDefinition;
  assert.deepEqual([id, name, title, power, maximumHealth], ["testiel", "Testiel", "Placeholder Angel", null, 28]);
  assert.deepEqual(Object.keys(patterns).sort(), ["fire", "hop", "rest"]);
  assert.deepEqual([testielSheet.frameWidth, testielSheet.frameHeight], [32, 32]);
  for (const sheet of [testielSheet, orbSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet));
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
});

test("BR6.2 — Testiel crouches for 20 steps before every hop", () => {
  const { angel, step } = fight();
  while (angel.patternId !== "hop") step();
  const x = angel.x;
  for (let count = 1; count <= HOP_WIND_UP; count += 1) {
    step();
    assert.deepEqual([angel.frame, angel.x, angel.onGround], ["crouch", x, true], `wind-up step ${count}`);
  }
  step();
  assert.equal(angel.frame, "hop");
  assert.ok(angel.x < x && !angel.onGround, "it hops toward Elijah");
});

test("BR6.2 — Testiel spreads its wings for at least 20 steps before its orb leaves its hand", () => {
  const { world, angel, step } = fight();
  while (angel.patternId !== "fire") step();
  let windUp = 1;
  while (!world.entities.some((entity) => entity instanceof TestielOrb)) {
    assert.equal(angel.frame, "charge");
    step();
    windUp += 1;
  }
  assert.ok(windUp >= 20, `${windUp} steps of wind-up`);
});

test("BR6.3 — the orb drifts slowly at Elijah and costs him 2", () => {
  const { world, player, angel, step } = fight();
  while (!world.entities.some((entity) => entity instanceof TestielOrb)) step();
  const orb = world.entities.find((entity) => entity instanceof TestielOrb);
  assert.equal(orb.vx, -ORB_SPEED);
  assert.equal(orb.hostileProjectile, true, "a whirlwind can block it");
  angel.x = 200;
  const health = player.health;
  while (orb.isAlive) step();
  assert.equal(player.health, health - ORB_DAMAGE);
});

test("the orb is spent on a wall it reaches", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(chamber);
  player.reset(200, 144);
  const orb = world.spawn(new TestielOrb({ x: 40, y: 150, facing: -1 }));
  for (let count = 0; count < 40 && orb.isAlive; count += 1) world.step(new Input());
  assert.equal(orb.isAlive, false);
  assert.ok(orb.x < 16, "inside the wall's tile");
});
