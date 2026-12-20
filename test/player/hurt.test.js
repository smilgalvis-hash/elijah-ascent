import { test } from "node:test";
import assert from "node:assert/strict";
import { TileMap } from "../../src/world/tile-map.js";
import { World } from "../../src/world/world.js";
import { Enemy } from "../../src/world/enemy.js";
import { Input } from "../../src/engine/input.js";
import { StageScene, DEATH_STEPS } from "../../src/world/stage-scene.js";
import { Walker } from "../../src/stages/test/test-entities.js";
import { Elijah, glowSheet } from "../../src/player/elijah.js";
import { LightBolt } from "../../src/player/light-bolt.js";
import { unhurt, takeDamage, stepHurt, knockbackSpeed, isProtected, burstOrbs } from "../../src/player/hurt.js";
import { APPEAR_STEPS, KNOCKBACK_STEPS, BLINK_STEPS, MAXIMUM_HEALTH, BURST_ORBS, MEDIUM_CHARGE_STEPS } from "../../src/player/constants.js";

test("BR4.4 — a hit removes its damage from 28 health, then knockback and blinking protect him from the next", () => {
  const first = takeDamage(unhurt(), 4);
  assert.deepEqual(first, { state: { health: 24, knockbackSteps: KNOCKBACK_STEPS, blinkSteps: BLINK_STEPS }, hurt: true, died: false });
  assert.equal(takeDamage(first.state, 4).hurt, false, "a second hit at once passes him by");
  let state = first.state;
  for (let step = 0; step < KNOCKBACK_STEPS; step += 1) {
    assert.equal(knockbackSpeed(state, 1), -1, `knocked back at step ${step}`);
    state = stepHurt(state);
  }
  assert.equal(knockbackSpeed(state, 1), 0);
  for (let step = 0; step < BLINK_STEPS; step += 1) {
    assert.equal(isProtected(state), true, `blinking at step ${step}`);
    state = stepHurt(state);
  }
  assert.equal(isProtected(state), false);
  assert.equal(takeDamage(state, 4).state.health, 20);
});

test("BR4.4 — the hit that empties his health kills him", () => {
  const { state, died } = takeDamage(unhurt(3), 4);
  assert.equal(died, true);
  assert.equal(state.health, 0);
  assert.equal(takeDamage(state, 1).hurt, false, "nothing hurts the dead");
});

test("BR4.4 — his burst is eight orbs flying out evenly from his centre", () => {
  const orbs = burstOrbs(100, 50, 10);
  assert.equal(orbs.length, BURST_ORBS);
  for (const orb of orbs) assert.ok(Math.abs(Math.hypot(orb.x - 100, orb.y - 50) - 15) < 1e-9);
  assert.deepEqual(burstOrbs(100, 50, 0).map(({ x, y }) => [x, y]), Array(BURST_ORBS).fill([100, 50]));
});

const open = new TileMap([...Array(12).fill("................"), "################", "################"]);

test("an enemy touching Elijah knocks him back away from it, blinks him and sounds `hurt`", () => {
  const effects = [];
  const player = new Elijah();
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) } });
  world.enterRoom(open);
  player.reset(112, 176);
  const input = new Input();
  const step = (count, keys = []) => {
    for (const key of keys) input.keyDown(key);
    for (let index = 0; index < count; index += 1) {
      input.step();
      world.step(input);
    }
    for (const key of keys) input.keyUp(key);
  };
  step(APPEAR_STEPS + 2);
  effects.length = 0;
  const enemy = world.spawn(new Enemy({ x: player.x + 8, y: 176, contactDamage: 4, falls: false }));
  step(1);
  assert.equal(player.health, MAXIMUM_HEALTH - 4);
  assert.deepEqual(effects, ["hurt"]);
  enemy.isAlive = false;
  const hitAt = player.x;
  step(KNOCKBACK_STEPS - 1, ["ArrowRight"]);
  assert.equal(player.frameName(), "hurt");
  step(1, ["ArrowRight"]);
  assert.equal(player.x, hitAt - KNOCKBACK_STEPS, "knocked back 1 pixel per step, his controls lost");
  step(1, ["ArrowRight"]);
  assert.equal(player.x, hitAt - KNOCKBACK_STEPS + 1.5, "his controls return");
  const shown = [];
  for (let index = 0; index < 12; index += 1) {
    const sprites = [];
    player.draw({ drawSprite: (...call) => sprites.push(call), fillRectangle() {} }, { x: 0, y: 0 });
    shown.push(sprites.length > 0);
    step(1);
  }
  assert.ok(shown.includes(true) && shown.includes(false), "he blinks");
});

