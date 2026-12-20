import { test } from "node:test";
import assert from "node:assert/strict";
import { integerScale, LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../../src/engine/screen.js";

test("the logical screen is 256×224", () => {
  assert.deepEqual([LOGICAL_WIDTH, LOGICAL_HEIGHT], [256, 224]);
});

test("the scale is the largest integer multiple that fits the window", () => {
  assert.equal(integerScale(512, 448), 2);
  assert.equal(integerScale(768, 672), 3);
  assert.equal(integerScale(1024, 896), 4);
  assert.equal(integerScale(1023, 896), 3);
  assert.equal(integerScale(1920, 671), 2);
});

test("a window smaller than the screen still draws it at 1×", () => {
  assert.equal(integerScale(200, 100), 1);
});

test("the scale is counted in device pixels, so every game pixel is a whole number of them", () => {
  assert.equal(integerScale(800, 600, 1.25), 3);
  assert.equal(integerScale(512, 448, 2), 4);
});
