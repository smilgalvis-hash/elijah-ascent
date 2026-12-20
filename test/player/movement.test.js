import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { moveBox } from "../../src/world/collision.js";
import { Input } from "../../src/engine/input.js";
import { restingBody, controlsFrom, stepMovement } from "../../src/player/movement.js";
import {
  ELIJAH_WIDTH, ELIJAH_HEIGHT, RUN_SPEED, JUMP_SPEED, CLIMB_SPEED, JUMP_BUFFER_STEPS, COYOTE_STEPS,
} from "../../src/player/constants.js";

const FLOOR = 192;
const blank = "................";

const terrainOf = (rows) => {
  const map = new TileMap(rows);
  const behaviourAt = (column, row) => map.behaviourAt(column, row);
  return { behaviourAt, move: (box, dx, dy, options) => ({ ...moveBox(box, dx, dy, behaviourAt, options), platform: null }) };
};

const openRoom = [...Array(12).fill(blank), "################", "################"];
const controls = (overrides = {}) => ({ direction: 0, vertical: 0, jumpPressed: false, jumpHeld: false, knockback: 0, ...overrides });

/** Elijah standing on the floor at `x`, settled for a step. */
const standing = (terrain, x = 40) => {
  const body = restingBody(x, FLOOR - ELIJAH_HEIGHT, ELIJAH_WIDTH, ELIJAH_HEIGHT);
  return stepMovement(body, controls(), terrain).body;
};

/** Steps the body once per entry of `script`, each a function of the step's index giving its controls. */
const play = (body, terrain, steps, script = () => controls()) => {
  const trace = [];
  for (let step = 0; step < steps; step += 1) {
    const result = stepMovement(body, script(step), terrain);
    body = result.body;
    trace.push(result);
  }
  return { body, trace };
};

const peakRise = (trace) => FLOOR - Math.min(...trace.map(({ body }) => body.y + body.height));

test("AC4.1 — a tapped jump peaks lower than a held jump", () => {
  const terrain = terrainOf(openRoom);
  const tap = play(standing(terrain), terrain, 60, (step) => controls({ jumpPressed: step === 0, jumpHeld: step === 0 }));
  const held = play(standing(terrain), terrain, 60, (step) => controls({ jumpPressed: step === 0, jumpHeld: true }));
  assert.ok(peakRise(tap.trace) > 0, "the tap left the ground");
  assert.ok(peakRise(tap.trace) < peakRise(held.trace) / 4, `tap ${peakRise(tap.trace)} against held ${peakRise(held.trace)}`);
  assert.equal(tap.body.y + tap.body.height, FLOOR, "both came back down");
  assert.equal(held.body.y + held.body.height, FLOOR);
});

test("AC4.1 — releasing jump while rising cuts the rise to 1 pixel per step", () => {
  const terrain = terrainOf(openRoom);
  const { trace } = play(standing(terrain), terrain, 6, (step) => controls({ jumpPressed: step === 0, jumpHeld: step < 3 }));
  assert.equal(trace[2].body.y - trace[3].body.y, 1, "the first step after the release rises one pixel");
});

/** Runs at a wall `tiles` high from a standing start, jump held; answers whether he ends on top of it. */
const climbsWall = (tiles) => {
  const rows = [...openRoom];
  for (let row = 12 - tiles; row < 12; row += 1) rows[row] = "........########";
  const terrain = terrainOf(rows);
  const { body } = play(standing(terrain, 100), terrain, 120, (step) => controls({ direction: 1, jumpPressed: step === 0, jumpHeld: true }));
  return body.onGround && body.y + body.height === FLOOR - tiles * 16;
};

test("AC4.1 — a full jump clears a wall 3 tiles (48 px) high but not one 4 tiles high", () => {
  assert.equal(climbsWall(3), true, "he lands on top of the 3-tile wall");
  assert.equal(climbsWall(4), false, "the 4-tile wall stops him");
  const terrain = terrainOf(openRoom);
  const rise = peakRise(play(standing(terrain), terrain, 60, (step) => controls({ jumpPressed: step === 0, jumpHeld: true })).trace);
  assert.ok(rise > 48 && rise < 64, `a full jump rises ${rise} pixels`);
});

/** Drops Elijah from 60 pixels up and answers the step he lands on, pressing jump on `pressAt`. */
const dropWithPress = (terrain, pressAt) => {
  const body = restingBody(40, FLOOR - ELIJAH_HEIGHT - 60, ELIJAH_WIDTH, ELIJAH_HEIGHT);
  return play(body, terrain, 60, (step) => controls({ jumpPressed: step === pressAt, jumpHeld: step >= pressAt }));
};

