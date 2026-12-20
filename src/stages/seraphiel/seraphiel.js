import { Entity, overlaps } from "../../world/entity.js";
import { CHOOSE } from "../../angels/angel.js";
import { randomInteger } from "../../angels/seeded-random.js";
import { burst } from "../../world/sparks.js";
import { ELIJAH_HEIGHT, ELIJAH_WIDTH, RUN_SPEED } from "../../player/constants.js";
import { seraphielSheet } from "./seraphiel-sheet.js";

/** What each of Seraphiel's fires costs Elijah. */
export const FIRE_DAMAGE = 4;
/** The chamber's open floor, wall to wall, and where its floor and ceiling are, in pixels. */
export const ARENA = Object.freeze({ left: 16, right: 240, ceiling: 16, floor: 192 });
/** Where Seraphiel hovers between attacks: low enough for a jumping shot to reach it. */
export const HOVER_Y = 96;
/** The shortest and longest rest between two attacks, in steps. */
export const REST_STEPS = Object.freeze({ shortest: 40, longest: 70 });
const FLY_SPEED = 2.5;
const BOB_HEIGHT = 3;

/** Steps the face-wings part on a brighter glow before the coals fall (`coal-rain`). */
export const RAIN_TELL_STEPS = 24;
/** The coals that fall, the ceiling's slots they fall from and the slots left free for Elijah. */
export const RAIN_COALS = 5;
export const RAIN_SLOTS = 7;
export const RAIN_SLOT_WIDTH = (ARENA.right - ARENA.left) / RAIN_SLOTS;
/** How far from Elijah the gap may open: near enough to reach before the coals land. */
export const RAIN_REACH = 96;
const COAL_GRAVITY = 0.1;
const COAL_WIDTH = 24;
const COAL_HEIGHT = 16;
const RAIN_STEPS = 110;

/** Steps Seraphiel flares at one side before its wing sweeps across (`wing-sweep`). */
export const SWEEP_FLARE_STEPS = 20;
/** Pixels per step the sweep crosses the chamber. */
export const SWEEP_SPEED = 3;
/** Where Seraphiel flies as it sweeps: above anything Elijah's jump can reach. */
export const SWEEP_Y = ARENA.ceiling;
/** The burning band its wing drags across the room: through a jump's height, or along the floor. */
export const SWEEP_BANDS = Object.freeze({
  head: { top: 140, height: 20 },
  floor: { top: ARENA.floor - 14, height: 14 },
});
const SWEEP_BAND_WIDTH = 32;

/** Pixels per step each ring of the holy cry spreads, and the steps between its two rings (`holy-cry`). */
export const RING_SPEED = 1.5;
export const RING_GAP_STEPS = 100;
/** The floor positions a ring's gap can open over, as pixels from the left of the room. */
export const RING_GAP_SPOTS = Object.freeze([40, 88, 168, 216]);
/** How far either side of its spot a ring's gap reaches, wide enough for Elijah to stand in. */
export const RING_GAP_HALF_WIDTH = 12;
const RING_START_RADIUS = 24;
const RING_MOTE_SPACING = 6;
const RING_MOTE_SIZE = 4;
const CRY_Y = ARENA.ceiling;

/** Steps the whirlwind holds Seraphiel grounded and grey (`wings-folded`, BR6.5). */
export const FOLDED_STEPS = 120;
/** Steps before the reaction ends that its fire flickers back. */
const REKINDLE_STEPS = 18;

const FLAME = ["#fff0a0", "#f8a030", "#e85020", "#a01c20"];

/** Sets the angel flying toward a point at `speed`; answers whether it is there. */
function flyToward(angel, x, y, speed = FLY_SPEED) {
  const dx = x - angel.x;
  const dy = y - angel.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= speed) {
    Object.assign(angel, { vx: dx, vy: dy });
    return true;
  }
  Object.assign(angel, { vx: (dx / distance) * speed, vy: (dy / distance) * speed });
  return false;
}

/** Each of Seraphiel's fires: removed when the whirlwind blows its flames out. */
class SeraphFire extends Entity {
  constructor(box) {
    super(box);
    this.seraphFire = true;
    this.steps = 0;
  }

