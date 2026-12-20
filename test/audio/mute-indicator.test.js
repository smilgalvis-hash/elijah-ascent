import { test } from "node:test";
import assert from "node:assert/strict";
import { MuteIndicator } from "../../src/audio/mute-indicator.js";

const recordingScreen = () => {
  const texts = [];
  return { texts, fillRectangle() {}, drawText(text) { texts.push(text); } };
};

test("MUTE shows for one second after muting, then goes", () => {
  const indicator = new MuteIndicator();
  indicator.show(true);
  for (let step = 0; step < 59; step += 1) indicator.update();
  const screen = recordingScreen();
  indicator.draw(screen);
  assert.deepEqual(screen.texts, ["MUTE"]);
  indicator.update();
  const later = recordingScreen();
  indicator.draw(later);
  assert.deepEqual(later.texts, []);
});

test("unmuting clears MUTE at once", () => {
  const indicator = new MuteIndicator();
  indicator.show(true);
  indicator.update();
  indicator.show(false);
  assert.equal(indicator.visible, false);
});
