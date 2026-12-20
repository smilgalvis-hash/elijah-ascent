import { test } from "node:test";
import assert from "node:assert/strict";
import { stages } from "../../src/stages/index.js";
import { gardenGate } from "../../src/stages/kerubiel/garden-gate.js";
import { gardenTileset } from "../../src/stages/kerubiel/garden-tileset.js";
import { kerubielSheet, thrownWheelSheet, leafBladeSheet } from "../../src/stages/kerubiel/kerubiel-sheet.js";
import {
  kerubielDefinition, ATTACKS, REV_STEPS, DASH_SPEED, RAISE_STEPS, SPREAD_STEPS, GALE_STEPS, BLADE_HEIGHTS, ThrownWheel,
  LeafBlade,
} from "../../src/stages/kerubiel/kerubiel.js";
import { wheelingSheet } from "../../src/stages/kerubiel/wheeling.js";
import { thornspriteSheet, thornSheet } from "../../src/stages/kerubiel/thornsprite.js";
import { bellowsBloomSheet } from "../../src/stages/kerubiel/bellows-bloom.js";
import { GustZone } from "../../src/stages/kerubiel/gust-zone.js";
import { theGardenGate } from "../../src/audio/songs/the-garden-gate.js";
import { songs } from "../../src/audio/songs/index.js";
import { Angel, Ping } from "../../src/angels/angel.js";
import { Chamber } from "../../src/angels/chamber.js";
import { createSeededRandom } from "../../src/angels/seeded-random.js";
import { strike } from "../../src/combat/weapons.js";
import { createProgress } from "../../src/engine/progress.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { Input } from "../../src/engine/input.js";
import { createRooms, SIDES } from "../../src/world/rooms.js";
import { BASE_TILE_TYPES, SCREEN_COLUMNS, ROOM_ROWS } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Elijah } from "../../src/player/elijah.js";
import { StageScene } from "../../src/world/stage-scene.js";

const rooms = createRooms(gardenGate);
const CHAMBER = 12;
const silent = { playSong() {}, stopSong() {}, playJingle() {}, playEffect() {} };

/** Kerubiel landed in his chamber with Elijah standing at `playerX`, his choices drawn from `seed`. */
const fight = ({ seed = 1, playerX = 40 } = {}) => {
  const player = new Elijah({ ownsPower: () => true });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(rooms[CHAMBER]);
  player.reset(playerX, 144);
  const angel = world.spawn(new Angel({ definition: kerubielDefinition, x: 108, y: 120, random: createSeededRandom(seed) }));
  const input = new Input();
  const step = () => {
    input.step();
    world.step(input);
  };
  const stepUntil = (done, limit = 1000) => {
    for (let count = 0; !done(); count += 1) {
      assert.ok(count < limit, `gave up after ${limit} steps`);
      step();
    }
  };
  return { world, player, angel, step, stepUntil };
};

test("AC7.6 — the Garden Gate is registered as `kerubiel` and is a valid C5 stage", () => {
  assert.equal(stages.kerubiel, gardenGate);
  assert.deepEqual([gardenGate.id, gardenGate.title, gardenGate.angelId], ["kerubiel", "The Garden Gate", "kerubiel"]);
  assert.equal(rooms.length, 13, "twelve rooms and the chamber");
});

test("AC7.6 — every row is 16 characters wide and every room 14 rows tall", () => {
  gardenGate.rooms.forEach((room, index) => {
    assert.equal(room.tiles.length, ROOM_ROWS, `room ${index}`);
    room.tiles.forEach((row, rowIndex) => assert.equal(row.length, SCREEN_COLUMNS, `room ${index}, row ${rowIndex}`));
  });
});

test("AC7.6 — every exit names an existing room and every spawn's type is defined", () => {
  gardenGate.rooms.forEach((room, index) => {
    for (const [side, target] of Object.entries(room.exits)) {
      assert.ok(SIDES.includes(side), `room ${index} exit ${side}`);
      assert.ok(Number.isInteger(target) && target >= 0 && target < gardenGate.rooms.length, `room ${index} ${side} → ${target}`);
    }
  });
  for (const spawn of gardenGate.spawns) {
    assert.equal(typeof gardenGate.enemyTypes[spawn.type], "function", spawn.type);
    assert.ok(spawn.room >= 0 && spawn.room < gardenGate.rooms.length, `${spawn.type} in room ${spawn.room}`);
  }
  const known = { ...BASE_TILE_TYPES, ...gardenGate.tileTypes };
  for (const room of gardenGate.rooms) for (const row of room.tiles) for (const character of row) assert.ok(known[character], character);
});

