import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "../../world/entity.js";
import { Enemy, flashPaletteOf } from "../../world/enemy.js";

export const BEARER_HEALTH = 2;
/** Pixels per step a scroll-bearer flies after Elijah, and how far it bobs about its height. */
export const BEARER_SPEED = 0.75;
const BOB = 3;
/** How near above Elijah it must be to drop, the steps it holds the scroll up first, and its rest after. */
export const DROP_RANGE = 20;
export const HOLD_STEPS = 16;
export const DROP_EVERY = 110;
/** Steps a summoned bearer shines before it takes wing. */
export const APPEAR_STEPS = 24;
/** Pixels per step a landed scroll slides, the steps it slides for, and what it costs Elijah. */
export const SCROLL_SLIDE_SPEED = 1.25;
export const SCROLL_SLIDE_STEPS = 120;
export const SCROLL_DAMAGE = 2;

const bearerPalette = ["transparent", "#141028", "#f8d0b0", "#d8a088", "#e8c060", "#ffffff", "#c8d0e8", "#2a3c9c", "#f0e0b0", "#c8a868", "#c83c3c", "#2a3c9c"];

export const bearerSheet = {
  name: "scroll-bearer",
  palette: bearerPalette,
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    "fly-1": [
      "......1111......",
      ".1...124421...1.",
      "151.12444421.151",
      "5551222444221555",
      "6666222222226666",
      "666622b22b226666",
      "166632b22b226661",
      "166662222226661.",
      ".16611222216661.",
      "..11.17777788881",
      ".....1777778a881",
      ".....17777788881",
      ".....1777771111.",
      ".....1221221....",
      ".....1221221....",
      "......11.11.....",
    ],
    "fly-2": [
      "......1111......",
      ".....124421.....",
      "....12444421....",
      "...1222444221...",
      ".1.1222222221.1.",
      "151122b22b221151",
      "155532b22b225551",
      "5555522222255555",
      "6666112222166666",
      "1661.17777788881",
      ".11..1777778a881",
      ".....17777788881",
      ".....1777771111.",
      ".....1221221....",
      ".....1221221....",
      "......11.11.....",
    ],
    "hold": [
      "......1111......",
      ".....124421.....",
      "....12444421....",
      "...1222444221...",
      ".1.1222222221.1.",
      "151122b22b221151",
      "155532b22b225551",
      "5555522222255555",
      "6666112222166666",
      "1661.17777716611",
      ".11..177777111..",
      "....117777711...",
      "...18888888881..",
      "...18888a88881..",
      "...19999999991..",
      "....111111111...",
    ],
  },
};

export const scrollSheet = {
  name: "scroll",
  palette: bearerPalette,
  frameWidth: 12,
  frameHeight: 8,
  frames: {
    "rolled": [
      "............",
      "111111111111",
      "988888888889",
      "98888aa88889",
      "988888888889",
      "999999999999",
      "111111111111",
      "............",
    ],
    "unrolled": [
      "............",
      ".........111",
      "........1888",
      "111111111898",
      "888888888898",
      "898989898898",
      "999999999888",
      "111111111111",
    ],
  },
};

/**
 * A dropped scroll: it falls rolled up, and on landing unrolls and slides along the floor until it
 * meets a wall or runs out. It costs Elijah 2 and is spent on him.
 */
export class Scroll extends Entity {
  constructor({ x, y, facing }) {
    super({ x: x - 6, y, width: 12, height: 8 });
    this.facing = facing;
    this.sliding = false;
    this.slideSteps = 0;
    this.hostileProjectile = true;
  }

  update(world) {
    if (this.sliding) this.slideSteps += 1;
    this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.sliding ? this.facing * SCROLL_SLIDE_SPEED : 0, this.vy);
    if (moved.blockedY) this.vy = 0;
    if (moved.landed) this.sliding = true;
    if (this.sliding && (moved.blockedX || this.slideSteps >= SCROLL_SLIDE_STEPS)) this.isAlive = false;
    if (this.y > world.room.height) this.isAlive = false;
    if (!this.isAlive || !overlaps(this, world.player)) return;
    world.hurtPlayer(SCROLL_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    screen.drawSprite(scrollSheet, this.sliding ? "unrolled" : "rolled", this.x - camera.x, this.y - camera.y, { flipped: this.facing < 0 });
  }
}

/**
 * A tiny winged messenger (health 2) that flies at its own height after Elijah and, once above him,
 * holds up a scroll and lets it fall. Gabriel summons them too, shining into being before they fly.
 */
export class ScrollBearer extends Enemy {
  constructor({ x, y, hoverY = y, appearSteps = 0 }) {
    super({ x, y, width: 16, height: 16, health: BEARER_HEALTH, contactDamage: 2, falls: false, sheet: bearerSheet, frame: "fly-1" });
    this.hoverY = hoverY;
    this.appearSteps = appearSteps;
    this.steps = 0;
    this.holdSteps = 0;
    this.cooldown = DROP_EVERY / 2;
  }

  act(world) {
    this.vx = 0;
    this.vy = 0;
    if (this.appearSteps > 0) {
      this.appearSteps -= 1;
      return;
    }
    this.steps += 1;
    const toward = world.player.centreX - this.centreX;
    this.flipped = toward < 0;
    this.vy = this.hoverY + Math.round(BOB * Math.sin(this.steps / 12)) - this.y;
    if (this.holdSteps > 0) {
      this.holdSteps -= 1;
      this.frame = "hold";
      if (this.holdSteps === 0) {
        world.spawn(new Scroll({ x: this.centreX, y: this.y + this.height, facing: toward < 0 ? -1 : 1 }));
        this.cooldown = DROP_EVERY;
      }
      return;
    }
    this.frame = Math.floor(this.steps / 6) % 2 === 0 ? "fly-1" : "fly-2";
    if (Math.abs(toward) > 2) this.vx = Math.sign(toward) * BEARER_SPEED;
    if (this.x + this.vx < 0 || this.x + this.width + this.vx > world.room.width) this.vx = 0;
    if (this.cooldown > 0) this.cooldown -= 1;
    else if (Math.abs(toward) < DROP_RANGE) this.holdSteps = HOLD_STEPS;
  }

  draw(screen, camera) {
    if (this.appearSteps === 0) {
      super.draw(screen, camera);
      return;
    }
    if (Math.floor(this.appearSteps / 3) % 2 === 1) return;
    screen.drawSprite(bearerSheet, "fly-1", this.x - camera.x, this.y - camera.y, { palette: flashPaletteOf(bearerSheet) });
  }
}
