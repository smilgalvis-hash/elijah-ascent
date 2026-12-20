import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "../world/entity.js";
import { strike } from "./weapons.js";
import { coalSheet } from "./power-sprites.js";

export const WEAPON_ID = "living-coal";
/** The lob's starting speeds, in pixels per step. */
export const THROW_SPEED_X = 2;
export const THROW_SPEED_Y = -4;
/** Steps the flames run along the floor before they go out. */
export const FLAME_STEPS = 40;
/** Coals Elijah may have in play at once. */
export const MAXIMUM_COALS = 2;
/** Each flame's speed along the floor, as a multiple of the way the coal was thrown. */
const FLAME_SPEEDS = [-1, 1, 2];
const COAL_SIZE = 6;
const FLAME_WIDTH = 6;
const FLAME_HEIGHT = 8;

/** Whether another coal may be thrown: fewer than two are in flight or burning. */
export function canThrow(entities) {
  return entities.filter((entity) => entity instanceof LivingCoal && entity.isAlive).length < MAXIMUM_COALS;
}

/**
 * Seraphiel's power: a glowing coal lobbed in an arc that bursts, on touching ground or a target,
 * into three small flames running along the floor; each flame burns every target it touches once.
 */
export class LivingCoal extends Entity {
  constructor({ handX, centreY, facing }) {
    super({ x: handX - COAL_SIZE / 2, y: centreY - COAL_SIZE / 2, width: COAL_SIZE, height: COAL_SIZE });
    this.facing = facing;
    this.vx = facing * THROW_SPEED_X;
    this.vy = THROW_SPEED_Y;
    this.flames = null;
    this.flameSteps = 0;
  }

  update(world) {
    if (this.flames) {
      this.stepFlames(world);
      return;
    }
    this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.vx, this.vy);
    if (moved.blockedX) this.vx = 0;
    if (this.y > world.room.height) {
      this.isAlive = false;
      return;
    }
    const target = world.entities.find((other) => other.takeHit && other.isAlive && overlaps(this, other));
    if (moved.landed || target) this.burst();
  }

  /** Breaks into its three flames where it is, standing on whatever it touched. */
  burst() {
    const bottom = this.y + this.height;
    this.flames = FLAME_SPEEDS.map((speed) => ({
      x: this.centreX - FLAME_WIDTH / 2, y: bottom - FLAME_HEIGHT, width: FLAME_WIDTH, height: FLAME_HEIGHT,
      vx: speed * this.facing, vy: 0, struck: new Set(), out: false,
    }));
    this.flameSteps = FLAME_STEPS;
  }

  stepFlames(world) {
    for (const flame of this.flames) {
      if (flame.out) continue;
      flame.vy = Math.min(flame.vy + GRAVITY, MAXIMUM_FALL_SPEED);
      const moved = world.moveEntity(flame, flame.vx, flame.vy);
      if (moved.blockedY) flame.vy = 0;
      if (moved.blockedX || flame.y > world.room.height) flame.out = true;
      for (const target of world.entities) {
        if (flame.out || target === this || !target.takeHit || !target.isAlive || flame.struck.has(target)) continue;
        if (!overlaps(flame, target)) continue;
        flame.struck.add(target);
        strike(target, WEAPON_ID);
      }
    }
    this.flameSteps -= 1;
    if (this.flameSteps <= 0) this.isAlive = false;
  }

  draw(screen, camera) {
    if (!this.flames) {
      screen.drawSprite(coalSheet, "coal", this.x - 1 - camera.x, this.y - 1 - camera.y);
      return;
    }
    const frame = Math.floor(this.flameSteps / 4) % 2 === 0 ? "flame-1" : "flame-2";
    for (const flame of this.flames) {
      if (flame.out) continue;
      screen.drawSprite(coalSheet, frame, flame.x - 1 - camera.x, flame.y - camera.y, { flipped: flame.vx < 0 });
    }
  }
}
