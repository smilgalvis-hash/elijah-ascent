import { test } from "node:test";
import assert from "node:assert/strict";
import { stages } from "../../src/stages/index.js";
import { burningAltar } from "../../src/stages/seraphiel/burning-altar.js";
import { altarTileset } from "../../src/stages/seraphiel/altar-tileset.js";
import { FireJet, jetPhase, BEAT_STEPS, CYCLE_STEPS, FLICKER_STEPS, BURST_STEPS, JET_DAMAGE } from "../../src/stages/seraphiel/fire-jet.js";
import { CoalPlatform, SINK_SPEED } from "../../src/stages/seraphiel/coal-platform.js";
import { CenserSwing, censerSheet } from "../../src/stages/seraphiel/censer-swing.js";
import { EmberWisp, emberWispSheet } from "../../src/stages/seraphiel/ember-wisp.js";
import { CenserKeeper, FallingSpark, censerKeeperSheet, THROW_STEPS } from "../../src/stages/seraphiel/censer-keeper.js";
import { CoalHopper, BurningSpot, coalHopperSheet, BURN_STEPS } from "../../src/stages/seraphiel/coal-hopper.js";
import {
  seraphielDefinition, ARENA, FallingCoal, WingFlame, FireRing, RAIN_COALS, RAIN_SLOT_WIDTH, RAIN_REACH, RAIN_TELL_STEPS,
  SWEEP_BANDS, SWEEP_Y, RING_GAP_SPOTS, FOLDED_STEPS, ringGapWalkable,
} from "../../src/stages/seraphiel/seraphiel.js";
import { seraphielSheet } from "../../src/stages/seraphiel/seraphiel-sheet.js";
import { theBurningAltar } from "../../src/audio/songs/the-burning-altar.js";
import { songs } from "../../src/audio/songs/index.js";
import { parseNotes, TICKS_PER_BEAT } from "../../src/audio/note-parser.js";
import { compileSong, BEATS_PER_BAR } from "../../src/audio/schedule.js";
import { validateStage, createRooms } from "../../src/world/rooms.js";
import { ROOM_ROWS, SCREEN_COLUMNS, TILE_SIZE } from "../../src/world/tile-map.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Input } from "../../src/engine/input.js";
import { createProgress } from "../../src/engine/progress.js";
import { StageScene } from "../../src/world/stage-scene.js";
import { World } from "../../src/world/world.js";
import { Elijah } from "../../src/player/elijah.js";
import { Angel, Ping } from "../../src/angels/angel.js";
import { floorBelow } from "../../src/angels/chamber.js";
import { createSeededRandom } from "../../src/angels/seeded-random.js";
import { strike } from "../../src/combat/weapons.js";
import { Whirlwind } from "../../src/combat/whirlwind.js";

const ROOMS = createRooms(burningAltar);
const CHAMBER = ROOMS[12];

const silentAudio = () => {
  const songsPlayed = [];
  return { songsPlayed, playSong: (song) => songsPlayed.push(song), playJingle() {}, playEffect() {}, stopSong() {} };
};

const stageScene = ({ progress = createProgress(null), audio = silentAudio(), changes = [] } = {}) => {
  const scene = new StageScene({
    audio, progress, random: () => 0.5, stages: { seraphiel: burningAltar },
    changeScene: (id, parameters) => changes.push([id, parameters]),
  });
  scene.enter({ stageId: "seraphiel" });
  return scene;
};

// ---------------------------------------------------------------------------------------------
// The written room-by-room route (AC8.1): each step names keys held and when it ends.

const R = ["ArrowRight"];
const L = ["ArrowLeft"];
const RZ = ["ArrowRight", "KeyZ"];
const of = (scene, Type) => scene.world.entities.filter((entity) => entity instanceof Type);
const jet = (scene, index) => of(scene, FireJet)[index];
const coal = (scene, index) => of(scene, CoalPlatform)[index];
const censer = (scene, index) => of(scene, CenserSwing)[index];
const foes = (scene) => scene.world.entities.filter((entity) => entity.takeHit && entity.isAlive && entity.health > 0);
const inRoom = (number) => (scene) => scene.state === "playing" && scene.room.index === number - 1;
const toward = (from, to) => (to > from + 3 ? R : to < from - 3 ? L : []);