  burn(world, box = this) {
    if (overlaps(box, world.player)) world.hurtPlayer(FIRE_DAMAGE);
  }
}

/**
 * One coal of the coal rain: a glowing mark on the ceiling while Seraphiel's face-wings part, then
 * a falling coal that hurts what it lands on and breaks into sparks on the floor.
 */
export class FallingCoal extends SeraphFire {
  constructor({ x, delay }) {
    super({ x, y: ARENA.ceiling, width: COAL_WIDTH, height: COAL_HEIGHT });
    this.delay = delay;
    this.hostileProjectile = true;
  }

  get falling() {
    return this.steps > this.delay;
  }

  update(world) {
    this.steps += 1;
    if (!this.falling) return;
    this.vy += COAL_GRAVITY;
    this.y += this.vy;
    if (this.y + this.height >= ARENA.floor) {
      this.y = ARENA.floor - this.height;
      this.isAlive = false;
      for (const spark of burst(this.centreX, this.y + this.height - 2, 4)) world.spawn(spark);
      return;
    }
    this.burn(world);
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    if (!this.falling) {
      // The mark: a glow on the ceiling where the coal will drop, brighter as it nears.
      const lit = this.steps > this.delay / 2 || Math.floor(this.steps / 3) % 2 === 0;
      screen.fillRectangle(x + 2, y, COAL_WIDTH - 4, 3, lit ? FLAME[1] : FLAME[2]);
      screen.fillRectangle(x + 6, y + 3, COAL_WIDTH - 12, 2, lit ? FLAME[0] : FLAME[1]);
      return;
    }
    screen.fillRectangle(x + 8, y - 6, 8, 6, FLAME[3]);
    screen.fillRectangle(x + 10, y - 10, 4, 6, FLAME[2]);
    screen.fillRectangle(x + 1, y + 2, COAL_WIDTH - 2, COAL_HEIGHT - 3, "#2c0c10");
    screen.fillRectangle(x, y + 4, COAL_WIDTH, COAL_HEIGHT - 7, "#2c0c10");
    screen.fillRectangle(x + 2, y + 3, COAL_WIDTH - 4, COAL_HEIGHT - 5, FLAME[3]);
    screen.fillRectangle(x + 4, y + 5, COAL_WIDTH - 8, COAL_HEIGHT - 9, FLAME[2]);
    screen.fillRectangle(x + 8, y + 6, 8, 3, Math.floor(this.steps / 3) % 2 === 0 ? FLAME[0] : FLAME[1]);
  }
}

/**
 * The band of flame Seraphiel's lowered wing drags across the chamber in the wing sweep, at a jump's
 * height or along the floor. While Seraphiel flares it only smoulders, showing where it will burn.
 */
export class WingFlame extends SeraphFire {
  constructor({ angel, band }) {
    super({ x: angel.centreX - SWEEP_BAND_WIDTH / 2, y: band.top, width: SWEEP_BAND_WIDTH, height: band.height });
    this.angel = angel;
    this.lit = false;
  }

  update(world) {
    this.steps += 1;
    this.x = this.angel.centreX - this.width / 2;
    if (this.lit) this.burn(world);
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    if (!this.lit) {
      if (Math.floor(this.steps / 3) % 2 === 0) screen.fillRectangle(x + 4, y + this.height / 2 - 1, this.width - 8, 3, FLAME[2]);
      return;
    }
    // A trail of embers up to the wing it hangs from.
    const reach = Math.max(1, this.y - this.angel.y - this.angel.height);
    for (let ember = 0; ember < 4; ember += 1) {
      const emberY = this.angel.y + this.angel.height + ((this.steps * 2 + ember * 12) % reach);
      screen.fillRectangle(x + 8 + ember * 5, emberY - camera.y, 2, 2, FLAME[1]);
    }
    const wave = this.steps % 4 < 2 ? 0 : 1;
    screen.fillRectangle(x, y + 2, this.width, this.height - 4, FLAME[3]);
    screen.fillRectangle(x + 2, y + 1 + wave, this.width - 4, this.height - 3, FLAME[2]);
    screen.fillRectangle(x + 6, y + 3, this.width - 12, this.height - 7, FLAME[1]);
    screen.fillRectangle(x + 10, y + 5 - wave, this.width - 20, this.height - 10, FLAME[0]);
  }
}

