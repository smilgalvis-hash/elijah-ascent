import { test } from "node:test";
import assert from "node:assert/strict";
import { stages } from "../../src/stages/index.js";
import { heraldsTower } from "../../src/stages/gabriel/heralds-tower.js";
import { towerTileset } from "../../src/stages/gabriel/tower-tileset.js";
import { gabrielSheet, heraldWaveSheet } from "../../src/stages/gabriel/gabriel-sheet.js";
import {
  gabrielDefinition, HeraldWave, SpearMarker, ATTACKS, HERALD_WIND_UP, WAVE_SPEED, WAVE_DAMAGE, MARKER_STEPS,
  SUMMON_WIND_UP, MAXIMUM_HERALDS, SEARED_STEPS,
} from "../../src/stages/gabriel/gabriel.js";
import { GreatBell, Ripple, bellSheet, PEAL_EVERY, SWING_STEPS, RIPPLE_PUSH } from "../../src/stages/gabriel/bell-ring.js";
import { TrumpetSpring, springSheet, SPRING_LAUNCH } from "../../src/stages/gabriel/trumpet-spring.js";
import { CloudPlatform, cloudSheet } from "../../src/stages/gabriel/cloud-platform.js";
import { BellToller, tollerSheet, TOLLER_WIND_UP } from "../../src/stages/gabriel/bell-toller.js";
import { ScrollBearer, Scroll, bearerSheet, scrollSheet, HOLD_STEPS } from "../../src/stages/gabriel/scroll-bearer.js";
import { LyreSentry, NoteOrb, lyreSheet, noteSheet, PLUCK_EVERY, NOTES_PER_VOLLEY } from "../../src/stages/gabriel/lyre-sentry.js";
import { playHeraldsTower } from "./gabriel-route.js";
import { Angel, Ping, CHOOSE } from "../../src/angels/angel.js";
import { createSeededRandom } from "../../src/angels/seeded-random.js";
import { DEFEAT_STEPS } from "../../src/angels/chamber.js";
import { StageScene, DEATH_STEPS } from "../../src/world/stage-scene.js";
import { validateStage } from "../../src/world/rooms.js";
import { SCREEN_COLUMNS, ROOM_ROWS, TILE_SIZE } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { createProgress } from "../../src/engine/progress.js";
import { Input } from "../../src/engine/input.js";
import { Elijah } from "../../src/player/elijah.js";
import { strike } from "../../src/combat/weapons.js";

const silent = { playSong() {}, playJingle() {}, playEffect() {}, stopSong() {} };
const ROOMS = validateStage(heraldsTower);
const CHAMBER = 12;

/** The stage scene on the Herald's Tower, quiet and seeded, recording where it was sent. */
const playStage = (parameters = {}) => {
  const progress = createProgress(null);
  const changes = [];
  const scene = new StageScene({ audio: silent, progress, random: () => 0.5, changeScene: (id, next) => changes.push([id, next]) });
  scene.enter({ stageId: "gabriel", ...parameters });
  return { scene, progress, changes, input: new Input() };
};

const stepScene = (scene, input, count = 1) => {
  for (let step = 0; step < count; step += 1) {
    input.step();
    scene.update(input);
  }
};

/** The stage scene inside Gabriel's chamber with the battle begun, Elijah at the gate. */
const inBattle = (parameters = {}) => {
  const played = playStage(parameters);
  const { scene, input } = played;
  scene.chamberEntry = { room: CHAMBER, x: 2, y: 11 };
  scene.restart();
  for (let step = 0; !scene.chamber?.fighting; step += 1) {
    assert.ok(step < 400, "the introduction ends");
    stepScene(scene, input);
  }
  return { ...played, angel: scene.chamber.angel };
};

/** Gabriel alone in his chamber with Elijah standing at its left, stepped by the world. */
const fight = ({ seed = 1, playerX = 40 } = {}) => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(ROOMS[CHAMBER]);
  player.reset(playerX, 11 * TILE_SIZE);
  const angel = world.spawn(new Angel({ definition: gabrielDefinition, x: 108, y: 144, random: createSeededRandom(seed) }));
  const input = new Input();
  const step = (count = 1) => {
    for (let index = 0; index < count; index += 1) {
      input.step();
      world.step(input);
    }
  };
  return { world, player, angel, input, step };
};

