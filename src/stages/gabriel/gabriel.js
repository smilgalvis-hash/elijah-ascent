import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { CHOOSE } from "../../angels/angel.js";
import { floorBelow } from "../../angels/chamber.js";
import { randomInteger } from "../../angels/seeded-random.js";
import { gabrielSheet, heraldWaveSheet } from "./gabriel-sheet.js";
import { ScrollBearer, APPEAR_STEPS } from "./scroll-bearer.js";

/** Gabriel's walk between patterns: its pace, its seeded length in steps, and how close he comes. */
export const WALK_SPEED = 0.75;
export const WALK_STEPS = Object.freeze({ shortest: 30, longest: 60 });
export const KEEP_AWAY = 40;
/** Herald-call: steps the trumpet is raised and glowing, the wave's speed, size and cost, and the pause after. */
export const HERALD_WIND_UP = 24;
export const WAVE_SPEED = 3;
export const WAVE_WIDTH = 10;
export const WAVE_HEIGHT = 32;
export const WAVE_DAMAGE = 3;
export const HERALD_RECOVERY = 30;
/** Spear-of-light: his speed rising off screen, the steps the marker shines, his plunge, and the pause after. */
export const RISE_SPEED = 5;
export const MARKER_STEPS = 30;
export const PLUNGE_SPEED = 8;
export const PLUNGE_RECOVERY = 24;
/** Summon-heralds: steps his hand is raised before they appear, the pause after, and the most alive at once. */
export const SUMMON_WIND_UP = 20;
export const SUMMON_RECOVERY = 20;
export const MAXIMUM_HERALDS = 2;
/** The weakness reaction's length: Living Coal sears the trumpet for three seconds. */
export const SEARED_STEPS = 180;

const HERALD_HOVER = 56;
const SMOKE_EVERY = 12;

/** Every ordinary attack Gabriel may choose after a walk. */
export const ATTACKS = Object.freeze(["herald-call", "spear-of-light", "summon-heralds"]);

/** The scroll-bearers alive in the chamber. */
export const heraldsAlive = (world) => world.entities.filter((entity) => entity instanceof ScrollBearer && entity.isAlive).length;

/** Herald-call's sonic wave: tall, but low enough to jump, rolling along the floor until it leaves the room. */
export class HeraldWave extends Entity {
  constructor({ x, floorY, facing }) {
    super({ x: facing > 0 ? x : x - WAVE_WIDTH, y: floorY - WAVE_HEIGHT, width: WAVE_WIDTH, height: WAVE_HEIGHT });
    this.vx = facing * WAVE_SPEED;
    this.facing = facing;
    this.steps = 0;
    this.hostileProjectile = true;
  }

  update(world) {
    this.steps += 1;
    this.x += this.vx;
    if (this.x + this.width < 0 || this.x > world.room.width) {
      this.isAlive = false;
      return;
    }
    if (overlaps(this, world.player)) world.hurtPlayer(WAVE_DAMAGE);
  }

  draw(screen, camera) {
    const frame = Math.floor(this.steps / 4) % 2 === 0 ? "wave-1" : "wave-2";
    const left = this.facing > 0 ? this.x + this.width - heraldWaveSheet.frameWidth : this.x;
    screen.drawSprite(heraldWaveSheet, frame, left - camera.x, this.y - camera.y, { flipped: this.facing < 0 });
  }
}

/** The light that shines on the floor where Gabriel's spear will fall; it touches nothing. */
export class SpearMarker extends Entity {
  constructor({ x, floorY }) {
    super({ x: x - 12, y: floorY - 4, width: 24, height: 4 });
    this.steps = 0;
  }

  update() {
    this.steps += 1;
    if (this.steps >= MARKER_STEPS) this.isAlive = false;
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    const bright = Math.floor(this.steps / 3) % 2 === 0;
    screen.fillRectangle(x + 10, 0, 4, y, "rgba(255, 246, 200, 0.25)");
    screen.fillRectangle(x, y, 24, 4, bright ? "#fff6c8" : "#f0c848");
    screen.fillRectangle(x + 4, y - 2, 16, 2, bright ? "#ffffff" : "#fff6c8");
    screen.fillRectangle(x + 8, y - 4, 8, 2, "#ffffff");
  }
}