/**
 * The bounds of the angle, from straight down, that a ring's gap leaves open over a spot on the floor:
 * every angle at which the ring would touch Elijah standing within `RING_GAP_HALF_WIDTH` of it.
 */
export function ringGapAngles(centre, spotX) {
  const offset = spotX - centre.x;
  const corner = (x, y) => Math.atan2(x - centre.x, y - centre.y);
  const angles = [];
  for (const x of [spotX - RING_GAP_HALF_WIDTH, spotX + RING_GAP_HALF_WIDTH]) {
    for (const y of [ARENA.floor, ARENA.floor - ELIJAH_HEIGHT]) angles.push(corner(x, y));
  }
  const margin = (RING_MOTE_SIZE / 2) / Math.hypot(offset, ARENA.floor - centre.y);
  return { from: Math.min(...angles) - margin, to: Math.max(...angles) + margin };
}

/**
 * Whether Elijah, leaving the gap over `from` once the first ring has passed him there, can walk at
 * running speed to the gap over `to` before the second ring reaches him — the only pairs of gaps the
 * holy cry may open, so that its second gap is always one he can reach.
 */
export function ringGapWalkable(centre, from, to) {
  const radiusAt = (steps) => RING_START_RADIUS + steps * RING_SPEED;
  const nearest = (x) => Math.hypot(Math.max(0, Math.abs(x - centre.x) - ELIJAH_WIDTH / 2), ARENA.floor - ELIJAH_HEIGHT - centre.y);
  const farthest = Math.hypot(Math.abs(from - centre.x) + ELIJAH_WIDTH / 2, ARENA.floor - centre.y) + RING_MOTE_SIZE;
  let steps = 0;
  while (radiusAt(steps) < farthest) steps += 1;
  const sheltered = (x) => Math.abs(x - to) <= RING_GAP_HALF_WIDTH - ELIJAH_WIDTH / 2;
  for (let x = from; !sheltered(x); steps += 1) {
    x += Math.sign(to - from) * RUN_SPEED;
    const second = steps + 1 - RING_GAP_STEPS;
    if (second >= 0 && radiusAt(second) + RING_MOTE_SIZE >= nearest(x)) return false;
  }
  return true;
}

/**
 * One ring of the holy cry: fire spreading from Seraphiel in every direction, so it rolls outward
 * along the floor, with one gap that passes over a single spot of it. Each mote of fire drawn is a
 * mote that burns.
 */
export class FireRing extends SeraphFire {
  constructor({ centre, gapX }) {
    super({ x: centre.x, y: centre.y, width: 0, height: 0 });
    this.centre = { ...centre };
    this.radius = RING_START_RADIUS;
    this.gapX = gapX;
    this.gap = ringGapAngles(centre, gapX);
  }

  /** The ring's motes inside the room, its gap left open. */
  motes(room) {
    const count = Math.ceil((2 * Math.PI * this.radius) / RING_MOTE_SPACING);
    const motes = [];
    for (let index = 0; index < count; index += 1) {
      const angle = -Math.PI + (index * 2 * Math.PI) / count;
      if (angle >= this.gap.from && angle <= this.gap.to) continue;
      const x = this.centre.x + Math.sin(angle) * this.radius - RING_MOTE_SIZE / 2;
      const y = this.centre.y + Math.cos(angle) * this.radius - RING_MOTE_SIZE / 2;
      if (x < ARENA.left - RING_MOTE_SIZE || x > ARENA.right || y < ARENA.ceiling - RING_MOTE_SIZE || y > ARENA.floor) continue;
      if (room && (x < 0 || x > room.width)) continue;
      motes.push({ x, y, width: RING_MOTE_SIZE, height: RING_MOTE_SIZE });
    }
    return motes;
  }

  update(world) {
    this.steps += 1;
    this.radius += RING_SPEED;
    const motes = this.motes(world.room);
    if (motes.length === 0 && this.radius > RING_START_RADIUS * 2) {
      this.isAlive = false;
      return;
    }
    for (const mote of motes) {
      if (!overlaps(mote, world.player)) continue;
      world.hurtPlayer(FIRE_DAMAGE);
      break;
    }
  }

