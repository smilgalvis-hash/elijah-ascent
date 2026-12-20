import { test } from "node:test";
import assert from "node:assert/strict";
import { WeaponMenu } from "../../src/combat/weapon-menu.js";
import { StageScene } from "../../src/world/stage-scene.js";
import { Input } from "../../src/engine/input.js";
import { iconSheet } from "../../src/combat/power-sprites.js";
import { readBootParameters } from "../../src/engine/boot-parameters.js";

const recordingScreen = () => {
  const screen = { fills: [], sprites: [], texts: [] };
  screen.fillRectangle = (...call) => screen.fills.push(call);
  screen.drawTile = () => {};
  screen.drawSprite = (...call) => screen.sprites.push(call);
  screen.drawText = (...call) => screen.texts.push(call);
  return screen;
};

const press = (input, key) => {
  input.keyDown(key);
  input.step();
  input.keyUp(key);
  return input;
};
const idle = (input) => {
  input.step();
  return input;
};

const owning = (...powers) => (id) => id === "light-bolt" || powers.includes(id);

test("the menu lists the owned weapons with icon, name and energy bar, the cursor on the equipped one", () => {
  const player = { weaponId: "trumpet-call", energies: { whirlwind: 28, "living-coal": 0, "trumpet-call": 9 } };
  const menu = new WeaponMenu({ player, ownsPower: owning("whirlwind", "trumpet-call") });
  assert.deepEqual(menu.weapons, ["light-bolt", "whirlwind", "trumpet-call"]);
  assert.equal(menu.chosen, "trumpet-call");
  const screen = recordingScreen();
  menu.draw(screen);
  assert.deepEqual(screen.texts.map(([text]) => text), ["PAUSE", "LIGHT BOLT", "WHIRLWIND", "TRUMPET CALL"]);
  assert.deepEqual(screen.sprites.map(([sheet, frame]) => [sheet, frame]), menu.weapons.map((id) => [iconSheet, id]));
  const segments = (rowY) => screen.fills.filter(([, y, width, height]) => y === rowY + 1 && width === 1 && height === 6).length;
  const rows = screen.texts.slice(1).map(([, , y]) => y);
  assert.deepEqual(rows.map(segments), [28, 28, 9], "the Light Bolt's bar is always full");
  assert.equal(screen.texts[3][3], "#f2c440", "the equipped weapon's name is marked in gold");
});

test("FR11 — up and down move the cursor with `select`, wrapping; Enter chooses and Escape chooses nothing", () => {
  const effects = [];
  const player = { weaponId: "light-bolt", energies: {} };
  const menu = new WeaponMenu({ player, ownsPower: owning("whirlwind"), playEffect: (name) => effects.push(name) });
  const input = new Input();
  assert.equal(menu.update(press(input, "ArrowDown")), null);
  assert.equal(menu.chosen, "whirlwind");
  menu.update(press(input, "ArrowDown"));
  assert.equal(menu.chosen, "light-bolt", "it wraps");
  menu.update(press(input, "ArrowUp"));
  assert.deepEqual(effects, ["select", "select", "select"]);
  assert.deepEqual(menu.update(press(input, "Enter")), { weaponId: "whirlwind" });
  assert.deepEqual(menu.update(press(input, "Escape")), { weaponId: null });
});

const playTestStage = (powers, steps = 40) => {
  const effects = [];
  const audio = { playSong() {}, playJingle() {}, stopSong() {}, playEffect: (name) => effects.push(name) };
  const scene = new StageScene({ audio, random: () => 0.5, progress: { ownsPower: (id) => id === "light-bolt" } });
  scene.enter({ stageId: "test", powers });
  const input = new Input();
  for (let step = 0; step < steps; step += 1) scene.update(idle(input));
  effects.length = 0;
  return { scene, input, effects };
};

test("BR5.4 — Enter pauses: nothing moves and no timer runs until the menu closes", () => {
  const { scene, input } = playTestStage("all");
  scene.update(press(input, "Enter"));
  assert.equal(scene.state, "paused");
  const platform = scene.world.entities.find((entity) => entity.solidTop);
  const before = { platform: platform.x, player: [scene.player.x, scene.player.y], fade: scene.fadeIn };
  input.keyDown("ArrowRight");
  for (let step = 0; step < 60; step += 1) scene.update(idle(input));
  input.keyUp("ArrowRight");
  assert.equal(platform.x, before.platform);
  assert.deepEqual([scene.player.x, scene.player.y], before.player);
  assert.equal(scene.fadeIn, before.fade);
  const screen = recordingScreen();
  scene.draw(screen);
  assert.ok(screen.texts.some(([text]) => text === "PAUSE"), "the menu is drawn over the stage");
});

test("BR5.4 — a pause inside the fade-in still shows the menu: no fill is drawn after the PAUSE text", () => {
  const { scene, input } = playTestStage("all", 1);
  scene.update(press(input, "Enter"));
  for (let step = 0; step < 60; step += 1) scene.update(idle(input));
  assert.equal(scene.state, "paused");
  assert.ok(scene.fadeIn > 0, "the fade-in is frozen part way");
  const order = [];
  const screen = recordingScreen();
  screen.fillRectangle = (...call) => order.push(["fill", call[4]]);
  screen.drawText = (text) => order.push(["text", text]);
  scene.draw(screen);
  const pause = order.findIndex(([kind, value]) => kind === "text" && value === "PAUSE");
  assert.ok(pause >= 0, "the menu is drawn");
  const blackAfter = order.slice(pause).filter(([kind, colour]) => kind === "fill" && String(colour).startsWith("rgba(0, 0, 0"));
  assert.deepEqual(blackAfter, [], "the fade overlay is drawn beneath the menu");
});

test("W1 — Enter in the menu equips the choice and resumes; Escape resumes unchanged", () => {
  const { scene, input, effects } = playTestStage("all");
  scene.update(press(input, "Enter"));
  scene.update(press(input, "ArrowDown"));
  scene.update(press(input, "ArrowDown"));
  scene.update(press(input, "Enter"));
  assert.equal(scene.state, "playing");
  assert.equal(scene.player.weaponId, "living-coal");
  assert.deepEqual(effects, ["select", "select", "weapon-switch"]);
  scene.update(press(input, "Enter"));
  scene.update(press(input, "ArrowUp"));
  scene.update(press(input, "Escape"));
  assert.equal(scene.state, "playing");
  assert.equal(scene.player.weaponId, "living-coal");
});

test("W2 — `powers=all` lends the stage every power without recording any in progress", () => {
  assert.deepEqual(readBootParameters("?stage=test&powers=all"), { sceneId: "stage", parameters: { stageId: "test", powers: "all" } });
  assert.deepEqual(readBootParameters("?stage=test"), { sceneId: "stage", parameters: { stageId: "test" } });
  const lent = playTestStage("all");
  assert.equal(lent.scene.player.ownsPower("trumpet-call"), true);
  assert.equal(lent.scene.progress.ownsPower("trumpet-call"), false, "progress is untouched");
  const plain = playTestStage(undefined);
  assert.equal(plain.scene.player.ownsPower("trumpet-call"), false);
});
