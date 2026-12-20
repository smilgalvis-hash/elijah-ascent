import { Entity } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Pixels per step a coal platform sinks while stood on. */
export const SINK_SPEED = 0.4;
/** Pixels per step it rises back toward where it rests once left. */
export const RISE_SPEED = 0.5;
export const COAL_PLATFORM_HEIGHT = 8;

const COAL = ["#2c0c10", "#401824", "#8c1c24", "#e85020", "#f8a030"];

/**
 * A slab of glowing coal over the molten light (FR6): solid from above (C6 `solidTop`), it sinks
 * slowly under Elijah's weight, carrying him down with it until stone stops it or the molten light
 * takes him, and rises back to where it rests once he steps off, so lingering is the danger.
 */
export class CoalPlatform extends Entity {
  constructor({ x, y, width = 2 * TILE_SIZE }) {
    super({ x, y, width, height: COAL_PLATFORM_HEIGHT });
    this.solidTop = true;
    this.restY = y;
    this.steps = 0;
  }

  /** How far below its resting place it has sunk, in pixels. */
  get sunk() {
    return this.y - this.restY;
  }

  update(world) {
    this.steps += 1;
    if (world.player.standingOn !== this) {
      this.y = Math.max(this.restY, this.y - RISE_SPEED);
      return;
    }
    if (this.y >= world.room.height) return;
    const bottom = this.y + this.height + SINK_SPEED;
    const stone = world.isSolidAt(this.x + 1, bottom) || world.isSolidAt(this.x + this.width - 1, bottom);
    // Stone beneath stops it, flush on the stone's top; molten light never holds it.
    this.y = stone ? Math.min(this.y + SINK_SPEED, Math.floor(bottom / TILE_SIZE) * TILE_SIZE - this.height) : this.y + SINK_SPEED;
  }

  draw(screen, camera) {
    const x = Math.round(this.x - camera.x);
    const y = Math.round(this.y - camera.y);
    // The coal glows hotter the deeper it is pressed.
    const heat = Math.min(1, this.sunk / (2 * TILE_SIZE));
    screen.fillRectangle(x, y, this.width, this.height, COAL[0]);
    screen.fillRectangle(x + 1, y + 1, this.width - 2, this.height - 2, COAL[1]);
    for (let lump = 0; lump < this.width / 8; lump += 1) {
      const lumpX = x + 2 + lump * 8;
      const glow = (lump + Math.floor(this.steps / 20)) % 3 === 0 ? COAL[3] : COAL[2];
      screen.fillRectangle(lumpX, y + 2, 5, 3, heat > 0.5 ? COAL[3] : glow);
      screen.fillRectangle(lumpX + 1, y + 3, 2, 1, heat > 0.25 ? COAL[4] : COAL[3]);
    }
    screen.fillRectangle(x + 1, y, this.width - 2, 1, COAL[3]);
  }
}