  draw(screen, camera) {
    const bright = Math.floor(this.steps / 3) % 2 === 0;
    for (const mote of this.motes(null)) {
      screen.fillRectangle(mote.x - camera.x, mote.y - camera.y, RING_MOTE_SIZE, RING_MOTE_SIZE, FLAME[2]);
      screen.fillRectangle(mote.x + 1 - camera.x, mote.y + 1 - camera.y, 2, 2, bright ? FLAME[0] : FLAME[1]);
    }
  }
}

/** A puff of smoke where the whirlwind put Seraphiel's fire out; it touches nothing. */
export class Smoke extends Entity {
  constructor(x, y, drift) {
    super({ x: x - 4, y: y - 4, width: 8, height: 8 });
    this.vx = drift;
    this.stepsLeft = 40;
  }

  update() {
    this.x += this.vx;
    this.y -= 0.5;
    this.stepsLeft -= 1;
    if (this.stepsLeft <= 0) this.isAlive = false;
  }

  draw(screen, camera) {
    const size = this.stepsLeft > 20 ? 8 : 6;
    const inset = (8 - size) / 2;
    screen.fillRectangle(this.x + inset - camera.x, this.y + inset - camera.y, size, size, this.stepsLeft > 20 ? "#b0a8a8" : "#5a5058");
  }
}

const hoverX = (world) => (world.player.centreX < (ARENA.left + ARENA.right) / 2 ? 160 : 56);

