import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { drawStars } from "./title-art.js";

/** Pixels the credits rise each step. */
export const SCROLL_SPEED = 0.4;
/** Pixels from one line of the credits to the next. */
export const LINE_HEIGHT = 12;
/** Where "THE END" comes to rest: the middle of the screen. */
export const REST_Y = Math.floor((LOGICAL_HEIGHT - 8) / 2);
/** Steps "PRESS START" is shown, then hidden, under "THE END". */
const BLINK_STEPS = 32;

const STYLE = { heading: "#f8d040", name: "#fff8e0", title: "#a8b0e0", note: "#d0c8b0", end: "#f8d040" };

/**
 * What the credits say, line by line (W3.2.4): the game's name, each angel with its title, the music,
 * how it was built, and "THE END". `angels` are C8 definitions; blank lines are spacing.
 */
export function creditLines(angels) {
  return [
    { text: "ELIJAH'S ASCENT", style: "heading" },
    { text: "", style: "note" },
    { text: "", style: "note" },
    ...angels.flatMap((angel) => [
      { text: angel.name.toUpperCase(), style: "name" },
      { text: angel.title.toUpperCase(), style: "title" },
      { text: "", style: "note" },
    ]),
    { text: "", style: "note" },
    { text: "MUSIC: ORIGINAL CHIPTUNE", style: "note" },
    { text: "", style: "note" },
    { text: "BUILT WITH NORMANDY", style: "note" },
    { text: "", style: "note" },
    { text: "", style: "note" },
    { text: "", style: "note" },
    { text: "THE END", style: "end" },
  ];
}

/**
 * The credits rolling up over a starfield until "THE END" rests mid-screen; then they wait for Start,
 * which `update` answers with `true`.
 */
export class Credits {
  constructor(angels) {
    this.lines = creditLines(angels);
    this.steps = 0;
  }

  /** How far the first line is from the screen's top: below the screen at first, rising to its rest. */
  get top() {
    const restTop = REST_Y - (this.lines.length - 1) * LINE_HEIGHT;
    return Math.max(restTop, Math.round(LOGICAL_HEIGHT - this.steps * SCROLL_SPEED));
  }

  get finished() {
    return this.top === REST_Y - (this.lines.length - 1) * LINE_HEIGHT;
  }

  /** Advances one step; answers whether Start was pressed once the credits are over. */
  update(input) {
    const wasFinished = this.finished;
    this.steps += 1;
    return wasFinished && input.pressed("start");
  }

  draw(screen) {
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#05051a");
    drawStars(screen, this.steps, "#8890c0");
    this.lines.forEach(({ text, style }, index) => {
      const y = this.top + index * LINE_HEIGHT;
      if (!text || y < -8 || y > LOGICAL_HEIGHT) return;
      screen.drawText(text, Math.floor((LOGICAL_WIDTH - text.length * 8) / 2), y, STYLE[style]);
    });
    if (this.finished && Math.floor(this.steps / BLINK_STEPS) % 2 === 0) {
      const prompt = "PRESS START";
      screen.drawText(prompt, Math.floor((LOGICAL_WIDTH - prompt.length * 8) / 2), REST_Y + 40, "#a8b0e0");
    }
  }
}
