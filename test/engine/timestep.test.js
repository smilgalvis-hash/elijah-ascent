import { test } from "node:test";
import assert from "node:assert/strict";
import { createTimestep, STEP_MILLISECONDS, MAXIMUM_STEPS_PER_FRAME } from "../../src/engine/timestep.js";
import { startLoop } from "../../src/engine/loop.js";

test("a step is one sixtieth of a second and a frame catches up at most 4 steps", () => {
  assert.equal(STEP_MILLISECONDS, 1000 / 60);
  assert.equal(MAXIMUM_STEPS_PER_FRAME, 4);
});

test("a 250 ms frame runs 4 steps, not 15", () => {
  const timestep = createTimestep();
  assert.equal(timestep.advance(250), 4);
});

test("the backlog of a slow frame is dropped rather than carried into the next", () => {
  const timestep = createTimestep();
  timestep.advance(250);
  assert.equal(timestep.advance(1000 / 60), 1);
});

test("sixty 60 Hz frames run exactly sixty steps", () => {
  const timestep = createTimestep();
  let steps = 0;
  for (let frame = 0; frame < 60; frame += 1) steps += timestep.advance(1000 / 60);
  assert.equal(steps, 60);
});

test("a 144 Hz display still runs 60 steps per simulated second", () => {
  const timestep = createTimestep();
  let steps = 0;
  for (let frame = 0; frame < 144; frame += 1) steps += timestep.advance(1000 / 144);
  assert.equal(steps, 60);
});

test("a 30 Hz frame runs two steps", () => {
  const timestep = createTimestep();
  assert.equal(timestep.advance(1000 / 30), 2);
});

test("a negative elapsed time runs no step", () => {
  const timestep = createTimestep();
  assert.equal(timestep.advance(-50), 0);
  assert.equal(timestep.advance(1000 / 60), 1);
});

test("the loop runs 4 updates and one draw for a simulated 250 ms frame", () => {
  const frames = [];
  let updates = 0;
  let draws = 0;
  startLoop({
    update: () => { updates += 1; },
    draw: () => { draws += 1; },
    requestFrame: (callback) => frames.push(callback),
  });
  frames.shift()(1000);
  assert.deepEqual([updates, draws], [0, 1]);
  frames.shift()(1250);
  assert.deepEqual([updates, draws], [4, 2]);
});

test("a stopped loop asks for no further frame", () => {
  const frames = [];
  const loop = startLoop({ update() {}, draw() {}, requestFrame: (callback) => frames.push(callback) });
  loop.stop();
  frames.shift()(0);
  assert.equal(frames.length, 0);
});
