import { test } from "node:test";
import assert from "node:assert/strict";
import { TitleScene, FADE_STEPS, BLINK_STEPS, PRESS_START, SOUND_NOTE } from "../../src/screens/title-scene.js";
import { AudioPlayer } from "../../src/audio/audio.js";
import { aProphetWaits } from "../../src/audio/songs/a-prophet-waits.js";
import { motePosition, hillTop, HILL_CREST, ELIJAH_ON_HILL, NAME_LETTERS, ASCENT_LETTERS, mantleSheet } from "../../src/screens/title-art.js";
import { elijahSheet } from "../../src/player/elijah-sheet.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Input } from "../../src/engine/input.js";
import { FakeAudioContext } from "../audio/fake-audio-context.js";

const recordingScreen = () => {
  const screen = { texts: [], sprites: [], fills: [] };
  screen.fillRectangle = (...call) => screen.fills.push(call);
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (text) => screen.texts.push(text);
  return screen;
};

const run = (scene, input, count) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
};

/** A title on a real audio player whose AudioContext is a fake the test can count. */
const titleWithPlayer = () => {
  const contexts = [];
  const player = new AudioPlayer({
    createContext: () => {
      const context = new FakeAudioContext();
      contexts.push(context);
      return context;
    },
    startTimer: () => {},
  });
  const changes = [];
  const title = new TitleScene({ audio: player, changeScene: (id) => changes.push(id) });
  return { title, player, contexts, changes };
};

test("AC10.1 — the title is silent until the first key press, then plays `a-prophet-waits`", () => {
  const { title, player, contexts } = titleWithPlayer();
  title.enter({});
  run(title, new Input(), 120);
  assert.equal(contexts.length, 0, "no AudioContext before a key press");
  assert.equal(player.unlocked, false);

  player.unlock();
  assert.equal(contexts.length, 1);
  assert.equal(player.sequencer.song.song.title, aProphetWaits.title);
  assert.ok(contexts[0].started.length > 0, "its first notes are scheduled");
});

test("AC10.1 — until the first key press a note asks for one, and it goes once sound is on", () => {
  const { title, player } = titleWithPlayer();
  title.enter({});
  const before = recordingScreen();
  title.draw(before);
  assert.ok(before.texts.includes(SOUND_NOTE));
  player.unlock();
  const after = recordingScreen();
  title.draw(after);
  assert.equal(after.texts.includes(SOUND_NOTE), false);
});

test("W1.2 — PRESS START blinks", () => {
  const { title } = titleWithPlayer();
  title.enter({});
  const shown = [];
  const input = new Input();
  for (let step = 0; step < BLINK_STEPS * 4; step += 1) {
    const screen = recordingScreen();
    title.draw(screen);
    shown.push(screen.texts.includes(PRESS_START));
    run(title, input, 1);
  }
  assert.ok(shown.includes(true) && shown.includes(false));
  assert.equal(shown.filter(Boolean).length, BLINK_STEPS * 2, "shown half the time");
});

test("W1.3 — Start fades to the stage select, once", () => {
  const { title, changes } = titleWithPlayer();
  title.enter({});
  const input = new Input();
  run(title, input, 5);
  assert.deepEqual(changes, []);
  input.keyDown("Enter");
  run(title, input, 1);
  input.keyUp("Enter");
  run(title, input, FADE_STEPS - 2);
  assert.deepEqual(changes, [], "still fading");
  run(title, input, 10);
  assert.deepEqual(changes, ["stage-select"]);
});

test("W1.3 — keys other than Start leave the title where it is", () => {
  const { title, changes } = titleWithPlayer();
  title.enter({});
  const input = new Input();
  for (const key of ["KeyZ", "KeyX", "ArrowLeft", "Escape"]) {
    input.keyDown(key);
    run(title, input, 2);
    input.keyUp(key);
  }
  run(title, input, FADE_STEPS + 5);
  assert.deepEqual(changes, []);
});

test("W1.1 — the game's name in large gold letters, and Elijah standing on the hill's crest", () => {
  const { title } = titleWithPlayer();
  title.enter({});
  const screen = recordingScreen();
  title.draw(screen);
  const letters = (sheet) => screen.sprites.filter(([drawn, , , , options]) => drawn === sheet && !options).map(([, frame]) => frame).join("");
  assert.equal(letters(NAME_LETTERS), "ELIJAH'S");
  assert.equal(letters(ASCENT_LETTERS), "ASCENT");
  const elijah = screen.sprites.find(([sheet]) => sheet === elijahSheet);
  assert.deepEqual([elijah[2], elijah[3]], [ELIJAH_ON_HILL.x, ELIJAH_ON_HILL.y]);
  assert.equal(ELIJAH_ON_HILL.y + elijahSheet.frameHeight - 1, hillTop(HILL_CREST.x), "his feet are on the crest");
  assert.ok(screen.sprites.some(([sheet]) => sheet === mantleSheet), "his mantle stirs behind him");
});

test("W1.1 — the motes of light fall slowly, wrapping back to the top", () => {
  const mote = { x: 100, y: 0, speed: 0.25, phase: 0, size: 1 };
  const positions = [0, 100, 200, 400].map((steps) => motePosition(mote, steps).y);
  assert.ok(positions[1] > positions[0] && positions[2] > positions[1], "falling");
  assert.ok(positions[2] - positions[1] <= 30, "slowly");
  const wrapped = motePosition(mote, Math.ceil(240 / 0.25));
  assert.ok(wrapped.y < 20, "back at the top after passing the bottom");
});

test("NFR1 — the large letters and the mantle are valid sheets within 15 colours", () => {
  for (const sheet of [NAME_LETTERS, ASCENT_LETTERS, mantleSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet));
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
});