const of = (world, Kind) => world.entities.filter((entity) => entity instanceof Kind && entity.isAlive);

test("AC9.6 — the Herald's Tower is registered as `gabriel`, and its stage definition is valid (AC7.6)", () => {
  assert.equal(stages.gabriel, heraldsTower);
  heraldsTower.rooms.forEach((room, index) => {
    assert.equal(room.tiles.length, ROOM_ROWS, `room ${index + 1} is 14 rows tall`);
    for (const row of room.tiles) assert.equal(row.length, SCREEN_COLUMNS * (room.widthInScreens ?? 1), `room ${index + 1}'s rows are 16 per screen`);
    for (const target of Object.values(room.exits)) assert.ok(heraldsTower.rooms[target], `room ${index + 1}'s exit leads to a room`);
  });
  for (const spawn of heraldsTower.spawns) assert.equal(typeof heraldsTower.enemyTypes[spawn.type], "function", spawn.type);
  assert.doesNotThrow(() => validateStage(heraldsTower));
});

test("BR9.1 — twelve rooms and the chamber, the checkpoint in room 5, the gate in room 12, Gabriel within", () => {
  assert.equal(heraldsTower.rooms.length, 13);
  assert.deepEqual([heraldsTower.id, heraldsTower.angelId, heraldsTower.title], ["gabriel", "gabriel", "The Herald's Tower"]);
  assert.equal(heraldsTower.checkpoint.room, 4);
  assert.ok(heraldsTower.rooms[11].tiles.some((row) => row.includes("G")), "room 12 has the gate");
  assert.equal(heraldsTower.rooms[11].exits.right, CHAMBER);
  assert.equal(heraldsTower.angel, gabrielDefinition);
  assert.equal(typeof heraldsTower.backdrop.draw, "function");
});

