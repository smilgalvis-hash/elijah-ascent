import { LOGICAL_WIDTH } from "../engine/screen.js";

const SHOWN_STEPS = 60;
const LABEL = "MUTE";

/** The "MUTE" that shows in the corner for one second after M silences the game (W1). */
export class MuteIndicator {
  constructor() {
    this.stepsLeft = 0;
  }

  /** Shows the label when sound has just been muted, and clears it when sound returns. */
  show(muted) {
    this.stepsLeft = muted ? SHOWN_STEPS : 0;
  }

  update() {
    if (this.stepsLeft > 0) this.stepsLeft -= 1;
  }

  get visible() {
    return this.stepsLeft > 0;
  }

  draw(screen) {
    if (!this.visible) return;
    const x = LOGICAL_WIDTH - LABEL.length * 8 - 4;
    screen.fillRectangle(x - 2, 2, LABEL.length * 8 + 3, 11, "#000000");
    screen.drawText(LABEL, x, 4, "#ffffff");
  }
}
