import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { moveBox, touchesBehaviour } from "../../src/world/collision.js";
import { GRAVITY, MAXIMUM_FALL_SPEED } from "../../src/world/entity.js";

const lookup = (rows, options) => {
  const map = new TileMap(rows, options);
  return (column, row) => map.behaviourAt(column, row);
};

/** Falls a box under gravity from `vy` for `steps`, as an entity does, and reports where it ends. */
const fall = (box, vy, steps, behaviourAt) => {
  let { x, y } = box;
  let landed = false;
  let lowestTop = y;
  for (let step = 0; step < steps; step += 1) {
    vy = Math.min(vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = moveBox({ ...box, x, y }, 0, vy, behaviourAt);
    ({ x, y } = moved);
    lowestTop = Math.min(lowestTop, y);
    if (moved.blockedY) vy = 0;
    landed = moved.landed;
  }
  return { y, landed, lowestTop };
};

const open = "........";
const oneWayRoom = lookup([open, open, open, open, "..====..", open, open, "########"]);

test("AC3.1 — an entity falling onto a one-way platform lands on its top", () => {
  const { y, landed } = fall({ x: 32, y: 0, width: 16, height: 16 }, 0, 120, oneWayRoom);
  assert.equal(y, 4 * 16 - 16);
  assert.equal(landed, true);
});

test("AC3.1 — an entity jumping up through a one-way platform passes it, then lands on it", () => {
  const box = { x: 32, y: 6 * 16, width: 16, height: 16 };
  const { y, lowestTop } = fall(box, -6, 120, oneWayRoom);
  assert.ok(lowestTop < 4 * 16 - 16, "it rose above the platform");
  assert.equal(y, 4 * 16 - 16, "and came to rest on top of it");
});

test("a one-way platform does not stop a box already partly below its top", () => {
  const moved = moveBox({ x: 32, y: 4 * 16 - 15, width: 16, height: 16 }, 0, 4, oneWayRoom);
  assert.equal(moved.blockedY, false);
  assert.equal(moved.y, 4 * 16 - 11);
});

test("AC3.2 — a box running into a wall at 7 px per step stops flush against it", () => {
  const behaviourAt = lookup(["....#...", "....#...", "########"]);
  let box = { x: 0, y: 16, width: 16, height: 16 };
  for (let step = 0; step < 20; step += 1) box = { ...box, ...moveBox(box, 7, 0, behaviourAt) };
  assert.equal(box.x, 4 * 16 - 16);
  assert.equal(box.blockedX, true);
});

test("AC3.2 — no speed tunnels through a one-tile wall, in either direction", () => {
  const behaviourAt = lookup(["...........", "....#......", "###########"]);
  for (const speed of [7, 15, 16, 40]) {
    assert.equal(moveBox({ x: 45, y: 16, width: 16, height: 16 }, speed, 0, behaviourAt).x, 48, `right at ${speed}`);
    assert.equal(moveBox({ x: 120, y: 16, width: 16, height: 16 }, -speed - 40, 0, behaviourAt).x, 80, `left at ${speed}`);
  }
});

test("a box rising into a ceiling stops flush beneath it, and a one-way platform does not stop it", () => {
  const behaviourAt = lookup(["####", "....", "....", "....", "####"]);
  assert.equal(moveBox({ x: 0, y: 40, width: 16, height: 16 }, 0, -30, behaviourAt).y, 16);
  const throughPlatform = lookup(["....", "====", "....", "....", "####"]);
  assert.equal(moveBox({ x: 0, y: 40, width: 16, height: 16 }, 0, -30, throughPlatform).y, 10);
});

test("the top rung of a ladder holds a box up; a climber passes through it, and lower rungs never stop a fall", () => {
  const behaviourAt = lookup(["....", "..H.", "..H.", "..H.", "####"]);
  assert.equal(moveBox({ x: 32, y: -4, width: 16, height: 16 }, 0, 7, behaviourAt).y, 0);
  assert.equal(moveBox({ x: 32, y: 0, width: 16, height: 16 }, 0, 1, behaviourAt, { passOneWay: true }).y, 1);
  assert.equal(moveBox({ x: 32, y: 14, width: 16, height: 16 }, 0, 7, behaviourAt).y, 21);
});

test("a room's sides are walls unless an exit leaves through them", () => {
  const rows = ["....", "####"];
  const closed = lookup(rows);
  const exits = lookup(rows, { exits: { left: 1, right: 2 } });
  assert.equal(moveBox({ x: 40, y: 0, width: 16, height: 16 }, 12, 0, closed).x, 48);
  assert.equal(moveBox({ x: 40, y: 0, width: 16, height: 16 }, 12, 0, exits).x, 52);
  assert.equal(moveBox({ x: 4, y: 0, width: 16, height: 16 }, -12, 0, closed).x, 0);
  assert.equal(moveBox({ x: 4, y: 0, width: 16, height: 16 }, -12, 0, exits).x, -8);
});

test("a box touches spikes only once it overlaps them, not standing beside or above them", () => {
  const behaviourAt = lookup(["....", "#^^#"]);
  assert.equal(touchesBehaviour({ x: 0, y: 0, width: 16, height: 16 }, behaviourAt, ["spikes"]), false);
  assert.equal(touchesBehaviour({ x: 16, y: 0, width: 16, height: 16 }, behaviourAt, ["spikes"]), false);
  assert.equal(touchesBehaviour({ x: 16, y: 1, width: 16, height: 16 }, behaviourAt, ["spikes"]), true);
});

test("an unknown tile character is refused by room and row", () => {
  assert.throws(() => new TileMap(["..", ".?"], { name: "room 3" }), /room 3, row 1: unknown tile "\?"/);
});
