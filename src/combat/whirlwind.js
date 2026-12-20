import { LOGICAL_WIDTH } from "../engine/screen.js";
import { Entity, overlaps } from "../world/entity.js";
import { strike } from "./weapons.js";
import { spiralSheet } from "./power-sprites.js";

export const WEAPON_ID = "whirlwind";
export const SPIRALS = 4;
/** The ring's radius around Elijah's centre, in pixels. */
export const RING_RADIUS = 20;
/** Pixels per step the launched ring flies forward. */
export const LAUNCH_SPEED = 3;
/** Pixels per step the launched ring's radius grows as it spreads. */
export const SPREAD_SPEED = 0.5;
const ORBIT_SPEED = 0.15;
const SPIRAL_SIZE = 8;

/**
 * Kerubiel's power: a ring of four wind spirals that orbits Elijah, blocking projectiles and hurting
 * what it touches, until a second press sends it flying forward, spreading as it goes.
 *
 * A projectile that hurts the player opts into being blocked with `hostileProjectile: true`.
 */
export class Whirlwind extends Entity {
  constructor({ owner }) {
    super({ width: 2 * RING_RADIUS + SPIRAL_SIZE, height: 2 * RING_RADIUS + SPIRAL_SIZE });
    this.owner = owner;
    this.angle = 0;
    this.radius = RING_RADIUS;
    this.launched = false;
    this.steps = 0;
    this.struck = new Set();
    this.centre = { x: owner.centreX, y: owner.centreY };
    this.fitBox();
  }

  /** Sends the ring forward at `facing`, free of Elijah; whatever it already struck can be struck again. */
  launch(facing) {
    this.launched = true;
    this.vx = facing * LAUNCH_SPEED;
    this.struck.clear();
  }

  /** The four spirals' boxes, evenly spaced around the ring. */
  spirals() {
    return Array.from({ length: SPIRALS }, (_, index) => {
      const angle = this.angle + (index * 2 * Math.PI) / SPIRALS;
      return {
        x: this.centre.x + Math.cos(angle) * this.radius - SPIRAL_SIZE / 2,
        y: this.centre.y + Math.sin(angle) * this.radius - SPIRAL_SIZE / 2,
        width: SPIRAL_SIZE,
        height: SPIRAL_SIZE,
      };
    });
  }

  update(world) {
    this.steps += 1;
    this.angle += ORBIT_SPEED;
    if (this.launched) {
      this.centre.x += this.vx;
      this.radius += SPREAD_SPEED;
    } else if (this.owner.weaponId !== WEAPON_ID || (this.owner.dyingSteps ?? null) !== null) {
      this.isAlive = false;
      return;
    } else {
      this.centre = { x: this.owner.centreX, y: this.owner.centreY };
    }
    this.fitBox();
    const viewX = world.cameraX ?? 0;
    if (this.launched && (this.x > viewX + LOGICAL_WIDTH || this.x + this.width < viewX)) {
      this.isAlive = false;
      return;
    }
    this.touch(world);
  }

  fitBox() {
    const span = this.radius + SPIRAL_SIZE / 2;
    Object.assign(this, { x: this.centre.x - span, y: this.centre.y - span, width: 2 * span, height: 2 * span });
  }

  touch(world) {
    for (const spiral of this.spirals()) {
      for (const target of world.entities) {
        if (target === this || !target.isAlive || !overlaps(spiral, target)) continue;
        if (target.hostileProjectile) target.isAlive = false;
        else if (target.takeHit && !this.struck.has(target)) {
          this.struck.add(target);
          strike(target, WEAPON_ID);
        }
      }
    }
  }

  draw(screen, camera) {
    const frame = Math.floor(this.steps / 4) % 2 === 0 ? "spin-1" : "spin-2";
    for (const spiral of this.spirals()) screen.drawSprite(spiralSheet, frame, spiral.x - camera.x, spiral.y - camera.y);
  }
}
