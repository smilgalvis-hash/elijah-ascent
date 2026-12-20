import { test } from "node:test";
import assert from "node:assert/strict";
import { fontSheet, glyphFor } from "../../src/engine/pixel-font.js";
import { validateSheet } from "../../src/engine/sprite-sheet.js";

test("the font is a valid 8×8 sprite sheet", () => {
  assert.equal(fontSheet.frameWidth, 8);
  assert.equal(fontSheet.frameHeight, 8);
  assert.doesNotThrow(() => validateSheet(fontSheet));
});

test("the font covers letters, digits and the punctuation of the game's messages", () => {
  for (const character of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 :'.,!?-/") {
    assert.ok(fontSheet.frames[character], character);
  }
});

test("lower case draws as upper case and an unknown character as a question mark", () => {
  assert.equal(glyphFor("e"), "E");
  assert.equal(glyphFor("~"), "?");
});
