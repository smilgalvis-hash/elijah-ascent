import { Entity, overlaps } from "../../world/entity.js";
import { Spark } from "../../world/sparks.js";
import { CHOOSE } from "../../angels/angel.js";
import { randomInteger } from "../../angels/seeded-random.js";
import { GustZone } from "./gust-zone.js";
import { kerubielSheet, thrownWheelSheet, leafBladeSheet } from "./kerubiel-sheet.js";

/** The shortest and longest rest between two attacks, in steps. */
export const REST_STEPS = Object.freeze({ shortest: 30, longest: 60 });
/** The attacks Kerubiel chooses between, never the same one twice running. */
export const ATTACKS = Object.freeze(["whirlwind-dash", "wheel-throw", "gale"]);

/** Steps his wheels rev before a dash, and the pixels per step he dashes at. */
export const REV_STEPS = 24;
export const DASH_SPEED = 4;
/** Steps he holds a wheel up before he throws it, and what it costs Elijah. */
export const RAISE_STEPS = 20;
export const WHEEL_DAMAGE = 3;
/** Steps he spreads his wings before the gale, and the steps it blows. */
export const SPREAD_STEPS = 30;
export const GALE_STEPS = 90;
/** Pixels per step a leaf-blade drifts, the pixels between two of them, and what one costs Elijah. */
export const BLADE_SPEED = 1.5;
export const BLADE_SPACING = 64;
export const BLADE_DAMAGE = 2;
/**
 * The height of each leaf-blade's top above the floor, in the order they come: the first at his feet,
 * the second at his chest, both to be jumped, and the third at the height of his head in a jump,
 * which passes over him if he stays down.
 */
export const BLADE_HEIGHTS = Object.freeze({ foot: 9, chest: 19, head: 33 });
/** Steps the grounded reaction lasts. */
export const GROUNDED_STEPS = 120;

const WHEEL_GRAVITY = 0.2;
const THROW_RISE = -3.5;
const MAXIMUM_THROW_SPEED = 3;
const BOUNCE_SPEED = -2.5;
const RETURN_SPEED = 3;
const WHEEL_LIFE_STEPS = 300;
const THROW_POSE_STEPS = 12;
const SPARK_EVERY = 4;

/** Whether Kerubiel has fallen below half his health, when his dash runs straight into a throw. */
export const belowHalf = (angel) => angel.health < angel.maximumHealth / 2;

/**
 * The wheel of light Kerubiel throws: it arcs toward where Elijah stood, bounces once on the floor
 * and flies back to Kerubiel's hand, hurting Elijah wherever it touches him.
 */
export class ThrownWheel extends Entity {
  constructor({ x, y, targetX, floorY, owner }) {
    super({ x: x - 8, y: y - 8, width: 16, height: 16 });
    this.owner = owner;
    this.hostileProjectile = true;
    this.state = "out";
    this.steps = 0;
    this.vy = THROW_RISE;
    const fall = Math.max(0, floorY - (this.y + this.height));
    const flightSteps = (-THROW_RISE + Math.sqrt(THROW_RISE ** 2 + 2 * WHEEL_GRAVITY * fall)) / WHEEL_GRAVITY;
    this.vx = Math.max(-MAXIMUM_THROW_SPEED, Math.min(MAXIMUM_THROW_SPEED, (targetX - this.centreX) / flightSteps));
  }

  update(world) {
    this.steps += 1;
    if (this.state === "back") this.flyHome();
    else this.arc(world);
    if (this.steps > WHEEL_LIFE_STEPS) this.isAlive = false;
    if (this.isAlive && overlaps(this, world.player)) world.hurtPlayer(WHEEL_DAMAGE);
  }

  arc(world) {
    this.vy += WHEEL_GRAVITY;
    const moved = world.moveEntity(this, this.vx, this.vy);
    if (moved.blockedX) this.vx = -this.vx;
    if (moved.landed && this.state === "out") Object.assign(this, { vy: BOUNCE_SPEED, state: "bounced" });
    else if (this.state === "bounced" && this.vy >= 0) this.state = "back";
  }

  flyHome() {
    const dx = this.owner.centreX - this.centreX;
    const dy = this.owner.centreY - this.centreY;
    const distance = Math.hypot(dx, dy);
    if (distance <= RETURN_SPEED || overlaps(this, this.owner)) {
      this.isAlive = false;
      return;
    }
    this.x += (dx / distance) * RETURN_SPEED;
    this.y += (dy / distance) * RETURN_SPEED;
  }

  draw(screen, camera) {
    const frame = Math.floor(this.steps / 3) % 2 === 0 ? "spin-1" : "spin-2";
    screen.drawSprite(thrownWheelSheet, frame, this.x - camera.x, this.y - camera.y);
  }
}

/** One leaf-blade of the gale: it drifts across the chamber at one height until it strikes Elijah or leaves. */
export class LeafBlade extends Entity {
  constructor({ x, y, direction }) {
    super({ x, y, width: 12, height: 6 });
    this.vx = direction * BLADE_SPEED;
    this.baseY = y;
    this.steps = 0;
    this.hostileProjectile = true;
  }

