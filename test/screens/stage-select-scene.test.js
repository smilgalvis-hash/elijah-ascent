import { test } from "node:test";
import assert from "node:assert/strict";
import {
  StageSelectScene, seedProgressFromQuery, labelLines, POWER_ICONS,
} from "../../src/screens/stage-select-scene.js";
import { GATES } from "../../src/screens/select-cursor.js";
import { PORTRAITS, PORTRAIT_SIZE, elijahPortraitSheet } from "../../src/screens/portraits.js";
import { TrialCard, CARD_STEPS, CARD_LOOKS } from "../../src/screens/trial-card.js";
import { iconSheet } from "../../src/combat/power-sprites.js";
import { createProgress } from "../../src/engine/progress.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Input } from "../../src/engine/input.js";
import { jingles } from "../../src/audio/songs/index.js";
import { threeTrials } from "../../src/audio/songs/three-trials.js";
import { stages } from "../../src/stages/index.js";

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

const selecting = (...cleared) => {
  const progress = createProgress(null);
  seedProgressFromQuery(cleared.length > 0 ? `?cleared=${cleared.join(",")}` : "", progress);
  const audio = recordingAudio();
  const changes = [];
  const scene = new StageSelectScene({ audio, progress, changeScene: (id, parameters) => changes.push([id, parameters]) });
  scene.enter({});
  return { scene, audio, changes, progress, input: new Input() };
};

/** Taps a key: down for one step, up for the next. */
const tap = (scene, input, key) => {
  input.keyDown(key);
  input.step();
  scene.update(input);
  input.keyUp(key);
  input.step();
  scene.update(input);
};

const run = (scene, input, count) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
};

const drawn = (scene) => {
  const screen = recordingScreen();
  scene.draw(screen);
  return screen;
};

test("W2.5 — the select plays `three-trials`, and the gates make no sound while shut", () => {
  const { audio } = selecting();
  assert.deepEqual(audio.calls, [["song", threeTrials]]);
});

test("AC10.2 — with no trial cleared, the cursor visits only the three angels, each move playing `select`", () => {
  const { scene, audio, input } = selecting();
  const visited = new Set([scene.cursor]);
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "ArrowDown"]) {
    tap(scene, input, key);
    visited.add(scene.cursor);
  }
  assert.deepEqual([...visited].sort(), ["gabriel", "kerubiel", "seraphiel"]);
  const moves = audio.calls.filter(([kind, name]) => kind === "effect" && name === "select").length;
  assert.equal(moves, 8, "every move that went somewhere");
  tap(scene, input, "ArrowRight");
  tap(scene, input, "ArrowRight");
  assert.equal(audio.calls.filter(([, name]) => name === "select").length, 9, "a push against the edge is silent");
});

test("AC10.2 — with no trial cleared the centre shows Elijah, and the gates stay shut", () => {
  const { scene } = selecting();
  const screen = drawn(scene);
  assert.ok(screen.sprites.some(([sheet]) => sheet === elijahPortraitSheet));
  assert.equal(scene.gatesOpen, false);
  assert.equal(screen.sprites.some(([sheet]) => sheet === iconSheet), false, "no powers yet");
});

test("W2.1 — each angel's frame shows its portrait, awake, and its trial name beneath", () => {
  const { scene } = selecting();
  const screen = drawn(scene);
  for (const id of ["kerubiel", "seraphiel", "gabriel"]) {
    assert.ok(screen.sprites.some(([sheet, frame]) => sheet === PORTRAITS[id].sheet && frame === "awake"), id);
  }
  for (const line of ["THE GARDEN", "GATE", "THE BURNING", "ALTAR", "THE HERALD'S", "TOWER"]) assert.ok(screen.texts.includes(line), line);
  assert.equal(screen.texts.includes("CLEARED"), false);
});

test("AC10.3 — with `?cleared=kerubiel,seraphiel`, those portraits show their seals and Elijah's shows two power icons", () => {
  const { scene } = selecting("kerubiel", "seraphiel");
  const screen = drawn(scene);
  const portrait = (id) => screen.sprites.find(([sheet]) => sheet === PORTRAITS[id].sheet)[1];
  assert.equal(portrait("kerubiel"), "peace");
  assert.equal(portrait("seraphiel"), "peace");
  assert.equal(portrait("gabriel"), "awake");
  assert.equal(screen.texts.filter((text) => text === "CLEARED").length, 2);
  const icons = screen.sprites.filter(([sheet]) => sheet === iconSheet).map(([, frame]) => frame);
  assert.deepEqual(icons, ["whirlwind", "living-coal"]);
});

test("BR10.6 — `?cleared=` clears the named trials and grants their powers, ignoring anything else", () => {
  const progress = createProgress(null);
  assert.deepEqual(seedProgressFromQuery("?scene=stage-select&cleared=gabriel,nobody,,kerubiel", progress), ["gabriel", "kerubiel"]);
  assert.equal(progress.isCleared("gabriel"), true);
  assert.equal(progress.isCleared("kerubiel"), true);
  assert.equal(progress.isCleared("seraphiel"), false);
  assert.deepEqual(POWER_ICONS.map((power) => progress.ownsPower(power)), [true, false, true]);
  assert.deepEqual(seedProgressFromQuery("?scene=title", progress), []);
});