test("BR9.4 — every sheet of the trial is valid and keeps to 15 colours plus transparency", () => {
  const sheets = [towerTileset, gabrielSheet, heraldWaveSheet, bellSheet, springSheet, cloudSheet, tollerSheet, bearerSheet, scrollSheet, lyreSheet, noteSheet];
  for (const sheet of sheets) {
    assert.doesNotThrow(() => validateSheet(sheet), sheet.name);
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
  assert.deepEqual([gabrielSheet.frameWidth, gabrielSheet.frameHeight], [40, 48]);
});

test("AC9.1 — the written route plays from room 1 to Gabriel's chamber, through every room in order, without a death", () => {
  const { scene } = playStage();
  const entered = [];
  let deaths = 0;
  playHeraldsTower(scene, {
    onRoom: (room, route) => entered.push([room, route.scene.room.index + 1]),
    onStep: (route) => {
      if (route.scene.state === "dying" && route.scene.timer === 1) deaths += 1;
    },
  });
  assert.deepEqual(entered.map(([room]) => room), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const [room, actual] of entered) assert.equal(actual, room, `room ${room} is where its leg begins`);
  assert.equal(deaths, 0);
  assert.equal(scene.room.index, CHAMBER);
  assert.equal(scene.chamber.angel.angelId, "gabriel");
});

test("W1.4 — dying restarts at the stage start, or at the room-5 checkpoint once passed", () => {
  const { scene, input } = playStage();
  scene.player.health = 0;
  stepScene(scene, input, DEATH_STEPS + 2);
  assert.equal(scene.room.index, 0);
  scene.enterRoom(scene.rooms[4]);
  scene.player.health = 0;
  stepScene(scene, input, DEATH_STEPS + 2);
  assert.equal(scene.room.index, 4);
  assert.equal(scene.player.x, 2 * TILE_SIZE + (TILE_SIZE - scene.player.width) / 2);
  assert.equal(scene.player.health, 28);
});

/** Whether a column of a room has floor below `row`, or a ladder down to the room below, met before any pit of light. */
const floorBelow = (room, column, row) => {
  for (let below = row + 1; below < room.rowCount; below += 1) {
    const behaviour = room.behaviourAt(column, below);
    if (behaviour === "pit") return false;
    if (behaviour === "solid" || behaviour === "one-way" || behaviour === "ladder") return true;
  }
  return false;
};

test("AC9.1 — each hazard is first met over safe ground: bells, clouds, the first spring and the first scroll-bearer", () => {
  const first = (type) => heraldsTower.spawns.find((spawn) => spawn.type === type);
  const firstPit = ROOMS.findIndex((room) => room.rows.some((row) => row.includes("~")));
  assert.ok(firstPit > first("bell").room, "the pit of light begins after the first bells");
  for (const bell of heraldsTower.spawns.filter((spawn) => spawn.type === "bell" && spawn.room === 0)) {
    for (const column of [bell.x - 1, bell.x, bell.x + 1]) assert.ok(floorBelow(ROOMS[0], column, bell.y), `solid floor under the bell at column ${column}`);
  }
  const cloud = first("cloud");
  for (let column = cloud.x; column <= cloud.toX + 2; column += 1) assert.ok(floorBelow(ROOMS[cloud.room], column, cloud.y), `floor under the first cloud's path, column ${column}`);
  const spring = first("spring");
  assert.ok(floorBelow(ROOMS[spring.room], spring.x, spring.y), "the first spring stands on the floor");
  const bearer = first("scroll-bearer");
  for (let column = 1; column < SCREEN_COLUMNS - 1; column += 1) assert.ok(floorBelow(ROOMS[bearer.room], column, bearer.y), `floor under the first scroll-bearer, column ${column}`);
});

test("BR9.2 — every climb out of the top of a room is a ladder that carries on in the room above", () => {
  heraldsTower.rooms.forEach((room, index) => {
    if (room.exits.up === undefined) return;
    const columns = [...room.tiles[0]].flatMap((character, column) => (character === "H" ? [column] : []));
    assert.ok(columns.length > 0, `room ${index + 1} is left upward by a ladder`);
    const above = heraldsTower.rooms[room.exits.up];
    for (const column of columns) assert.equal(above.tiles[ROOM_ROWS - 1][column], "H", `room ${room.exits.up + 1} catches the ladder`);
    assert.equal(above.exits.down, index, `room ${room.exits.up + 1} falls back to room ${index + 1}`);
  });
});

test("a great bell swings for 30 steps, then its ripple pushes Elijah 2 pixels outward each step its wavefront crosses him", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(ROOMS[0]);
  player.reset(10 * TILE_SIZE + 8, 11 * TILE_SIZE);
  const bell = world.spawn(new GreatBell({ x: 8 * TILE_SIZE, y: 7 * TILE_SIZE }));
  const input = new Input();
  const step = () => {
    input.step();
    world.step(input);
  };
  while (bell.stepsToPeal > SWING_STEPS) step();
  for (let count = 0; count < SWING_STEPS - 1; count += 1) {
    step();
    assert.notEqual(bell.frame, "still", "it swings before it peals");
  }
  const x = player.x;
  let pushed = 0;
  for (let count = 0; count < 60; count += 1) {
    const before = player.x;
    step();
    const moved = player.x - before;
    assert.ok(moved === 0 || moved === RIPPLE_PUSH, `a push of ${moved}`);
    if (moved > 0) pushed += 1;
  }
  assert.ok(pushed > 0, "the ripple reached him");
  assert.equal(player.x, x + pushed * RIPPLE_PUSH, "pushed outward, away from the bell");
  assert.equal(PEAL_EVERY, 150);
});