/** Wait for the jet ahead to burst and die down, then run through. */
const passJet = (index) => [
  { keys: R, until: (scene) => scene.player.x >= jet(scene, index).x - 24 },
  { until: (scene) => jet(scene, index).phase === "burst" || scene.player.x > jet(scene, index).x + 16 },
  { until: (scene) => jet(scene, index).phase !== "burst" },
  { keys: R, until: (scene) => scene.player.x > jet(scene, index).x + 18 },
];
/** Jump right and steer to land on a platform that may be moving. */
const jumpOnto = (platform) => [
  { keys: RZ, until: (scene) => scene.player.centreX >= platform(scene).centreX - 2 },
  { keys: ["KeyZ"], steer: (scene) => toward(scene.player.centreX, platform(scene).centreX), until: (scene) => scene.player.standingOn === platform(scene) },
];
/** Face the nearest foe and shoot: back off one upon him, jump at one above his head. */
const fight = (scene) => {
  const { player } = scene;
  const [foe] = foes(scene).sort((a, b) => Math.abs(a.centreX - player.centreX) - Math.abs(b.centreX - player.centreX));
  if (!foe) return [];
  const side = foe.centreX < player.centreX ? -1 : 1;
  const keys = [];
  if (Math.abs(foe.centreX - player.centreX) < 40) keys.push(side < 0 ? "ArrowRight" : "ArrowLeft");
  else if (player.facing !== side) keys.push(side < 0 ? "ArrowLeft" : "ArrowRight");
  if (foe.y + foe.height < player.y + 4 && player.onGround) keys.push("KeyZ");
  return keys;
};

export const ROUTE = {
  1: [{ until: (scene) => !scene.player.appearing }, ...passJet(0), ...passJet(1), { keys: R, until: inRoom(2) }],
  2: [...passJet(0), ...passJet(1), ...passJet(2), { keys: R, until: inRoom(3) }],
  3: [...passJet(0), { keys: R, until: (scene) => scene.player.x >= 116 }, { until: inRoom(4) }],
  4: [
    { until: (scene) => scene.player.onGround },
    { keys: R, until: (scene) => scene.player.x >= 150 },
    { keys: RZ, until: (scene) => scene.player.standingOn === coal(scene, 0) },
    { keys: RZ, until: (scene) => scene.player.onGround && scene.player.x >= 224 },
    ...jumpOnto((scene) => coal(scene, 1)),
    ...jumpOnto((scene) => coal(scene, 2)),
    ...jumpOnto((scene) => coal(scene, 3)),
    { keys: RZ, until: (scene) => scene.player.onGround && scene.player.x >= 448 },
    { keys: R, until: inRoom(5) },
  ],
  5: [{ keys: R, until: inRoom(6) }],
  6: [
    { keys: R, until: (scene) => scene.player.x >= 44 },
    { until: (scene) => censer(scene, 0).x <= 58 },
    ...jumpOnto((scene) => censer(scene, 0)),
    { until: (scene) => censer(scene, 0).x >= 150 },
    { keys: RZ, until: (scene) => scene.player.onGround && scene.player.x >= 196 },
    { keys: R, until: inRoom(7) },
  ],
  7: [
    { keys: R, until: (scene) => scene.player.x >= 16 },
    { until: (scene) => censer(scene, 0).x <= 44 },
    ...jumpOnto((scene) => censer(scene, 0)),
    { until: (scene) => censer(scene, 0).x >= 100 },
    ...jumpOnto((scene) => censer(scene, 1)),
    { until: (scene) => censer(scene, 1).x >= 196 },
    { keys: RZ, until: inRoom(8) },
  ],
  8: [...[0, 1, 2, 3, 4, 5, 6].flatMap(passJet), { keys: R, until: inRoom(9) }],
  9: [
    { keys: R, until: (scene) => scene.player.x >= 32 },
    ...jumpOnto((scene) => coal(scene, 0)),
    ...jumpOnto((scene) => coal(scene, 1)),
    ...jumpOnto((scene) => coal(scene, 2)),
    { keys: RZ, until: inRoom(10) },
  ],
  10: [
    { keys: R, until: (scene) => scene.player.x >= 66 },
    { until: (scene) => scene.player.onGround },
    { fireEvery: 12, steer: fight, until: (scene) => foes(scene).length === 0 },
    ...passJet(0), ...passJet(1),
    { keys: R, until: inRoom(11) },
  ],
  11: [
    { fireEvery: 12, steer: fight, until: (scene) => foes(scene).length === 0 },
    { keys: L, until: (scene) => scene.player.x <= 40 },
    ...passJet(0), ...passJet(1),
    { keys: R, until: inRoom(12) },
  ],
  12: [{ keys: R, until: (scene) => scene.state === "opening" }, { until: (scene) => scene.inChamber && scene.state === "playing" }],
};

const STEERED = ["ArrowLeft", "ArrowRight", "KeyZ"];