test("AC4.2 — a jump pressed 3 steps before landing happens on landing", () => {
  const terrain = terrainOf(openRoom);
  const landing = dropWithPress(terrain, -1).trace.findIndex(({ landed }) => landed);
  assert.ok(landing > 10, "he fell for a while first");
  const { trace } = dropWithPress(terrain, landing - 3);
  assert.equal(trace[landing].landed, true);
  assert.equal(trace[landing].jumped, true, "the buffered jump fires on the landing step");
  assert.equal(trace[landing].body.vy, JUMP_SPEED);
  assert.ok(trace[landing + 1].body.y < trace[landing].body.y, "and he rises on the next");
});

test("BR4.2 — the buffer holds a jump for 4 steps and no longer", () => {
  const terrain = terrainOf(openRoom);
  const landing = dropWithPress(terrain, -1).trace.findIndex(({ landed }) => landed);
  assert.equal(dropWithPress(terrain, landing - JUMP_BUFFER_STEPS).trace[landing].jumped, true);
  const late = dropWithPress(terrain, landing - JUMP_BUFFER_STEPS - 1).trace;
  assert.equal(late.some(({ jumped }) => jumped), false, "a press 5 steps early is forgotten");
});

/** Walks off a ledge and presses jump `delay` steps after leaving it; answers whether he jumped. */
const jumpsAfterLedge = (delay) => {
  const rows = [...openRoom];
  rows[12] = "######..........";
  rows[13] = "######..........";
  const terrain = terrainOf(rows);
  let body = standing(terrain, 80);
  let left = null;
  for (let step = 0; step < 40; step += 1) {
    const pressing = left !== null && step === left + delay;
    const result = stepMovement(body, controls({ direction: 1, jumpPressed: pressing, jumpHeld: pressing }), terrain);
    body = result.body;
    if (result.jumped) return true;
    if (left === null && !body.onGround) left = step;
  }
  return false;
};

test("BR4.2 — a jump up to 4 steps after walking off a ledge still leaves the ground", () => {
  assert.equal(jumpsAfterLedge(1), true);
  assert.equal(jumpsAfterLedge(COYOTE_STEPS), true);
  assert.equal(jumpsAfterLedge(COYOTE_STEPS + 1), false);
});

test("BR4.1 — he runs at 1.5 pixels per step, turns at once and stops without sliding", () => {
  const terrain = terrainOf(openRoom);
  const { body, trace } = play(standing(terrain, 100), terrain, 4, (step) => controls({ direction: step < 2 ? 1 : -1 }));
  assert.equal(trace[0].body.x, 100 + RUN_SPEED);
  assert.equal(trace[2].body.facing, -1, "he faces left on the step left is held");
  assert.equal(body.x, 100);
  const stopped = stepMovement(body, controls(), terrain).body;
  assert.equal(stopped.x, body.x, "no slide");
  assert.equal(stopped.facing, -1);
});

test("a ladder is climbed at 1 pixel per step, and climbing off its top stands him on it", () => {
  const rows = [...openRoom];
  for (let row = 8; row < 12; row += 1) rows[row] = "......H.........";
  const terrain = terrainOf(rows);
  const start = standing(terrain, 97);
  const { trace, body } = play(start, terrain, 120, () => controls({ vertical: -1 }));
  assert.equal(trace[0].body.climbing, true);
  assert.equal(trace[0].body.x, 6 * 16 + 1, "centred on the ladder");
  assert.equal(trace[1].body.y, trace[0].body.y - CLIMB_SPEED);
  assert.equal(body.climbing, false);
  assert.equal(body.y + body.height, 8 * 16, "he stands on the ladder's top");
  const dropped = stepMovement(trace[10].body, controls({ jumpPressed: true, jumpHeld: true }), terrain).body;
  assert.equal(dropped.climbing, false, "jump lets go");
});

test("a knockback drives him at its speed whatever is held, without turning him", () => {
  const terrain = terrainOf(openRoom);
  const { body } = play(standing(terrain, 100), terrain, 5, () => controls({ direction: 1, jumpPressed: true, jumpHeld: true, knockback: -1 }));
  assert.equal(body.x, 95);
  assert.equal(body.facing, 1);
  assert.equal(body.onGround, true, "and he cannot jump");
});

test("the movement controls are read from the input snapshot", () => {
  const input = new Input();
  input.keyDown("ArrowLeft");
  input.keyDown("KeyZ");
  input.keyDown("ArrowUp");
  input.step();
  assert.deepEqual(controlsFrom(input), { direction: -1, vertical: -1, jumpPressed: true, jumpHeld: true, knockback: 0 });
  input.step();
  assert.equal(controlsFrom(input).jumpPressed, false);
  assert.equal(controlsFrom(input).jumpHeld, true);
});
