import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Angel, Ping, CHOOSE, CONTACT_DAMAGE, FLASH_STEPS, INVULNERABLE_STEPS,
} from "../../src/angels/angel.js";
import { createSeededRandom } from "../../src/angels/seeded-random.js";
import { strike } from "../../src/combat/weapons.js";
import { World } from "../../src/world/world.js";
import { createRooms } from "../../src/world/rooms.js";
import { Input } from "../../src/engine/input.js";
import { Elijah } from "../../src/player/elijah.js";
import { testStage } from "../../src/stages/test/test-stage.js";
import { testielDefinition, testielSheet } from "../../src/stages/test/testiel.js";

const CHAMBER = createRooms(testStage)[4];

/** Elijah standing just inside Testiel's chamber, and the world they share. */
const chamberWorld = () => {
  const effects = [];
  const player = new Elijah({ ownsPower: () => false });
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) }, random: () => 0.5 });
  world.enterRoom(CHAMBER);
  player.reset(32, 144);
  player.appearSteps = 0;
  return { world, player, effects };
};

const stepWorld = (world, count) => {
  const input = new Input();
  for (let step = 0; step < count; step += 1) {
    input.step();
    world.step(input);
  }
};

/** A Kerubiel stand-in: the real id and weakness, so the weakness table decides each hit. */
const groundedCalls = { count: 0 };
const kerubielLike = {
  id: "kerubiel",
  name: "Kerubiel",
  title: "Cherub of the Garden Gate",
  sheet: testielSheet,
  power: "whirlwind",
  weakness: "trumpet-call",
  maximumHealth: 28,
  patterns: {
    idle: { update: (angel) => (angel.patternSteps >= 10 ? CHOOSE : null) },
    grounded: {
      enter: () => { groundedCalls.count = 0; },
      update: (angel) => {
        groundedCalls.count += 1;
        return angel.patternSteps >= 5 ? CHOOSE : null;
      },
    },
  },
  choosePattern: () => "idle",
  weaknessReaction: { pattern: "grounded", durationTicks: 120 },
};

const fightTestiel = (seed) => {
  const { world, player } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: testielDefinition, x: 112, y: 128, random: createSeededRandom(seed) }));
  const sequence = [];
  const input = new Input();
  for (let step = 1; step <= 600; step += 1) {
    input.step();
    world.step(input);
    if (angel.patternId !== sequence.at(-1)?.[1]) sequence.push([step, angel.patternId]);
  }
  return { sequence, angel, player };
};

test("AC6.1 — a seeded fight against Testiel runs a known pattern sequence for 600 steps", () => {
  const { sequence } = fightTestiel(1);
  assert.deepEqual(sequence, [
    [1, "rest"], [36, "hop"], [93, "rest"], [109, "fire"], [163, "rest"], [196, "hop"], [253, "rest"],
    [301, "fire"], [355, "rest"], [402, "hop"], [459, "rest"], [484, "fire"], [538, "rest"], [574, "hop"],
  ]);
});

test("AC6.1 — the same seed replays the same fight, and another seed varies only its timing", () => {
  assert.deepEqual(fightTestiel(1).sequence, fightTestiel(1).sequence);
  const other = fightTestiel(2).sequence;
  assert.notDeepEqual(other, fightTestiel(1).sequence);
  const actions = other.map(([, id]) => id).filter((id) => id !== "rest");
  assert.ok(actions.every((id, index) => id === (index % 2 === 0 ? "hop" : "fire")), "Testiel alternates hop and fire");
});

test("BR6.1 — exactly one pattern runs at a time, and each step counts in the pattern that ran it", () => {
  const { world } = chamberWorld();
  const runs = [];
  const definition = {
    ...kerubielLike,
    patterns: {
      idle: { update: (angel) => { runs.push(["idle", angel.patternSteps]); return angel.patternSteps === 3 ? "dash" : null; } },
      dash: { update: (angel) => { runs.push(["dash", angel.patternSteps]); return angel.patternSteps === 2 ? CHOOSE : null; } },
    },
  };
  world.spawn(new Angel({ definition, x: 112, y: 128 }));
  stepWorld(world, 7);
  assert.deepEqual(runs, [["idle", 1], ["idle", 2], ["idle", 3], ["dash", 1], ["dash", 2], ["idle", 1], ["idle", 2]]);
});

