import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "../../world/entity.js";
import { Enemy } from "../../world/enemy.js";

/** Steps between two sparks the keeper throws. */
export const THROW_STEPS = 120;
/** The spark's speeds as it leaves the censer, in pixels per step. */
export const SPARK_SPEED = Object.freeze({ x: 1.25, y: -3.5 });
/** What a spark costs Elijah. */
export const SPARK_DAMAGE = 2;
/** Steps the keeper holds its throwing pose. */
const THROW_POSE_STEPS = 16;

export const censerKeeperSheet = {
  name: "censer-keeper",
  palette: [
    "transparent", "#2c0c10", "#401824", "#8c1c24", "#a83038", "#d8a838", "#8a6420", "#f0d070",
    "#e85020", "#f8a030", "#fff0a0", "#d0c4b0",
  ],
  frameWidth: 16,
  frameHeight: 24,
  frames: {
    "swing-1": [
      "................",
      ".....1111.......",
      "....122221......",
      "...12222221.....",
      "...12bb1b21.....",
      "...12bbbb21.....",
      "....122221......",
      "...1533335111...",
      "..153333351561..",
      "..133433331651..",
      "..13343331.1....",
      "..1334333415....",
      "..1334333155....",
      "..133433331a9...",
      "..13343333189...",
      "..133433331.....",
      "..133433331.....",
      "..1334333331....",
      ".13343333331....",
      ".13343333331....",
      ".15555555551....",
      ".16666666661....",
      "..1221..1221....",
      "..1111..1111....",
    ],
    "swing-2": [
      "................",
      ".....1111.......",
      "....122221......",
      "...12222221.....",
      "...12bb1b21.....",
      "...12bbbb21.....",
      "....122221......",
      "...153333511....",
      "..15333335561...",
      "..133433331651..",
      "..133433331.1...",
      "..1334333311....",
      "..133433331.1...",
      "..13343333115...",
      "..1334333315a9..",
      "..133433331189..",
      "..133433331.....",
      "..1334333331....",
      ".13343333331....",
      ".13343333331....",
      ".15555555551....",
      ".16666666661....",
      "..1221..1221....",
      "..1111..1111....",
    ],
    throw: [
      "...........a....",
      ".....1111.a9a...",
      "....12222119....",
      "...122222215....",
      "...12bb1b2151...",
      "...12bbbb2151...",
      "....1222215.....",
      "...153333351....",
      "..1533333351....",
      "..13343333.1....",
      "..13343333......",
      "..1334333.......",
      "..1334333.......",
      "..133433331.....",
      "..133433331.....",
      "..133433331.....",
      "..133433331.....",
      "..1334333331....",
      ".13343333331....",
      ".13343333331....",
      ".15555555551....",
      ".16666666661....",
      "..1221..1221....",
      "..1111..1111....",
    ],
  },
};

/**
 * A spark flung from a keeper's censer: it arcs up and falls, hurting Elijah if it lands on him and
 * going out on the first tile it meets. A whirlwind can blow it away.
 */
export class FallingSpark extends Entity {
  constructor({ x, y, facing }) {
    super({ x: x - 3, y: y - 3, width: 6, height: 6 });
    this.vx = facing * SPARK_SPEED.x;
    this.vy = SPARK_SPEED.y;
    this.hostileProjectile = true;
    this.steps = 0;
  }

  update(world) {
    this.steps += 1;
    this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.vx, this.vy, { passOneWay: true });
    if (moved.blockedX || moved.blockedY || this.y > world.room.height) {
      this.isAlive = false;
      return;
    }
    if (!overlaps(this, world.player)) return;
    world.hurtPlayer(SPARK_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    const bright = Math.floor(this.steps / 3) % 2 === 0;
    screen.fillRectangle(x + 1, y + 1, 4, 4, "#e85020");
    screen.fillRectangle(x + 2, y + 2, 2, 2, bright ? "#fff0a0" : "#f8a030");
    screen.fillRectangle(x + 2, y + 5, 2, 2, "#8c1c24");
  }
}

/**
 * A small robed figure tending a swinging censer (FR6): it takes three hits, stands its ground
 * facing Elijah, and every two seconds flings a falling spark at him.
 */
export class CenserKeeper extends Enemy {
  constructor({ x, y }) {
    super({ x, y: y - 8, width: 16, height: 24, health: 3, contactDamage: 2, sheet: censerKeeperSheet, frame: "swing-1" });
    this.steps = 0;
  }

  act(world) {
    this.steps += 1;
    this.vx = 0;
    const facing = world.player.centreX < this.centreX ? -1 : 1;
    this.flipped = facing < 0;
    const sinceThrow = this.steps % THROW_STEPS;
    if (sinceThrow === 0) {
      const handX = facing > 0 ? this.x + this.width : this.x;
      world.spawn(new FallingSpark({ x: handX, y: this.y + 2, facing }));
    }
    if (this.steps >= THROW_STEPS && sinceThrow < THROW_POSE_STEPS) this.frame = "throw";
    else this.frame = Math.floor(this.steps / 15) % 2 === 0 ? "swing-1" : "swing-2";
  }
}
