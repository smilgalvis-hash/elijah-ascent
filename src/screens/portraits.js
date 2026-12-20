import { kerubielSheet } from "../stages/kerubiel/kerubiel-sheet.js";
import { seraphielSheet } from "../stages/seraphiel/seraphiel-sheet.js";
import { gabrielSheet } from "../stages/gabriel/gabriel-sheet.js";
import { elijahSheet } from "../player/elijah-sheet.js";

/** Every portrait is a 48×48 frame (BR10.4). */
export const PORTRAIT_SIZE = 48;

/** Pastes `rows` over a blank 48×48 frame at a column and row, clipping what falls outside. */
function framed(rows, column, row) {
  const frame = Array.from({ length: PORTRAIT_SIZE }, () => Array(PORTRAIT_SIZE).fill("."));
  rows.forEach((line, y) => {
    [...line].forEach((pixel, x) => {
      const top = row + y;
      const left = column + x;
      if (pixel === "." || top < 0 || top >= PORTRAIT_SIZE || left < 0 || left >= PORTRAIT_SIZE) return;
      frame[top][left] = pixel;
    });
  });
  return frame.map((cells) => cells.join(""));
}

/** A copy of `rows` with each `{ x, y, rows }` patch written over it, transparent patch pixels included. */
function patched(rows, patches) {
  const cells = rows.map((line) => [...line]);
  for (const patch of patches) {
    patch.rows.forEach((line, y) => {
      [...line].forEach((pixel, x) => { cells[patch.y + y][patch.x + x] = pixel; });
    });
  }
  return cells.map((line) => line.join(""));
}

/** One angel's portrait sheet: its battle sprite framed, awake and with its eyes closed in peace. */
function angelPortrait(sheet, frameName, column, row, closedEyes) {
  const awake = sheet.frames[frameName];
  return {
    name: `${sheet.name}-portrait`,
    palette: sheet.palette,
    frameWidth: PORTRAIT_SIZE,
    frameHeight: PORTRAIT_SIZE,
    frames: {
      awake: framed(awake, column, row),
      peace: framed(patched(awake, closedEyes), column, row),
    },
  };
}

// A closed eye drawn as a soft downward curve, in each angel's own skin and outline.
const kerubielEye = ["999", "999", "191", "919"];
const gabrielEye = ["bbb", "bbb", "1b1", "b1b"];
const seraphielEye = ["44", "11"];

/**
 * The stage select's portraits (BR10.4), each in its owner's own palette: the three angels as their
 * battle sprites draw them, and Elijah. A cleared trial shows its angel at `peace`, eyes closed.
 *
 * `flipped` mirrors a portrait on the select, so all three angels turn towards the centre.
 */
export const PORTRAITS = Object.freeze({
  kerubiel: {
    sheet: angelPortrait(kerubielSheet, "stand", 4, 5, [{ x: 16, y: 10, rows: kerubielEye }, { x: 23, y: 10, rows: kerubielEye }]),
    flipped: false,
  },
  seraphiel: {
    sheet: angelPortrait(seraphielSheet, "hover", 4, 0, [{ x: 16, y: 10, rows: seraphielEye }, { x: 22, y: 10, rows: seraphielEye }]),
    flipped: true,
  },
  gabriel: {
    sheet: angelPortrait(gabrielSheet, "stand", 4, 0, [{ x: 19, y: 12, rows: gabrielEye }, { x: 26, y: 12, rows: gabrielEye }]),
    flipped: false,
  },
});

/** Elijah's portrait for the centre of the select, in his own white, gold and crimson. */
export const elijahPortraitSheet = {
  name: "elijah-portrait",
  palette: elijahSheet.palette,
  frameWidth: PORTRAIT_SIZE,
  frameHeight: PORTRAIT_SIZE,
  frames: { portrait: framed(elijahSheet.frames["idle-1"], 12, 10) },
};
