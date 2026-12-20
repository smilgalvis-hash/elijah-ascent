import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { scenes } from "../engine/scenes.js";
import { audio as defaultAudio } from "../audio/audio.js";
import { jingles } from "../audio/songs/index.js";
import { WEAPONS } from "../combat/weapons.js";
import { elijahSheet, paletteFor } from "../player/elijah-sheet.js";
import { createSeededRandom, randomInteger } from "./seeded-random.js";

/** Steps the scene waits before returning on its own: six seconds. */
export const RETURN_STEPS = 360;
/** Steps each letter of the announcement and the hint takes to type. */
export const STEPS_PER_LETTER = 3;
/** Steps between the announcement's last letter and the hint's first. */
export const HINT_DELAY = 30;

/** The one-line hint under each power's announcement: the angel it beats, told as a riddle. */
export const POWER_HINTS = Object.freeze({
  whirlwind: "THE WIND THAT SCATTERS FLAME.",
  "living-coal": "THE EMBER THAT SEARS THE HORN.",
  "trumpet-call": "THE CALL THAT SHATTERS GALES.",
});

const SKY = [["#24160a", 0], ["#3e2810", 36], ["#5e3e14", 72], ["#86601c", 108], ["#b08428", 144], ["#d8aa3c", 176], ["#f0c858", 204]];
const STARS = (() => {
  const random = createSeededRandom(4021);
  return Array.from({ length: 36 }, () => {
    const x = randomInteger(random, 4, LOGICAL_WIDTH - 6);
    const row = randomInteger(random, 4, 100);
    // Clear of the two lines of text.
    return { x, y: row < 44 ? row : row + 46, phase: randomInteger(random, 0, 59) };
  });
})();
const ELIJAH_X = (LOGICAL_WIDTH - elijahSheet.frameWidth) / 2;
const ELIJAH_Y = 132;
const ANNOUNCEMENT_Y = 52;
const HINT_Y = 72;

const centred = (text) => Math.floor((LOGICAL_WIDTH - text.length * 8) / 2);

/** What the scene says for `power`: the announcement and the hint, or that there was nothing to give. */
export function announcementFor(power) {
  const weapon = WEAPONS.find((candidate) => candidate.id === power && candidate.id !== "light-bolt");
  if (!weapon) return { announcement: "NO POWER RECEIVED.", hint: "THIS ANGEL HAD NONE TO GIVE." };
  return { announcement: `ELIJAH RECEIVED ${weapon.name}!`, hint: POWER_HINTS[weapon.id] };
}

/**
 * The `power-received` scene (W1.6): Elijah stands on a starry gold field in his new power's colours
 * while the announcement and its hint type out over the `power-received` jingle. Start, or six
 * seconds, returns to the stage select, or to the title while there is no stage select.
 *
 * The chamber has already recorded the trial and the power; this scene only tells of it.
 */
export class PowerReceivedScene {
  constructor({
    audio = defaultAudio,
    changeScene = (id) => scenes.change(id),
    returnSceneId = () => (scenes.factories.has("stage-select") ? "stage-select" : "title"),
  } = {}) {
    Object.assign(this, { audio, changeScene, returnSceneId });
  }

  enter({ power = null } = {}) {
    Object.assign(this, announcementFor(power), { power, steps: 0, leaving: false });
    this.audio.stopSong();
    this.audio.playJingle(jingles["power-received"]);
  }

  update(input) {
    if (this.leaving) return;
    this.steps += 1;
    if (!input.pressed("start") && this.steps < RETURN_STEPS) return;
    this.leaving = true;
    this.changeScene(this.returnSceneId());
  }

  /** The two lines as typed so far: the announcement first, the hint after a pause. */
  typedLines() {
    const letters = Math.floor(this.steps / STEPS_PER_LETTER);
    const hintLetters = Math.floor((this.steps - this.announcement.length * STEPS_PER_LETTER - HINT_DELAY) / STEPS_PER_LETTER);
    return [this.announcement.slice(0, letters), this.hint.slice(0, Math.max(0, hintLetters))];
  }

  draw(screen) {
    SKY.forEach(([colour, top], band) => {
      const bottom = SKY[band + 1]?.[1] ?? LOGICAL_HEIGHT;
      screen.fillRectangle(0, top, LOGICAL_WIDTH, bottom - top, colour);
    });
    for (const star of STARS) {
      const bright = Math.floor((this.steps + star.phase) / 30) % 2 === 0;
      screen.fillRectangle(star.x, star.y, 1, 1, "#fff8e0");
      if (bright) {
        screen.fillRectangle(star.x - 1, star.y, 3, 1, "#fff0b8");
        screen.fillRectangle(star.x, star.y - 1, 1, 3, "#fff0b8");
      }
    }
    screen.fillRectangle(ELIJAH_X - 12, ELIJAH_Y + elijahSheet.frameHeight - 2, elijahSheet.frameWidth + 24, 4, "rgba(255, 248, 224, 0.6)");
    screen.fillRectangle(ELIJAH_X - 4, ELIJAH_Y + elijahSheet.frameHeight - 3, elijahSheet.frameWidth + 8, 2, "#fff8e0");
    screen.drawSprite(elijahSheet, "idle-1", ELIJAH_X, ELIJAH_Y, { palette: paletteFor(this.power) });
    const [announcement, hint] = this.typedLines();
    screen.drawText(announcement, centred(this.announcement), ANNOUNCEMENT_Y, "#fff8e0");
    screen.drawText(hint, centred(this.hint), HINT_Y, "#f8d878");
  }

  exit() {}
}
