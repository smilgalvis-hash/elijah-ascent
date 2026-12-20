import { test } from "node:test";
import assert from "node:assert/strict";
import { drawHud, HEALTH_BAR, ENERGY_BAR } from "../../src/world/hud.js";

const recordingScreen = () => {
  const fills = [];
  return { fills, fillRectangle: (...call) => fills.push(call) };
};

const segmentsAt = (screen, barX) => screen.fills.filter(([x, , width, height]) => x === barX + 1 && width === 6 && height === 1);

test("the health bar is 28 segments at the top-left, filled from the bottom up to the health left", () => {
  const screen = recordingScreen();
  drawHud(screen, { health: 10, weaponId: "light-bolt" });
  const [background] = screen.fills;
  assert.deepEqual(background, [HEALTH_BAR.x, HEALTH_BAR.y, 8, 57, "#000000"]);
  const segments = segmentsAt(screen, HEALTH_BAR.x);
  assert.equal(segments.length, 10);
  assert.equal(segments[0][1], HEALTH_BAR.y + 55, "the first segment is the lowest");
  assert.equal(segments[9][1], HEALTH_BAR.y + 37);
});

test("the energy bar stands beside the health bar only while a power other than the Light Bolt is equipped", () => {
  const boltOnly = recordingScreen();
  drawHud(boltOnly, { health: 28, weaponId: "light-bolt", energy: 28 });
  assert.equal(segmentsAt(boltOnly, ENERGY_BAR.x).length, 0);
  const power = recordingScreen();
  drawHud(power, { health: 28, weaponId: "whirlwind", energy: 5 });
  assert.equal(segmentsAt(power, ENERGY_BAR.x).length, 5);
  assert.equal(segmentsAt(power, HEALTH_BAR.x).length, 28);
});
