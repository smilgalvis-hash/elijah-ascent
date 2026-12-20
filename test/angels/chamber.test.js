import { test } from "node:test";
import assert from "node:assert/strict";
import { StageScene, DEATH_STEPS } from "../../src/world/stage-scene.js";
import {
  BANNER_FROM, GATHER_STEPS, FILL_FROM, INTRO_STEPS, DEFEAT_FLASH_STEPS, VANISH_FROM, DEFEAT_STEPS, bannerLines, floorBelow,
} from "../../src/angels/chamber.js";
import { ANGEL_BAR } from "../../src/angels/angel-health-bar.js";
import { CHOOSE } from "../../src/angels/angel.js";
import { strike } from "../../src/combat/weapons.js";
import { createProgress } from "../../src/engine/progress.js";
import { Input } from "../../src/engine/input.js";
import { createRooms } from "../../src/world/rooms.js";
import { songs, jingles } from "../../src/audio/songs/index.js";
import { testSong } from "../../src/audio/songs/test-song.js";
import { testStage } from "../../src/stages/test/test-stage.js";
import { testielSheet } from "../../src/stages/test/testiel.js";
import { LightBolt } from "../../src/player/light-bolt.js";
import { MEDIUM_CHARGE_STEPS } from "../../src/player/constants.js";

const battleSong = songs["before-the-throne"];

const recordingAudio = () => {
  const calls = [];
  return {
    calls,
    music: () => calls.filter(([kind]) => kind !== "effect"),
    playSong: (song) => calls.push(["song", song]),
    playJingle: (song) => calls.push(["jingle", song]),
    playEffect: (name) => calls.push(["effect", name]),
    stopSong: () => calls.push(["stop"]),
  };
};

const recordingScreen = () => {
  const screen = { fills: [], sprites: [], texts: [] };
  screen.fillRectangle = (...call) => screen.fills.push(call);
  screen.drawTile = () => {};
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (...call) => screen.texts.push(call);
  return screen;
};

/** A Kerubiel stand-in that only idles: the real id and power, so progress records the real trial. */
const kerubielLike = {
  id: "kerubiel",
  name: "Kerubiel",
  title: "Cherub of the Garden Gate",
  sheet: testielSheet,
  power: "whirlwind",
  weakness: "trumpet-call",
  maximumHealth: 28,
  patterns: { idle: { update: (angel) => (angel.patternSteps >= 30 ? CHOOSE : null) } },
  choosePattern: () => "idle",
  weaknessReaction: { pattern: "idle", durationTicks: 120 },
};

const run = (scene, input, count, keys = []) => {
  for (const key of keys) input.keyDown(key);
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
  for (const key of keys) input.keyUp(key);
  input.step();
};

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

/** The test stage with Elijah walked through its chamber gate, holding a charge if `charging`: the angel's introduction has just begun. */
const throughTheGate = ({ angel = testStage.angel, progress = createProgress(null), charging = false } = {}) => {
  const audio = recordingAudio();
  const changes = [];
  const scene = new StageScene({
    audio, progress, random: () => 0.5, stages: { test: { ...testStage, angel } },
    changeScene: (id, parameters) => changes.push([id, parameters]),
  });
  scene.enter({ stageId: "test" });
  const input = new Input();
  scene.enterRoom(scene.rooms[3]);
  scene.player.reset(200, 144);
  if (charging) {
    runUntil(scene, input, () => !scene.player.appearing);
    input.keyDown("KeyX");
    run(scene, input, MEDIUM_CHARGE_STEPS - 1);
  }
  runUntil(scene, input, () => scene.inChamber && scene.state === "playing", ["ArrowRight"]);
  if (charging) input.keyUp("KeyX");
  return { scene, audio, input, changes, progress };
};

const toBattle = (setup) => {
  runUntil(setup.scene, setup.input, () => setup.scene.chamber.fighting);
  return setup;
};

/** Takes the angel's last segment and lets the stage see it fall. */
const defeat = ({ scene, input }) => {
  const { angel } = scene.chamber;
  Object.assign(angel, { health: 1, invulnerableSteps: 0 });
  strike(angel, "light-bolt");
  run(scene, input, 1);
};

const barSegments = (screen, x) => screen.fills.filter(([left, , width, height]) => left === x + 1 && width === 6 && height === 1).length;

test("W1.1 — passing the chamber gate stops the stage song", () => {
  const { audio } = throughTheGate();
  assert.deepEqual(audio.music(), [["song", testSong], ["stop"]]);
});