/** Plays route steps on a stage scene; answers the steps taken, failing on a death or a stuck step. */
function play(scene, steps, { input = new Input(), limit = 900 } = {}) {
  let total = 0;
  steps.forEach((step, index) => {
    for (const key of step.keys ?? []) input.keyDown(key);
    let taken = 0;
    while (!step.until(scene)) {
      assert.ok(taken < limit, `route step ${index} never ended (room ${scene.room.index + 1})`);
      if (step.steer) {
        const wanted = new Set([...(step.keys ?? []), ...step.steer(scene)]);
        for (const key of STEERED) (wanted.has(key) ? input.keyDown(key) : input.keyUp(key));
      }
      if (step.fireEvery) (taken % step.fireEvery === 0 ? input.keyDown("KeyX") : input.keyUp("KeyX"));
      input.step();
      scene.update(input);
      taken += 1;
      assert.notEqual(scene.state, "dying", `Elijah died on route step ${index} in room ${scene.room.index + 1}`);
    }
    for (const key of [...(step.keys ?? []), ...STEERED, "KeyX"]) input.keyUp(key);
    total += taken;
  });
  return total;
}

// ---------------------------------------------------------------------------------------------

test("AC8.6, BR8.1 — the stage is a valid C5 definition registered as `seraphiel`", () => {
  assert.equal(stages.seraphiel, burningAltar);
  assert.deepEqual([burningAltar.id, burningAltar.title, burningAltar.angelId], ["seraphiel", "The Burning Altar", "seraphiel"]);
  const rooms = validateStage(burningAltar);
  assert.equal(rooms.length, 13, "twelve rooms and the chamber");
  burningAltar.rooms.forEach((room, index) => {
    assert.equal(room.tiles.length, ROOM_ROWS, `room ${index + 1} rows`);
    for (const row of room.tiles) assert.equal(row.length, SCREEN_COLUMNS * (room.widthInScreens ?? 1), `room ${index + 1} width`);
    for (const target of Object.values(room.exits)) assert.ok(burningAltar.rooms[target], `room ${index + 1} exit`);
  });
  for (const spawn of burningAltar.spawns) assert.equal(typeof burningAltar.enemyTypes[spawn.type], "function", spawn.type);
});

test("W1 — it starts in room 1, its checkpoint is room 5 and the chamber gate stands in room 12", () => {
  assert.equal(burningAltar.start.room, 0);
  assert.equal(burningAltar.checkpoint.room, 4);
  const gates = ROOMS.flatMap((room) => (room.rows.some((row) => row.includes("G")) ? [room.index + 1] : []));
  assert.deepEqual(gates, [12, 13], "the gate in room 12, shut behind Elijah in the chamber");
  assert.equal(burningAltar.angel, seraphielDefinition);
});

test("BR8.4 — every sheet is valid and keeps to 15 colours plus transparency", () => {
  for (const sheet of [altarTileset, censerSheet, emberWispSheet, censerKeeperSheet, coalHopperSheet, seraphielSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet), sheet.name);
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
  assert.deepEqual([seraphielSheet.frameWidth, seraphielSheet.frameHeight], [40, 48]);
});

test("BR8.2 — a jet is idle on entry, and every burst follows exactly 30 steps of flicker", () => {
  for (const beat of [0, 1, 2]) {
    assert.equal(jetPhase(0, beat), "idle");
    let flicker = 0;
    let bursts = 0;
    for (let steps = 1; steps <= 4 * CYCLE_STEPS; steps += 1) {
      const phase = jetPhase(steps, beat);
      const before = jetPhase(steps - 1, beat);
      if (phase === "burst" && before !== "burst") {
        assert.equal(flicker, FLICKER_STEPS, `beat ${beat}, step ${steps}`);
        bursts += 1;
      }
      flicker = phase === "flicker" ? flicker + 1 : 0;
    }
    assert.ok(bursts >= 3);
  }
});

test("BR8.2 — jets on beats 0, 1 and 2 burst one after another, a beat apart, one beat each", () => {
  const firstBurst = (beat) => {
    let steps = 0;
    while (jetPhase(steps, beat) !== "burst") steps += 1;
    return steps;
  };
  assert.deepEqual([0, 1, 2].map(firstBurst), [80, 120, 160]);
  assert.equal(BURST_STEPS, BEAT_STEPS);
  let length = 0;
  for (let steps = 80; jetPhase(steps, 0) === "burst"; steps += 1) length += 1;
  assert.equal(length, BURST_STEPS);
});

test("a jet's burst hurts Elijah in its column; its idle and flicker never do", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(ROOMS[0]);
  player.reset(7 * TILE_SIZE, 11 * TILE_SIZE);
  const fire = world.spawn(new FireJet({ x: 7 * TILE_SIZE, y: 12 * TILE_SIZE }));
  const health = player.health;
  const input = new Input();
  for (world.step(input); fire.phase !== "burst"; world.step(input)) {
    assert.equal(player.health, health, `no harm while ${fire.phase}`);
  }
  assert.equal(player.health, health - JET_DAMAGE);
});

