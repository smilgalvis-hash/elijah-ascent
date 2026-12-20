import { Entity, overlaps } from "../../world/entity.js";
import { Enemy } from "../../world/enemy.js";

/** Steps between two volleys of thorns. */
export const SPIT_EVERY = 90;
/** Steps the bud swells before it spits, and stays open after. */
export const OPENING_STEPS = 20;
export const OPEN_STEPS = 16;
/** Pixels per step a thorn flies forward, what it costs Elijah, and the rise or fall of each in the fan. */
export const THORN_SPEED = 1.5;
export const THORN_DAMAGE = 2;
export const FAN = Object.freeze([-0.6, 0, 0.6]);

export const thornspriteSheet = {
  name: "thornsprite",
  palette: ["transparent", "#24301c", "#2e6a3a", "#5ea24a", "#a8d860", "#d04878", "#f088a8", "#f4f0e0", "#3a1020", "#f0c020"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    closed: [
      "................",
      "................",
      "......1111......",
      ".....165551.....",
      "....16655551....",
      "....16655551....",
      "....16655551....",
      "...1555959551...",
      "...1555555551...",
      "..1.15555551.11.",
      ".171155555511371",
      ".13312222221331.",
      ".1333122221331..",
      "..1443222133441.",
      "..133442234431..",
      "...1111111111...",
    ],
    opening: [
      "........1.......",
      ".......171......",
      ".....117571.....",
      "....16658551....",
      "...1666585551...",
      "...1666585551...",
      "...1666585551...",
      "..155595859551..",
      "..155555555551..",
      "..1155555555111.",
      ".171555555551371",
      ".13352222225331.",
      ".1333522225331..",
      "..1443222133441.",
      "..133442234431..",
      "...1111111111...",
    ],
    open: [
      ".....111111.....",
      "....16666661....",
      ".1...166661...1.",
      "151..166661..151",
      "1551.16661..151.",
      ".15511155111551.",
      ".15555555555551.",
      ".1555588785551..",
      "..155878887551..",
      "..1158888885111.",
      ".171558888551371",
      ".13312222221331.",
      ".1333122221331..",
      "..1443222133441.",
      "..133442234431..",
      "...1111111111...",
    ],
  },
};

export const thornSheet = {
  name: "thorn",
  palette: ["transparent", "#24301c", "#e8e4d8", "#ffffff"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    thorn: [
      "........",
      "........",
      ".111....",
      "1222111.",
      "12333331",
      ".111111.",
      "........",
      "........",
    ],
  },
};

/** One thorn of a thornsprite's volley: it flies straight on until it strikes Elijah, a wall or the room's edge. */
export class Thorn extends Entity {
  constructor({ x, y, vx, vy }) {
    super({ x: x - 3, y: y - 3, width: 6, height: 6 });
    Object.assign(this, { vx, vy });
    this.hostileProjectile = true;
  }

  update(world) {
    this.x += this.vx;
    this.y += this.vy;
    const outside = this.x + this.width < 0 || this.x > world.room.width || this.y + this.height < 0 || this.y > world.room.height;
    if (outside || world.isSolidAt(this.centreX, this.centreY)) {
      this.isAlive = false;
      return;
    }
    if (!overlaps(this, world.player)) return;
    world.hurtPlayer(THORN_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    screen.drawSprite(thornSheet, "thorn", this.x - 1 - camera.x, this.y - 1 - camera.y, { flipped: this.vx < 0 });
  }
}

/**
 * A thornsprite: a bud set in a hedge that swells, opens every 90 steps and spits three thorns in a
 * fan toward Elijah, then closes again.
 */
export class Thornsprite extends Enemy {
  constructor({ x, y }) {
    super({ x, y, width: 16, height: 16, health: 1, contactDamage: 2, falls: false, sheet: thornspriteSheet, frame: "closed" });
    // Begins closed, its first volley a full wait away.
    this.steps = OPEN_STEPS - 1;
  }

  act(world) {
    this.steps += 1;
    const facing = world.player.centreX < this.centreX ? -1 : 1;
    const cycle = this.steps % SPIT_EVERY;
    if (cycle === 0) this.spit(world, facing);
    if (cycle === 0 || cycle < OPEN_STEPS) this.frame = "open";
    else if (cycle >= SPIT_EVERY - OPENING_STEPS) this.frame = "opening";
    else this.frame = "closed";
  }

  spit(world, facing) {
    for (const rise of FAN) {
      world.spawn(new Thorn({ x: this.centreX + facing * 4, y: this.centreY, vx: facing * THORN_SPEED, vy: rise }));
    }
  }
}
