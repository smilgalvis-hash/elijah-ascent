import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { elijahSheet, animationFrame } from "../../src/player/elijah-sheet.js";
import { glowSheet } from "../../src/player/elijah.js";

test("Elijah's sheet is a well-formed 24×32 C3 sheet in 15 colours plus transparency", () => {
  validateSheet(elijahSheet);
  validateSheet(glowSheet);
  assert.deepEqual([elijahSheet.frameWidth, elijahSheet.frameHeight], [24, 32]);
  assert.equal(elijahSheet.palette.length, 16);
  assert.equal(elijahSheet.palette[0], "transparent");
  assert.equal(new Set(elijahSheet.palette.slice(1)).size, 15);
});

test("every pose of the specification has its animation, and each with a -fire variant has one", () => {
  const { animations, frames, palms } = elijahSheet;
  for (const name of ["idle", "run", "jump-up", "fall", "land", "climb", "hurt"]) assert.ok(animations[name], name);
  for (const name of ["idle", "run", "jump-up", "fall", "climb"]) assert.ok(animations[`${name}-fire`], `${name}-fire`);
  assert.equal(new Set(animations.idle.frames).size, 2, "idle has an open-eyed and a blinking frame");
  assert.equal(animations.idle.frames.length * animations.idle.ticksPerFrame, 180, "he blinks once every 3 s");
  assert.equal(new Set(animations.run.frames).size, 4);
  for (const animation of Object.values(animations)) {
    for (const frame of animation.frames) {
      assert.ok(frames[frame], `frame ${frame}`);
      assert.ok(palms[frame], `the palm of ${frame}`);
    }
  }
});

test("an animation loops, or holds its last frame once it ends", () => {
  const loop = { frames: ["a", "b"], ticksPerFrame: 3, loop: true };
  const once = { ...loop, loop: false };
  assert.deepEqual([0, 3, 6].map((ticks) => animationFrame(loop, ticks)), ["a", "b", "a"]);
  assert.equal(animationFrame(once, 60), "b");
});