test("every jet stands on a nozzle facing its way", () => {
  for (const spawn of burningAltar.spawns.filter((s) => s.type === "fire-jet")) {
    const nozzle = ROOMS[spawn.room].rows[spawn.y][spawn.x];
    assert.equal(nozzle, spawn.direction === "down" ? "n" : "u", `room ${spawn.room + 1}, column ${spawn.x}`);
  }
});

test("AC8.1 — each hazard is first met over safe ground", () => {
  const first = (type) => burningAltar.spawns.find((spawn) => spawn.type === type);
  const floorUnder = (room, column, fromRow) => {
    for (let row = fromRow; row < ROOM_ROWS; row += 1) {
      const behaviour = ROOMS[room].behaviourAt(column, row);
      if (behaviour !== "empty") return behaviour;
    }
    return "none";
  };
  const firstJet = first("fire-jet");
  for (const column of [firstJet.x - 1, firstJet.x + 1]) assert.equal(floorUnder(firstJet.room, column, firstJet.y), "solid");
  const firstCoal = first("coal-platform");
  for (const column of [firstCoal.x, firstCoal.x + 1]) assert.equal(floorUnder(firstCoal.room, column, firstCoal.y + 1), "solid");
  const firstCenser = first("censer");
  const swing = new CenserSwing({ x: firstCenser.x * TILE_SIZE, y: firstCenser.y * TILE_SIZE, chain: firstCenser.chain, amplitude: firstCenser.amplitude });
  for (let step = 0; step < swing.period; step += 1) {
    swing.update();
    for (const x of [swing.x + 1, swing.x + swing.width - 1]) {
      assert.equal(floorUnder(firstCenser.room, Math.floor(x / TILE_SIZE), 0), "solid", `censer over stone at step ${step}`);
    }
  }
});

test("AC8.1 — Elijah plays from room 1 to Seraphiel by the written route, every room passed alive", () => {
  const scene = stageScene();
  const visited = [];
  for (let room = 1; room <= 12; room += 1) {
    assert.equal(scene.room.index, room - 1, `the route reaches room ${room}`);
    visited.push(room);
    play(scene, ROUTE[room]);
  }
  assert.deepEqual(visited, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.equal(scene.inChamber, true);
  assert.equal(scene.chamber.definition, seraphielDefinition, "Seraphiel descends");
  assert.equal(scene.checkpointPassed, true, "room 5's checkpoint was passed on the way");
});

test("W1.4 — a death past room 5 restarts at its checkpoint", () => {
  const scene = stageScene();
  scene.enterRoom(scene.rooms[4]);
  scene.enterRoom(scene.rooms[6]);
  scene.player.reset(4 * TILE_SIZE, 10 * TILE_SIZE);
  const input = new Input();
  for (let step = 0; step < 200 && scene.state !== "dying"; step += 1) {
    input.step();
    scene.update(input);
  }
  assert.equal(scene.state, "dying", "the molten light kills");
  while (scene.state === "dying") scene.update(input);
  assert.equal(scene.room.index, 4);
});

test("a coal platform sinks while stood on, stops on stone, and rises back once left", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(ROOMS[3]);
  const slab = world.spawn(new CoalPlatform({ x: 11 * TILE_SIZE, y: 10 * TILE_SIZE }));
  player.reset(11 * TILE_SIZE + 8, 9 * TILE_SIZE);
  player.appearSteps = 0;
  const input = new Input();
  for (let step = 0; step < 10; step += 1) world.step(input);
  assert.equal(player.standingOn, slab);
  const sunk = slab.y - 10 * TILE_SIZE;
  assert.ok(sunk > 0 && sunk <= 10 * SINK_SPEED, "it sinks slowly");
  for (let step = 0; step < 200; step += 1) world.step(input);
  assert.equal(slab.y + slab.height, 12 * TILE_SIZE, "stone stops it");
  player.x -= 3 * TILE_SIZE;
  player.standingOn = null;
  for (let step = 0; step < 200; step += 1) world.step(input);
  assert.equal(slab.y, 10 * TILE_SIZE, "it rises back");
});

test("a coal over the molten light sinks Elijah into it", () => {
  const scene = stageScene();
  scene.enterRoom(ROOMS[3]);
  const slab = coal(scene, 1);
  scene.player.reset(slab.x + 8, slab.y - TILE_SIZE);
  const input = new Input();
  let steps = 0;
  while (scene.state !== "dying") {
    assert.ok(steps < 600);
    input.step();
    scene.update(input);
    steps += 1;
  }
  assert.ok(steps > 60, `${steps} steps of nerve before the molten light`);
});

