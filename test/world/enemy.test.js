import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Enemy, FLASH_STEPS } from "../../src/world/enemy.js";
import { Spark } from "../../src/world/sparks.js";
import { HealthOrb, EnergyOrb, pickupSheet } from "../../src/world/pickups.js";
import { PlaceholderPlayer } from "../../src/world/placeholder-player.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Input } from "../../src/engine/input.js";

const blank = "................";
const rows = [...Array(13).fill(blank), "################"];

const setUp = (randoms = [0.9]) => {
  const effects = [];
  const player = new PlaceholderPlayer();
  const queue = [...randoms];
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) }, random: () => queue.shift() ?? 0.9 });
  world.enterRoom(new TileMap(rows));
  player.reset(200, 192);
  return { world, player, effects };
};

const recordingScreen = () => {
  const sprites = [];
  return { sprites, drawSprite: (sheet, frame, x, y, options) => sprites.push({ frame, palette: options.palette }) };
};

const sheet = { name: "dummy", palette: ["transparent", "#123456"], frameWidth: 1, frameHeight: 1, frames: { idle: ["1"] } };

test("an enemy falls under gravity and comes to rest on the floor", () => {
  const { world } = setUp();
  const enemy = world.spawn(new Enemy({ x: 32, y: 0 }));
  for (let step = 0; step < 120; step += 1) world.step(new Input());
  assert.equal(enemy.y, 13 * 16 - 16);
  assert.equal(enemy.onGround, true);
});

test("an enemy touching the player hurts him by its contact damage", () => {
  const { world, player, effects } = setUp();
  world.spawn(new Enemy({ x: 196, y: 192, contactDamage: 4 }));
  world.step(new Input());
  assert.equal(player.health, 24);
  assert.deepEqual(effects, ["hurt"]);
});

test("a hit flashes the enemy for 6 steps and plays hit-enemy", () => {
  const { world, effects } = setUp();
  const enemy = world.spawn(new Enemy({ x: 32, y: 192, health: 3, sheet, frame: "idle" }));
  assert.equal(enemy.takeHit("light-bolt", 1), true);
  assert.deepEqual(effects, ["hit-enemy"]);
  assert.equal(enemy.health, 2);
  const palettes = [];
  for (let step = 0; step <= FLASH_STEPS; step += 1) {
    const screen = recordingScreen();
    enemy.draw(screen, { x: 0, y: 0 });
    palettes.push(screen.sprites[0].palette[1]);
    world.step(new Input());
  }
  assert.equal(FLASH_STEPS, 6);
  assert.deepEqual(palettes, ["#ffffff", "#123456", "#ffffff", "#123456", "#ffffff", "#123456", "#123456"]);
});

test("a destroyed enemy bursts into 4 sparks, which fade out", () => {
  const { world } = setUp([0.9]);
  const enemy = world.spawn(new Enemy({ x: 32, y: 192, health: 1 }));
  enemy.takeHit("light-bolt", 3);
  assert.equal(enemy.isAlive, false);
  const sparks = world.entities.filter((entity) => entity instanceof Spark);
  assert.equal(sparks.length, 4);
  assert.equal(world.entities.some((entity) => entity instanceof HealthOrb || entity instanceof EnergyOrb), false);
  assert.equal(enemy.takeHit("light-bolt", 1), false, "a destroyed enemy absorbs nothing");
  for (let step = 0; step < 20; step += 1) world.step(new Input());
  assert.equal(world.entities.length, 0);
});

test("one destruction in eight drops a health orb or an energy orb, each restoring 2", () => {
  const health = setUp([0.1, 0.2]);
  health.world.spawn(new Enemy({ x: 196, y: 150, health: 1, contactDamage: 0 })).takeHit("light-bolt", 1);
  const orb = health.world.entities.find((entity) => entity instanceof HealthOrb);
  assert.ok(orb, "a roll under 1 in 8 then under a half drops a health orb");
  health.player.health = 20;
  for (let step = 0; step < 60; step += 1) health.world.step(new Input());
  assert.equal(health.player.health, 22);
  assert.equal(orb.isAlive, false);

  const energy = setUp([0.1, 0.7]);
  energy.player.restoreEnergy = (units) => { energy.player.energyRestored = units; };
  energy.world.spawn(new Enemy({ x: 196, y: 150, health: 1, contactDamage: 0 })).takeHit("light-bolt", 1);
  assert.ok(energy.world.entities.some((entity) => entity instanceof EnergyOrb));
  for (let step = 0; step < 60; step += 1) energy.world.step(new Input());
  assert.equal(energy.player.energyRestored, 2);

  const none = setUp([0.125]);
  none.world.spawn(new Enemy({ x: 32, y: 150, health: 1 })).takeHit("light-bolt", 1);
  assert.equal(none.world.entities.filter((entity) => entity.isAlive && !(entity instanceof Spark)).length, 0);
});

test("the orbs are valid sprite sheets", () => {
  assert.doesNotThrow(() => validateSheet(pickupSheet));
});