test("W1.2 — the introduction holds Elijah still for 3 s while the angel descends, then the battle begins", () => {
  const { scene, input } = throughTheGate();
  const { chamber, player } = scene;
  assert.equal(chamber.angel.visible, false, "first only light gathers");
  run(scene, input, GATHER_STEPS + 1);
  assert.equal(chamber.angel.visible, true, "then the angel descends into it");
  assert.ok(chamber.angel.y < 0);
  const standing = player.x;
  run(scene, input, INTRO_STEPS - GATHER_STEPS - 2, ["ArrowLeft", "KeyX"]);
  assert.equal(chamber.fighting, false);
  assert.equal(player.x, standing, "Elijah cannot move during the introduction");
  assert.equal(scene.world.entities.length, 1, "nor fire");
  assert.equal(chamber.angel.patternId, null, "the angel waits too");
  run(scene, input, 1);
  assert.equal(chamber.fighting, true);
  run(scene, input, 30, ["ArrowLeft"]);
  assert.ok(player.x < standing, "once it is over he moves");
});

const bolts = (scene) => scene.world.entities.filter((entity) => entity instanceof LightBolt);

test("W1.2 — a charge carried through the chamber gate is let go unfired, and the angel starts whole", () => {
  const setup = throughTheGate({ charging: true });
  const { scene, input } = setup;
  assert.ok(scene.player.chargeSteps >= MEDIUM_CHARGE_STEPS, "he reaches the gate charging");
  run(scene, input, 1);
  assert.deepEqual(bolts(scene), [], "no bolt during the introduction");
  toBattle(setup);
  assert.deepEqual(bolts(scene), [], "none waiting when the battle begins");
  assert.equal(scene.chamber.angel.health, 28);
  run(scene, input, 60);
  assert.equal(scene.chamber.angel.health, 28, "nothing strikes the angel without a shot");
});

test("W1.5 — a charge held as the angel falls is let go unfired through the defeat", () => {
  const setup = toBattle(throughTheGate());
  const { scene, input } = setup;
  input.keyDown("KeyX");
  for (let step = 0; step < MEDIUM_CHARGE_STEPS; step += 1) {
    input.step();
    scene.update(input);
  }
  assert.ok(scene.player.chargeSteps >= MEDIUM_CHARGE_STEPS, "charging as the angel falls");
  const { angel } = scene.chamber;
  Object.assign(angel, { health: 1, invulnerableSteps: 0 });
  strike(angel, "light-bolt");
  input.step();
  scene.update(input);
  assert.equal(scene.chamber.phase, "defeat");
  input.keyUp("KeyX");
  for (let step = 0; step < DEFEAT_STEPS - 1; step += 1) {
    input.step();
    scene.update(input);
    assert.deepEqual(scene.world.entities, [angel], `only the angel, step ${step}`);
  }
});

test("W1.2 — the angel lands at the chamber's centre and poses as its banner types out", () => {
  const { scene, input } = throughTheGate();
  const { chamber } = scene;
  run(scene, input, BANNER_FROM);
  const floor = floorBelow(createRooms(testStage)[4], 8);
  assert.equal(floor, 160);
  assert.deepEqual([chamber.angel.x, chamber.angel.y, chamber.angel.frame], [112, 128, "charge"]);
  run(scene, input, 40);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.deepEqual(screen.texts.map(([text]) => text), ["TESTIEL", "PLACEHOLDER A"], "twenty letters typed in forty steps");
});

test("the banner types the name, then the title, in capitals", () => {
  assert.deepEqual(bannerLines(kerubielLike, 3), ["KER", ""]);
  assert.deepEqual(bannerLines(kerubielLike, 8), ["KERUBIEL", ""]);
  assert.deepEqual(bannerLines(kerubielLike, 15), ["KERUBIEL", "CHERUB "]);
  assert.deepEqual(bannerLines(kerubielLike, 99), ["KERUBIEL", "CHERUB OF THE GARDEN GATE"]);
});

test("W1.2 — the angel's bar fills segment by segment and the battle song starts", () => {
  const { scene, input, audio } = throughTheGate();
  const { chamber } = scene;
  run(scene, input, FILL_FROM - 1);
  assert.equal(chamber.barValue, 0);
  assert.equal(audio.music().length, 2, "silence until the bar fills");
  run(scene, input, 1);
  assert.deepEqual(audio.music().at(-1), ["song", battleSong]);
  const filling = [];
  for (let step = 0; step < 60; step += 2) {
    filling.push(chamber.barValue);
    run(scene, input, 2);
  }
  assert.deepEqual(filling.slice(0, 5), [0, 1, 2, 3, 4]);
  assert.equal(chamber.barValue, 28);
});

test("W1.3 — a mid-battle frame shows the angel's 28-segment bar beside Elijah's", () => {
  const setup = toBattle(throughTheGate());
  run(setup.scene, setup.input, 20);
  const screen = recordingScreen();
  setup.scene.draw(screen);
  assert.equal(barSegments(screen, 16), 28, "Elijah's");
  assert.equal(barSegments(screen, ANGEL_BAR.x), 28, "the angel's");
  strike(setup.scene.chamber.angel, "light-bolt", "great");
  const struck = recordingScreen();
  setup.scene.draw(struck);
  assert.equal(barSegments(struck, ANGEL_BAR.x), 25);
});

