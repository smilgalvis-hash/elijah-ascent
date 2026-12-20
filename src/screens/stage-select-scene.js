import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { scenes } from "../engine/scenes.js";
import { progress as defaultProgress } from "../engine/progress.js";
import { audio as defaultAudio } from "../audio/audio.js";
import { jingles } from "../audio/songs/index.js";
import { threeTrials } from "../audio/songs/three-trials.js";
import { stages as defaultStages } from "../stages/index.js";
import { iconSheet } from "../combat/power-sprites.js";
import { ANGEL_IDS, GATES, DIRECTIONS, startingSlot, moveCursor } from "./select-cursor.js";
import { PORTRAITS, PORTRAIT_SIZE, elijahPortraitSheet } from "./portraits.js";
import { TrialCard, CARD_LOOKS } from "./trial-card.js";
import { drawStars } from "./title-art.js";
import { drawGates } from "./heaven-art.js";

/** The powers Elijah's portrait shows an icon for, in table order. */
export const POWER_ICONS = Object.freeze(["whirlwind", "living-coal", "trumpet-call"]);
/** Steps the select takes to fade in from black. */
const FADE_STEPS = 16;

const COLUMN_CENTRES = [50, 128, 206];
const ROW_TOPS = [4, 78, 150];
const FRAME_SIZE = PORTRAIT_SIZE + 4;
const GOLD = "#e8b840";
const GOLD_LIGHT = "#fff6a8";
const GOLD_DARK = "#8a6018";
const ORNAMENT = "#4a5a9a";

/**
 * Seeds C9 progress from `?cleared=<id,id>` (BR10.6): each named trial is cleared and its power
 * granted for this tab's session, so any state of the select can be opened from a URL.
 */
export function seedProgressFromQuery(search, progress = defaultProgress, stages = defaultStages) {
  const listed = new URLSearchParams(search).get("cleared");
  if (!listed) return [];
  const cleared = listed.split(",").map((id) => id.trim()).filter((id) => ANGEL_IDS.includes(id));
  for (const id of cleared) {
    progress.clearTrial(id);
    progress.grantPower(stages[id].angel.power);
  }
  return cleared;
}

/** A trial's name in two lines under its frame: all but its last word, then its last word. */
export function labelLines(trialTitle) {
  const words = trialTitle.toUpperCase().split(" ");
  return words.length > 1 ? [words.slice(0, -1).join(" "), words.at(-1)] : [words[0]];
}

/** The top-left of the 52×52 frame in grid column `column` and row `row`. */
const frameAt = (column, row) => ({ x: COLUMN_CENTRES[column] - FRAME_SIZE / 2, y: ROW_TOPS[row] });
const SLOT_FRAMES = {
  kerubiel: frameAt(0, 0), seraphiel: frameAt(2, 0), gabriel: frameAt(1, 2), [GATES]: frameAt(1, 1),
};
const EMPTY_FRAMES = [frameAt(1, 0), frameAt(0, 1), frameAt(2, 1), frameAt(0, 2), frameAt(2, 2)];

/**
 * The `stage-select` scene (W2, W3.1): the three angels' portraits around Elijah's on a starry field,
 * and a cursor that moves among them. A choice shows its trial card, then starts its stage. What is
 * cleared, which powers Elijah holds and whether the centre is the Gates of Heaven all come from C9
 * progress alone (BR10.1); Escape goes back to the title.
 */
export class StageSelectScene {
  constructor({
    audio = defaultAudio, progress = defaultProgress, stages = defaultStages,
    changeScene = (id, parameters) => scenes.change(id, parameters),
  } = {}) {
    Object.assign(this, { audio, progress, stages, changeScene });
  }

  enter() {
    Object.assign(this, { cursor: startingSlot(this.progress), steps: 0, card: null, leaving: false });
    this.audio.playSong(threeTrials);
    if (this.gatesOpen) this.audio.playEffect("gate-open");
  }

  get gatesOpen() {
    return this.progress.allTrialsCleared();
  }

  update(input) {
    if (this.leaving) return;
    this.steps += 1;
    if (this.card) {
      this.card.update();
      if (!this.card.done) return;
      this.leaving = true;
      this.changeScene("stage", { stageId: this.card.angel.id });
      return;
    }
    if (input.pressed("back")) {
      this.leaving = true;
      this.changeScene("title");
      return;
    }
    if (input.pressed("start") || input.pressed("jump")) {
      this.choose();
      return;
    }
    for (const direction of DIRECTIONS) {
      if (!input.pressed(direction)) continue;
      const next = moveCursor(this.cursor, direction, this.progress);
      if (next === this.cursor) continue;
      this.cursor = next;
      this.audio.playEffect("select");
    }
  }

  choose() {
    if (this.cursor === GATES) {
      this.leaving = true;
      this.changeScene("heaven");
      return;
    }
    const stage = this.stages[this.cursor];
    this.card = new TrialCard({ angel: stage.angel, trialTitle: stage.title });
    this.audio.playJingle(jingles["stage-start"]);
  }