test("a censer carries its rider through its swing", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(ROOMS[5]);
  const swing = world.spawn(new CenserSwing({ x: 7 * TILE_SIZE, y: TILE_SIZE, chain: 8, amplitude: 0.384 }));
  world.step(new Input());
  player.reset(0, 0);
  Object.assign(player, { x: swing.centreX - 7, y: swing.y - player.height - 8, appearSteps: 0 });
  const input = new Input();
  while (player.standingOn !== swing) world.step(input);
  const offset = player.x - swing.x;
  for (let step = 0; step < 60; step += 1) world.step(input);
  assert.equal(player.standingOn, swing);
  assert.ok(Math.abs(player.x - swing.x - offset) < 1, "he rides along");
});

test("the enemies: an ember wisp of 1, a censer keeper of 3, a coal hopper of 2", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, random: () => 0.99 });
  world.enterRoom(ROOMS[10]);
  player.reset(2 * TILE_SIZE, 11 * TILE_SIZE);
  const wisp = world.spawn(new EmberWisp({ x: 200, y: 60 }));
  const keeper = world.spawn(new CenserKeeper({ x: 200, y: 11 * TILE_SIZE }));
  const hopper = world.spawn(new CoalHopper({ x: 150, y: 11 * TILE_SIZE }));
  assert.deepEqual([wisp.health, keeper.health, hopper.health], [1, 3, 2]);
  const input = new Input();
  const wispFrom = { x: wisp.x, y: wisp.y };
  let sparks = 0;
  let spots = 0;
  for (let step = 1; step <= THROW_STEPS; step += 1) {
    world.step(input);
    sparks += of({ world }, FallingSpark).filter((spark) => spark.steps === 0).length;
    spots = Math.max(spots, of({ world }, BurningSpot).length);
  }
  assert.ok(wisp.x < wispFrom.x && wisp.y > wispFrom.y, "the wisp drifts toward Elijah");
  assert.equal(sparks, 1, "one spark in its first two seconds");
  assert.ok(spots >= 1, "the hopper scorched where it landed");
  const spot = new BurningSpot({ x: 0, bottom: 0 });
  assert.equal(spot.stepsLeft, BURN_STEPS);
});

// ---------------------------------------------------------------------------------------------
// Seraphiel

/** Elijah just inside Seraphiel's chamber, and the angel, after the introduction. */
const arena = ({ seed = 1, playerX = 32, ownsPower = () => false } = {}) => {
  const player = new Elijah({ ownsPower });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(CHAMBER);
  player.reset(playerX, 11 * TILE_SIZE);
  player.appearSteps = 0;
  const angel = world.spawn(new Angel({ definition: seraphielDefinition, x: 108, y: 96, random: createSeededRandom(seed) }));
  const input = new Input();
  const step = (count = 1) => {
    for (let index = 0; index < count; index += 1) {
      input.step();
      world.step(input);
    }
  };
  return { world, player, angel, input, step };
};

/** Keeps Elijah whole, so a test can watch a pattern run without his death in the way. */
const untouchable = (player) => {
  player.hurts = 0;
  player.takeDamage = () => {
    player.hurts += 1;
  };
};

test("FR7 — Seraphiel is a 40×48 flying seraph of 28 that grants Living Coal and fears the Whirlwind", () => {
  const { id, name, power, weakness, maximumHealth, falls, patterns, weaknessReaction } = seraphielDefinition;
  assert.deepEqual([id, name, power, weakness, maximumHealth, falls], ["seraphiel", "Seraphiel", "living-coal", "whirlwind", 28, false]);
  assert.deepEqual(Object.keys(patterns).sort(), ["coal-rain", "holy-cry", "hover", "wing-sweep", "wings-folded"]);
  assert.deepEqual(weaknessReaction, { pattern: "wings-folded", durationTicks: 120 });
});

test("the arena constants are the chamber's: walls, ceiling and floor", () => {
  assert.equal(floorBelow(CHAMBER, 8), ARENA.floor);
  assert.equal(CHAMBER.behaviourAt(0, 11), "gate");
  assert.equal(CHAMBER.behaviourAt(ARENA.left / TILE_SIZE - 1, 5), "solid");
  assert.equal(CHAMBER.behaviourAt(ARENA.right / TILE_SIZE, 5), "solid");
  assert.equal(CHAMBER.behaviourAt(8, ARENA.ceiling / TILE_SIZE - 1), "solid");
});

test("BR6.1 — a seeded fight runs a known pattern order, never the same attack twice running", () => {
  const { angel, player, step } = arena({ seed: 1 });
  untouchable(player);
  const sequence = [];
  for (let count = 1; count <= 1500; count += 1) {
    step();
    if (angel.patternId !== sequence.at(-1)) sequence.push(angel.patternId);
  }
  const attacks = sequence.filter((pattern) => pattern !== "hover");
  assert.deepEqual(sequence.slice(0, 6), ["hover", attacks[0], "hover", attacks[1], "hover", attacks[2]]);
  attacks.forEach((attack, index) => index > 0 && assert.notEqual(attack, attacks[index - 1]));
  assert.deepEqual(new Set(attacks), new Set(["coal-rain", "wing-sweep", "holy-cry"]));
  const again = arena({ seed: 1 });
  untouchable(again.player);
  const replay = [];
  for (let count = 1; count <= 1500; count += 1) {
    again.step();
    if (again.angel.patternId !== replay.at(-1)) replay.push(again.angel.patternId);
  }
  assert.deepEqual(replay, sequence, "the same seed replays the same fight");
  assert.ok(angel.y >= ARENA.ceiling && angel.y + angel.height <= ARENA.floor, "it always flies inside the chamber");
});