test("BR4.4 — during the knockback fire is lost too: no bolt, no charge, and a held charge is broken", () => {
  const effects = [];
  const player = new Elijah();
  const world = new World({ player, audio: { playEffect: (name) => effects.push(name) } });
  world.enterRoom(open);
  player.reset(112, 176);
  const input = new Input();
  const step = (count) => {
    for (let index = 0; index < count; index += 1) {
      input.step();
      world.step(input);
    }
  };
  const bolts = () => world.entities.filter((entity) => entity instanceof LightBolt);
  const hit = () => {
    const enemy = world.spawn(new Enemy({ x: player.x + 8, y: 176, contactDamage: 4, falls: false }));
    step(1);
    enemy.isAlive = false;
    assert.equal(player.hurt.knockbackSteps, KNOCKBACK_STEPS);
  };
  step(APPEAR_STEPS + 2);

  hit();
  effects.length = 0;
  input.keyDown("KeyX");
  step(1);
  assert.equal(bolts().length, 0, "a press during the knockback fires nothing");
  step(MEDIUM_CHARGE_STEPS);
  assert.equal(player.chargeSteps, 0, "holding fire through the knockback builds no charge");
  input.keyUp("KeyX");
  step(1);
  assert.equal(bolts().length, 0, "letting go releases nothing");
  assert.deepEqual(effects, []);

  step(BLINK_STEPS);
  input.keyDown("KeyX");
  step(MEDIUM_CHARGE_STEPS);
  assert.ok(player.chargeSteps >= MEDIUM_CHARGE_STEPS, "a charge is built before the blow");
  for (const bolt of bolts()) bolt.isAlive = false;
  hit();
  effects.length = 0;
  input.keyUp("KeyX");
  step(KNOCKBACK_STEPS);
  assert.equal(player.chargeSteps, 0, "the blow broke the charge he was holding");
  assert.equal(bolts().length, 0, "and it never fires, during the knockback or after");
  assert.ok(!effects.includes("charged-fire"));
});

test("AC4.6 — losing all health plays the burst and restarts at the checkpoint", () => {
  const calls = [];
  const audio = {
    playSong: () => calls.push("song"), playJingle: () => calls.push("jingle"), playEffect: (name) => calls.push(name),
  };
  const scene = new StageScene({ audio, random: () => 0.9 });
  scene.enter({ stageId: "test" });
  const input = new Input();
  const step = (count, keys = []) => {
    for (const key of keys) input.keyDown(key);
    for (let index = 0; index < count; index += 1) {
      input.step();
      scene.update(input);
    }
    for (const key of keys) input.keyUp(key);
  };
  scene.enterRoom(scene.rooms[2]);
  scene.player.reset(236, 144);
  for (let guard = 0; guard < 400 && !(scene.room.index === 3 && scene.state === "playing"); guard += 1) step(1, ["ArrowRight"]);
  assert.equal(scene.checkpointPassed, true);

  scene.player.health = 4;
  scene.world.spawn(new Walker({ x: scene.player.x + 4, y: scene.player.y + 8 }));
  step(1);
  assert.equal(scene.state, "dying");
  assert.ok(calls.includes("die"), "`die` plays");
  step(20);
  const sprites = [];
  scene.draw({ drawSprite: (...call) => sprites.push(call), fillRectangle() {}, drawTile() {}, drawText() {} });
  const orbs = sprites.filter(([sheet]) => sheet === glowSheet);
  assert.equal(orbs.length, BURST_ORBS, "eight orbs are drawn");
  const spread = Math.max(...orbs.map(([, , x]) => x)) - Math.min(...orbs.map(([, , x]) => x));
  assert.ok(spread > 40, `flying outwards, ${spread} pixels apart`);

  step(DEATH_STEPS - 20);
  assert.equal(scene.state, "playing");
  assert.equal(scene.room.index, 3);
  assert.deepEqual([scene.player.x, scene.player.y + scene.player.height], [33, 160], "standing at the checkpoint");
  assert.equal(scene.player.health, MAXIMUM_HEALTH);
  assert.equal(scene.player.appearing, true, "taking form in light");
});