/** A puff of smoke from the seared trumpet's mouth, rising and thinning; it touches nothing. */
export class TrumpetSmoke extends Entity {
  constructor(x, y) {
    super({ x: x - 2, y: y - 2, width: 4, height: 4 });
    this.steps = 0;
  }

  update() {
    this.steps += 1;
    this.y -= 0.5;
    this.x += Math.sin(this.steps / 4) * 0.3;
    if (this.steps >= 36) this.isAlive = false;
  }

  draw(screen, camera) {
    const size = 2 + Math.floor(this.steps / 12);
    screen.fillRectangle(this.x - camera.x, this.y - camera.y, size, size, this.steps < 18 ? "#8088a4" : "rgba(128, 136, 164, 0.5)");
  }
}

/** One step of falling for a pattern that stands on the floor. */
const fall = (angel) => {
  angel.vy = Math.min(angel.vy + GRAVITY, MAXIMUM_FALL_SPEED);
};

/** The pixel row of the chamber's floor beneath a point. */
const floorAt = (world, x) => floorBelow(world.room, Math.max(0, Math.min(world.room.columnCount - 1, Math.floor(x / TILE_SIZE))));

const patterns = {
  /** He walks toward Elijah, never nearer than `KEEP_AWAY`, always facing him. */
  walk: {
    enter(angel) {
      Object.assign(angel, { vx: 0, frame: "stand" });
      angel.memory.walkSteps = randomInteger(angel.random, WALK_STEPS.shortest, WALK_STEPS.longest);
    },
    update(angel, world) {
      fall(angel);
      angel.faceToward(world.player);
      const apart = Math.abs(world.player.centreX - angel.centreX);
      angel.vx = apart > KEEP_AWAY && !angel.blockedX ? angel.facing * WALK_SPEED : 0;
      angel.frame = angel.vx === 0 ? "stand" : Math.floor(angel.patternSteps / 10) % 2 === 0 ? "walk-1" : "walk-2";
      return angel.patternSteps >= angel.memory.walkSteps ? CHOOSE : null;
    },
  },

  /** The trumpet raised and glowing for 24 steps, then a wave rolls along the floor toward Elijah. */
  "herald-call": {
    enter(angel, world) {
      Object.assign(angel, { vx: 0, frame: "herald-raise" });
      angel.faceToward(world.player);
    },
    update(angel, world) {
      fall(angel);
      if (angel.patternSteps <= HERALD_WIND_UP) {
        angel.frame = Math.floor(angel.patternSteps / 4) % 2 === 0 ? "herald-raise" : "herald-glow";
        return null;
      }
      if (angel.patternSteps === HERALD_WIND_UP + 1) {
        angel.frame = "herald-blow";
        const x = angel.facing > 0 ? angel.x + angel.width : angel.x;
        world.spawn(new HeraldWave({ x, floorY: angel.y + angel.height, facing: angel.facing }));
        world.playEffect("trumpet-call");
      }
      return angel.patternSteps > HERALD_WIND_UP + HERALD_RECOVERY ? CHOOSE : null;
    },
  },

  /**
   * He rises off screen, a marker shines on the floor beneath Elijah for 30 steps, and he plunges onto
   * it as a spear of light. Below half health he does it twice in a row.
   */
  "spear-of-light": {
    enter(angel) {
      Object.assign(angel, { vx: 0, frame: "rise" });
      angel.memory.spear = { phase: "rise", steps: 0 };
    },
    update(angel, world) {
      const spear = angel.memory.spear;
      spear.steps += 1;
      if (spear.phase === "rise") {
        angel.vy = -RISE_SPEED;
        if (angel.y + angel.height >= 0) return null;
        const inset = TILE_SIZE + angel.width / 2;
        const x = Math.max(inset, Math.min(world.room.width - inset, world.player.centreX));
        const floorY = floorAt(world, x);
        world.spawn(new SpearMarker({ x, floorY }));
        Object.assign(angel, { x: x - angel.width / 2, vy: 0, frame: "spear" });
        Object.assign(spear, { phase: "mark", steps: 0 });
        return null;
      }
      if (spear.phase === "mark") {
        angel.vy = 0;
        if (spear.steps >= MARKER_STEPS) Object.assign(spear, { phase: "plunge", steps: 0 });
        return null;
      }
      if (spear.phase === "plunge") {
        angel.vy = PLUNGE_SPEED;
        if (!angel.onGround) return null;
        Object.assign(angel, { vy: 0, frame: "stand" });
        Object.assign(spear, { phase: "recover", steps: 0 });
        world.shakeScreen(2, 10);
        return null;
      }
      fall(angel);
      angel.faceToward(world.player);
      if (spear.steps < PLUNGE_RECOVERY) return null;
      if (angel.health < angel.maximumHealth / 2 && !angel.memory.speared) {
        angel.memory.speared = true;
        return "spear-of-light";
      }
      angel.memory.speared = false;
      return CHOOSE;
    },
  },

  /** His hand raised for 20 steps, then scroll-bearers shine into being, never more than two alive. */
  "summon-heralds": {
    enter(angel, world) {
      Object.assign(angel, { vx: 0, frame: "summon" });
      angel.faceToward(world.player);
    },
    update(angel, world) {
      fall(angel);
      if (angel.patternSteps === SUMMON_WIND_UP) {
        const hoverY = floorAt(world, angel.centreX) - HERALD_HOVER;
        const places = [-1, 1].map((side) => Math.max(0, Math.min(world.room.width - 16, angel.centreX + side * 48 - 8)));
        for (const x of places.slice(0, Math.max(0, MAXIMUM_HERALDS - heraldsAlive(world)))) {
          world.spawn(new ScrollBearer({ x, y: hoverY, appearSteps: APPEAR_STEPS }));
        }
        angel.frame = "stand";
      }
      return angel.patternSteps >= SUMMON_WIND_UP + SUMMON_RECOVERY ? CHOOSE : null;
    },
  },

  /** The weakness reaction: the trumpet smokes and he shakes his stung hand, attacking with nothing. */
  "trumpet-seared": {
    enter(angel) {
      Object.assign(angel, { vx: 0, frame: "seared-1" });
      angel.memory.speared = false;
    },
    update(angel, world) {
      fall(angel);
      angel.vx = 0;
      angel.frame = Math.floor(angel.patternSteps / 6) % 2 === 0 ? "seared-1" : "seared-2";
      if (angel.patternSteps % SMOKE_EVERY === 1) {
        const mouthX = angel.facing > 0 ? angel.x + 34 : angel.x + angel.width - 34;
        world.spawn(new TrumpetSmoke(mouthX, angel.y + 36));
      }
      return angel.patternSteps >= SEARED_STEPS ? CHOOSE : null;
    },
  },
};

/**
 * Gabriel the Archangel, herald of the throne (C8): he walks toward Elijah between attacks, and
 * chooses each attack by seeded chance — the herald-call, the spear of light, or summoning heralds
 * while fewer than two fly. He grants Trumpet Call; Living Coal is his weakness, searing his trumpet.
 */
export const gabrielDefinition = {
  id: "gabriel",
  name: "Gabriel",
  title: "Archangel, Herald of the Throne",
  sheet: gabrielSheet,
  power: "trumpet-call",
  weakness: "living-coal",
  maximumHealth: 28,
  falls: false,
  introPose: "herald-raise",
  patterns,
  choosePattern(angel, world) {
    if (angel.patternId !== "walk") return "walk";
    const attacks = heraldsAlive(world) < MAXIMUM_HERALDS ? ATTACKS : ATTACKS.filter((attack) => attack !== "summon-heralds");
    return attacks[randomInteger(angel.random, 0, attacks.length - 1)];
  },
  weaknessReaction: { pattern: "trumpet-seared", durationTicks: SEARED_STEPS },
};
