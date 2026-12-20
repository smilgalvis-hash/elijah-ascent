import { Entity, overlaps } from "../../world/entity.js";

/** Pixels per step a gust moves Elijah while he is inside it. */
export const GUST_SPEED = 0.75;
/** The way each gust blows, as a push of one pixel. */
export const GUST_DIRECTIONS = Object.freeze({ left: [-1, 0], right: [1, 0], down: [0, 1] });

const LEAF_COLOURS = ["#5ea24a", "#a8d860", "#e8c050"];
const PIXELS_PER_LEAF = 512;

/**
 * A gust of the Garden Gate: a band of wind, marked by drifting leaves, that pushes Elijah 0.75
 * pixels per step while he is inside it. Kerubiel's gale is a gust that blows for a while and stops.
 */
export class GustZone extends Entity {
  constructor({ x, y, width, height, direction = "left", speed = GUST_SPEED, lifeSteps = Infinity }) {
    super({ x, y, width, height });
    const [pushX, pushY] = GUST_DIRECTIONS[direction];
    Object.assign(this, { direction, speed, lifeSteps, pushX: pushX * speed, pushY: pushY * speed, steps: 0 });
  }

  update(world) {
    this.steps += 1;
    if (this.steps > this.lifeSteps) {
      this.isAlive = false;
      return;
    }
    if (overlaps(this, world.player)) world.pushPlayer(this.pushX, this.pushY);
  }

  draw(screen, camera) {
    const along = this.pushY === 0 ? this.width : this.height;
    const across = this.pushY === 0 ? this.height : this.width;
    const leaves = Math.max(3, Math.round((this.width * this.height) / PIXELS_PER_LEAF));
    for (let leaf = 0; leaf < leaves; leaf += 1) {
      const travelled = (leaf * 47 + this.steps * this.speed * 2) % along;
      const forward = this.pushX < 0 ? along - travelled : travelled;
      const sideways = 3 + ((leaf * 29) % Math.max(1, across - 6)) + Math.round(Math.sin((this.steps + leaf * 20) / 10) * 2);
      const [x, y] = this.pushY === 0 ? [this.x + forward, this.y + sideways] : [this.x + sideways, this.y + forward];
      const flutter = Math.floor((this.steps + leaf * 7) / 8) % 2;
      screen.fillRectangle(x - camera.x, y - camera.y, flutter ? 3 : 2, flutter ? 2 : 3, LEAF_COLOURS[leaf % LEAF_COLOURS.length]);
    }
  }
}
