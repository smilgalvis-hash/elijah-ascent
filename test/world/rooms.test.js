import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createRooms, validateStage, exitCrossed, fellOut, RoomTransition, TRANSITION_STEPS,
} from "../../src/world/rooms.js";
import { followX, centredX, DEAD_ZONE } from "../../src/world/camera.js";

const blank = "................";
const floor = "################";
const room = (exits, extraRows = {}) => ({
  exits,
  tiles: Array.from({ length: 14 }, (_, row) => extraRows[row] ?? (row >= 12 ? floor : blank)),
});
const tileset = { frames: { solid: [], ladder: [] } };

/** Room 0 leads right to room 1; room 1 climbs up to room 2, which drops back down to it. */
const stage = () => ({
  id: "fixture",
  tileset,
  rooms: [room({ right: 1 }), room({ left: 0, up: 2 }), room({ down: 1 })],
});

const box = (x, y) => ({ x, y, width: 16, height: 16 });

test("a box crosses an exit once its centre leaves the room through it", () => {
  const [first, second, third] = createRooms(stage());
  assert.equal(exitCrossed(first, box(247, 176)), null);
  assert.equal(exitCrossed(first, box(248, 176)), "right");
  assert.equal(exitCrossed(second, box(-9, 176)), "left");
  assert.equal(exitCrossed(second, box(100, -9)), "up");
  assert.equal(exitCrossed(third, box(100, 216)), "down");
  assert.equal(exitCrossed(first, box(-9, 176)), null, "no exit leaves room 0 on the left");
});

test("a box falls out only below a room with no exit down", () => {
  const [first, , third] = createRooms(stage());
  assert.equal(fellOut(first, box(100, 223)), false);
  assert.equal(fellOut(first, box(100, 224)), true);
  assert.equal(fellOut(third, box(100, 300)), false);
});

test("AC3.3 — crossing a room exit scrolls for 60 steps and resumes in the next room", () => {
  const [first, second] = createRooms(stage());
  const transition = new RoomTransition({ from: first, to: second, side: "right", cameraX: 0, box: box(248, 176) });
  assert.equal(TRANSITION_STEPS, 60);
  for (let step = 1; step < 60; step += 1) {
    transition.step();
    assert.equal(transition.done, false, `still scrolling at step ${step}`);
  }
  transition.step();
  assert.equal(transition.done, true);
  assert.equal(transition.to, second);
  assert.deepEqual(transition.playerPosition(), { x: 0, y: 176 });
  assert.deepEqual(transition.cameras().to, { x: 0, y: 0 });
});

test("AC3.3 — falling back down the exit up scrolls for 60 steps and resumes in the room below", () => {
  const [, second, third] = createRooms(stage());
  const transition = new RoomTransition({ from: third, to: second, side: "down", cameraX: 0, box: box(208, 217) });
  for (let step = 0; step < 59; step += 1) transition.step();
  assert.equal(transition.done, false);
  transition.step();
  assert.equal(transition.done, true);
  assert.deepEqual(transition.playerPosition(), { x: 208, y: 0 });
});

test("the scroll keeps the player where he was on screen, and pans both rooms a whole screen", () => {
  const [, second, third] = createRooms(stage());
  const transition = new RoomTransition({ from: second, to: third, side: "up", cameraX: 0, box: box(208, -9) });
  assert.deepEqual(transition.cameras(), { from: { x: 0, y: 0 }, to: { x: 0, y: 224 } });
  assert.equal(transition.playerPosition().y - transition.cameras().to.y, -9);
  for (let step = 0; step < 30; step += 1) transition.step();
  assert.deepEqual(transition.cameras(), { from: { x: 0, y: -112 }, to: { x: 0, y: 112 } });
  for (let step = 0; step < 30; step += 1) transition.step();
  assert.deepEqual(transition.playerPosition(), { x: 208, y: 208 }, "carried just inside the room above");
});

test("the camera follows only beyond a 32-pixel dead zone and never shows past the room", () => {
  assert.equal(DEAD_ZONE, 32);
  const width = 512;
  assert.equal(followX(0, 128 + 16, width), 0);
  assert.equal(followX(0, 128 + 20, width), 4);
  assert.equal(followX(100, 100 + 112, width), 100);
  assert.equal(followX(100, 100 + 100, width), 88);
  assert.equal(followX(0, 20, width), 0);
  assert.equal(followX(256, 500, width), 256);
  assert.equal(centredX(300, width), 172);
  assert.equal(centredX(300, 256), 0);
});

test("a wide room's rows must span its screens", () => {
  const wide = stage();
  wide.rooms[0].widthInScreens = 2;
  assert.throws(() => validateStage(wide), /room 0, row 0: 16 characters, not 32/);
});

test("a stage is refused when an exit, a spawn or a tile frame names something that is not there", () => {
  const badExit = stage();
  badExit.rooms[2].exits.left = 9;
  assert.throws(() => validateStage(badExit), /room 2's left exit leads to no room 9/);
  const badSpawn = { ...stage(), spawns: [{ room: 0, x: 1, y: 1, type: "ghost" }], enemyTypes: {} };
  assert.throws(() => validateStage(badSpawn), /spawn 0 has no type "ghost"/);
  const badFrame = { ...stage(), tileset: { frames: { solid: [] } } };
  badFrame.rooms[0].tiles[3] = "H...............";
  assert.throws(() => validateStage(badFrame), /room 0, row 3: its tileset has no frame "ladder"/);
  const short = stage();
  short.rooms[1].tiles.pop();
  assert.throws(() => validateStage(short), /room 1 has 13 rows, not 14/);
});
