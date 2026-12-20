import { Enemy } from "../../world/enemy.js";

/** Pixels per step an ember wisp drifts toward Elijah, across and up or down. */
export const DRIFT_SPEED = 0.6;
export const RISE_SPEED = 0.6;
/** How far the wisp weaves above and below its line, in pixels, and the steps of one weave. */
export const WEAVE_HEIGHT = 10;
export const WEAVE_STEPS = 80;

export const emberWispSheet = {
  name: "ember-wisp",
  palette: ["transparent", "#2c0c10", "#8c1c24", "#e85020", "#f8a030", "#fff0a0"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    "wisp-1": [
      "................",
      ".......4........",
      "......434.......",
      "......4334......",
      ".....43344......",
      "....433453......",
      "....3345543.....",
      "...334555543....",
      "...345155154....",
      "...345155154....",
      "...334555543....",
      "....33455433....",
      ".....233332.....",
      "......2222......",
      ".......22.......",
      "................",
    ],
    "wisp-2": [
      "................",
      "........4.......",
      ".......434......",
      "......4334......",
      "......44334.....",
      "......354334....",
      ".....3455433....",
      "....345555433...",
      "....451551543...",
      "....451551543...",
      "....345555433...",
      "....33455433....",
      ".....233332.....",
      "......2222......",
      ".......22.......",
      "................",
    ],
  },
};

/**
 * A tiny flame with eyes (FR6): one hit puts it out. It drifts toward Elijah across the room,
 * rising or sinking to his height and weaving above and below its line as it comes.
 */
export class EmberWisp extends Enemy {
  constructor({ x, y }) {
    super({ x, y, width: 16, height: 16, health: 1, contactDamage: 2, falls: false, sheet: emberWispSheet, frame: "wisp-1" });
    this.lineY = y;
    this.steps = 0;
  }

  act(world) {
    this.steps += 1;
    const { player } = world;
    const toward = Math.sign(player.centreX - this.centreX);
    this.vx = toward * DRIFT_SPEED;
    const targetY = player.centreY - this.height / 2;
    this.lineY += Math.max(-RISE_SPEED, Math.min(RISE_SPEED, targetY - this.lineY));
    const weave = Math.sin((2 * Math.PI * this.steps) / WEAVE_STEPS) * WEAVE_HEIGHT;
    this.vy = this.lineY + weave - this.y;
    if (toward !== 0) this.flipped = toward < 0;
    this.frame = Math.floor(this.steps / 8) % 2 === 0 ? "wisp-1" : "wisp-2";
  }
}