test("a pattern naming a pattern the angel lacks is refused by name", () => {
  const { world } = chamberWorld();
  const definition = { ...kerubielLike, patterns: { idle: { update: () => "whirlwind-dahs" } } };
  world.spawn(new Angel({ definition, x: 112, y: 128 }));
  assert.throws(() => stepWorld(world, 1), /Angel "kerubiel" has no pattern "whirlwind-dahs"/);
});

test("AC6.2 — a weakness hit plays `weaknessReaction` for exactly its duration, then the next pattern", () => {
  const { world } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  stepWorld(world, 3);
  assert.equal(strike(angel, "trumpet-call"), true);
  assert.equal(angel.health, 24, "Trumpet Call deals Kerubiel 4");
  assert.equal(angel.patternId, "grounded");
  stepWorld(world, 119);
  assert.equal(angel.patternId, "grounded", "still reacting after 119 steps, though its pattern asked to end at 5");
  stepWorld(world, 1);
  assert.equal(groundedCalls.count, 120);
  assert.equal(angel.patternId, "idle");
  stepWorld(world, 50);
  assert.equal(groundedCalls.count, 120);
});

test("an ordinary hit costs the damage the table gives, without a reaction", () => {
  const { world } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  stepWorld(world, 2);
  strike(angel, "light-bolt", "great");
  assert.equal(angel.health, 25);
  assert.equal(angel.patternId, "idle");
});

test("a hit flashes the angel white for 4 steps, plays `hit-angel`, and leaves it invulnerable for 30", () => {
  const { world, effects } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  strike(angel, "light-bolt");
  assert.deepEqual(effects, ["hit-angel"]);
  assert.equal(angel.flashSteps, FLASH_STEPS);
  stepWorld(world, FLASH_STEPS);
  assert.equal(angel.flashSteps, 0);
  stepWorld(world, INVULNERABLE_STEPS - FLASH_STEPS - 1);
  assert.equal(strike(angel, "light-bolt"), false, "the shot passes through while it recovers");
  assert.equal(angel.health, 27);
  stepWorld(world, 1);
  assert.equal(strike(angel, "light-bolt"), true);
  assert.equal(angel.health, 26);
});

test("BR6.4 — a hit dealing 0 shows a ping and costs nothing", () => {
  const { world, effects } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  assert.equal(strike(angel, "whirlwind"), true, "the shot is spent on it");
  assert.equal(angel.health, 28);
  assert.equal(angel.invulnerableSteps, 0);
  assert.deepEqual(effects, []);
  const ping = world.entities.find((entity) => entity instanceof Ping);
  assert.ok(ping, "a ping spark");
  assert.equal(ping.x + 3, angel.x, "on the side facing Elijah");
  stepWorld(world, 10);
  assert.ok(!world.entities.includes(ping), "the ping fades");
});

test("BR6.3 — touching the angel costs Elijah 4", () => {
  assert.equal(CONTACT_DAMAGE, 4);
  const { world, player } = chamberWorld();
  const definition = { ...kerubielLike, patterns: { idle: { update: () => null } } };
  world.spawn(new Angel({ definition, x: player.x - 4, y: 128 }));
  stepWorld(world, 1);
  assert.equal(player.health, 24);
});

test("the last of its health defeats the angel; it takes no more hits after", () => {
  const { world } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  angel.health = 2;
  strike(angel, "trumpet-call");
  assert.equal(angel.health, 0);
  assert.equal(angel.defeated, true);
  assert.equal(angel.patternId, null, "no reaction plays at 0");
  angel.invulnerableSteps = 0;
  assert.equal(strike(angel, "light-bolt"), false);
});

test("an angel draws its frame facing its way, white while it flashes", () => {
  const { world } = chamberWorld();
  const angel = world.spawn(new Angel({ definition: kerubielLike, x: 112, y: 128 }));
  const sprites = [];
  const screen = { drawSprite: (...call) => sprites.push(call) };
  angel.draw(screen, { x: 0, y: 0 });
  strike(angel, "light-bolt");
  angel.draw(screen, { x: 0, y: 0 });
  angel.visible = false;
  angel.draw(screen, { x: 0, y: 0 });
  assert.equal(sprites.length, 2);
  assert.deepEqual(sprites[0].slice(1, 4), ["stand", 112, 128]);
  assert.equal(sprites[0][4].flipped, true);
  assert.equal(sprites[0][4].palette, testielSheet.palette);
  assert.ok(sprites[1][4].palette.slice(1).every((colour) => colour === "#ffffff"));
});
