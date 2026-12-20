import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PowerReceivedScene, RETURN_STEPS, STEPS_PER_LETTER, HINT_DELAY, announcementFor,
} from "../../src/angels/power-received-scene.js";
import { Input } from "../../src/engine/input.js";
import { jingles } from "../../src/audio/songs/index.js";
import { elijahSheet, paletteFor } from "../../src/player/elijah-sheet.js";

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
  const screen = { fills: [], sprites: [], texts: [] };
  screen.fillRectangle = (...call) => screen.fills.push(call);
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (...call) => screen.texts.push(call);
  return screen;
};

const showing = (power, returnSceneId = () => "title") => {
  const audio = recordingAudio();
  const changes = [];
  const scene = new PowerReceivedScene({ audio, changeScene: (id) => changes.push(id), returnSceneId });
  scene.enter({ angelId: "kerubiel", power });
  return { scene, audio, changes, input: new Input() };
};

const run = (scene, input, count) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
};

test("W1.6 — each power is announced with its one-line hint", () => {
  assert.deepEqual(announcementFor("whirlwind"), { announcement: "ELIJAH RECEIVED WHIRLWIND!", hint: "THE WIND THAT SCATTERS FLAME." });
  assert.deepEqual(announcementFor("living-coal"), { announcement: "ELIJAH RECEIVED LIVING COAL!", hint: "THE EMBER THAT SEARS THE HORN." });
  assert.deepEqual(announcementFor("trumpet-call"), { announcement: "ELIJAH RECEIVED TRUMPET CALL!", hint: "THE CALL THAT SHATTERS GALES." });
  for (const power of [null, "light-bolt", "nonsense"]) assert.equal(announcementFor(power).announcement, "NO POWER RECEIVED.", power);
  for (const power of ["whirlwind", "living-coal", "trumpet-call"]) {
    const { announcement, hint } = announcementFor(power);
    assert.ok(announcement.length <= 30 && hint.length <= 30, `${power} fits one line of the screen, with a margin`);
  }
});

test("W1.6 — the scene plays the `power-received` jingle over silence", () => {
  const { audio } = showing("whirlwind");
  assert.deepEqual(audio.calls, [["stop"], ["jingle", jingles["power-received"]]]);
});

test("W1.6 — the announcement types out, then the hint after it", () => {
  const { scene, input } = showing("whirlwind");
  run(scene, input, 4 * STEPS_PER_LETTER);
  assert.deepEqual(scene.typedLines(), ["ELIJ", ""]);
  run(scene, input, (26 - 4) * STEPS_PER_LETTER + HINT_DELAY + 3 * STEPS_PER_LETTER);
  assert.deepEqual(scene.typedLines(), ["ELIJAH RECEIVED WHIRLWIND!", "THE"]);
});

test("W1.6 — Elijah stands in the new power's palette on a gold field", () => {
  const { scene, input } = showing("trumpet-call");
  run(scene, input, 240);
  const screen = recordingScreen();
  scene.draw(screen);
  const [, frame, , , options] = screen.sprites.find(([sheet]) => sheet === elijahSheet);
  assert.equal(frame, "idle-1");
  assert.equal(options.palette, paletteFor("trumpet-call"));
  assert.ok(screen.fills.some(([, , width, , colour]) => width === 256 && colour === "#f0c858"), "gold at the foot of the sky");
  assert.deepEqual(screen.texts.map(([text]) => text), ["ELIJAH RECEIVED TRUMPET CALL!", "THE CALL THAT SHATTERS GALES."]);
});

test("W1.6 — Start returns at once, to the title while there is no stage select", () => {
  const { scene, input, changes } = showing("whirlwind");
  run(scene, input, 10);
  input.keyDown("Enter");
  run(scene, input, 3);
  assert.deepEqual(changes, ["title"]);
});

test("W1.6 — waiting six seconds returns on its own, once", () => {
  const { scene, input, changes } = showing("whirlwind", () => "stage-select");
  run(scene, input, RETURN_STEPS - 1);
  assert.deepEqual(changes, []);
  run(scene, input, 60);
  assert.deepEqual(changes, ["stage-select"]);
});

test("without a stage select registered, the default return is the title", () => {
  const changes = [];
  const scene = new PowerReceivedScene({ audio: recordingAudio(), changeScene: (id) => changes.push(id) });
  scene.enter({});
  run(scene, new Input(), RETURN_STEPS);
  assert.deepEqual(changes, ["title"]);
});
