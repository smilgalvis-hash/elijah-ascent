import { test } from "node:test";
import assert from "node:assert/strict";
import { stages } from "../../src/stages/index.js";
import { testStage } from "../../src/stages/test/test-stage.js";
import { testTileset } from "../../src/stages/test/test-tileset.js";
import { walkerSheet } from "../../src/stages/test/test-entities.js";
import { validateStage } from "../../src/world/rooms.js";
import { BEHAVIOURS } from "../../src/world/tile-map.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";
import { songs } from "../../src/audio/songs/index.js";

test("the test stage is registered as `test` and is a valid C5 stage of five rooms", () => {
  assert.equal(stages.test, testStage);
  const rooms = validateStage(testStage);
  assert.equal(rooms.length, 5);
});

test("the test stage uses every tile behaviour, and a tile character of its own", () => {
  const used = new Set();
  for (const room of validateStage(testStage)) {
    for (const row of room.rows) for (const character of row) used.add(room.types[character].behaviour);
  }
  assert.deepEqual([...used].sort(), [...BEHAVIOURS].sort());
  assert.ok(testStage.rooms.some((room) => room.tiles.some((row) => row.includes("%"))));
});

test("the test stage has a moving platform, a push zone, a launch pad, a backdrop, a checkpoint and a song", () => {
  const types = testStage.spawns.map((spawn) => spawn.type);
  for (const type of ["platform", "push-zone", "launch-pad"]) assert.equal(types.filter((t) => t === type).length, 1, type);
  assert.equal(typeof testStage.backdrop.draw, "function");
  assert.equal(testStage.checkpoint.room, 3);
  assert.ok(Object.values(songs).includes(testStage.song));
});

test("the test stage climbs up through one exit that can be fallen back down", () => {
  const ups = testStage.rooms.flatMap((room, index) => (room.exits.up === undefined ? [] : [[index, room.exits.up]]));
  assert.equal(ups.length, 1);
  const [[below, above]] = ups;
  assert.equal(testStage.rooms[above].exits.down, below);
});

test("the test stage's sheets are valid and keep to 15 colours plus transparency", () => {
  for (const sheet of [testTileset, walkerSheet]) {
    assert.doesNotThrow(() => validateSheet(sheet));
    assert.ok(sheet.palette.length <= 16, sheet.name);
  }
});
