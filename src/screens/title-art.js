import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { fontSheet } from "../engine/pixel-font.js";
import { elijahSheet, animationFrame } from "../player/elijah-sheet.js";
import { createSeededRandom, randomInteger } from "../angels/seeded-random.js";

const GLYPH_SIZE = 7;

/** The gold of the large letters, lightest at the top: index 1 is the outline, 2–6 the face. */
const LETTER_PALETTE = ["transparent", "#3a1c08", "#fff6c8", "#f8e078", "#f2c440", "#d89a28", "#a86a18"];
const LETTER_SHADOW = Object.freeze(LETTER_PALETTE.map((colour, index) => (index === 0 ? colour : "#06061a")));

/** The shade of a letter's face `fromTop` of the way down it. */
const shadeAt = (fromTop) => (fromTop < 0.15 ? "2" : fromTop < 0.4 ? "3" : fromTop < 0.65 ? "4" : fromTop < 0.85 ? "5" : "6");

/** One glyph of the pixel font, `scale` times larger, shaded top to bottom and outlined. */
function largeGlyph(rows, scale) {
  const size = GLYPH_SIZE * scale + 2;
  const cells = Array.from({ length: size }, () => Array(size).fill("."));
  for (let y = 0; y < GLYPH_SIZE; y += 1) {
    for (let x = 0; x < GLYPH_SIZE; x += 1) {
      if (rows[y][x] !== "1") continue;
      for (let dy = 0; dy < scale; dy += 1) {
        const row = 1 + y * scale + dy;
        for (let dx = 0; dx < scale; dx += 1) cells[row][1 + x * scale + dx] = shadeAt((row - 1) / (GLYPH_SIZE * scale));
      }
    }
  }
  const inked = (x, y) => cells[y]?.[x] !== undefined && !".1".includes(cells[y][x]);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (cells[y][x] !== ".") continue;
      const touches = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => inked(x + dx, y + dy)));
      if (touches) cells[y][x] = "1";
    }
  }
  return cells.map((line) => line.join(""));
}

/** The columns a glyph inks, so large letters are spaced by their shapes rather than their cells. */
function inkedColumns(rows) {
  const columns = [];
  for (let x = 0; x < GLYPH_SIZE; x += 1) if (rows.slice(0, GLYPH_SIZE).some((row) => row[x] === "1")) columns.push(x);
  return columns.length > 0 ? [columns[0], columns.at(-1)] : [0, 2];
}

/**
 * A C3 sheet of the pixel font's letters drawn `scale` times larger in shaded gold with a dark
 * outline, for the game's name; `spans` gives each letter's first and last inked column.
 */
export function largeLetters(scale, characters) {
  const frames = {};
  const spans = {};
  for (const character of new Set(characters)) {
    const rows = fontSheet.frames[character];
    frames[character] = largeGlyph(rows, scale);
    spans[character] = inkedColumns(rows);
  }
  const size = GLYPH_SIZE * scale + 2;
  return { name: `large-letters-${scale}`, palette: LETTER_PALETTE, frameWidth: size, frameHeight: size, frames, scale, spans };
}

/** How wide `text` is in `letters`, `gap` pixels apart. */
function wordWidth(letters, text, gap) {
  return [...text].reduce((width, character) => {
    const [first, last] = letters.spans[character];
    return width + (last - first + 1) * letters.scale + gap;
  }, -gap) + 2;
}

/** Draws `text` in large letters centred across the screen at `y`, over a drop shadow. */
export function drawLargeWord(screen, letters, text, y, gap = letters.scale) {
  let x = Math.floor((LOGICAL_WIDTH - wordWidth(letters, text, gap)) / 2);
  for (const character of text) {
    const [first, last] = letters.spans[character];
    const left = x - first * letters.scale;
    screen.drawSprite(letters, character, left + 2, y + 2, { palette: LETTER_SHADOW });
    screen.drawSprite(letters, character, left, y);
    x += (last - first + 1) * letters.scale + gap;
  }
}

/** The two words of the title, "ELIJAH'S" the larger. */
export const NAME_LETTERS = largeLetters(3, "ELIJAH'S");
export const ASCENT_LETTERS = largeLetters(2, "ASCENT");

/** The two skies the hill stands under: the title's night and the ending's dawn, top band first. */
export const SKIES = Object.freeze({
  night: { bands: ["#060618", "#0a0a26", "#0e1032", "#141640", "#1a1c4e", "#22245c"], ridge: "#0c0e2a", hill: "#0a0c1e", rim: "#1c2446" },
  dawn: { bands: ["#3a2a66", "#5a3a7a", "#8a4e86", "#c06a88", "#e89282", "#f8c08a"], ridge: "#7a4a78", hill: "#3a2a46", rim: "#6a4a64" },
});

const SKY_BAND_HEIGHT = 26;

/** Fills the screen with a sky's bands, the lightest at the horizon. */
export function drawSky(screen, sky, shiftY = 0) {
  screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, sky.bands.at(-1));
  sky.bands.forEach((colour, band) => {
    screen.fillRectangle(0, band * SKY_BAND_HEIGHT + shiftY, LOGICAL_WIDTH, SKY_BAND_HEIGHT, colour);
  });
}