test("a trumpet spring blows Elijah up far higher than a jump; a cloud carries him along its path", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player });
  world.enterRoom(ROOMS[5]);
  player.reset(10 * TILE_SIZE, 11 * TILE_SIZE);
  world.spawn(new TrumpetSpring({ x: 10 * TILE_SIZE, y: 11 * TILE_SIZE }));
  const input = new Input();
  let lowest = Infinity;
  for (let count = 0; count < 40; count += 1) {
    input.step();
    world.step(input);
    lowest = Math.min(lowest, player.y + player.height);
  }
  assert.equal(SPRING_LAUNCH, -8);
  assert.ok(192 - lowest > 100, `rose ${192 - lowest} pixels`);

  const rider = new Elijah({ ownsPower: () => false });
  const sky = new World({ player: rider });
  sky.enterRoom(ROOMS[2]);
  const cloud = sky.spawn(new CloudPlatform({ x: 64, y: 128, toX: 128 }));
  rider.reset(80, 128 - TILE_SIZE);
  for (let count = 0; count < 60; count += 1) {
    input.step();
    sky.step(input);
  }
  assert.equal(rider.standingOn, cloud);
  assert.equal(rider.y + rider.height, cloud.y);
  assert.ok(rider.x > 85, "carried rightward");
});

test("the enemies: a bell-toller (3) rings at Elijah near it, a scroll-bearer (2) drops a scroll that slides, a lyre-sentry (4) plucks three homing notes", () => {
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(ROOMS[0]);
  player.reset(5 * TILE_SIZE, 11 * TILE_SIZE);
  const toller = world.spawn(new BellToller({ x: 8 * TILE_SIZE, y: 11 * TILE_SIZE }));
  const bearer = world.spawn(new ScrollBearer({ x: 14 * TILE_SIZE, y: 8 * TILE_SIZE }));
  const lyre = world.spawn(new LyreSentry({ x: 15 * TILE_SIZE, y: 11 * TILE_SIZE }));
  assert.deepEqual([toller.health, bearer.health, lyre.health], [3, 2, 4]);
  const input = new Input();
  const step = () => {
    input.step();
    world.step(input);
    player.hurt = { ...player.hurt, health: 28 };
  };
  for (let count = 0; count < TOLLER_WIND_UP; count += 1) step();
  assert.equal(of(world, Ripple).length, 0, "it swings its hammer first");
  step();
  assert.equal(of(world, Ripple).length, 1, "then rings");

  let scroll = null;
  let slid = false;
  let notes = 0;
  for (let count = 0; count < PLUCK_EVERY + 60; count += 1) {
    const before = new Set(world.entities);
    step();
    notes += world.entities.filter((entity) => entity instanceof NoteOrb && !before.has(entity)).length;
    scroll ??= of(world, Scroll)[0] ?? null;
    if (scroll?.sliding && scroll.x !== scroll.slidFrom) slid = scroll.slidFrom !== undefined;
    if (scroll?.sliding && scroll.slidFrom === undefined) scroll.slidFrom = scroll.x;
  }
  assert.ok(scroll, `the scroll-bearer held a scroll up for ${HOLD_STEPS} steps and let it fall`);
  assert.ok(slid, "the scroll slid along the floor once it landed");
  assert.equal(notes, NOTES_PER_VOLLEY, "one volley of three notes");
});

test("Gabriel is a C8 angel 40×48 who grants Trumpet Call and is weak to Living Coal", () => {
  const { id, name, title, power, weakness, maximumHealth, patterns, weaknessReaction } = gabrielDefinition;
  assert.deepEqual([id, name, power, weakness, maximumHealth], ["gabriel", "Gabriel", "trumpet-call", "living-coal", 28]);
  assert.ok(title.length <= 32, "the banner's title fits the screen");
  assert.deepEqual(Object.keys(patterns).sort(), [...ATTACKS, "trumpet-seared", "walk"].sort());
  assert.deepEqual(weaknessReaction, { pattern: "trumpet-seared", durationTicks: SEARED_STEPS });
});

test("BR6.1 — a seeded fight runs a known pattern order: a walk between every attack, all three attacks in turn", () => {
  const order = (seed) => {
    const { angel, step } = fight({ seed, playerX: 200 });
    const seen = [];
    for (let count = 0; count < 1500; count += 1) {
      step();
      if (angel.patternId !== seen.at(-1)) seen.push(angel.patternId);
    }
    return seen;
  };
  const seen = order(1);
  assert.deepEqual(order(1), seen, "the same seed, the same fight");
  seen.forEach((pattern, index) => assert.equal(pattern === "walk", index % 2 === 0, `pattern ${index} is ${pattern}`));
  for (const attack of ATTACKS) assert.ok(seen.includes(attack), attack);
  assert.deepEqual(seen.slice(0, 6), ["walk", "herald-call", "walk", "summon-heralds", "walk", "herald-call"]);
});

