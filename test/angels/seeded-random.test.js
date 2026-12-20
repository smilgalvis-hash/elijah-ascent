import { test } from "node:test";
import assert from "node:assert/strict";
import { createSeededRandom, randomInteger } from "../../src/angels/seeded-random.js";

const draw = (random, count) => Array.from({ length: count }, () => random());

test("the same seed gives the same numbers, every time", () => {
  assert.deepEqual(draw(createSeededRandom(1), 50), draw(createSeededRandom(1), 50));
});

test("different seeds give different numbers", () => {
  assert.notDeepEqual(draw(createSeededRandom(1), 10), draw(createSeededRandom(2), 10));
});

test("every number falls in [0, 1)", () => {
  for (const value of draw(createSeededRandom(0xffffffff), 5000)) assert.ok(value >= 0 && value < 1, String(value));
});

test("a whole number is drawn from both ends of its range and nowhere outside it", () => {
  const random = createSeededRandom(7);
  const seen = new Set(Array.from({ length: 500 }, () => randomInteger(random, 16, 20)));
  assert.deepEqual([...seen].sort((a, b) => a - b), [16, 17, 18, 19, 20]);
});
