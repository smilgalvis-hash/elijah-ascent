import { test } from "node:test";
import assert from "node:assert/strict";
import { StageScene, DEATH_STEPS } from "../../src/world/stage-scene.js";
import { GATE_STEPS } from "../../src/world/chamber-gate.js";
import { TRANSITION_STEPS } from "../../src/world/rooms.js";
import { Input } from "../../src/engine/input.js";
import { testSong } from "../../src/audio/songs/test-song.js";
import { jingles } from "../../src/audio/songs/index.js";
import { elijahSheet } from "../../src/player/elijah-sheet.js";

const recordingAudio = () => {
  const calls = [];
  return {
    calls,
    playSong: (song) => calls.push(["song", song]),
    playJingle: (song) => calls.push(["jingle", song]),
    playEffect: (name) => calls.push(["effect", name]),
    stopSong: () => calls.push(["stop"]),
  };
};

const recordingScreen = () => {
  const screen = { fills: [], tiles: [], sprites: [], texts: [] };
  screen.fillRectangle = (...call) => screen.fills.push(call);
  screen.drawTile = (...call) => screen.tiles.push(call);
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (...call) => screen.texts.push(call);
  return screen;
};

const play = (stageId = "test") => {
  const audio = recordingAudio();
  const scene = new StageScene({ audio, random: () => 0.5 });
  scene.enter({ stageId });
  return { scene, audio, input: new Input() };
};

/** Steps the scene `count` times with `keys` held; returns the number of steps taken. */
const run = (scene, input, count, keys = []) => {
  for (const key of keys) input.keyDown(key);
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
  for (const key of keys) input.keyUp(key);
  input.step();
  return count;
};

/** Steps until `done()` holds, failing after `limit` steps; returns the steps taken. */
const runUntil = (scene, input, done, keys = [], limit = 600) => {
  for (const key of keys) input.keyDown(key);
  let steps = 0;
  while (!done()) {
    assert.ok(steps < limit, `gave up after ${limit} steps`);
    input.step();
    scene.update(input);
    steps += 1;
  }
  for (const key of keys) input.keyUp(key);
  input.step();
  return steps;
};

/** Stands the player in the tile at a point of a room, the camera on him, as if he had walked there. */
const place = (scene, roomIndex, x, y) => {
  scene.enterRoom(scene.rooms[roomIndex]);
  scene.player.reset(x, y);
  scene.cameraX = Math.max(0, Math.min(scene.room.width - 256, x - 120));
};

test("the test stage starts in its first room with Elijah at full health, standing in the start tile", () => {
  const { scene } = play();
  assert.equal(scene.room.index, 0);
  assert.deepEqual([scene.player.x, scene.player.y + scene.player.height, scene.player.health], [33, 192, 28]);
});

test("AC3.1 — Elijah jumps up through room 0's one-way plank from beneath it and lands on top", () => {
  const { scene, input } = play();
  runUntil(scene, input, () => scene.player.onGround);
  assert.equal(scene.player.y + scene.player.height, 192, "it starts on the floor beneath the plank");
  let highestFeet = Infinity;
  run(scene, input, 1, ["KeyZ"]);
  runUntil(scene, input, () => {
    highestFeet = Math.min(highestFeet, scene.player.y + scene.player.height);
    return scene.player.onGround;
  }, ["KeyZ"]);
  assert.ok(highestFeet < 160, `its feet rose above the plank's top, to ${highestFeet}`);
  assert.equal(scene.player.y + scene.player.height, 160, "it stands on the plank");
});

test("AC3.3 — crossing a room exit freezes play for 60 steps and resumes in the next room", () => {
  const { scene, input } = play();
  place(scene, 0, 500, 176);
  const platform = scene.world.entities.find((entity) => entity.solidTop);
  runUntil(scene, input, () => scene.state === "scrolling", ["ArrowRight"]);
  const frozenAt = platform.x;
  const steps = runUntil(scene, input, () => scene.state === "playing", ["ArrowRight"]);
  assert.equal(steps, TRANSITION_STEPS);
  assert.equal(scene.room.index, 1);
  assert.equal(platform.x, frozenAt, "room 0's platform did not move during the scroll");
  assert.deepEqual([scene.player.x, scene.player.y], [0, 168]);
  run(scene, input, 10, ["ArrowRight"]);
  assert.ok(scene.player.x > 0, "play resumed in room 1");
});