test("W1.5 — at 0 health the angel freezes and flashes, its light bursts, and Elijah vanishes into the power-received scene", () => {
  const setup = toBattle(throughTheGate());
  const { scene, input, audio, changes } = setup;
  defeat(setup);
  const { chamber } = scene;
  assert.equal(chamber.phase, "defeat");
  assert.deepEqual(audio.music().slice(-2), [["stop"], ["jingle", jingles["angel-defeated"]]]);
  assert.deepEqual(scene.world.entities, [chamber.angel], "only the angel is left");
  const { x, y } = chamber.angel;
  run(scene, input, DEFEAT_FLASH_STEPS - 1, ["ArrowRight"]);
  assert.deepEqual([chamber.angel.x, chamber.angel.y], [x, y], "frozen");
  assert.equal(chamber.angel.visible, true);
  run(scene, input, 1);
  assert.equal(chamber.angel.visible, false, "burst into light");
  const screen = recordingScreen();
  scene.draw(screen);
  assert.ok(screen.fills.filter(([, , width]) => width === 3).length >= 16, "a ring of light");
  run(scene, input, VANISH_FROM - DEFEAT_FLASH_STEPS);
  assert.ok(scene.player.vanishSteps > 0, "Elijah vanishes in light");
  assert.deepEqual(changes, []);
  run(scene, input, DEFEAT_STEPS - VANISH_FROM);
  assert.equal(scene.player.vanished, true);
  assert.deepEqual(changes, [["power-received", { angelId: "testiel", power: null }]]);
});

test("AC6.3 — defeating an angel records its trial and its power in progress", () => {
  const progress = createProgress(null);
  const setup = toBattle(throughTheGate({ angel: kerubielLike, progress }));
  assert.equal(progress.isCleared("kerubiel"), false);
  assert.equal(progress.ownsPower("whirlwind"), false);
  defeat(setup);
  assert.equal(progress.isCleared("kerubiel"), true);
  assert.equal(progress.ownsPower("whirlwind"), true);
  run(setup.scene, setup.input, DEFEAT_STEPS);
  assert.deepEqual(setup.changes, [["power-received", { angelId: "kerubiel", power: "whirlwind" }]]);
});

test("BR6.5 — clearing a trial already cleared grants nothing new and shows the same power screen", () => {
  const storage = new Map();
  const progress = createProgress({ getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) });
  progress.clearTrial("kerubiel");
  progress.grantPower("whirlwind");
  const before = storage.get("elijah-ascent.progress");
  const setup = toBattle(throughTheGate({ angel: kerubielLike, progress }));
  defeat(setup);
  run(setup.scene, setup.input, DEFEAT_STEPS);
  assert.equal(storage.get("elijah-ascent.progress"), before);
  assert.deepEqual(setup.changes, [["power-received", { angelId: "kerubiel", power: "whirlwind" }]]);
});

test("W2 — Testiel grants nothing and clears no trial", () => {
  const progress = createProgress(null);
  const setup = toBattle(throughTheGate({ progress }));
  defeat(setup);
  for (const id of ["testiel", "kerubiel", "seraphiel", "gabriel"]) assert.equal(progress.isCleared(id), false, id);
  for (const id of ["whirlwind", "living-coal", "trumpet-call"]) assert.equal(progress.ownsPower(id), false, id);
});

test("W1.7 — dying in the chamber restarts at its gate with the angel whole, and the introduction replays", () => {
  const setup = toBattle(throughTheGate());
  const { scene, input, audio } = setup;
  strike(scene.chamber.angel, "light-bolt", "great");
  const firstChamber = scene.chamber;
  scene.player.health = 0;
  run(scene, input, 1);
  assert.equal(scene.state, "dying");
  assert.deepEqual(audio.music().at(-1), ["jingle", jingles.death]);
  run(scene, input, DEATH_STEPS);
  assert.equal(scene.room.index, 4);
  assert.deepEqual([scene.player.x, scene.player.health], [33, 28], "at the gate, at full health");
  assert.notEqual(scene.chamber, firstChamber);
  assert.equal(scene.chamber.phase, "intro");
  assert.equal(scene.chamber.angel.health, 28);
  assert.deepEqual(audio.music().at(-1), ["stop"], "the song stops; the stage song does not return");
  run(scene, input, FILL_FROM);
  assert.deepEqual(audio.music().at(-1), ["song", battleSong]);
  run(scene, input, INTRO_STEPS - FILL_FROM);
  assert.equal(scene.chamber.fighting, true);
});

test("a stage whose chamber has no angel stays an empty room", () => {
  const { scene, input } = throughTheGate({ angel: null });
  assert.equal(scene.chamber, null);
  run(scene, input, 30, ["ArrowLeft"]);
  assert.ok(scene.player.x < 32);
});