test("FR6 — rooms run in order to the gate in room 12, the checkpoint in room 5", () => {
  const forward = (index) => {
    const { exits } = gardenGate.rooms[index];
    return [exits.right, exits.up].find((target) => target !== undefined && target > index);
  };
  const path = [0];
  while (forward(path.at(-1)) !== undefined) path.push(forward(path.at(-1)));
  assert.deepEqual(path, [...Array(13).keys()]);
  assert.deepEqual([gardenGate.start.room, gardenGate.checkpoint.room], [0, 4]);
  assert.ok(gardenGate.rooms[11].tiles.some((row) => row.endsWith("G")), "the gate on room 12's right wall");
  assert.equal(gardenGate.angel, kerubielDefinition);
  assert.equal(gardenGate.song, theGardenGate);
});

test("BR7.2 — each enemy, gust and wheel is first met in a room with no pit to fall in", () => {
  const firstRoom = new Map();
  for (const spawn of gardenGate.spawns) {
    const kind = spawn.type === "gust" ? `gust ${spawn.direction === "down" ? "down" : "across"}` : spawn.type;
    if (!firstRoom.has(kind)) firstRoom.set(kind, spawn.room);
  }
  assert.ok(firstRoom.size >= 7);
  for (const [kind, room] of firstRoom) {
    assert.ok(!gardenGate.rooms[room].tiles.some((row) => row.includes("~")), `${kind} first in room ${room + 1}`);
  }
  const firstWith = (character) => gardenGate.rooms.findIndex((room) => room.tiles.some((row) => row.includes(character)));
  assert.ok(firstWith("^") < firstWith("~"), "the thorn hedge before the pit");
});

test("BR7.4 — every sheet is valid and keeps to 15 colours plus transparency", () => {
  for (const sheet of [gardenTileset, kerubielSheet, thrownWheelSheet, leafBladeSheet, wheelingSheet, thornspriteSheet, thornSheet, bellowsBloomSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet));
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
  assert.deepEqual([kerubielSheet.frameWidth, kerubielSheet.frameHeight], [40, 40]);
});

test("C8 — Kerubiel grants Whirlwind, fears the Trumpet Call and is grounded for 120 steps by it", () => {
  const { id, name, title, power, weakness, maximumHealth, weaknessReaction, patterns } = kerubielDefinition;
  assert.deepEqual([id, name, title, power, weakness, maximumHealth], ["kerubiel", "Kerubiel", "Cherub of the Garden Gate", "whirlwind", "trumpet-call", 28]);
  assert.deepEqual(weaknessReaction, { pattern: "grounded", durationTicks: 120 });
  assert.deepEqual(Object.keys(patterns).sort(), ["gale", "grounded", "idle", "wheel-throw", "whirlwind-dash"]);
});

test("BR7.3 — a seeded fight runs a known pattern order: a rest between attacks, never one attack twice running", () => {
  const order = () => {
    const { angel, step } = fight();
    const seen = [];
    for (let count = 0; count < 1500; count += 1) {
      step();
      if (seen.at(-1) !== angel.patternId) seen.push(angel.patternId);
    }
    return seen;
  };
  const seen = order();
  assert.deepEqual(seen, order(), "the same seed replays the same fight");
  assert.deepEqual(seen.slice(0, 8), ["idle", "whirlwind-dash", "idle", "gale", "idle", "whirlwind-dash", "idle", "gale"]);
  seen.forEach((patternId, index) => assert.equal(patternId === "idle", index % 2 === 0, `${index}: ${patternId}`));
  const attacks = seen.filter((patternId) => patternId !== "idle");
  assert.ok(attacks.every((attack) => ATTACKS.includes(attack)));
  attacks.slice(1).forEach((attack, index) => assert.notEqual(attack, attacks[index]));
});

test("BR6.2 — the whirlwind-dash revs for 24 steps, then crosses at 4 pixels a step and rebounds off the wall once", () => {
  const { angel, step, stepUntil } = fight();
  stepUntil(() => angel.patternId === "whirlwind-dash");
  for (let count = 1; count <= REV_STEPS; count += 1) {
    assert.deepEqual([angel.frame, angel.vx], ["rev", 0], `rev step ${count}`);
    step();
  }
  step();
  assert.deepEqual([angel.frame, angel.vx], ["dash", -DASH_SPEED], "toward Elijah on his left");
  let nearest = angel.x;
  stepUntil(() => {
    nearest = Math.min(nearest, angel.x);
    return angel.vx > 0;
  });
  assert.equal(nearest, 16, "off the left wall");
  stepUntil(() => angel.patternId !== "whirlwind-dash");
  assert.equal(angel.x + angel.width, 240, "stopped at the right wall");
  assert.equal(angel.patternId, "idle");
});

test("below half health, the dash runs straight into a wheel-throw", () => {
  const { angel, stepUntil } = fight();
  angel.health = 13;
  stepUntil(() => angel.patternId === "whirlwind-dash", 2000);
  stepUntil(() => angel.patternId !== "whirlwind-dash");
  assert.equal(angel.patternId, "wheel-throw");
});