/** Seraphiel's patterns: a hover between attacks, its three attacks, and its weakness reaction. */
const patterns = {
  hover: {
    enter(angel, world) {
      angel.memory.restSteps = randomInteger(angel.random, REST_STEPS.shortest, REST_STEPS.longest);
      angel.memory.hoverX = hoverX(world);
    },
    update(angel, world) {
      angel.faceToward(world.player);
      const bob = Math.sin(angel.patternSteps / 12) * BOB_HEIGHT;
      flyToward(angel, angel.memory.hoverX, HOVER_Y + bob);
      angel.frame = Math.floor(angel.patternSteps / 10) % 2 === 0 ? "hover" : "hover-2";
      return angel.patternSteps >= angel.memory.restSteps ? CHOOSE : null;
    },
  },
  "coal-rain": {
    enter(angel, world) {
      Object.assign(angel, { vx: 0, vy: 0, frame: "parted" });
      angel.memory.lastAttack = "coal-rain";
      const reachable = [];
      for (let first = 0; first < RAIN_SLOTS - 1; first += 1) {
        const centre = ARENA.left + (first + 1) * RAIN_SLOT_WIDTH;
        if (Math.abs(centre - world.player.centreX) <= RAIN_REACH) reachable.push(first);
      }
      const gap = reachable[randomInteger(angel.random, 0, reachable.length - 1)];
      angel.memory.rainGap = gap;
      for (let slot = 0; slot < RAIN_SLOTS; slot += 1) {
        if (slot === gap || slot === gap + 1) continue;
        const x = ARENA.left + slot * RAIN_SLOT_WIDTH + (RAIN_SLOT_WIDTH - COAL_WIDTH) / 2;
        world.spawn(new FallingCoal({ x, delay: RAIN_TELL_STEPS }));
      }
    },
    update(angel) {
      Object.assign(angel, { vx: 0, vy: 0 });
      if (angel.patternSteps > RAIN_TELL_STEPS) angel.frame = Math.floor(angel.patternSteps / 10) % 2 === 0 ? "hover" : "hover-2";
      return angel.patternSteps >= RAIN_STEPS ? CHOOSE : null;
    },
  },
  "wing-sweep": {
    enter(angel, world) {
      angel.memory.lastAttack = "wing-sweep";
      const low = !angel.memory.sweptLow;
      angel.memory.sweptLow = low;
      const fromLeft = world.player.centreX >= (ARENA.left + ARENA.right) / 2;
      Object.assign(angel.memory, {
        sweep: "moving",
        fromX: fromLeft ? ARENA.left : ARENA.right - angel.width,
        toX: fromLeft ? ARENA.right - angel.width : ARENA.left,
        flareSteps: 0,
      });
      angel.memory.flame = world.spawn(new WingFlame({ angel, band: low ? SWEEP_BANDS.floor : SWEEP_BANDS.head }));
    },
    update(angel) {
      const { memory } = angel;
      if (memory.sweep === "moving") {
        angel.frame = "hover";
        if (flyToward(angel, memory.fromX, SWEEP_Y, 3)) memory.sweep = "flaring";
        return null;
      }
      if (memory.sweep === "flaring") {
        Object.assign(angel, { vx: 0, vy: 0, frame: "flare" });
        memory.flareSteps += 1;
        if (memory.flareSteps >= SWEEP_FLARE_STEPS) {
          memory.sweep = "sweeping";
          memory.flame.lit = true;
        }
        return null;
      }
      angel.frame = "sweep";
      if (!flyToward(angel, memory.toX, SWEEP_Y, SWEEP_SPEED)) return null;
      memory.flame.isAlive = false;
      return CHOOSE;
    },
  },
  "holy-cry": {
    enter(angel) {
      angel.memory.lastAttack = "holy-cry";
      const centre = { x: (ARENA.left + ARENA.right) / 2, y: CRY_Y + angel.height / 2 };
      const first = RING_GAP_SPOTS[randomInteger(angel.random, 0, RING_GAP_SPOTS.length - 1)];
      const others = RING_GAP_SPOTS.filter((spot) => spot !== first && ringGapWalkable(centre, first, spot));
      Object.assign(angel.memory, {
        cry: "rising",
        gaps: [first, others[randomInteger(angel.random, 0, others.length - 1)]],
        cryX: (ARENA.left + ARENA.right) / 2 - angel.width / 2,
        crySteps: 0,
        rings: [],
      });
    },
    update(angel, world) {
      const { memory } = angel;
      if (memory.cry === "rising") {
        angel.frame = "hover";
        if (flyToward(angel, memory.cryX, CRY_Y, 2)) memory.cry = "crying";
        return null;
      }
      Object.assign(angel, { vx: 0, vy: 0, frame: "cry" });
      memory.crySteps += 1;
      const centre = { x: angel.centreX, y: angel.centreY };
      if (memory.crySteps === 1 || memory.crySteps === 1 + RING_GAP_STEPS) {
        memory.rings.push(world.spawn(new FireRing({ centre, gapX: memory.gaps[memory.rings.length] })));
      }
      const done = memory.rings.length === 2 && memory.rings.every((ring) => !ring.isAlive);
      return done ? CHOOSE : null;
    },
  },
  "wings-folded": {
    enter(angel, world) {
      for (const entity of world.entities) if (entity.seraphFire) entity.isAlive = false;
      for (let puff = 0; puff < 5; puff += 1) {
        world.spawn(new Smoke(angel.x + 4 + puff * 8, angel.y + 8 + (puff % 2) * 10, (puff - 2) * 0.2));
      }
      Object.assign(angel, { vx: 0, vy: 0, frame: "folded" });
    },
    update(angel) {
      Object.assign(angel, { vx: 0, vy: 2 });
      const left = FOLDED_STEPS - angel.patternSteps;
      angel.frame = left < REKINDLE_STEPS && Math.floor(left / 3) % 2 === 0 ? "flare" : "folded";
      return null;
    },
  },
};

const ATTACKS = ["coal-rain", "wing-sweep", "holy-cry"];

/**
 * Seraphiel, the Seraph of the Burning Altar (FR7): it hovers within a jumping shot's reach between
 * attacks, never the same attack twice running — the coal rain, the wing sweep and the holy cry —
 * and always flies. Living Coal is its power to give; the Whirlwind blows its flames out (FR10).
 */
export const seraphielDefinition = {
  id: "seraphiel",
  name: "Seraphiel",
  title: "Seraph of the Burning Altar",
  sheet: seraphielSheet,
  power: "living-coal",
  weakness: "whirlwind",
  maximumHealth: 28,
  falls: false,
  introPose: "cry",
  patterns,
  choosePattern(angel) {
    if (angel.patternId !== "hover") return "hover";
    const choices = ATTACKS.filter((attack) => attack !== angel.memory.lastAttack);
    return choices[randomInteger(angel.random, 0, choices.length - 1)];
  },
  weaknessReaction: { pattern: "wings-folded", durationTicks: FOLDED_STEPS },
};
