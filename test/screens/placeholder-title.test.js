import { test } from "node:test";
import assert from "node:assert/strict";
import { PlaceholderTitle, testSpriteSheet } from "../../src/screens/placeholder-title.js";
import { Input } from "../../src/engine/input.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { testSong } from "../../src/audio/songs/test-song.js";

test("the test sprite moves one pixel per step while an arrow key is held", () => {
  const title = new PlaceholderTitle();
  const input = new Input();
  title.enter({});
  const startX = title.x;
  input.keyDown("ArrowRight");
  for (let step = 0; step < 10; step += 1) {
    input.step();
    title.update(input);
  }
  assert.equal(title.x, startX + 10);
  input.keyUp("ArrowRight");
  input.step();
  title.update(input);
  assert.equal(title.x, startX + 10);
});

test("the test sprite stays on screen", () => {
  const title = new PlaceholderTitle();
  const input = new Input();
  title.enter({});
  input.keyDown("ArrowUp");
  for (let step = 0; step < 500; step += 1) {
    input.step();
    title.update(input);
  }
  assert.equal(title.y, 0);
});

test("holding jump counts one press", () => {
  const title = new PlaceholderTitle();
  const input = new Input();
  title.enter({});
  input.keyDown("KeyZ");
  for (let step = 0; step < 30; step += 1) {
    input.step();
    title.update(input);
  }
  assert.equal(title.jumpPresses, 1);
});

test("the test sprite is a valid 8×8 sheet", () => {
  assert.doesNotThrow(() => validateSheet(testSpriteSheet));
});

test("the title asks for its song on entering, so it starts with the first key press", () => {
  const played = [];
  const title = new PlaceholderTitle({ playSong: (song) => played.push(song) });
  title.enter({});
  assert.deepEqual(played, [testSong]);
});
