import { test } from "node:test";
import assert from "node:assert/strict";
import { HeavenScene, PHASES, ENDING_STEPS, phaseAt, chariotAtDawn } from "../../src/screens/heaven-scene.js";
import { Credits, creditLines } from "../../src/screens/credits.js";
import { chariotSheet, horseSheet, bowedFrame } from "../../src/screens/heaven-art.js";
import { ELIJAH_ON_HILL } from "../../src/screens/title-art.js";
import { theGatesOfPearl } from "../../src/audio/songs/the-gates-of-pearl.js";
import { stages } from "../../src/stages/index.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { elijahSheet } from "../../src/player/elijah-sheet.js";
import { Input } from "../../src/engine/input.js";

const ANGELS = ["kerubiel", "seraphiel", "gabriel"].map((id) => stages[id].angel);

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
  const screen = { texts: [], sprites: [] };
  screen.fillRectangle = () => {};
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (text) => screen.texts.push(text);
  return screen;
};

const ending = () => {
  const audio = recordingAudio();
  const changes = [];
  const scene = new HeavenScene({ audio, changeScene: (id) => changes.push(id) });
  scene.enter({});
  return { scene, audio, changes, input: new Input() };
};

const run = (scene, input, count, watch = () => {}) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
    watch(scene);
  }
};

const press = (scene, input, key) => {
  input.keyDown(key);
  run(scene, input, 1);
  input.keyUp(key);
  run(scene, input, 1);
};

test("W3.2 — the ending plays `the-gates-of-pearl` from its start", () => {
  const { audio } = ending();
  assert.deepEqual(audio.calls, [["song", theGatesOfPearl]]);
});

test("W3.2 — dawn, the ascent and the gates, in that order, then the credits", () => {
  assert.deepEqual(PHASES.map((phase) => phase.id), ["dawn", "ascent", "gates"]);
  assert.equal(ENDING_STEPS, 1380);
  assert.deepEqual(phaseAt(0), { id: "dawn", t: 0 });
  assert.deepEqual(phaseAt(300), { id: "ascent", t: 0 });
  assert.deepEqual(phaseAt(1019), { id: "ascent", t: 719 });
  assert.deepEqual(phaseAt(1020), { id: "gates", t: 0 });
  assert.deepEqual(phaseAt(ENDING_STEPS + 5), { id: "credits", t: 5 });
});

test("W3.2.1 — at dawn Elijah stands on the title's hill and the chariot sweeps down to settle beside him", () => {
  const { scene, input } = ending();
  run(scene, input, 60);
  const screen = recordingScreen();
  scene.draw(screen);
  const elijah = screen.sprites.find(([sheet]) => sheet === elijahSheet);
  assert.deepEqual([elijah[2], elijah[3]], [ELIJAH_ON_HILL.x, ELIJAH_ON_HILL.y]);
  assert.equal(chariotAtDawn(60), null, "not yet come");
  const path = [120, 160, 200, 240, 270].map(chariotAtDawn);
  path.slice(1).forEach((point, index) => assert.ok(point.x > path[index].x, "sweeping across"));
  assert.ok(path[0].y < path.at(-1).y, "and down");
  const settled = chariotAtDawn(299);
  assert.ok(settled.x > ELIJAH_ON_HILL.x + elijahSheet.frameWidth && settled.x < ELIJAH_ON_HILL.x + 40, "beside him");
  assert.ok(Math.abs(settled.y - ELIJAH_ON_HILL.y) <= 8);
});

test("W3.2.2 — rising through the clouds, Elijah passes each of the three angels, and each bows", () => {
  const { scene, input } = ending();
  run(scene, input, PHASES[0].steps);
  const seen = new Map();
  run(scene, input, PHASES[1].steps, (current) => {
    const screen = recordingScreen();
    current.draw(screen);
    for (const angel of ANGELS) {
      const frames = screen.sprites.filter(([sheet]) => sheet.name === `${angel.sheet.name}-bowing`).map(([, frame]) => frame);
      for (const frame of frames) seen.set(`${angel.id}:${frame}`, true);
    }
  });
  for (const angel of ANGELS) {
    assert.ok([...seen.keys()].some((key) => key.startsWith(`${angel.id}:`) && !key.endsWith(":bow")), `${angel.id} watches`);
    assert.ok(seen.has(`${angel.id}:bow`), `${angel.id} bows`);
  }
});

test("W3.2.3 — the Gates of Pearl open with `gate-open`, once", () => {
  const { scene, input, audio } = ending();
  run(scene, input, ENDING_STEPS + 10);
  assert.equal(audio.calls.filter(([kind, name]) => kind === "effect" && name === "gate-open").length, 1);
});

test("AC10.4 — the ending plays through the credits, and only then does Start return to the title", () => {
  const { scene, input, changes } = ending();
  press(scene, input, "Enter");
  run(scene, input, ENDING_STEPS);
  press(scene, input, "Enter");
  assert.deepEqual(changes, [], "Start does nothing while the credits roll");
  run(scene, input, 2000);
  assert.equal(scene.credits.finished, true);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.ok(screen.texts.includes("THE END"));
  press(scene, input, "Enter");
  assert.deepEqual(changes, ["title"]);
  press(scene, input, "Enter");
  assert.deepEqual(changes, ["title"], "once");
});

test("W3.2.4 — the credits name the game, the three angels with their titles, the music and Normandy, then THE END", () => {
  const texts = creditLines(ANGELS).map((line) => line.text).filter(Boolean);
  assert.deepEqual(texts, [
    "ELIJAH'S ASCENT",
    "KERUBIEL", "CHERUB OF THE GARDEN GATE",
    "SERAPHIEL", "SERAPH OF THE BURNING ALTAR",
    "GABRIEL", "ARCHANGEL, HERALD OF THE THRONE",
    "MUSIC: ORIGINAL CHIPTUNE", "BUILT WITH NORMANDY", "THE END",
  ]);
  for (const text of texts) assert.ok(text.length <= 32, `${text} fits the screen`);
});

test("W3.2.4 — the credits rise until THE END rests mid-screen, and stay there", () => {
  const credits = new Credits(ANGELS);
  const input = new Input();
  const tops = [];
  for (let step = 0; step < 1500; step += 1) {
    input.step();
    credits.update(input);
    tops.push(credits.top);
  }
  assert.ok(tops[0] > tops[400], "rising");
  assert.equal(tops.at(-1), tops.at(-2), "at rest");
  assert.equal(credits.finished, true);
  const screen = recordingScreen();
  credits.draw(screen);
  assert.ok(screen.texts.includes("THE END"));
  assert.equal(screen.texts.includes("ELIJAH'S ASCENT"), false, "the top has rolled away");
});

test("NFR1 — the chariot and its horses are valid sheets of fire within 15 colours", () => {
  for (const sheet of [chariotSheet, horseSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet));
    assert.ok(sheet.palette.length <= 16, sheet.name);
    for (const rows of Object.values(sheet.frames)) assert.ok(rows.some((row) => row.includes("1")), "outlined");
  }
});

test("W3.2.2 — a bow leans the body forward and lowers the head, from the waist up", () => {
  const rows = ["..11....", "..11....", "..11....", "..11....", "..11....", "..11...."];
  const bowed = bowedFrame(rows, 4, 2, 1);
  assert.equal(bowed.length, rows.length);
  assert.ok(bowed.every((row) => row.length === 8));
  assert.deepEqual(bowed.slice(4), rows.slice(4), "below the waist nothing moves");
  assert.equal(bowed[0], "........", "the head has sunk");
  assert.equal(bowed[1].indexOf("1"), 4, "and leans forward");
});
