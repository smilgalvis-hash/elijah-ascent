import { Entity, GRAVITY, MAXIMUM_FALL_SPEED } from "../../src/world/entity.js";
import { TILE_SIZE } from "../../src/world/tile-map.js";

export const MAXIMUM_HEALTH = 28;
export const RUN_SPEED = 1.5;
export const JUMP_SPEED = -5;
export const CLIMB_SPEED = 1;
export const HURT_INVULNERABLE_STEPS = 60;

const tileOf = (edge) => Math.floor(edge / TILE_SIZE);
const tileBefore = (edge) => Math.ceil(edge / TILE_SIZE) - 1;
const axis = (input, negative, positive) => (input.held(positive) ? 1 : 0) - (input.held(negative) ? 1 : 0);

/**
 * A 16×16 box player that runs, jumps, falls, climbs ladders and has a health bar, so the world's
 * own rules are tried without depending on how Elijah is tuned.
 */
export class BoxPlayer extends Entity {
  constructor() {
    super({ width: 16, height: 16 });
    this.maximumHealth = MAXIMUM_HEALTH;
    this.weaponId = "light-bolt";
    this.reset(0, 0);
  }

  /** Stands the box at a point, at full health and at rest, as at the start of a life. */
  reset(x, y) {
    Object.assign(this, {
      x, y, vx: 0, vy: 0, health: this.maximumHealth, onGround: false, standingOn: null, climbing: false,
      invulnerableSteps: 0,
    });
  }

  update(world, input) {
    if (this.invulnerableSteps > 0) this.invulnerableSteps -= 1;
    if (!this.climbing) this.grabLadder(world, input);
    if (this.climbing) {
      this.climb(world, input);
      return;
    }
    this.vx = axis(input, "left", "right") * RUN_SPEED;
    if (input.pressed("jump") && this.onGround) this.vy = JUMP_SPEED;
    this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.vx, this.vy);
    if (moved.blockedY) this.vy = 0;
    this.onGround = moved.landed;
    this.standingOn = moved.platform;
  }

  ladderColumn() {
    return tileOf(this.x + this.width / 2);
  }

  onLadder(world) {
    const column = this.ladderColumn();
    for (let row = tileOf(this.y); row <= tileBefore(this.y + this.height); row += 1) {
      if (world.behaviourAt(column, row) === "ladder") return true;
    }
    return false;
  }

  grabLadder(world, input) {
    const reaching = input.held("up") && this.onLadder(world);
    const stepping = input.held("down") && this.onGround
      && world.behaviourAt(this.ladderColumn(), tileOf(this.y + this.height)) === "ladder";
    if (!reaching && !stepping) return;
    Object.assign(this, {
      climbing: true, x: this.ladderColumn() * TILE_SIZE + (TILE_SIZE - this.width) / 2, vx: 0, vy: 0,
      onGround: false, standingOn: null,
    });
  }

  climb(world, input) {
    if (input.pressed("jump")) {
      this.climbing = false;
      return;
    }
    const direction = axis(input, "up", "down");
    const moved = world.moveEntity(this, 0, direction * CLIMB_SPEED, { passOneWay: true });
    if (moved.landed) Object.assign(this, { climbing: false, onGround: true });
    if (!this.climbing || this.onLadder(world)) return;
    this.climbing = false;
    if (direction < 0) {
      this.y = Math.ceil((this.y + this.height) / TILE_SIZE) * TILE_SIZE - this.height;
      this.onGround = true;
    }
  }

  takeDamage(amount, world) {
    if (this.invulnerableSteps > 0 || this.health <= 0) return;
    this.health = Math.max(0, this.health - amount);
    this.invulnerableSteps = HURT_INVULNERABLE_STEPS;
    world?.playEffect("hurt");
  }

  heal(amount) {
    this.health = Math.min(this.maximumHealth, this.health + amount);
  }

  draw(screen, camera) {
    if (this.invulnerableSteps > 0 && Math.floor(this.invulnerableSteps / 3) % 2 === 1) return;
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    screen.fillRectangle(x, y, 16, 16, "#2a1830");
    screen.fillRectangle(x + 1, y + 1, 14, 14, "#c02c40");
    screen.fillRectangle(x + 3, y + 3, 10, 4, "#f8f2e4");
  }
}
