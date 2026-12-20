import { test } from "node:test";
import assert from "node:assert/strict";
import { StageScene } from "../../src/world/stage-scene.js";
import { Input } from "../../src/engine/input.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { TrainingDummy, dummySheet, READOUT_STEPS } from "../../src/stages/test/training-dummy.js";
import { TrumpetCall } from "../../src/combat/trumpet-call.js";
import { APPEAR_STEPS } from "../../src/player/constants.js";

const recordingScreen = () => {
  const screen = { texts: [] };
  screen.fillRectangle = () => {};
  screen.drawTile = () => {};
  screen.drawSprite = () => {};
  screen.drawText = (...call) => screen.texts.push(call);
  return screen;
};

const step = (scene, input, keys = []) => {
  for (const key of keys) input.keyDown(key);
  input.step();
  scene.update(input);
  for (const key of keys) input.keyUp(key);
};

/** The test stage booted with `powers=all`, Elijah standing on room 0's middle floor facing the dummy. */
const atTheDummy = () => {
  const audio = { playSong() {}, playJingle() {}, stopSong() {}, playEffect() {} };
  const scene = new StageScene({ audio, random: () => 0.5, progress: { ownsPower: (id) => id === "light-bolt" } });
  scene.enter({ stageId: "test", powers: "all" });
  scene.player.reset(9 * 16, 11 * 16);
  scene.cameraX = 40;
  const input = new Input();
  for (let count = 0; count < APPEAR_STEPS + 30; count += 1) step(scene, input);
  const dummy = scene.world.entities.find((entity) => entity instanceof TrainingDummy);
  return { scene, input, dummy };
};

test("the test stage stands a training dummy on room 0's middle floor", () => {
  const { dummy } = atTheDummy();
  assert.ok(dummy, "the dummy is spawned in room 0");
  assert.deepEqual([dummy.x, dummy.y + dummy.height], [12 * 16, 12 * 16]);
  assert.doesNotThrow(() => validateSheet(dummySheet));
});

test("AC5.5 — Trumpet Call fired at the training dummy shows 4 against `kerubiel`", () => {
  const { scene, input, dummy } = atTheDummy();
  step(scene, input, ["KeyQ"]);
  assert.equal(scene.player.weaponId, "trumpet-call");
  step(scene, input, ["KeyX"]);
  assert.ok(scene.world.entities.some((entity) => entity instanceof TrumpetCall));
  let waited = 0;
  while (!dummy.readout) {
    step(scene, input);
    waited += 1;
    assert.ok(waited < 60, "the wave reaches the dummy");
  }
  assert.deepEqual(dummy.readoutLines(), [
    { text: "KERUBIEL 4", reaction: true },
    { text: "SERAPHIEL 1", reaction: false },
    { text: "GABRIEL 0", reaction: false },
  ]);
  const screen = recordingScreen();
  scene.draw(screen);
  const kerubiel = screen.texts.find(([text]) => text === "KERUBIEL 4");
  assert.ok(kerubiel, "the number floats on screen");
  assert.equal(kerubiel[3], "#f2c440", "a weakness is shown in gold");
});

test("every weapon reaches the dummy from where Elijah stands, each showing its weakness", () => {
  const expected = { "light-bolt": "KERUBIEL 1", whirlwind: "SERAPHIEL 4", "living-coal": "GABRIEL 4" };
  for (const [weaponId, line] of Object.entries(expected)) {
    const { scene, input, dummy } = atTheDummy();
    scene.player.equip(weaponId, scene.world);
    step(scene, input, ["KeyX"]);
    if (weaponId === "whirlwind") {
      step(scene, input);
      step(scene, input, ["KeyX"]);
    }
    let waited = 0;
    while (!dummy.readout) {
      step(scene, input);
      waited += 1;
      assert.ok(waited < 200, `${weaponId} reaches the dummy`);
    }
    assert.ok(dummy.readoutLines().some(({ text }) => text === line), `${weaponId}: ${line}`);
  }
});

test("a charged bolt shows its own damage, and the numbers fade after a while", () => {
  const dummy = new TrainingDummy({ x: 0, y: 0 });
  dummy.takeHit("light-bolt", 3, { level: "great" });
  assert.deepEqual(dummy.readoutLines().map(({ text }) => text), ["KERUBIEL 3", "SERAPHIEL 3", "GABRIEL 3"]);
  for (let count = 0; count < READOUT_STEPS; count += 1) dummy.update();
  assert.deepEqual(dummy.readoutLines(), []);
});
