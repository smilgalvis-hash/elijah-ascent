import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";

/** The card is shown for two seconds before its stage starts. */
export const CARD_STEPS = 120;
/** Steps before the name begins to type, and per letter of it. */
const NAME_START = 14;
const STEPS_PER_NAME_LETTER = 3;
/** Steps after the name before the title begins, and per letter of it. */
const TITLE_DELAY = 6;
const STEPS_PER_TITLE_LETTER = 1;
/** Steps the band takes to sweep in from the right. */
const SWEEP_STEPS = 12;

const BAND = { top: 50, height: 124 };

/** Each angel's pose on its card, the colours of its band — the band, its light edge, its dark stripes — and of its words. */
export const CARD_LOOKS = Object.freeze({
  kerubiel: { frame: "spread", band: "#2a6a3a", edge: "#5ea24a", stripe: "#24583a", text: "#fff4a0", trial: "#c8f0a0" },
  seraphiel: { frame: "cry", band: "#8a1818", edge: "#e85020", stripe: "#701414", text: "#fff0a0", trial: "#f8c080" },
  gabriel: { frame: "herald-raise", band: "#1e2c80", edge: "#4a64c8", stripe: "#18226a", text: "#fff6c8", trial: "#b0c4ff" },
});

const centred = (text) => Math.floor((LOGICAL_WIDTH - text.length * 8) / 2);

/**
 * The trial card (W2.3): for two seconds before a stage, its angel stands in its pose on a band of its
 * colour while its name and title type out. `angel` is the stage's C8 definition and `trialTitle` the
 * stage's title.
 */
export class TrialCard {
  constructor({ angel, trialTitle }) {
    this.angel = angel;
    this.look = CARD_LOOKS[angel.id];
    this.name = angel.name.toUpperCase();
    this.title = angel.title.toUpperCase();
    this.trialTitle = trialTitle.toUpperCase();
    this.steps = 0;
  }

  update() {
    this.steps += 1;
  }

  get done() {
    return this.steps >= CARD_STEPS;
  }

  /** The name and the title as typed so far: the name first, the title after a pause. */
  typedLines() {
    const nameLetters = Math.max(0, Math.floor((this.steps - NAME_START) / STEPS_PER_NAME_LETTER));
    const titleStart = NAME_START + this.name.length * STEPS_PER_NAME_LETTER + TITLE_DELAY;
    const titleLetters = Math.max(0, Math.floor((this.steps - titleStart) / STEPS_PER_TITLE_LETTER));
    return [this.name.slice(0, nameLetters), this.title.slice(0, titleLetters)];
  }

  draw(screen) {
    const { look } = this;
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#05051a");
    const left = Math.round(LOGICAL_WIDTH * (1 - Math.min(1, this.steps / SWEEP_STEPS)));
    screen.fillRectangle(left, BAND.top, LOGICAL_WIDTH, BAND.height, look.band);
    for (let stripe = 0; stripe < LOGICAL_WIDTH + BAND.height; stripe += 16) {
      for (let row = 0; row < BAND.height; row += 4) {
        const x = left + stripe - row + ((this.steps / 2) % 16);
        if (x >= left && x < LOGICAL_WIDTH) screen.fillRectangle(x, BAND.top + row, 4, 4, look.stripe);
      }
    }
    screen.fillRectangle(left, BAND.top, LOGICAL_WIDTH, 3, look.edge);
    screen.fillRectangle(left, BAND.top + BAND.height - 3, LOGICAL_WIDTH, 3, look.edge);
    if (this.steps < SWEEP_STEPS) return;
    const { sheet } = this.angel;
    screen.drawSprite(sheet, look.frame, Math.floor((LOGICAL_WIDTH - sheet.frameWidth) / 2), BAND.top + 60 - sheet.frameHeight);
    const [name, title] = this.typedLines();
    screen.drawText(name, centred(this.name), BAND.top + 70, look.text);
    screen.drawText(title, centred(this.title), BAND.top + 86, "#ffffff");
    screen.drawText(this.trialTitle, centred(this.trialTitle), BAND.top + 106, look.trial);
  }
}
