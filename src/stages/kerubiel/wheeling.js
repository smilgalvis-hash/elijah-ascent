import { Enemy } from "../../world/enemy.js";
import { isSolid, stopsFall } from "../../world/collision.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Pixels per step a wheeling rolls. */
export const ROLL_SPEED = 1;
/** The upward speed of its hop, enough to clear a step one tile high. */
export const HOP_SPEED = -3.5;
const STEPS_PER_FRAME = 4;

export const wheelingSheet = {
  name: "wheeling",
  palette: ["transparent", "#24301c", "#b07830", "#e0a850", "#fff4a0", "#ffffff", "#2a2a40", "#f0a0a0"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    "roll-1": [
      "....11111111....",
      "...1333333221...",
      "..133333322221..",
      ".13334434442221.",
      "1333444555442221",
      "1334445555544221",
      "1334445555644221",
      "1334455556654221",
      "1333345556633321",
      "1324445555544221",
      "1224474555447221",
      "1222444434442221",
      ".12224443442221.",
      "..122222322221..",
      "...1222222221...",
      "....11111111....",
    ],
    "roll-2": [
      "....11111111....",
      "...1333333221...",
      "..133333322221..",
      ".13334444342221.",
      "1333444555442221",
      "1334445555544221",
      "1333345555644221",
      "1334455556654221",
      "1334445556644221",
      "1324445555533221",
      "1224474555447221",
      "1222443444442221",
      ".12224344442221.",
      "..122222222221..",
      "...1222222221...",
      "....11111111....",
    ],
    "roll-3": [
      "....11111111....",
      "...1333333221...",
      "..133333322221..",
      ".13334444442221.",
      "1333344555432221",
      "1334435555544221",
      "1334445555644221",
      "1334455556654221",
      "1334445556644221",
      "1324445555544221",
      "1224474555347221",
      "1222344444432221",
      ".12224444442221.",
      "..122222222221..",
      "...1222222221...",
      "....11111111....",
    ],
    "roll-4": [
      "....11111111....",
      "...1333333221...",
      "..133333322221..",
      ".13334344442221.",
      "1333443555442221",
      "1334445555544221",
      "1334445555633221",
      "1334455556654221",
      "1334445556644221",
      "1323345555544221",
      "1224474555447221",
      "1222444443442221",
      ".12224444342221.",
      "..122222222221..",
      "...1222222221...",
      "....11111111....",
    ],
  },
};

/**
 * A wheeling, the Garden Gate's smallest enemy: a bronze ring with one friendly eye that rolls along
 * the floor, turns back at walls, ledges and hazards, and hops up a step one tile high.
 */
export class Wheeling extends Enemy {
  constructor({ x, y }) {
    super({ x, y, width: 16, height: 16, health: 2, contactDamage: 3, sheet: wheelingSheet, frame: "roll-1" });
    this.direction = -1;
    this.steps = 0;
  }

  act(world) {
    this.steps += 1;
    if (this.onGround) this.steer(world);
    this.vx = this.direction * ROLL_SPEED;
    this.flipped = this.direction < 0;
    this.frame = `roll-${1 + (Math.floor(this.steps / STEPS_PER_FRAME) % 4)}`;
  }

  /** Looks one pixel ahead at its feet: a step one tile high is hopped, anything else turns it back. */
  steer(world) {
    const front = this.direction > 0 ? this.x + this.width : this.x - 1;
    if (front < 0 || front >= world.room.width) {
      this.direction = -this.direction;
      return;
    }
    const column = Math.floor(front / TILE_SIZE);
    const floorRow = Math.round((this.y + this.height) / TILE_SIZE);
    if (isSolid(world.behaviourAt(column, floorRow - 1))) {
      if (isSolid(world.behaviourAt(column, floorRow - 2))) this.direction = -this.direction;
      else this.vy = HOP_SPEED;
      return;
    }
    if (!stopsFall(world.behaviourAt, column, floorRow)) this.direction = -this.direction;
  }
}
