import { Entity } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Steps from one peal of a great bell to the next. */
export const PEAL_EVERY = 150;
/** Steps a bell swings before it sounds, so its ripple never comes unannounced. */
export const SWING_STEPS = 30;
/** Pixels per step a ripple spreads, and how far a great bell's reaches before it fades. */
export const RIPPLE_SPEED = 3;
export const RIPPLE_REACH = 88;
/** Pixels a ripple pushes Elijah away from its bell on each step its wavefront crosses him. */
export const RIPPLE_PUSH = 2;

const RIPPLE_MOTES = 28;

export const bellSheet = {
  name: "great-bell",
  palette: ["transparent", "#141028", "#7a4a20", "#b8783a", "#e0a860", "#f0c848", "#fff6c8", "#a07820"],
  frameWidth: 24,
  frameHeight: 24,
  frames: {
    "still": [
      ".....15555555555551.....",
      ".....17777777777771.....",
      "......111111111111......",
      "......144433333221......",
      "......144433333221......",
      "......144333333221......",
      ".....14643333332221.....",
      ".....14643333332221.....",
      ".....14455555555221.....",
      ".....14443333332221.....",
      ".....14443333332221.....",
      ".....14443333332221.....",
      "....1464433333322221....",
      "....1444433333332221....",
      "....1444433333332221....",
      "....1444333333332221....",
      "...144443333333322221...",
      "..14444333333333222221..",
      ".1445555555555555555221.",
      "144477777777777777772221",
      ".1111111111221111111111.",
      "..........1221..........",
      "...........11...........",
      "........................",
    ],
    "swing-left": [
      ".....15555555555551.....",
      ".....17777777777771.....",
      "......111111111111......",
      "......144433333221......",
      "......144433333221......",
      ".....144333333221.......",
      "....14643333332221......",
      "....14643333332221......",
      "....14455555555221......",
      "....14443333332221......",
      "...14443333332221.......",
      "...14443333332221.......",
      "..1464433333322221......",
      "..1444433333332221......",
      "..1444433333332221......",
      ".1444333333332221.......",
      "144443333333322221......",
      "4444333333333222221.....",
      "45555555555555555221....",
      "477777777777777772221...",
      "11111112211111111111....",
      "......1221..............",
      ".......11...............",
      "........................",
    ],
    "swing-right": [
      ".....15555555555551.....",
      ".....17777777777771.....",
      "......111111111111......",
      "......144433333221......",
      "......144433333221......",
      ".......144333333221.....",
      "......14643333332221....",
      "......14643333332221....",
      "......14455555555221....",
      "......14443333332221....",
      ".......14443333332221...",
      ".......14443333332221...",
      "......1464433333322221..",
      "......1444433333332221..",
      "......1444433333332221..",
      ".......1444333333332221.",
      "......144443333333322221",
      ".....1444433333333322222",
      "....14455555555555555552",
      "...144477777777777777772",
      "....11111111111221111111",
      "..............1221......",
      "...............11.......",
      "........................",
    ],
  },
};

/**
 * A ring of sound spreading from a bell. It touches nothing but Elijah, and him only sideways: each
 * step its wavefront passes over him, it pushes him away from the bell.
 */
export class Ripple extends Entity {
  constructor({ x, y, reach = RIPPLE_REACH }) {
    super({ x, y, width: 0, height: 0 });
    this.radius = 0;
    this.reach = reach;
  }

  update(world) {
    const swept = this.radius;
    this.radius += RIPPLE_SPEED;
    if (this.radius > this.reach) {
      this.isAlive = false;
      return;
    }
    const { player } = world;
    const distance = Math.hypot(player.centreX - this.x, player.centreY - this.y);
    if (distance < swept || distance > this.radius) return;
    world.pushPlayer((player.centreX < this.x ? -1 : 1) * RIPPLE_PUSH, 0);
  }

  draw(screen, camera) {
    const fading = this.radius > this.reach * 0.66;
    const colour = fading ? "rgba(255, 246, 200, 0.45)" : "rgba(255, 246, 200, 0.85)";
    for (let mote = 0; mote < RIPPLE_MOTES; mote += 1) {
      const angle = (mote * 2 * Math.PI) / RIPPLE_MOTES + this.radius / 40;
      const x = this.x + Math.cos(angle) * this.radius - camera.x;
      const y = this.y + Math.sin(angle) * this.radius - camera.y;
      screen.fillRectangle(x - 1, y - 1, 2, 2, colour);
    }
  }
}

/**
 * One of the tower's great bells, hung from the beam above its tile. On its cycle it swings, then
 * peals, sending out a ripple that shoves Elijah outward; it cannot be struck and never hurts him.
 */
export class GreatBell extends Entity {
  constructor({ x, y, phase = 0, reach = RIPPLE_REACH }) {
    super({ x: x + TILE_SIZE / 2 - bellSheet.frameWidth / 2, y, width: bellSheet.frameWidth, height: bellSheet.frameHeight });
    this.steps = phase % PEAL_EVERY;
    this.reach = reach;
  }

  /** Steps until the bell next peals. */
  get stepsToPeal() {
    return PEAL_EVERY - this.steps;
  }

  update(world) {
    this.steps = (this.steps + 1) % PEAL_EVERY;
    if (this.steps === 0) world.spawn(new Ripple({ x: this.centreX, y: this.y + 15, reach: this.reach }));
  }

  get frame() {
    if (this.stepsToPeal > SWING_STEPS || this.steps === 0) return "still";
    return Math.floor(this.steps / 5) % 2 === 0 ? "swing-left" : "swing-right";
  }

  draw(screen, camera) {
    screen.drawSprite(bellSheet, this.frame, this.x - camera.x, this.y - camera.y);
  }
}
