/** Pixels per step added to a falling entity's speed each step. */
export const GRAVITY = 0.25;
/** The fastest an entity falls, in pixels per step. */
export const MAXIMUM_FALL_SPEED = 7;

/** Whether two boxes share any pixel. */
export function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/**
 * The C6 entity: anything that lives in a room besides its tiles — enemies, projectiles, pickups,
 * platforms and effects — positioned in the room's pixels and stepped and drawn by the world.
 */
export class Entity {
  constructor({ x = 0, y = 0, width = 16, height = 16 } = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.vx = 0;
    this.vy = 0;
    this.isAlive = true;
    this.world = null;
  }

  get centreX() {
    return this.x + this.width / 2;
  }

  get centreY() {
    return this.y + this.height / 2;
  }

  update() {}

  draw() {}
}
