import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "./entity.js";
import { burst } from "./sparks.js";
import { HealthOrb, EnergyOrb } from "./pickups.js";

/** Steps an enemy flashes white after a hit. */
export const FLASH_STEPS = 6;
/** Sparks an enemy bursts into when destroyed. */
export const DEATH_SPARKS = 4;
/** The chance that a destroyed enemy leaves an orb. */
export const DROP_CHANCE = 1 / 8;

const flashPalettes = new WeakMap();
/** The sheet's palette with every colour turned white, as a struck enemy or angel flashes. */
export const flashPaletteOf = (sheet) => {
  if (!flashPalettes.has(sheet)) {
    flashPalettes.set(sheet, sheet.palette.map((colour, index) => (index === 0 ? colour : "#ffffff")));
  }
  return flashPalettes.get(sheet);
};

/**
 * The base every stage's enemies extend: it falls and meets tiles, hurts the player on contact,
 * flashes and sounds when hit, and on destruction bursts into sparks and sometimes leaves an orb.
 *
 * A subclass decides how it moves in `act(world)`, setting `vx` and, if it does not fall, `vy`, and
 * names the `frame` of its `sheet` to draw.
 */
export class Enemy extends Entity {
  constructor({ health = 1, contactDamage = 2, falls = true, sheet = null, frame = null, ...box } = {}) {
    super(box);
    this.health = health;
    this.contactDamage = contactDamage;
    this.falls = falls;
    this.sheet = sheet;
    this.frame = frame;
    this.flipped = false;
    this.flashSteps = 0;
    this.onGround = false;
    this.standingOn = null;
    this.blockedX = false;
  }

  update(world) {
    if (this.flashSteps > 0) this.flashSteps -= 1;
    this.act(world);
    if (this.falls) this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.vx, this.vy);
    if (moved.blockedY) this.vy = 0;
    this.onGround = moved.landed;
    this.standingOn = moved.platform;
    this.blockedX = moved.blockedX;
    if (this.contactDamage > 0 && overlaps(this, world.player)) world.hurtPlayer(this.contactDamage);
  }

  act() {}

  /** Takes `damage` from a weapon; answers whether the hit was absorbed, which it always is while alive. */
  takeHit(weaponId, damage) {
    if (!this.isAlive) return false;
    this.health -= damage;
    this.flashSteps = FLASH_STEPS;
    this.world.playEffect("hit-enemy");
    if (this.health <= 0) this.destroy();
    return true;
  }

  destroy() {
    const { world } = this;
    this.isAlive = false;
    for (const spark of burst(this.centreX, this.centreY, DEATH_SPARKS)) world.spawn(spark);
    if (world.random() >= DROP_CHANCE) return;
    const Orb = world.random() < 0.5 ? HealthOrb : EnergyOrb;
    world.spawn(new Orb(this.centreX, this.centreY));
  }

  draw(screen, camera) {
    if (!this.sheet) return;
    const flashing = this.flashSteps > 0 && this.flashSteps % 2 === 0;
    screen.drawSprite(this.sheet, this.frame, this.x - camera.x, this.y - camera.y, {
      flipped: this.flipped,
      palette: flashing ? flashPaletteOf(this.sheet) : this.sheet.palette,
    });
  }
}