const runUntilPattern = (fight, patternId, limit = 3000) => {
  for (let count = 0; fight.angel.patternId !== patternId; count += 1) {
    assert.ok(count < limit, `no ${patternId}`);
    fight.step();
  }
};

test("coal-rain — the face-wings part for 24 steps, then five coals fall with a gap within Elijah's reach", () => {
  const fight = arena({ seed: 3, playerX: 200 });
  untouchable(fight.player);
  runUntilPattern(fight, "coal-rain");
  assert.equal(fight.angel.frame, "parted");
  const coals = of(fight, FallingCoal);
  assert.equal(coals.length, RAIN_COALS);
  fight.step(RAIN_TELL_STEPS - 1);
  assert.ok(coals.every((piece) => piece.y === ARENA.ceiling), "marked on the ceiling through the tell");
  const gapCentre = ARENA.left + (fight.angel.memory.rainGap + 1) * RAIN_SLOT_WIDTH;
  assert.ok(Math.abs(gapCentre - fight.player.centreX) <= RAIN_REACH);
  fight.player.x = gapCentre - fight.player.width / 2;
  fight.step(80);
  assert.equal(fight.player.hurts, 0, "standing in the gap, no coal touches him");
});

test("wing-sweep — at head height it passes over Elijah standing, and the next one runs along the floor", () => {
  const fight = arena({ seed: 1, playerX: 120 });
  untouchable(fight.player);
  runUntilPattern(fight, "wing-sweep");
  const heights = [];
  for (let sweeps = 0; sweeps < 2; sweeps += 1) {
    const flame = of(fight, WingFlame)[0];
    heights.push(flame.y === SWEEP_BANDS.head.top ? "head" : "floor");
    const hurts = fight.player.hurts;
    if (heights.at(-1) === "head") {
      while (fight.angel.patternId === "wing-sweep") fight.step();
      assert.equal(fight.player.hurts, hurts, "standing still, the head-high sweep misses");
    } else {
      while (!flame.lit) fight.step();
      while (fight.angel.patternId === "wing-sweep") {
        if (Math.abs(flame.centreX - fight.player.centreX) < 50) fight.input.keyDown("KeyZ");
        else fight.input.keyUp("KeyZ");
        fight.step();
      }
      assert.equal(fight.player.hurts, hurts, "a jump clears the floor sweep");
    }
    runUntilPattern(fight, "wing-sweep");
  }
  assert.deepEqual(new Set(heights), new Set(["head", "floor"]), "it alternates");
  assert.ok(SWEEP_Y + seraphielSheet.frameHeight < ARENA.floor - fight.player.height - 52, "Seraphiel sweeps above any jump");
});

test("holy-cry — two rings of fire roll out along the floor, each with a gap Elijah can stand in", () => {
  const fight = arena({ seed: 2, playerX: 120 });
  untouchable(fight.player);
  runUntilPattern(fight, "holy-cry");
  fight.player.hurts = 0;
  const [first, second] = fight.angel.memory.gaps;
  assert.ok(RING_GAP_SPOTS.includes(first) && RING_GAP_SPOTS.includes(second) && first !== second);
  fight.player.x = first - fight.player.width / 2;
  while (of(fight, FireRing).length === 0) fight.step();
  assert.equal(fight.angel.frame, "cry", "six wings open");
  const ring = of(fight, FireRing)[0];
  const centre = ring.centre;
  const passed = Math.hypot(Math.abs(first - centre.x) + fight.player.width, ARENA.floor - centre.y) + 4;
  while (ring.radius < passed) fight.step();
  assert.equal(fight.player.hurts, 0, "the first ring's gap passes over him");
  const walk = second > first ? "ArrowRight" : "ArrowLeft";
  fight.input.keyDown(walk);
  while (Math.abs(fight.player.centreX - second) > 1) fight.step();
  fight.input.keyUp(walk);
  while (fight.angel.patternId === "holy-cry") fight.step();
  assert.equal(fight.player.hurts, 0, "he reaches the second gap in time, and it passes over him too");
});

