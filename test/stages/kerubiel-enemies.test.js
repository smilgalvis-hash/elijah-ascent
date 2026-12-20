import { test } from "node:test";
import assert from "node:assert/strict";
import { GustZone, GUST_SPEED } from "../../src/stages/kerubiel/gust-zone.js";
import { WheelPlatform, GreatWheel } from "../../src/stages/kerubiel/wheel-platform.js";
import { Wheeling, ROLL_SPEED } from "../../src/stages/kerubiel/wheeling.js";
import { Thornsprite, Thorn, SPIT_EVERY, OPENING_STEPS, THORN_DAMAGE } from "../../src/stages/kerubiel/thornsprite.js";
import { BellowsBloom, REST_STEPS, INHALE_STEPS, EXHALE_STEPS, INHALE_PULL, EXHALE_PUSH } from "../../src/stages/kerubiel/bellows-bloom.js";
import { gardenTileset } from "../../src/stages/kerubiel/garden-tileset.js";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Input } from "../../src/engine/input.js";
import { BoxPlayer } from "../world/box-player.js";

const EMPTY = "................";
const FLOOR = "################";

/** A one-screen room of `rows` (padded with empty rows above to 14), a box player standing at `playerX` on row `playerRow`. */
const roomWith = (rows, { playerX = 16, playerRow = 11 } = {}) => {
  const player = new BoxPlayer();
  const world = new World({ player, random: () => 0.99 });
  world.enterRoom(new TileMap([...Array(14 - rows.length).fill(EMPTY), ...rows]));
  player.reset(playerX, (playerRow - 1) * 16);
  const input = new Input();
  const step = (count = 1) => {
    for (let index = 0; index < count; index += 1) {
      input.step();
      world.step(input);
    }
  };
  step(2);
  return { world, player, input, step };
};

test("a gust pushes Elijah 0.75 pixels a step its way only while he is inside it", () => {
  const { world, player, step } = roomWith([EMPTY, FLOOR, FLOOR, FLOOR], { playerX: 64 });
  world.spawn(new GustZone({ x: 48, y: 128, width: 64, height: 48, direction: "left" }));
  const x = player.x;
  step();
  assert.equal(player.x, x - GUST_SPEED);
  player.x = 160;
  step();
  assert.equal(player.x, 160, "outside the gust");
});

test("a downward gust pushes Elijah down, and a gust with a life stops blowing after it", () => {
  const { world, player, step } = roomWith([EMPTY, EMPTY, EMPTY, EMPTY, FLOOR], { playerX: 64, playerRow: 11 });
  player.y = 100;
  player.vy = -5;
  const gust = world.spawn(new GustZone({ x: 0, y: 0, width: 256, height: 224, direction: "down", lifeSteps: 3 }));
  const lifted = { ...player };
  step();
  assert.equal(player.y, lifted.y + lifted.vy + 0.25 + GUST_SPEED, "his rise cut short");
  step(3);
  assert.equal(gust.isAlive, false);
});

test("a wheel car carries round its rim, level, whoever stands on it", () => {
  const { world, player, step } = roomWith([EMPTY, FLOOR, FLOOR, FLOOR], { playerX: 200 });
  const car = new WheelPlatform({ hubX: 128, hubY: 100, radius: 40, phase: 0.5, tileset: gardenTileset });
  world.spawn(new GreatWheel({ hubX: 128, hubY: 100, radius: 40, cars: 1 }));
  world.spawn(car);
  assert.deepEqual([car.centreX, car.y + car.height / 2], [88, 100], "half a turn round: the left of the rim");
  Object.assign(player, { x: car.centreX - player.width / 2, y: car.y - player.height, vy: 0 });
  step(30);
  assert.equal(player.standingOn, car);
  assert.ok(car.y < 96, "the left of the rim rises");
  assert.equal(player.y + player.height, car.y);
  assert.ok(Math.abs(Math.hypot(car.centreX - 128, car.y + car.height / 2 - 100) - 40) < 1e-9, "on the rim");
});

