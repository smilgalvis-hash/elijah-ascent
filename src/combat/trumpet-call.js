import { LOGICAL_WIDTH } from "../engine/screen.js";
import { Entity, overlaps } from "../world/entity.js";
import { strike } from "./weapons.js";
import { waveSheet } from "./power-sprites.js";

export const WEAPON_ID = "trumpet-call";
export const WAVE_WIDTH = 16;
export const WAVE_HEIGHT = 64;
/** Pixels per step the wave travels. */
export const WAVE_SPEED = 3.5;
/** How far, in pixels, and for how many steps the screen shakes as the call sounds. */
export const SHAKE_PIXELS = 2;
export const SHAKE_STEPS = 8;

/** Whether the trumpet may sound: no earlier wave is still travelling. */
export function canSound(entities) {
  return !entities.some((entity) => entity instanceof TrumpetCall && entity.isAlive);
}

/**
 * Gabriel's power: a tall sonic wave sent from the horn of light, travelling forward through walls
 * and striking each target it passes once, as the screen shakes.
 */
export class TrumpetCall extends Entity {
  constructor({ handX, centreY, facing }) {
    super({
      x: facing > 0 ? handX : handX - WAVE_WIDTH, y: Math.round(centreY - WAVE_HEIGHT / 2), width: WAVE_WIDTH, height: WAVE_HEIGHT,
    });
    this.facing = facing;
    this.vx = facing * WAVE_SPEED;
    this.struck = new Set();
  }

  update(world) {
    this.x += this.vx;
    const viewX = world.cameraX ?? 0;
    if (this.x + this.width < viewX || this.x > viewX + LOGICAL_WIDTH) {
      this.isAlive = false;
      return;
    }
    for (const target of world.entities) {
      if (target === this || !target.isAlive || !target.takeHit || this.struck.has(target)) continue;
      if (!overlaps(this, target)) continue;
      this.struck.add(target);
      strike(target, WEAPON_ID);
    }
  }

  draw(screen, camera) {
    screen.drawSprite(waveSheet, "wave", this.x - camera.x, this.y - camera.y, { flipped: this.facing < 0 });
  }
}
