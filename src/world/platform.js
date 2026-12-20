import { Entity } from "./entity.js";
import { TILE_SIZE } from "./tile-map.js";

/**
 * A platform that travels back and forth between two points: solid from above (C6 `solidTop`), so
 * whatever stands on it rides along.
 *
 * It is drawn as its tileset frame repeated across its width.
 */
export class MovingPlatform extends Entity {
  constructor({ x, y, toX = x, toY = y, width = 2 * TILE_SIZE, height = 8, speed = 1, tileset, frame = "platform" }) {
    super({ x, y, width, height });
    this.solidTop = true;
    this.ends = [{ x, y }, { x: toX, y: toY }];
    this.heading = 1;
    this.speed = speed;
    this.tileset = tileset;
    this.frame = frame;
  }

  update() {
    const target = this.ends[this.heading];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= this.speed) {
      this.x = target.x;
      this.y = target.y;
      this.heading = 1 - this.heading;
      return;
    }
    this.x += (dx / distance) * this.speed;
    this.y += (dy / distance) * this.speed;
  }

  draw(screen, camera) {
    for (let offset = 0; offset < this.width; offset += TILE_SIZE) {
      screen.drawSprite(this.tileset, this.frame, this.x + offset - camera.x, this.y - camera.y);
    }
  }
}
