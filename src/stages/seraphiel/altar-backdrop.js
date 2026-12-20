import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../../engine/screen.js";

const HALL = [["#1c0c14", 0], ["#24101a", 56], ["#2c1220", 104], ["#36141f", 148], ["#401824", 184]];
const GLOW = [["#5c1c28", 200], ["#8c1c24", 212], ["#a83038", 219]];
const COLUMN_SPACING = 64;
const COLUMN_WIDTH = 14;
const EMBERS = 24;
const EMBER_COLOURS = ["#f8a030", "#e85020", "#fff0a0"];

/** A number in [0, 1) that is always the same for the same seed: an ember's fixed place. */
const scatter = (seed) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

const wrap = (value, span) => ((value % span) + span) % span;

/**
 * The Burning Altar's hall behind the play: crimson darkness over the glow of molten light, a row
 * of far carved columns sliding at a quarter of the camera's pace, and embers drifting upward at
 * half of it.
 */
export const altarBackdrop = {
  steps: 0,

  draw(screen, camera) {
    this.steps += 1;
    HALL.forEach(([colour, top], band) => {
      const bottom = HALL[band + 1]?.[1] ?? LOGICAL_HEIGHT;
      screen.fillRectangle(0, top, LOGICAL_WIDTH, bottom - top, colour);
    });
    for (const [colour, top] of GLOW) screen.fillRectangle(0, top, LOGICAL_WIDTH, LOGICAL_HEIGHT - top, colour);
    this.drawColumns(screen, camera);
    this.drawEmbers(screen, camera);
  },

  drawColumns(screen, camera) {
    const shift = wrap(camera.travelX * 0.25, COLUMN_SPACING);
    for (let x = -shift; x < LOGICAL_WIDTH; x += COLUMN_SPACING) {
      screen.fillRectangle(x + 18, 24, COLUMN_WIDTH, 176, "#2a0e18");
      screen.fillRectangle(x + 20, 24, 3, 176, "#34121e");
      screen.fillRectangle(x + 15, 20, COLUMN_WIDTH + 6, 6, "#5a3a18");
      screen.fillRectangle(x + 15, 196, COLUMN_WIDTH + 6, 4, "#5a3a18");
    }
  },

  drawEmbers(screen, camera) {
    for (let ember = 0; ember < EMBERS; ember += 1) {
      const rise = 0.25 + scatter(ember + 0.5) * 0.5;
      const x = wrap(scatter(ember) * LOGICAL_WIDTH - camera.travelX * 0.5 + Math.sin((this.steps + ember * 40) / 30) * 4, LOGICAL_WIDTH);
      const y = wrap(scatter(ember + 0.25) * LOGICAL_HEIGHT - this.steps * rise - camera.travelY * 0.5, LOGICAL_HEIGHT);
      const size = ember % 5 === 0 ? 2 : 1;
      screen.fillRectangle(x, y, size, size, EMBER_COLOURS[ember % EMBER_COLOURS.length]);
    }
  },
};