test("W2.4 — a cleared trial can still be chosen and replayed", () => {
  const { scene, input, changes } = selecting("kerubiel");
  assert.equal(scene.cursor, "kerubiel");
  tap(scene, input, "Enter");
  run(scene, input, CARD_STEPS);
  assert.deepEqual(changes, [["stage", { stageId: "kerubiel" }]]);
});

test("W2.3 — choosing an angel shows its two-second trial card over `stage-start`, then starts its stage", () => {
  const { scene, input, audio, changes } = selecting();
  tap(scene, input, "ArrowDown");
  tap(scene, input, "KeyZ");
  assert.ok(scene.card instanceof TrialCard);
  assert.equal(scene.card.angel, stages.gabriel.angel);
  assert.deepEqual(audio.calls.at(-1), ["jingle", jingles["stage-start"]]);
  tap(scene, input, "ArrowLeft");
  assert.equal(scene.cursor, "gabriel", "the card takes no keys");
  run(scene, input, CARD_STEPS - 4);
  assert.deepEqual(changes, []);
  run(scene, input, 4);
  assert.deepEqual(changes, [["stage", { stageId: "gabriel" }]]);
  run(scene, input, 30);
  assert.equal(changes.length, 1, "once");
});

test("W2.3 — the card types the angel's name, then its title", () => {
  const card = new TrialCard({ angel: stages.seraphiel.angel, trialTitle: stages.seraphiel.title });
  assert.deepEqual(card.typedLines(), ["", ""]);
  for (let step = 0; step < 45; step += 1) card.update();
  assert.equal(card.typedLines()[0], "SERAPHIEL");
  for (let step = 0; step < CARD_STEPS - 45; step += 1) card.update();
  assert.deepEqual(card.typedLines(), ["SERAPHIEL", "SERAPH OF THE BURNING ALTAR"], "all typed within the two seconds");
  assert.equal(card.done, true);
  const screen = recordingScreen();
  card.draw(screen);
  assert.ok(screen.sprites.some(([sheet, frame]) => sheet === stages.seraphiel.angel.sheet && frame === CARD_LOOKS.seraphiel.frame));
  assert.ok(screen.texts.includes("THE BURNING ALTAR"));
});

test("BR10.5 — Escape goes back to the title", () => {
  const { scene, input, changes } = selecting();
  tap(scene, input, "Escape");
  assert.deepEqual(changes, [["title", undefined]]);
});

test("AC10.4 — with all three cleared, returning to the select plays `gate-open` and the centre becomes the gates", () => {
  const { scene, audio, input, changes } = selecting("kerubiel", "seraphiel", "gabriel");
  assert.deepEqual(audio.calls, [["song", threeTrials], ["effect", "gate-open"]]);
  assert.equal(scene.gatesOpen, true);
  assert.equal(scene.cursor, GATES);
  const screen = drawn(scene);
  assert.equal(screen.sprites.some(([sheet]) => sheet === elijahPortraitSheet), false, "the gates stand in Elijah's place");
  assert.equal(screen.texts.filter((text) => text === "CLEARED").length, 3);
  tap(scene, input, "ArrowLeft");
  assert.equal(scene.cursor, "kerubiel");
  tap(scene, input, "ArrowDown");
  assert.equal(scene.cursor, GATES, "the cursor moves onto the gates");
  tap(scene, input, "Enter");
  assert.deepEqual(changes, [["heaven", undefined]]);
  assert.equal(scene.card, null, "the gates have no trial card");
});

test("W2.1 — a trial's name breaks before its last word", () => {
  assert.deepEqual(labelLines("The Garden Gate"), ["THE GARDEN", "GATE"]);
  assert.deepEqual(labelLines("The Herald's Tower"), ["THE HERALD'S", "TOWER"]);
  assert.deepEqual(labelLines("Eden"), ["EDEN"]);
});

test("BR10.4, NFR1 — every portrait is a valid 48×48 sheet in its owner's palette of at most 15 colours", () => {
  const owners = { kerubiel: stages.kerubiel.angel.sheet, seraphiel: stages.seraphiel.angel.sheet, gabriel: stages.gabriel.angel.sheet };
  for (const [id, { sheet }] of Object.entries(PORTRAITS)) {
    assert.doesNotThrow(() => validateSheet(sheet), id);
    assert.equal(sheet.frameWidth, PORTRAIT_SIZE);
    assert.equal(sheet.frameHeight, PORTRAIT_SIZE);
    assert.equal(sheet.palette, owners[id].palette, `${id} keeps its own palette`);
    assert.notDeepEqual(sheet.frames.peace, sheet.frames.awake, `${id} closes its eyes`);
    const changedRows = sheet.frames.awake.filter((row, index) => row !== sheet.frames.peace[index]).length;
    assert.ok(changedRows <= 4, `${id}: only the eyes change`);
  }
  assert.doesNotThrow(() => validateSheet(elijahPortraitSheet));
  assert.ok(elijahPortraitSheet.palette.length <= 16);
});
