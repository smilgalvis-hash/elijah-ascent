import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "./entity.js";

/** Health segments a small health orb restores. */
export const HEALTH_ORB_SEGMENTS = 2;
/** Weapon energy units a small energy orb restores. */
export const ENERGY_ORB_UNITS = 2;

const POP_SPEED = -2;

export const pickupSheet = {
  name: "pickups",
  palette: ["transparent", "#2a1830", "#f8f8f8", "#f04060", "#ffb0c0", "#3880f0", "#a0d8ff"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    "health-orb": [
      "..1111..",
      ".133331.",
      "13423331",
      "13443331",
      "13333331",
      "13333331",
      ".133331.",
      "..1111..",
    ],
    "energy-orb": [
      "..1111..",
      ".155551.",
      "15625551",
      "15665551",
      "15555551",
      "15555551",
      ".155551.",
      "..1111..",
    ],
  },
};

/** Something a destroyed enemy leaves behind: it pops up, falls to the floor and is taken on touch. */
class Pickup extends Entity {
  constructor(centreX, centreY, frame) {
    super({ x: centreX - 4, y: centreY - 4, width: 8, height: 8 });
    this.frame = frame;
    this.vy = POP_SPEED;
  }

  update(world) {
    this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, 0, this.vy);
    if (moved.blockedY) this.vy = 0;
    if (!overlaps(this, world.player)) return;
    this.collect(world);
    this.isAlive = false;
  }

  draw(screen, camera) {
    screen.drawSprite(pickupSheet, this.frame, this.x - camera.x, this.y - camera.y);
  }
}

/** A small health orb: two segments of health back. */
export class HealthOrb extends Pickup {
  constructor(centreX, centreY) {
    super(centreX, centreY, "health-orb");
  }

  collect(world) {
    world.healPlayer(HEALTH_ORB_SEGMENTS);
  }
}

/** A small energy orb: two units of the equipped power's energy back. */
export class EnergyOrb extends Pickup {
  constructor(centreX, centreY) {
    super(centreX, centreY, "energy-orb");
  }

  collect(world) {
    world.restoreEnergy(ENERGY_ORB_UNITS);
  }
}