test("herald-call: the trumpet glows for 24 steps, then a wave rolls along the floor at 3 pixels per step, low enough to jump", () => {
  const { world, angel, player, input, step } = fight({ playerX: 40 });
  angel.begin("herald-call", world);
  for (let count = 1; count <= HERALD_WIND_UP; count += 1) {
    step();
    assert.ok(angel.frame.startsWith("herald-"), angel.frame);
    assert.equal(of(world, HeraldWave).length, 0, `no wave at step ${count}`);
  }
  step();
  const [wave] = of(world, HeraldWave);
  assert.equal(wave.y + wave.height, 192, "it rolls on the floor");
  const x = wave.x;
  step();
  assert.equal(wave.x, x - WAVE_SPEED);
  const health = player.health;
  while (wave.x > player.x + player.width + 36) step();
  input.keyDown("KeyZ");
  while (wave.isAlive && wave.x + wave.width > player.x - 4) step();
  input.keyUp("KeyZ");
  assert.equal(player.health, health, "jumped clear of it");
  assert.equal(WAVE_DAMAGE, 3);
});

test("spear-of-light: he rises off screen, the marker shines 30 steps under Elijah, and he plunges onto it; twice below half health", () => {
  const { world, angel, player, step } = fight({ playerX: 60 });
  const plunges = (health) => {
    Object.assign(angel, { health, memory: {} });
    angel.begin("spear-of-light", world);
    let count = 0;
    let marked = 0;
    let landedX = null;
    for (let steps = 0; steps < 400; steps += 1) {
      step();
      const [marker] = of(world, SpearMarker);
      if (marker) {
        marked += 1;
        assert.ok(angel.y + angel.height < 0, "he waits off screen");
        assert.ok(Math.abs(marker.centreX - player.centreX) < 1, "beneath Elijah");
        landedX = marker.centreX;
      }
      if (angel.memory.spear?.phase === "recover" && angel.memory.spear.steps === 1) {
        count += 1;
        assert.equal(angel.centreX, landedX, "on the marker");
      }
      if (angel.patternId !== "spear-of-light") break;
      player.hurt = { ...player.hurt, health: 28, invulnerableSteps: 0, knockbackSteps: 0 };
    }
    return { count, marked };
  };
  assert.deepEqual(plunges(28), { count: 1, marked: MARKER_STEPS });
  assert.equal(plunges(13).count, 2);
});

test("spear-of-light: with Elijah against either chamber wall he still lands on the floor and strikes him", () => {
  for (const playerX of [16, 20, 220, 224]) {
    const { world, angel, player, step } = fight({ playerX });
    const standing = { x: player.x, width: player.width };
    const health = player.health;
    angel.begin("spear-of-light", world);
    let landed = false;
    for (let steps = 0; steps < 400 && !landed; steps += 1) {
      step();
      landed = angel.memory.spear?.phase === "recover";
    }
    assert.ok(landed, `he lands with Elijah's centre at ${standing.x + standing.width / 2}`);
    assert.equal(angel.y + angel.height, 192, `feet on the floor with Elijah at ${playerX}`);
    assert.ok(angel.x < standing.x + standing.width && standing.x < angel.x + angel.width, `over Elijah at ${playerX}`);
    assert.ok(player.health < health, `Elijah struck at ${playerX}`);
  }
});

