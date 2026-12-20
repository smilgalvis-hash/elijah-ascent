import { Entity, overlaps } from "../../world/entity.js";
import { Enemy } from "../../world/enemy.js";

/** Steps a hopper sits between two hops. */
export const SIT_STEPS = 50;
/** A hop's starting speeds, in pixels per step. */
export const HOP_SPEED = Object.freeze({ x: 1.25, y: -4 });
/** Steps the spot a hopper lands on burns, and what it costs Elijah to touch it. */
export const BURN_STEPS = 60;
export const BURN_DAMAGE = 2;

export const coalHopperSheet = {
  name: "coal-hopper",
  palette: ["transparent", "#1c0c14", "#401824", "#5c1c28", "#8c1c24", "#e85020", "#f8a030", "#fff0a0"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    sit: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "......1111......",
      "....11222211....",
      "...1223322321...",
      "..122345332221..",
      "..12371327132...",
      ".1223713271321..",
      ".1224322534221..",
      ".1233456543321..",
      ".1222345432221..",
      "..12222322221...",
      "...111111111....",
    ],
    hop: [
      "................",
      ".......1111.....",
      ".....11222211...",
      "....1223322321..",
      "...122345332221.",
      "...12371327132..",
      "..1223713271321.",
      "..1224322534221.",
      "..1233456543321.",
      "..1222345432221.",
      "...12222322221..",
      "....111111111...",
      "......5..5......",
      ".....6....6.....",
      "......5..5......",
      "................",
    ],
  },
};

/** The patch of floor a hopper scorched where it landed: it burns Elijah for a second, then dies out. */
export class BurningSpot extends Entity {
  constructor({ x, bottom }) {
    super({ x, y: bottom - 6, width: 16, height: 6 });
    this.stepsLeft = BURN_STEPS;
  }

  update(world) {
    this.stepsLeft -= 1;
    if (this.stepsLeft <= 0) {
      this.isAlive = false;
      return;
    }
    if (overlaps(this, world.player)) world.hurtPlayer(BURN_DAMAGE);
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    const flick = Math.floor(this.stepsLeft / 4) % 2;
    const height = this.stepsLeft < BURN_STEPS / 3 ? 3 : 6;
    for (let tongue = 0; tongue < 4; tongue += 1) {
      const tall = (tongue + flick) % 2 === 0 ? height : height - 2;
      screen.fillRectangle(x + 1 + tongue * 4, y + 6 - tall, 3, tall, "#e85020");
      screen.fillRectangle(x + 2 + tongue * 4, y + 7 - tall, 1, tall - 1, "#f8a030");
    }
  }
}

/**
 * A living coal (FR6) that takes two hits: it sits, then hops toward Elijah in an arc, and the
 * floor where it lands burns for a second behind it.
 */
export class CoalHopper extends Enemy {
  constructor({ x, y }) {
    super({ x, y, width: 16, height: 16, health: 2, contactDamage: 2, sheet: coalHopperSheet, frame: "sit" });
    this.sitSteps = 0;
    this.airborne = false;
  }

  act(world) {
    if (this.airborne) {
      if (this.blockedX) this.vx = 0;
      if (!this.onGround) return;
      this.airborne = false;
      this.vx = 0;
      this.frame = "sit";
      world.spawn(new BurningSpot({ x: this.x, bottom: this.y + this.height }));
      return;
    }
    this.sitSteps += 1;
    if (this.sitSteps < SIT_STEPS) return;
    const toward = world.player.centreX < this.centreX ? -1 : 1;
    Object.assign(this, { sitSteps: 0, airborne: true, vx: toward * HOP_SPEED.x, vy: HOP_SPEED.y, frame: "hop", flipped: toward < 0 });
    this.onGround = false;
  }
}
