import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { scenes } from "../engine/scenes.js";
import { audio as defaultAudio } from "../audio/audio.js";
import { aProphetWaits } from "../audio/songs/a-prophet-waits.js";
import {
  NAME_LETTERS, ASCENT_LETTERS, SKIES, drawLargeWord, drawSky, drawStars, drawMotes, drawHill, drawElijahOnHill,
} from "./title-art.js";

/** Steps the screen takes to fade to black once Start is pressed. */
export const FADE_STEPS = 30;
/** Steps "PRESS START" is shown, then hidden, as it blinks. */
export const BLINK_STEPS = 32;

export const PRESS_START = "PRESS START";
export const SOUND_NOTE = "PRESS ANY KEY FOR SOUND";

const centred = (text) => Math.floor((LOGICAL_WIDTH - text.length * 8) / 2);

/**
 * The `title` scene (W1): Elijah on his hill under a night sky of falling light, the game's name in
 * gold, and "PRESS START". Its song is asked for on entering, so it begins with the player's first
 * key press and not before (NFR7); until then a note says why the screen is silent.
 */
export class TitleScene {
  constructor({ audio = defaultAudio, changeScene = (id) => scenes.change(id) } = {}) {
    Object.assign(this, { audio, changeScene });
  }

  enter() {
    Object.assign(this, { steps: 0, fading: null });
    this.audio.playSong(aProphetWaits);
  }

  update(input) {
    this.steps += 1;
    if (this.fading !== null) {
      this.fading += 1;
      if (this.fading === FADE_STEPS) this.changeScene("stage-select");
      return;
    }
    if (input.pressed("start")) this.fading = 0;
  }

  /** Whether "PRESS START" shows on this step: steady while fading out, blinking before. */
  promptShown() {
    return this.fading !== null || Math.floor(this.steps / BLINK_STEPS) % 2 === 0;
  }

  draw(screen) {
    const sky = SKIES.night;
    drawSky(screen, sky);
    drawStars(screen, this.steps);
    drawMotes(screen, this.steps);
    drawLargeWord(screen, NAME_LETTERS, "ELIJAH'S", 26);
    drawLargeWord(screen, ASCENT_LETTERS, "ASCENT", 58, 4);
    drawHill(screen, sky);
    drawElijahOnHill(screen, this.steps);
    if (this.promptShown()) screen.drawText(PRESS_START, centred(PRESS_START), 180, "#f8d878");
    if (!this.audio.unlocked) screen.drawText(SOUND_NOTE, centred(SOUND_NOTE), 200, "#6870a0");
    if (this.fading !== null) {
      screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(0, 0, 0, ${Math.min(1, this.fading / FADE_STEPS)})`);
    }
  }

  exit() {}
}