/** Stands Elijah in the first ring's gap, then walks him to the second's once that ring has passed him. */
const walkBetweenRingGaps = (first, second) => {
  const fight = arena({ seed: 2, playerX: 120 });
  untouchable(fight.player);
  runUntilPattern(fight, "holy-cry");
  fight.angel.memory.gaps = [first, second];
  fight.player.hurts = 0;
  fight.player.x = first - fight.player.width / 2;
  while (of(fight, FireRing).length === 0) fight.step();
  const ring = of(fight, FireRing)[0];
  const passed = Math.hypot(Math.abs(first - ring.centre.x) + fight.player.width, ARENA.floor - ring.centre.y) + 4;
  while (ring.radius < passed) fight.step();
  const walk = second > first ? "ArrowRight" : "ArrowLeft";
  fight.input.keyDown(walk);
  while (Math.abs(fight.player.centreX - second) > 1) fight.step();
  fight.input.keyUp(walk);
  while (fight.angel.patternId === "holy-cry") fight.step();
  return { hurts: fight.player.hurts, centre: ring.centre };
};

test("holy-cry — every pair of gaps it may open, Elijah walks between at a run once the first ring has passed", () => {
  for (const first of RING_GAP_SPOTS) {
    for (const second of RING_GAP_SPOTS.filter((spot) => spot !== first)) {
      const { hurts, centre } = walkBetweenRingGaps(first, second);
      assert.equal(hurts === 0, ringGapWalkable(centre, first, second), `${first} to ${second}: ${hurts} hurts`);
    }
  }
});

test("holy-cry — it opens only gaps Elijah can walk between, never 40 then 168 or 216 then 88, and each of those", () => {
  const centre = { x: (ARENA.left + ARENA.right) / 2, y: ARENA.ceiling + seraphielSheet.frameHeight / 2 };
  const walkable = RING_GAP_SPOTS.flatMap((first) => RING_GAP_SPOTS.filter((second) => second !== first && ringGapWalkable(centre, first, second)).map((second) => `${first}>${second}`));
  assert.equal(walkable.length, 8);
  for (const unreachable of ["40>168", "40>216", "216>88", "216>40"]) assert.ok(!walkable.includes(unreachable), unreachable);
  const opened = new Set();
  for (let seed = 1; seed <= 200; seed += 1) {
    const angel = { memory: {}, height: seraphielSheet.frameHeight, random: createSeededRandom(seed) };
    seraphielDefinition.patterns["holy-cry"].enter(angel);
    opened.add(angel.memory.gaps.join(">"));
  }
  assert.deepEqual([...opened].sort(), walkable.sort());
});

test("AC8.3 — with every power, Whirlwind deals 4 and folds the wings; Living Coal deals 0 with a ping", () => {
  const fight = arena({ ownsPower: () => true });
  untouchable(fight.player);
  fight.step(30);
  const { angel, world } = fight;
  assert.equal(strike(angel, "whirlwind"), true);
  assert.equal(angel.health, 24);
  assert.equal(angel.patternId, "wings-folded");
  angel.invulnerableSteps = 0;
  assert.equal(strike(angel, "living-coal"), true);
  assert.equal(angel.health, 24, "Living Coal costs it nothing");
  assert.ok(world.entities.some((entity) => entity instanceof Ping), "a ping instead");
});

test("AC8.3 — a real whirlwind's spirals fold its wings: its fires go out, it drops grey to the floor, then flares back", () => {
  const fight = arena({ seed: 3, playerX: 200 });
  untouchable(fight.player);
  runUntilPattern(fight, "coal-rain");
  const { angel, world, player } = fight;
  const ring = world.spawn(new Whirlwind({ owner: { centreX: angel.centreX, centreY: angel.centreY, weaponId: "whirlwind" } }));
  player.weaponId = "whirlwind";
  fight.step();
  assert.equal(angel.health, 24);
  assert.equal(angel.patternId, "wings-folded");
  ring.isAlive = false;
  assert.equal(of(fight, FallingCoal).length, 0, "the whirlwind blows the flames out");
  fight.step(60);
  assert.equal(angel.frame, "folded");
  assert.equal(angel.y + angel.height, ARENA.floor, "grounded");
  fight.step(FOLDED_STEPS - 60);
  assert.notEqual(angel.patternId, "wings-folded", "then it flies again");
});

