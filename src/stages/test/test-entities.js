import { Entity, overlaps } from "../../world/entity.js";
import { Enemy } from "../../world/enemy.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Pixels per step the push zone moves the player. */
export const PUSH_SPEED = 0.75;
/** The upward speed the launch pad gives the player, in pixels per step. */
export const LAUNCH_SPEED = -8;

const STREAKS = 6;

/** A band of wind that pushes the player sideways while he stands in it. */
export class PushZone extends Entity {
  constructor({ x, y, width, height, push = PUSH_SPEED }) {
    super({ x, y, width, height });
    this.push = push;
    this.steps = 0;
  }

  update(world) {
    this.steps += 1;
    if (overlaps(this, world.player)) world.pushPlayer(this.push, 0);
  }

  draw(screen, camera) {
    for (let streak = 0; streak < STREAKS; streak += 1) {
      const travelled = (streak * 37 + this.steps * Math.abs(this.push) * 2) % (this.width - 6);
      const x = this.push > 0 ? this.x + travelled : this.x + this.width - 6 - travelled;
      const y = this.y + 4 + Math.floor((streak * (this.height - 8)) / (STREAKS - 1));
      screen.fillRectangle(x - camera.x, y - camera.y, 6, 1, "#c8dcf0");
    }
  }
}

/** A spring in the floor that throws the player high into the air when he steps on it. */
export class LaunchPad extends Entity {
  constructor({ x, y, launch = LAUNCH_SPEED }) {
    super({ x, y: y + TILE_SIZE - 4, width: TILE_SIZE, height: 4 });
    this.launch = launch;
  }

  update(world) {
    if (overlaps(this, world.player) && world.player.onGround) world.launchPlayer(this.launch);
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    screen.fillRectangle(x, y, 16, 4, "#2a1830");
    screen.fillRectangle(x + 1, y + 1, 14, 2, "#d04020");
    screen.fillRectangle(x + 3, y, 10, 1, "#f8c840");
  }
}

export const walkerSheet = {
  name: "test-walker",
  palette: ["transparent", "#1c1830", "#6a7aa0", "#a0b0d0", "#f8f8f8"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    "walk-1": [
      ...Array(7).fill("................"),
      ".....111111.....",
      "...1133333311...",
      "..132222222231..",
      "..122224412221..",
      ".12222241122221.",
      ".12222222222221.",
      ".11111111111111.",
      "..1.1..11..1.1..",
      "..1.1..11..1.1..",
    ],
    "walk-2": [
      ...Array(7).fill("................"),
      ".....111111.....",
      "...1133333311...",
      "..132222222231..",
      "..122224412221..",
      ".12222241122221.",
      ".12222222222221.",
      ".11111111111111.",
      ".1.1...11...1.1.",
      ".1.1...11...1.1.",
    ],
  },
};

const WALK_SPEED = 0.5;
const STEPS_PER_FRAME = 12;

/**
 * A slow one-eyed crawler with 2 health: the test stage's enemy, so contact damage, the health bar
 * and a weapon's hit can be tried before any trial exists.
 */
export class Walker extends Enemy {
  constructor({ x, y }) {
    super({ x, y, width: 16, height: 16, health: 2, contactDamage: 4, sheet: walkerSheet, frame: "walk-1" });
    this.direction = -1;
    this.steps = 0;
  }

  act(world) {
    const leaving = this.x + this.direction < 0 || this.x + this.width + this.direction > world.room.width;
    if (this.blockedX || leaving) this.direction = -this.direction;
    this.vx = this.direction * WALK_SPEED;
    this.flipped = this.direction > 0;
    this.steps += 1;
    this.frame = Math.floor(this.steps / STEPS_PER_FRAME) % 2 === 0 ? "walk-1" : "walk-2";
  }
}