test("a wheeling rolls along the floor and turns back at a wall and at a ledge", () => {
  const { world, step } = roomWith(["#...............", "#...............", "##########......"], { playerX: 220, playerRow: 9 });
  const wheeling = world.spawn(new Wheeling({ x: 96, y: 192 }));
  step();
  assert.equal(wheeling.vx, -ROLL_SPEED);
  let [leftmost, rightmost] = [wheeling.x, wheeling.x];
  for (let count = 0; count < 400; count += 1) {
    step();
    leftmost = Math.min(leftmost, wheeling.x);
    rightmost = Math.max(rightmost, wheeling.x + wheeling.width);
    assert.equal(wheeling.y, 192, "never off the ledge");
  }
  assert.ok(leftmost >= 16 && leftmost < 18, `turned at the wall, ${leftmost}`);
  assert.ok(rightmost <= 160 && rightmost > 158, `turned at the ledge, ${rightmost}`);
});

test("a wheeling hops up a step one tile high", () => {
  const { world, step } = roomWith(["....#...........", FLOOR], { playerX: 220, playerRow: 9 });
  const wheeling = world.spawn(new Wheeling({ x: 112, y: 192 }));
  let climbed = false;
  for (let count = 0; count < 90; count += 1) {
    step();
    climbed ||= wheeling.onGround && wheeling.y === 176 && wheeling.x >= 64 && wheeling.x + wheeling.width <= 80;
  }
  assert.ok(climbed, "it stood on top of the step");
});

test("a thornsprite swells for 20 steps, then spits three thorns in a fan toward Elijah every 90 steps", () => {
  const { world, player, step } = roomWith([EMPTY, FLOOR], { playerX: 16, playerRow: 13 });
  const bud = world.spawn(new Thornsprite({ x: 160, y: 192 }));
  const thorns = () => world.entities.filter((entity) => entity instanceof Thorn);
  const frames = [];
  while (thorns().length === 0) {
    assert.ok(frames.length < SPIT_EVERY, "it spits within 90 steps");
    step();
    frames.push(bud.frame);
  }
  assert.equal(frames.pop(), "open");
  assert.deepEqual(frames.slice(-OPENING_STEPS), Array(OPENING_STEPS).fill("opening"));
  assert.equal(frames.at(-OPENING_STEPS - 1), "closed");
  assert.deepEqual(thorns().map((thorn) => [Math.sign(thorn.vx), Math.sign(thorn.vy)]), [[-1, -1], [-1, 0], [-1, 1]]);
  assert.ok(thorns().every((thorn) => thorn.hostileProjectile));
  const health = player.health;
  for (let count = 0; count < 150 && thorns().length; count += 1) step();
  assert.equal(player.health, health - THORN_DAMAGE, "one thorn in the fan reaches him");
});

test("a bellows-bloom rests, pulls Elijah in 0.5 a step for 60 steps, then pushes him away", () => {
  const { world, player, step } = roomWith([EMPTY, FLOOR], { playerX: 40, playerRow: 13 });
  const bloom = world.spawn(new BellowsBloom({ x: 128, y: 160 }));
  const at = () => {
    player.x = 40;
    const x = player.x;
    step();
    return player.x - x;
  };
  for (let count = 1; count < REST_STEPS; count += 1) assert.equal(at(), 0, `rest ${count}`);
  for (let count = 0; count < INHALE_STEPS; count += 1) assert.equal(at(), INHALE_PULL, `inhale ${count}`);
  assert.equal(bloom.frame, "inhale");
  for (let count = 0; count < EXHALE_STEPS; count += 1) assert.equal(at(), -EXHALE_PUSH, `exhale ${count}`);
  assert.equal(bloom.frame, "exhale");
  assert.equal(at(), 0, "rest again");
});
