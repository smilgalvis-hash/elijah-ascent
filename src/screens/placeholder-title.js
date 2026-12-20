import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { audio } from "../audio/audio.js";
import { testSong } from "../audio/songs/test-song.js";

const TITLE = "ELIJAH'S ASCENT";
const SPRITE_SIZE = 8;

export const testSpriteSheet = {
  name: "test-sprite",
  palette: ["transparent", "#c02040", "#f8d040", "#fff8e0"],
  frameWidth: SPRITE_SIZE,
  frameHeight: SPRITE_SIZE,
  frames: {
    orb: [
      "...11...",
      "..1221..",
      ".123321.",
      "12333321",
      "12333321",
      ".123321.",
      "..1221..",
      "...11...",
    ],
  },
};

const centred = (text) => Math.floor((LOGICAL_WIDTH - text.length * 8) / 2);
const clamp = (value, lowest, highest) => Math.min(highest, Math.max(lowest, value));

/**
 * Stands in for the `title` scene until the real title screen exists: it proves the screen, the
 * pixel font, palette sprites, the keyboard and the music work together.
 */
export class PlaceholderTitle {
  constructor(player = audio) {
    this.player = player;
  }

  enter() {
    this.player.playSong(testSong);
    this.x = (LOGICAL_WIDTH - SPRITE_SIZE) / 2;
    this.y = 136;
    this.jumpPresses = 0;
  }

  update(input) {
    if (input.held("left")) this.x -= 1;
    if (input.held("right")) this.x += 1;
    if (input.held("up")) this.y -= 1;
    if (input.held("down")) this.y += 1;
    this.x = clamp(this.x, 0, LOGICAL_WIDTH - SPRITE_SIZE);
    this.y = clamp(this.y, 0, LOGICAL_HEIGHT - SPRITE_SIZE);
    if (input.pressed("jump")) this.jumpPresses += 1;
  }

  draw(screen) {
    screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, "#181028");
    screen.drawText(TITLE, centred(TITLE), 64, "#f8d040");
    const hint = "ARROWS MOVE - Z JUMPS";
    screen.drawText(hint, centred(hint), 184, "#a098c0");
    const jumps = `JUMP PRESSES: ${this.jumpPresses}`;
    screen.drawText(jumps, centred(jumps), 200, "#a098c0");
    screen.drawSprite(testSpriteSheet, "orb", this.x, this.y);
  }

  exit() {}
}