test("summon-heralds: his hand is raised for 20 steps, two scroll-bearers appear, and never more than two are alive", () => {
  const { world, angel, step } = fight();
  angel.begin("summon-heralds", world);
  step(SUMMON_WIND_UP - 1);
  assert.equal(of(world, ScrollBearer).length, 0);
  assert.equal(angel.frame, "summon");
  step();
  assert.equal(of(world, ScrollBearer).length, MAXIMUM_HERALDS);
  angel.begin("summon-heralds", world);
  step(SUMMON_WIND_UP);
  assert.equal(of(world, ScrollBearer).length, MAXIMUM_HERALDS, "no third");
  angel.begin("walk", world);
  for (let seed = 0; seed < 40; seed += 1) {
    angel.random = createSeededRandom(seed);
    assert.notEqual(gabrielDefinition.choosePattern(angel, world), "summon-heralds");
  }
  of(world, ScrollBearer)[0].isAlive = false;
  world.entities = world.entities.filter((entity) => entity.isAlive);
  angel.begin("summon-heralds", world);
  step(SUMMON_WIND_UP);
  assert.equal(of(world, ScrollBearer).length, MAXIMUM_HERALDS, "one more to make two");
});

test("AC9.3 — with powers=all, Living Coal deals 4 and sears the trumpet for 180 steps of no attack; Trumpet Call deals 0 with a ping", () => {
  const { scene, input, angel } = inBattle({ powers: "all" });
  const press = (code) => {
    input.keyDown(code);
    stepScene(scene, input);
    input.keyUp(code);
    stepScene(scene, input);
  };
  press("KeyE");
  press("KeyE");
  assert.equal(scene.player.weaponId, "living-coal");
  for (let step = 0; !(angel.patternId === "walk" && Math.abs(angel.centreX - scene.player.centreX) < 70); step += 1) {
    assert.ok(step < 600);
    stepScene(scene, input);
  }
  press("ArrowRight");
  press("KeyX");
  for (let step = 0; angel.health === 28; step += 1) {
    assert.ok(step < 120, "the coal reaches him");
    stepScene(scene, input);
  }
  assert.equal(angel.health, 24);
  assert.equal(angel.patternId, "trumpet-seared");
  const attacks = () => scene.world.entities.filter((entity) => entity instanceof HeraldWave || entity instanceof SpearMarker || entity instanceof ScrollBearer);
  const before = new Set(attacks());
  for (let step = 1; step < SEARED_STEPS; step += 1) {
    stepScene(scene, input);
    assert.equal(angel.patternId, "trumpet-seared", `seared at step ${step}`);
    assert.ok(attacks().every((entity) => before.has(entity)), `no attack at step ${step}`);
  }
  stepScene(scene, input);
  assert.equal(angel.patternId, "walk", "seared for exactly 180 steps");

  angel.invulnerableSteps = 0;
  const pings = scene.world.entities.filter((entity) => entity instanceof Ping).length;
  assert.equal(strike(angel, "trumpet-call"), true);
  assert.equal(angel.health, 24, "Trumpet Call deals 0");
  assert.equal(scene.world.entities.filter((entity) => entity instanceof Ping).length, pings + 1, "with a ping");
});

test("AC9.2 — defeating Gabriel grants Trumpet Call and marks the trial cleared", () => {
  const { scene, input, angel, progress, changes } = inBattle();
  assert.equal(progress.isCleared("gabriel"), false);
  Object.assign(angel, { health: 1, invulnerableSteps: 0 });
  strike(angel, "light-bolt");
  stepScene(scene, input, DEFEAT_STEPS + 2);
  assert.equal(progress.isCleared("gabriel"), true);
  assert.equal(progress.ownsPower("trumpet-call"), true);
  assert.deepEqual(changes.at(-1), ["power-received", { angelId: "gabriel", power: "trumpet-call" }]);
});

test("BR6.1 — every pattern hands back to choosePattern, the seared reaction included", () => {
  const { world, angel, step } = fight({ playerX: 200 });
  for (const pattern of ["walk", ...ATTACKS, "trumpet-seared"]) {
    angel.begin(pattern, world);
    let ended = false;
    for (let count = 0; count < 600 && !ended; count += 1) {
      const returned = gabrielDefinition.patterns[angel.patternId].update(angel, world);
      ended = returned === CHOOSE;
      angel.patternSteps += 1;
      angel.move(world);
    }
    assert.ok(ended, `${pattern} ends`);
  }
});