test("AC3.3 — Elijah climbs the ladder up into room 2, and falls back down the same exit into room 1", () => {
  const { scene, input } = play();
  place(scene, 1, 208, 176);
  runUntil(scene, input, () => scene.state === "scrolling", ["ArrowUp"]);
  assert.equal(scene.transition.side, "up");
  assert.equal(runUntil(scene, input, () => scene.state === "playing", ["ArrowUp"]), TRANSITION_STEPS);
  assert.equal(scene.room.index, 2);
  assert.equal(scene.player.climbing, true);
  run(scene, input, 1, ["KeyZ"]);
  assert.equal(scene.player.climbing, false, "jump lets go of the ladder");
  runUntil(scene, input, () => scene.state === "scrolling");
  assert.equal(scene.transition.side, "down");
  assert.equal(runUntil(scene, input, () => scene.state === "playing"), TRANSITION_STEPS);
  assert.equal(scene.room.index, 1);
  runUntil(scene, input, () => scene.player.onGround);
  assert.deepEqual([scene.player.x, scene.player.y], [209, 168], "he lands at the foot of the ladder");
});

test("AC3.4 — dying after the checkpoint restarts there with full health", () => {
  const { scene, input } = play();
  place(scene, 2, 236, 144);
  runUntil(scene, input, () => scene.room.index === 3 && scene.state === "playing", ["ArrowRight"]);
  assert.equal(scene.checkpointPassed, true);
  scene.player.health = 5;
  runUntil(scene, input, () => scene.state === "dying", ["ArrowRight"]);
  assert.equal(runUntil(scene, input, () => scene.state === "playing"), DEATH_STEPS);
  assert.equal(scene.room.index, 3);
  assert.deepEqual([scene.player.x, scene.player.y], [33, 136]);
  assert.equal(scene.player.health, 28);
});

test("dying before the checkpoint restarts at the stage start, with the room's spawns back", () => {
  const { scene, input } = play();
  const platform = scene.world.entities.find((entity) => entity.solidTop);
  run(scene, input, 30);
  assert.notEqual(platform.x, 224);
  scene.player.health = 0;
  run(scene, input, 1 + DEATH_STEPS);
  assert.equal(scene.room.index, 0);
  assert.deepEqual([scene.player.x, scene.player.y], [33, 168]);
  assert.equal(scene.world.entities.find((entity) => entity.solidTop).x, 224);
});

test("spikes and the pit of light kill on touch", () => {
  const spikes = play();
  runUntil(spikes.scene, spikes.input, () => spikes.scene.state === "dying", ["ArrowRight"]);
  assert.ok(spikes.scene.player.x >= 80 && spikes.scene.player.x < 144, "he died in the spike pit");

  const pit = play();
  place(pit.scene, 0, 400, 150);
  runUntil(pit.scene, pit.input, () => pit.scene.state === "dying");
  assert.ok(pit.scene.player.y + pit.scene.player.height > 192, "he died in the pit of light");
});

test("AC3.8 — the stage's song plays on entry and again after a retry, and death plays on death", () => {
  const { scene, audio, input } = play();
  assert.deepEqual(audio.calls, [["song", testSong]]);
  scene.player.health = 0;
  run(scene, input, 1);
  assert.deepEqual(audio.calls.at(-1), ["jingle", jingles.death]);
  run(scene, input, DEATH_STEPS);
  assert.deepEqual(audio.calls.at(-1), ["song", testSong]);
  assert.equal(audio.calls.filter(([kind]) => kind === "song").length, 2);
});

test("AC3.7, AC4.8 — on the test stage, Elijah standing on the moving platform is carried with it", () => {
  const { scene, input } = play();
  const platform = scene.world.entities.find((entity) => entity.solidTop);
  place(scene, 0, 0, 0);
  const carried = scene.world.entities.find((entity) => entity.solidTop);
  scene.player.reset(carried.x + 8, 150);
  runUntil(scene, input, () => scene.player.standingOn === carried);
  const offset = scene.player.x - carried.x;
  run(scene, input, 100);
  assert.equal(scene.state, "playing");
  assert.equal(scene.player.standingOn, carried);
  assert.equal(scene.player.x - carried.x, offset);
  assert.ok(carried.x > 300, "it rode out over the pit of light");
  assert.notEqual(platform, carried, "the room's spawns were rebuilt on entry");
});

test("AC4.8 — on the test stage, Elijah jumps from the moving platform onto the far ledge", () => {
  const { scene, input } = play();
  const platform = scene.world.entities.find((entity) => entity.solidTop);
  scene.player.reset(platform.x + 8, 150);
  runUntil(scene, input, () => scene.player.standingOn === platform);
  runUntil(scene, input, () => platform.x >= 370);
  run(scene, input, 1, ["KeyZ", "ArrowRight"]);
  assert.equal(scene.player.standingOn, null, "he left the platform");
  runUntil(scene, input, () => scene.player.onGround, ["KeyZ", "ArrowRight"]);
  assert.equal(scene.state, "playing");
  assert.equal(scene.player.y + scene.player.height, 192, "he stands on the mossy ledge past the pit");
  assert.ok(scene.player.x > 26 * 16 - scene.player.width);
});