test("AC8.3 — booted with `powers=all`, Elijah's own Whirlwind deals 4 and folds the wings; his Living Coal pings", () => {
  const scene = new StageScene({
    audio: silentAudio(), progress: createProgress(null), random: () => 0.5, stages: { seraphiel: burningAltar }, changeScene() {},
  });
  scene.enter({ stageId: "seraphiel", powers: "all" });
  scene.enterRoom(scene.rooms[11]);
  scene.player.reset(12 * TILE_SIZE, 11 * TILE_SIZE);
  play(scene, [{ until: (s) => !s.player.appearing }, ...ROUTE[12]]);
  const input = new Input();
  while (!scene.chamber.fighting) scene.update(input);
  const { player, chamber: { angel } } = scene;
  untouchable(player);
  const fire = (weaponId) => {
    player.equip(weaponId, scene.world);
    Object.assign(angel, { x: player.centreX - angel.width / 2 + 24, y: player.centreY - angel.height / 2, invulnerableSteps: 0 });
    input.keyDown("KeyX");
    input.step();
    scene.update(input);
    input.keyUp("KeyX");
  };
  fire("whirlwind");
  for (let step = 0; step < 5 && angel.health === 28; step += 1) {
    input.step();
    scene.update(input);
  }
  assert.equal(angel.health, 24);
  assert.equal(angel.patternId, "wings-folded");
  for (let step = 0; step < 40; step += 1) {
    input.step();
    scene.update(input);
  }
  fire("living-coal");
  for (let step = 0; step < 60 && !scene.world.entities.some((entity) => entity instanceof Ping); step += 1) {
    Object.assign(angel, { invulnerableSteps: 0 });
    input.step();
    scene.update(input);
  }
  assert.ok(scene.world.entities.some((entity) => entity instanceof Ping), "Living Coal glances off with a ping");
  assert.equal(angel.health, 24, "and costs it nothing");
});

test("AC8.2 — defeating Seraphiel grants `living-coal` and marks the trial cleared", () => {
  const progress = createProgress(null);
  const changes = [];
  const scene = stageScene({ progress, changes });
  scene.enterRoom(ROOMS[11]);
  scene.player.reset(12 * TILE_SIZE, 11 * TILE_SIZE);
  play(scene, [{ until: (s) => !s.player.appearing }, ...ROUTE[12]]);
  const input = new Input();
  while (!scene.chamber.fighting) scene.update(input);
  assert.equal(progress.isCleared("seraphiel"), false);
  const { angel } = scene.chamber;
  Object.assign(angel, { health: 1, invulnerableSteps: 0 });
  strike(angel, "light-bolt");
  scene.update(input);
  assert.equal(progress.isCleared("seraphiel"), true);
  assert.equal(progress.ownsPower("living-coal"), true);
  while (changes.length === 0) scene.update(input);
  assert.deepEqual(changes, [["power-received", { angelId: "seraphiel", power: "living-coal" }]]);
});

// ---------------------------------------------------------------------------------------------
// The stage song

const BAR = TICKS_PER_BEAT * BEATS_PER_BAR;
const D_MINOR = new Set(["D", "E", "F", "G", "A", "A#", "C", "C#"]);

test("AC8.4 — the stage plays The Burning Altar, registered with the jukebox's songs", () => {
  assert.equal(songs["the-burning-altar"], theBurningAltar);
  assert.equal(burningAltar.song, theBurningAltar);
  const audio = silentAudio();
  stageScene({ audio });
  assert.deepEqual(audio.songsPlayed, [theBurningAltar]);
});

test("AC8.4 — D minor at 156 bpm, every channel exactly sixteen bars, so it loops cleanly from the first", () => {
  assert.equal(theBurningAltar.tempo, 156);
  assert.equal(theBurningAltar.loopFromBar, 1);
  const waves = Object.fromEntries(Object.entries(theBurningAltar.channels).map(([name, { wave }]) => [name, wave]));
  assert.deepEqual(waves, { lead: "sawtooth", root: "pulse50", fifth: "pulse50", bass: "triangle", drums: "noise" });
  for (const [name, { notes }] of Object.entries(theBurningAltar.channels)) {
    const events = parseNotes(notes);
    assert.equal(events.reduce((total, event) => total + event.ticks, 0), 16 * BAR, name);
    for (const event of events) {
      if (event.kind === "note") assert.ok(D_MINOR.has(event.pitch.replace(/\d/, "")), `${name}: ${event.pitch}`);
    }
  }
  const song = compileSong(theBurningAltar);
  assert.deepEqual([song.length, song.loopStart], [16 * BAR, 0]);
  assert.equal(parseNotes(theBurningAltar.channels.bass.notes)[0].pitch, "D2", "it opens on the tonic");
});

test("FR13 — bars 9 to 12 are a half-time bridge: one snare a bar, on the third beat", () => {
  const song = compileSong(theBurningAltar);
  const snares = (bar) => song.events
    .filter((event) => event.drum === "s" && event.tick >= bar * BAR && event.tick < (bar + 1) * BAR)
    .map((event) => (event.tick - bar * BAR) / TICKS_PER_BEAT);
  for (const bar of [8, 9, 10, 11]) assert.deepEqual(snares(bar), [2], `bar ${bar + 1}`);
  for (const bar of [0, 1, 2, 4]) assert.deepEqual(snares(bar), [1, 3], `bar ${bar + 1}`);
});