  update(world) {
    this.steps += 1;
    this.x += this.vx;
    this.y = this.baseY + Math.round(Math.sin(this.steps / 8));
    const gone = this.vx > 0 ? this.x > world.room.width : this.x + this.width < 0;
    if (gone) {
      this.isAlive = false;
      return;
    }
    if (!overlaps(this, world.player)) return;
    world.hurtPlayer(BLADE_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    const frame = Math.floor(this.steps / 6) % 2 === 0 ? "blade-1" : "blade-2";
    screen.drawSprite(leafBladeSheet, frame, this.x - camera.x, this.y - camera.y, { flipped: this.vx < 0 });
  }
}

const rest = (angel) => Object.assign(angel, { vx: 0, frame: "stand" });

/** Begins an attack facing Elijah, remembering it so the next one differs. */
const windUp = (angel, world, attack, frame) => {
  Object.assign(angel, { vx: 0, frame });
  angel.faceToward(world.player);
  angel.memory.lastAttack = attack;
};

/** Kerubiel's patterns (C8): a rest between attacks, his three attacks, and his weakness reaction. */
const patterns = {
  idle: {
    enter(angel) {
      rest(angel);
      angel.memory.restSteps = randomInteger(angel.random, REST_STEPS.shortest, REST_STEPS.longest);
    },
    update(angel, world) {
      angel.faceToward(world.player);
      return angel.patternSteps >= angel.memory.restSteps ? CHOOSE : null;
    },
  },
  "whirlwind-dash": {
    enter(angel, world) {
      windUp(angel, world, "whirlwind-dash", "rev");
      angel.memory.rebounded = false;
    },
    update(angel, world) {
      if (angel.patternSteps <= REV_STEPS) {
        if (angel.patternSteps % SPARK_EVERY === 0) {
          const offset = angel.patternSteps % (2 * SPARK_EVERY) === 0 ? 10 : 30;
          world.spawn(new Spark(angel.x + offset, angel.y + angel.height - 4, 0, -1));
        }
        return null;
      }
      if (angel.patternSteps === REV_STEPS + 1) {
        Object.assign(angel, { vx: angel.facing * DASH_SPEED, frame: "dash" });
        return null;
      }
      if (!angel.blockedX) return null;
      if (!angel.memory.rebounded) {
        angel.memory.rebounded = true;
        angel.facing = -angel.facing;
        angel.vx = angel.facing * DASH_SPEED;
        return null;
      }
      rest(angel);
      return belowHalf(angel) ? "wheel-throw" : CHOOSE;
    },
  },
  "wheel-throw": {
    enter(angel, world) {
      windUp(angel, world, "wheel-throw", "raise");
      angel.memory.wheel = null;
    },
    update(angel, world) {
      if (angel.patternSteps <= RAISE_STEPS) return null;
      if (angel.patternSteps === RAISE_STEPS + 1) {
        const handX = angel.facing > 0 ? angel.x + 32 : angel.x + 8;
        angel.memory.wheel = world.spawn(new ThrownWheel({
          x: handX, y: angel.y + 6, targetX: world.player.centreX, floorY: angel.y + angel.height, owner: angel,
        }));
        angel.frame = "throw";
        return null;
      }
      if (angel.patternSteps === RAISE_STEPS + THROW_POSE_STEPS) angel.frame = "stand";
      return angel.memory.wheel.isAlive ? null : CHOOSE;
    },
  },
  gale: {
    enter(angel, world) {
      windUp(angel, world, "gale", "spread");
    },
    update(angel, world) {
      if (angel.patternSteps === SPREAD_STEPS + 1) blowGale(angel, world);
      return angel.patternSteps > SPREAD_STEPS + GALE_STEPS ? CHOOSE : null;
    },
  },
  grounded: {
    enter(angel) {
      Object.assign(angel, { vx: 0, frame: "grounded-1" });
    },
    update(angel) {
      angel.vx = 0;
      angel.frame = Math.floor(angel.patternSteps / 8) % 2 === 0 ? "grounded-1" : "grounded-2";
      return null;
    },
  },
};

/** The gale: a wind across the chamber toward the far wall, and three leaf-blades drifting with it. */
function blowGale(angel, world) {
  const floorY = angel.y + angel.height;
  world.spawn(new GustZone({
    x: 0, y: 0, width: world.room.width, height: floorY, direction: angel.facing > 0 ? "right" : "left", lifeSteps: GALE_STEPS,
  }));
  const front = angel.facing > 0 ? angel.x + angel.width : angel.x - 12;
  Object.values(BLADE_HEIGHTS).forEach((height, order) => {
    world.spawn(new LeafBlade({ x: front - angel.facing * order * BLADE_SPACING, y: floorY - height, direction: angel.facing }));
  });
}

/**
 * Kerubiel, the Cherub of the Garden Gate (C8): he rests, then revs his wheels and dashes across the
 * chamber, throws a wheel of light, or spreads his wings into a gale, never the same attack twice in
 * a row. Below half health his dash runs straight into a throw. The Trumpet Call grounds him.
 */
export const kerubielDefinition = {
  id: "kerubiel",
  name: "Kerubiel",
  title: "Cherub of the Garden Gate",
  sheet: kerubielSheet,
  power: "whirlwind",
  weakness: "trumpet-call",
  maximumHealth: 28,
  introPose: "spread",
  patterns,
  choosePattern(angel) {
    if (angel.patternId !== "idle") return "idle";
    const choices = ATTACKS.filter((attack) => attack !== angel.memory.lastAttack);
    return choices[randomInteger(angel.random, 0, choices.length - 1)];
  },
  weaknessReaction: { pattern: "grounded", durationTicks: GROUNDED_STEPS },
};