test("BR6.2 — the wheel-throw raises a wheel for 20 steps; it arcs at Elijah, bounces once and returns", () => {
  const { world, angel, player, step, stepUntil } = fight();
  stepUntil(() => angel.patternId === "wheel-throw");
  const wheels = () => world.entities.filter((entity) => entity instanceof ThrownWheel);
  for (let count = 1; count <= RAISE_STEPS; count += 1) {
    assert.deepEqual([angel.frame, wheels().length], ["raise", 0], `raise step ${count}`);
    step();
  }
  step();
  const [wheel] = wheels();
  assert.ok(wheel && wheel.vx < 0 && wheel.vy < 0, "thrown up and toward Elijah");
  assert.equal(wheel.hostileProjectile, true, "a whirlwind can block it");
  player.x = 200;
  const states = [wheel.state];
  stepUntil(() => {
    if (states.at(-1) !== wheel.state) states.push(wheel.state);
    return !wheel.isAlive;
  }, 400);
  assert.deepEqual(states, ["out", "bounced", "back"]);
  assert.ok(Math.hypot(wheel.centreX - angel.centreX, wheel.centreY - angel.centreY) < angel.width, "caught again at Kerubiel");
  stepUntil(() => angel.patternId !== "wheel-throw");
});

test("BR6.2 — the gale spreads his wings for 30 steps, then pushes Elijah to the far wall for 90 under three leaf-blades", () => {
  const { world, angel, player, step, stepUntil } = fight({ playerX: 200 });
  stepUntil(() => angel.patternId === "gale", 2000);
  for (let count = 1; count <= SPREAD_STEPS; count += 1) {
    assert.equal(angel.frame, "spread");
    assert.ok(!world.entities.some((entity) => entity instanceof GustZone), `spread step ${count}`);
    step();
  }
  step();
  const gust = world.entities.find((entity) => entity instanceof GustZone);
  assert.deepEqual([gust.direction, gust.width, gust.lifeSteps], ["right", 256, GALE_STEPS]);
  const blades = world.entities.filter((entity) => entity instanceof LeafBlade);
  const floorY = angel.y + angel.height;
  assert.deepEqual(blades.map((blade) => floorY - blade.y), Object.values(BLADE_HEIGHTS), "foot, chest and head, in that order");
  assert.ok(blades.every((blade, index) => index === 0 || blade.x < blades[index - 1].x), "one after another");
  assert.ok(BLADE_HEIGHTS.head - leafBladeSheet.frameHeight - 1 > player.height, "the head blade passes over him standing");
  assert.ok(BLADE_HEIGHTS.chest - leafBladeSheet.frameHeight < player.height, "the chest blade does not");
  const x = player.x;
  step();
  assert.ok(player.x > x, "pushed toward the far wall");
  stepUntil(() => !gust.isAlive, GALE_STEPS + 2);
});

test("AC7.3 — the Trumpet Call deals Kerubiel 4 and grounds him for 120 steps; the Whirlwind deals 0 with a ping", () => {
  const { world, angel, step, stepUntil } = fight();
  stepUntil(() => angel.patternId === "whirlwind-dash");
  step();
  assert.equal(strike(angel, "trumpet-call"), true);
  assert.equal(angel.health, 24);
  for (let count = 1; count <= 120; count += 1) {
    assert.equal(angel.patternId, "grounded", `grounded step ${count}`);
    assert.equal(angel.vx, 0, "unable to dash");
    assert.ok(["grounded-1", "grounded-2"].includes(angel.frame));
    step();
  }
  assert.equal(angel.patternId, "idle");
  angel.invulnerableSteps = 0;
  assert.equal(strike(angel, "whirlwind"), true);
  assert.equal(angel.health, 24);
  assert.ok(world.entities.some((entity) => entity instanceof Ping));
});

test("AC7.2 — defeating Kerubiel grants `whirlwind` and marks the trial cleared", () => {
  const progress = createProgress(null);
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, random: () => 0.5 });
  world.enterRoom(rooms[CHAMBER]);
  player.reset(32, 144);
  const chamber = new Chamber({ definition: kerubielDefinition, world, player, room: rooms[CHAMBER], audio: silent, progress });
  while (!chamber.fighting) chamber.step();
  Object.assign(chamber.angel, { health: 1, invulnerableSteps: 0 });
  strike(chamber.angel, "light-bolt");
  assert.equal(chamber.checkDefeat(), true);
  assert.equal(progress.isCleared("kerubiel"), true);
  assert.equal(progress.ownsPower("whirlwind"), true);
  let next = null;
  while (!next) next = chamber.step();
  assert.deepEqual(next, { sceneId: "power-received", parameters: { angelId: "kerubiel", power: "whirlwind" } });
});

test("AC7.4 — the stage song is registered and plays on entering the stage", () => {
  assert.equal(songs["the-garden-gate"], theGardenGate);
  const played = [];
  const scene = new StageScene({ audio: { ...silent, playSong: (song) => played.push(song) }, random: () => 0.5, progress: createProgress(null) });
  scene.enter({ stageId: "kerubiel" });
  assert.deepEqual(played, [theGardenGate]);
});