test("AC3.7, AC4.8 — on the test stage, the push zone drives Elijah flush against the block and no further", () => {
  const { scene, input } = play();
  place(scene, 1, 100, 176);
  let furthest = 0;
  for (let step = 0; step < 150; step += 1) {
    run(scene, input, 1);
    furthest = Math.max(furthest, scene.player.x);
  }
  assert.equal(scene.player.x, 11 * 16 - scene.player.width);
  assert.equal(furthest, 11 * 16 - scene.player.width);
});

test("AC3.7, AC4.8 — on the test stage, the launch pad throws Elijah up to the ceiling and not through it", () => {
  const { scene, input } = play();
  place(scene, 1, 48, 176);
  let highest = scene.player.y;
  for (let step = 0; step < 60; step += 1) {
    run(scene, input, 1);
    highest = Math.min(highest, scene.player.y);
  }
  assert.equal(highest, 4 * 16, "flush beneath the ceiling over the pad");
});

test("touching the chamber gate opens it, scrolls into the chamber and shuts it behind Elijah", () => {
  const { scene, audio, input } = play();
  place(scene, 3, 200, 144);
  runUntil(scene, input, () => scene.state === "opening", ["ArrowRight"]);
  assert.deepEqual(audio.calls.at(-1), ["effect", "gate-open"]);
  assert.equal(scene.player.x, 15 * 16 - scene.player.width);
  assert.equal(runUntil(scene, input, () => scene.state === "scrolling"), GATE_STEPS);
  assert.equal(runUntil(scene, input, () => scene.state === "closing"), TRANSITION_STEPS);
  assert.equal(scene.room.index, 4);
  assert.equal(scene.inChamber, true);
  assert.equal(scene.player.x, 32);
  assert.equal(runUntil(scene, input, () => scene.state === "playing"), GATE_STEPS);
  runUntil(scene, input, () => scene.chamber.fighting);
  run(scene, input, 60, ["ArrowLeft"]);
  assert.equal(scene.player.x, 16, "the shut gate holds him in the chamber");
});

test("the gate's shutter rises tile by tile as it opens", () => {
  const { scene, input } = play();
  place(scene, 3, 200, 144);
  runUntil(scene, input, () => scene.state === "opening", ["ArrowRight"]);
  const gateTiles = () => {
    const screen = recordingScreen();
    scene.draw(screen);
    return screen.tiles.filter(([, , x]) => x === 240).length;
  };
  const counts = [gateTiles()];
  for (let step = 0; step < GATE_STEPS; step += 10) {
    run(scene, input, 10);
    counts.push(gateTiles());
  }
  assert.deepEqual(counts, [3 + 11, 2 + 11, 1 + 11, 0 + 11], "three shutter tiles beside eleven of wall");
});

test("a frame of the test stage draws the backdrop, the tiles, Elijah and a 28-segment health bar", () => {
  const { scene, input } = play();
  run(scene, input, 40);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.equal(screen.tiles.length, 47, "every non-empty tile of the first screen and its next column");
  assert.ok(screen.fills.some(([, , width, height, colour]) => width === 256 && colour === "#182850"), "the sky band");
  assert.ok(screen.sprites.some(([sheet, frame, x, y]) => sheet === elijahSheet && frame === "idle-1" && x === 28 && y === 160), "Elijah, idle");
  const segments = screen.fills.filter(([x, , width, height]) => x === 17 && width === 6 && height === 1);
  assert.equal(segments.length, 28);
});

test("frames mid-scroll and mid-death draw without fault", () => {
  const { scene, input } = play();
  place(scene, 0, 500, 176);
  runUntil(scene, input, () => scene.state === "scrolling", ["ArrowRight"]);
  run(scene, input, 30);
  assert.doesNotThrow(() => scene.draw(recordingScreen()));
  scene.player.health = 0;
  runUntil(scene, input, () => scene.state === "dying");
  run(scene, input, 75);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.match(screen.fills.at(-1)[4], /^rgba\(0, 0, 0, 0\.5\)$/, "halfway through the fade");
});

test("an unknown stage id says so on screen", () => {
  const { scene, input } = play("nowhere");
  run(scene, input, 5);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.deepEqual(screen.texts.map(([text]) => text), ["UNKNOWN STAGE: nowhere"]);
});
