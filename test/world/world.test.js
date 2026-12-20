import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { MovingPlatform } from "../../src/world/platform.js";
import { PlaceholderPlayer } from "../../src/world/placeholder-player.js";
import { Enemy } from "../../src/world/enemy.js";
import { Input } from "../../src/engine/input.js";

const blank = "................";
const map = (rows) => new TileMap(rows);
const tileset = { frames: { platform: [] } };

const worldIn = (rows) => {
  const player = new PlaceholderPlayer();
  const world = new World({ player });
  world.enterRoom(map(rows));
  return { world, player };
};

const steps = (world, input, count) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    world.step(input);
  }
};

const open = [...Array(13).fill(blank), "################"];

test("a platform carries the player standing on it", () => {
  const { world, player } = worldIn(open);
  const platform = world.spawn(new MovingPlatform({ x: 64, y: 160, toX: 128, tileset }));
  player.reset(72, 100);
  const input = new Input();
  steps(world, input, 40);
  assert.equal(player.standingOn, platform, "it landed on the platform");
  const offsetX = player.x - platform.x;
  steps(world, input, 20);
  assert.equal(player.standingOn, platform);
  assert.equal(player.x - platform.x, offsetX, "it moved with the platform");
  assert.equal(player.y + player.height, platform.y, "it stands on the platform's top");
});

test("a player walks off a platform's end and falls", () => {
  const { world, player } = worldIn(open);
  world.spawn(new MovingPlatform({ x: 64, y: 160, tileset }));
  player.reset(64, 144);
  const input = new Input();
  input.keyDown("ArrowLeft");
  steps(world, input, 30);
  assert.equal(player.standingOn, null);
  assert.ok(player.y > 144);
});

test("a platform rising under the player lifts him, and a ceiling stops the lift short of passing through", () => {
  const rows = [...open];
  rows[5] = "######..........";
  const { world, player } = worldIn(rows);
  const platform = world.spawn(new MovingPlatform({ x: 32, y: 192, toY: 64, tileset }));
  player.reset(36, 170);
  const input = new Input();
  let highest = player.y;
  for (let step = 0; step < 128; step += 1) {
    steps(world, input, 1);
    highest = Math.min(highest, player.y);
  }
  assert.equal(highest, 6 * 16, "the ceiling's underside holds him");
  assert.ok(platform.y < 6 * 16, "the platform rose on past him");
});

/** Drops a faller from `y` onto a wide platform rising from 190 toward 40; answers whether it landed. */
const landsOnRisingPlatform = (y, makeFaller) => {
  const { world, player } = worldIn(open);
  const platform = world.spawn(new MovingPlatform({ x: 0, y: 190, toY: 40, width: 200, tileset }));
  const faller = makeFaller(world, player);
  faller.reset?.(100, y);
  if (!faller.reset) faller.y = y;
  const input = new Input();
  for (let step = 0; step < 120; step += 1) {
    steps(world, input, 1);
    if (faller.standingOn === platform) return true;
    if (faller.y > platform.y) return false;
  }
  return false;
};

test("a box falling onto a rising platform lands on it from every drop height", () => {
  for (let y = 0; y < 60; y += 0.25) {
    assert.ok(landsOnRisingPlatform(y, (world, player) => player), `dropped from y ${y}`);
  }
});

test("an enemy falling onto a rising platform lands on it from every drop height", () => {
  for (let y = 0; y < 60; y += 0.25) {
    const fall = (world) => world.spawn(new Enemy({ x: 100, y, contactDamage: 0 }));
    assert.ok(landsOnRisingPlatform(y, fall), `dropped from y ${y}`);
  }
});

test("a platform sinking under the player keeps him on it every step", () => {
  const { world, player } = worldIn(open);
  const platform = world.spawn(new MovingPlatform({ x: 32, y: 100, toY: 180, tileset }));
  player.reset(36, 84);
  const input = new Input();
  steps(world, input, 10);
  for (let step = 0; step < 60; step += 1) {
    steps(world, input, 1);
    assert.equal(player.standingOn, platform, `on it at step ${step}`);
    assert.equal(player.y + player.height, platform.y);
  }
});

test("world.pushPlayer moves the player through the same collision, stopping flush at a wall", () => {
  const rows = [...open];
  rows[12] = "..........#.....";
  const { world, player } = worldIn(rows);
  player.reset(100, 192);
  for (let step = 0; step < 100; step += 1) world.pushPlayer(0.75, 0);
  assert.equal(player.x, 160 - 16);
});

test("world.launchPlayer throws the player upward, and a ceiling stops him flush beneath it", () => {
  const rows = [...open];
  rows[5] = "################";
  const { world, player } = worldIn(rows);
  player.reset(64, 192);
  const input = new Input();
  steps(world, input, 2);
  world.launchPlayer(-8);
  let highest = player.y;
  for (let step = 0; step < 40; step += 1) {
    steps(world, input, 1);
    highest = Math.min(highest, player.y);
  }
  assert.equal(highest, 6 * 16);
});

test("world.isSolidAt answers for a pixel, the room's closed sides included", () => {
  const { world } = worldIn(open);
  assert.equal(world.isSolidAt(10, 10), false);
  assert.equal(world.isSolidAt(10, 13 * 16), true);
  assert.equal(world.isSolidAt(-1, 10), true);
});

test("entering a room spawns only that room's entities, again on every entry", () => {
  const { world } = worldIn(open);
  const built = [];
  const types = { marker: ({ x, y, spawn }) => { built.push([x, y, spawn.room]); return { x, y, update() {}, draw() {}, isAlive: true }; } };
  const spawns = [{ room: 0, x: 2, y: 3, type: "marker" }, { room: 1, x: 5, y: 5, type: "marker" }];
  const room = map(open);
  world.enterRoom(room, spawns, types);
  world.enterRoom(room, spawns, types);
  assert.deepEqual(built, [[32, 48, 0], [32, 48, 0]]);
  assert.equal(world.entities.length, 1);
  assert.equal(world.entities[0].world, world);
});