  draw(screen) {
    if (this.card) {
      this.card.draw(screen);
      return;
    }
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#0c1440");
    screen.fillRectangle(0, 112, LOGICAL_WIDTH, LOGICAL_HEIGHT - 112, "#101a4c");
    drawStars(screen, this.steps, "#7080c8");
    for (const frame of EMPTY_FRAMES) drawEmptyFrame(screen, frame);
    for (const id of ANGEL_IDS) this.drawAngel(screen, id);
    this.drawCentre(screen);
    this.drawCursor(screen);
    if (this.steps < FADE_STEPS) {
      screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(0, 0, 0, ${1 - this.steps / FADE_STEPS})`);
    }
  }

  drawAngel(screen, id) {
    const frame = SLOT_FRAMES[id];
    const cleared = this.progress.isCleared(id);
    const look = CARD_LOOKS[id];
    drawFrame(screen, frame, look.band, look.stripe);
    const { sheet, flipped } = PORTRAITS[id];
    screen.drawSprite(sheet, cleared ? "peace" : "awake", frame.x + 2, frame.y + 2, { flipped });
    if (cleared) drawSeal(screen, frame);
    labelLines(this.stages[id].title).forEach((text, line) => {
      const x = frame.x + FRAME_SIZE / 2 - (text.length * 8) / 2;
      screen.drawText(text, Math.round(x), frame.y + FRAME_SIZE + 5 + line * 8, cleared ? "#c8b070" : "#e8ecff");
    });
  }

  drawCentre(screen) {
    const frame = SLOT_FRAMES[GATES];
    if (this.gatesOpen) {
      drawFrame(screen, frame, "#fff8e0", "#f0e8d8");
      const glow = 0.5 + 0.5 * Math.sin(this.steps / 12);
      drawGates(screen, frame.x + 2, frame.y + 2, PORTRAIT_SIZE, PORTRAIT_SIZE, { openness: 0, glow });
      return;
    }
    drawFrame(screen, frame, "#2a1c48", "#3a2858");
    screen.drawSprite(elijahPortraitSheet, "portrait", frame.x + 2, frame.y + 2);
    const held = POWER_ICONS.filter((power) => this.progress.ownsPower(power));
    const left = frame.x + FRAME_SIZE / 2 - (held.length * 12 - 4) / 2;
    held.forEach((power, index) => {
      screen.fillRectangle(left + index * 12 - 1, frame.y + FRAME_SIZE + 3, 10, 10, "#2a1830");
      screen.drawSprite(iconSheet, power, left + index * 12, frame.y + FRAME_SIZE + 4);
    });
  }

  drawCursor(screen) {
    const frame = SLOT_FRAMES[this.cursor];
    const bright = Math.sin(this.steps / 6) > 0;
    const colour = bright ? GOLD_LIGHT : GOLD;
    const size = FRAME_SIZE + 4;
    const [x, y] = [frame.x - 2, frame.y - 2];
    screen.fillRectangle(x, y, size, 2, colour);
    screen.fillRectangle(x, y + size - 2, size, 2, colour);
    screen.fillRectangle(x, y, 2, size, colour);
    screen.fillRectangle(x + size - 2, y, 2, size, colour);
    for (const [cornerX, cornerY] of [[x - 2, y - 2], [x + size - 4, y - 2], [x - 2, y + size - 4], [x + size - 4, y + size - 4]]) {
      screen.fillRectangle(cornerX, cornerY, 6, 6, colour);
    }
  }

  exit() {}
}

/** A gilt frame with a portrait's background inside, darker in its lower part. */
function drawFrame(screen, frame, background, lower) {
  screen.fillRectangle(frame.x, frame.y, FRAME_SIZE, FRAME_SIZE, GOLD_DARK);
  screen.fillRectangle(frame.x + 1, frame.y + 1, FRAME_SIZE - 2, FRAME_SIZE - 2, GOLD);
  screen.fillRectangle(frame.x + 2, frame.y + 2, PORTRAIT_SIZE, PORTRAIT_SIZE, background);
  screen.fillRectangle(frame.x + 2, frame.y + 2 + PORTRAIT_SIZE - 14, PORTRAIT_SIZE, 14, lower);
}

/** An ornamental empty frame: a blue-silver border, corner studs and a small star at its heart. */
function drawEmptyFrame(screen, frame) {
  screen.fillRectangle(frame.x, frame.y, FRAME_SIZE, FRAME_SIZE, ORNAMENT);
  screen.fillRectangle(frame.x + 2, frame.y + 2, PORTRAIT_SIZE, PORTRAIT_SIZE, "#0a1034");
  for (const [dx, dy] of [[0, 0], [FRAME_SIZE - 4, 0], [0, FRAME_SIZE - 4], [FRAME_SIZE - 4, FRAME_SIZE - 4]]) {
    screen.fillRectangle(frame.x + dx, frame.y + dy, 4, 4, "#8898d0");
  }
  const centreX = frame.x + FRAME_SIZE / 2;
  const centreY = frame.y + FRAME_SIZE / 2;
  screen.fillRectangle(centreX - 1, centreY - 5, 2, 10, "#3a4888");
  screen.fillRectangle(centreX - 5, centreY - 1, 10, 2, "#3a4888");
  screen.fillRectangle(centreX - 1, centreY - 1, 2, 2, "#8898d0");
}

/** The gold "CLEARED" seal: a ribbon across the lower part of a cleared trial's portrait. */
function drawSeal(screen, frame) {
  const width = 64;
  const x = frame.x + FRAME_SIZE / 2 - width / 2;
  const y = frame.y + 34;
  screen.fillRectangle(x - 2, y + 2, width + 4, 12, "#4a2808");
  screen.fillRectangle(x, y, width, 12, GOLD_DARK);
  screen.fillRectangle(x + 1, y + 1, width - 2, 10, GOLD);
  screen.fillRectangle(x + 1, y + 1, width - 2, 2, GOLD_LIGHT);
  screen.drawText("CLEARED", x + 4, y + 3, "#4a2808");
}
