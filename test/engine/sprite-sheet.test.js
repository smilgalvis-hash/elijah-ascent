import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSheet, paletteIndex, frameNames } from "../../src/engine/sprite-sheet.js";

const goodSheet = () => ({
  name: "test-sheet",
  palette: ["transparent", "#000000", "#ffffff"],
  frameWidth: 3,
  frameHeight: 2,
  frames: {
    "idle-1": ["1.2", ".1."],
    "idle-2": ["2.1", ".2."],
  },
});

test("a well-formed sheet validates", () => {
  assert.doesNotThrow(() => validateSheet(goodSheet()));
});

test("a row of the wrong length names the sheet, frame and row", () => {
  const sheet = goodSheet();
  sheet.frames["idle-2"] = ["2.1", ".2"];
  assert.throws(() => validateSheet(sheet), (error) => {
    assert.match(error.message, /test-sheet/);
    assert.match(error.message, /idle-2/);
    assert.match(error.message, /row 2/);
    return true;
  });
});

test("a pixel outside the palette names the sheet, frame and row", () => {
  const sheet = goodSheet();
  sheet.frames["idle-1"] = ["1.3", ".1."];
  assert.throws(() => validateSheet(sheet), (error) => {
    assert.match(error.message, /test-sheet/);
    assert.match(error.message, /idle-1/);
    assert.match(error.message, /row 1/);
    assert.match(error.message, /"3"/);
    return true;
  });
});

test("a character that is no palette index is refused", () => {
  const sheet = goodSheet();
  sheet.frames["idle-1"] = ["1.x", ".1."];
  assert.throws(() => validateSheet(sheet), /test-sheet.*idle-1.*row 1/);
});

test("a frame with the wrong number of rows names the sheet and frame", () => {
  const sheet = goodSheet();
  sheet.frames["idle-1"] = ["1.2"];
  assert.throws(() => validateSheet(sheet), /test-sheet.*idle-1.*row 2/);
});

test("a sheet without a name is still identified", () => {
  const sheet = goodSheet();
  delete sheet.name;
  sheet.frames["idle-1"] = ["1.", ".1."];
  assert.throws(() => validateSheet(sheet, "named-by-caller"), /named-by-caller.*idle-1.*row 1/);
});

test("'.' is transparent and '1'–'f' index the palette", () => {
  assert.equal(paletteIndex("."), 0);
  assert.equal(paletteIndex("1"), 1);
  assert.equal(paletteIndex("f"), 15);
  assert.equal(paletteIndex("g"), -1);
});

test("tiles are addressed by the order their frames are declared", () => {
  assert.deepEqual(frameNames(goodSheet()), ["idle-1", "idle-2"]);
});