/** Seeded stars, the same every time the title is shown. */
export const STARS = (() => {
  const random = createSeededRandom(1717);
  return Array.from({ length: 48 }, () => ({
    x: randomInteger(random, 2, LOGICAL_WIDTH - 3), y: randomInteger(random, 2, 150), phase: randomInteger(random, 0, 89),
  }));
})();

/** Twinkling stars, each bright for part of its own cycle. */
export function drawStars(screen, steps, colour = "#c8d0ff") {
  for (const star of STARS) {
    const bright = (steps + star.phase) % 90 < 30;
    screen.fillRectangle(star.x, star.y, 1, 1, bright ? "#ffffff" : colour);
    if (bright && star.phase % 3 === 0) {
      screen.fillRectangle(star.x - 1, star.y, 3, 1, colour);
      screen.fillRectangle(star.x, star.y - 1, 1, 3, colour);
    }
  }
}

const MOTES = (() => {
  const random = createSeededRandom(2207);
  return Array.from({ length: 30 }, () => ({
    x: randomInteger(random, 0, LOGICAL_WIDTH - 1), y: randomInteger(random, 0, LOGICAL_HEIGHT + 7),
    speed: 0.15 + random() * 0.25, phase: randomInteger(random, 0, 199), size: random() < 0.3 ? 2 : 1,
  }));
})();

/** Where a mote of light is `steps` into the title: falling slowly and swaying as it falls. */
export function motePosition(mote, steps) {
  const span = LOGICAL_HEIGHT + 8;
  const y = ((mote.y + steps * mote.speed) % span) - 4;
  const x = mote.x + Math.round(3 * Math.sin((steps + mote.phase) / 40));
  return { x, y: Math.floor(y) };
}

/** The slowly falling motes of light of the title's sky. */
export function drawMotes(screen, steps) {
  for (const mote of MOTES) {
    const { x, y } = motePosition(mote, steps);
    screen.fillRectangle(x, y, mote.size, mote.size, mote.size === 2 ? "#fff0b0" : "#f8d878");
  }
}

/** Where the hill's crest is, and so where Elijah's feet are. */
export const HILL_CREST = Object.freeze({ x: 128, y: 152 });
export const ELIJAH_ON_HILL = Object.freeze({ x: HILL_CREST.x - elijahSheet.frameWidth / 2, y: HILL_CREST.y - elijahSheet.frameHeight + 1 });

/** The height of the hill's surface at column `x`: a broad mound under the crest. */
export function hillTop(x) {
  const fromCrest = (x - HILL_CREST.x) / 92;
  return Math.round(HILL_CREST.y + 46 * fromCrest * fromCrest);
}

/** The far ridge and the hill, `dropY` pixels lower as the ending rises away from them. */
export function drawHill(screen, sky, dropY = 0) {
  for (let x = 0; x < LOGICAL_WIDTH; x += 4) {
    const ridge = 160 + Math.round(6 * Math.sin(x / 23) + 4 * Math.sin(x / 9)) + dropY;
    screen.fillRectangle(x, ridge, 4, LOGICAL_HEIGHT - ridge, sky.ridge);
  }
  for (let x = 0; x < LOGICAL_WIDTH; x += 2) {
    const top = hillTop(x) + dropY;
    if (top >= LOGICAL_HEIGHT) continue;
    screen.fillRectangle(x, top, 2, LOGICAL_HEIGHT - top, sky.hill);
    screen.fillRectangle(x, top, 2, 1, sky.rim);
  }
}

/**
 * The loose end of Elijah's crimson mantle, in his own palette, as it lifts and falls in the wind
 * behind his back on the hill.
 */
export const mantleSheet = {
  name: "elijah-mantle",
  palette: elijahSheet.palette,
  frameWidth: 7,
  frameHeight: 8,
  frames: {
    "stir-1": ["......1", ".....1d", "....1dc", "...1dcc", "...1dcc", "....1dc", ".....1d", "......1"],
    "stir-2": [".....11", "...11dc", "..1ddcc", ".1ddccc", "..1dccc", "...1dcc", "....1dc", ".....11"],
    "stir-3": ["......1", "....11d", "..11dcc", "11ddccc", ".1ddccc", "..11dcc", "....1dc", ".....11"],
  },
  animations: { stir: { frames: ["stir-1", "stir-2", "stir-3", "stir-2"], ticksPerFrame: 14, loop: true } },
};

/** Elijah standing on the hill, his mantle stirring behind him, `dropY` lower as the hill falls away. */
export function drawElijahOnHill(screen, steps, dropY = 0) {
  const { frames, ticksPerFrame } = mantleSheet.animations.stir;
  const stir = frames[Math.floor(steps / ticksPerFrame) % frames.length];
  screen.drawSprite(mantleSheet, stir, ELIJAH_ON_HILL.x - 3, ELIJAH_ON_HILL.y + 20 + dropY);
  screen.drawSprite(elijahSheet, animationFrame(elijahSheet.animations.idle, steps), ELIJAH_ON_HILL.x, ELIJAH_ON_HILL.y + dropY);
}
