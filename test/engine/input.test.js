import { test } from "node:test";
import assert from "node:assert/strict";
import { Input } from "../../src/engine/input.js";
import { KEY_BINDINGS, ACTIONS } from "../../src/engine/key-bindings.js";

test("the bindings are the keyboard layouts of NFR6", () => {
  const keysFor = (action) => Object.keys(KEY_BINDINGS).filter((code) => KEY_BINDINGS[code] === action).sort();
  assert.deepEqual(keysFor("left"), ["ArrowLeft", "KeyA"]);
  assert.deepEqual(keysFor("right"), ["ArrowRight", "KeyD"]);
  assert.deepEqual(keysFor("up"), ["ArrowUp", "KeyW"]);
  assert.deepEqual(keysFor("down"), ["ArrowDown", "KeyS"]);
  assert.deepEqual(keysFor("jump"), ["KeyJ", "KeyZ"]);
  assert.deepEqual(keysFor("fire"), ["KeyK", "KeyX"]);
  assert.deepEqual(keysFor("previous-weapon"), ["KeyQ"]);
  assert.deepEqual(keysFor("next-weapon"), ["KeyE"]);
  assert.deepEqual(keysFor("start"), ["Enter", "NumpadEnter"]);
  assert.deepEqual(keysFor("back"), ["Escape"]);
  assert.deepEqual(keysFor("mute"), ["KeyM"]);
});

test("every bound key names one of the C2 actions", () => {
  for (const action of Object.values(KEY_BINDINGS)) assert.ok(ACTIONS.includes(action), action);
  assert.deepEqual([...ACTIONS].sort(), [
    "back", "down", "fire", "jump", "left", "mute", "next-weapon", "previous-weapon", "right", "start", "up",
  ]);
});

test("pressed('jump') fires on exactly one step per press", () => {
  const input = new Input();
  input.keyDown("KeyZ");
  input.step();
  assert.equal(input.pressed("jump"), true);
  assert.equal(input.held("jump"), true);
  input.keyDown("KeyZ"); // the browser's key repeat
  input.step();
  assert.equal(input.pressed("jump"), false);
  assert.equal(input.held("jump"), true);
  input.keyUp("KeyZ");
  input.step();
  assert.equal(input.released("jump"), true);
  assert.equal(input.held("jump"), false);
  input.step();
  assert.equal(input.released("jump"), false);
  input.keyDown("KeyJ");
  input.step();
  assert.equal(input.pressed("jump"), true);
});

test("a tap shorter than one step is still pressed once", () => {
  const input = new Input();
  input.keyDown("KeyZ");
  input.keyUp("KeyZ");
  input.step();
  assert.equal(input.pressed("jump"), true);
  input.step();
  assert.equal(input.pressed("jump"), false);
  assert.equal(input.held("jump"), false);
});

test("an arrow is held on every step until it is released", () => {
  const input = new Input();
  input.keyDown("ArrowRight");
  for (let step = 0; step < 5; step += 1) {
    input.step();
    assert.equal(input.held("right"), true);
  }
  input.keyUp("ArrowRight");
  input.step();
  assert.equal(input.held("right"), false);
});

test("an action stays held while either of its keys is down", () => {
  const input = new Input();
  input.keyDown("ArrowLeft");
  input.keyDown("KeyA");
  input.step();
  input.keyUp("ArrowLeft");
  input.step();
  assert.equal(input.held("left"), true);
  assert.equal(input.released("left"), false);
  input.keyUp("KeyA");
  input.step();
  assert.equal(input.released("left"), true);
});

test("an unbound key is ignored", () => {
  const input = new Input();
  assert.equal(input.keyDown("KeyP"), false);
  input.step();
  for (const action of ACTIONS) assert.equal(input.held(action), false);
});

test("losing focus releases every key", () => {
  const input = new Input();
  input.keyDown("ArrowUp");
  input.step();
  input.releaseAll();
  input.step();
  assert.equal(input.held("up"), false);
  assert.equal(input.released("up"), true);
});
