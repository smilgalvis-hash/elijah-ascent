import { Entity, GRAVITY, MAXIMUM_FALL_SPEED, overlaps } from "../world/entity.js";
import { flashPaletteOf } from "../world/enemy.js";
import { frameNames } from "../engine/sprite-sheet.js";

/** What touching an angel costs Elijah (BR6.3). */
export const CONTACT_DAMAGE = 4;
/** Steps an angel flashes white after a hit. */
export const FLASH_STEPS = 4;
/** Steps after a hit in which nothing else can hurt the angel. */
export const INVULNERABLE_STEPS = 30;
/** What a pattern's `update` returns to end and let the definition's `choosePattern` pick the next one. */
export const CHOOSE = "choose";
/** Steps the spark of a hit the angel is immune to stays in sight. */
export const PING_STEPS = 10;

/** The small spark that shows a blow glanced off an angel immune to it (BR6.4); it touches nothing. */
export class Ping extends Entity {
  constructor(x, y) {
    super({ x: x - 3, y: y - 3, width: 7, height: 7 });
    this.stepsLeft = PING_STEPS;
  }

  update() {
    this.stepsLeft -= 1;
    if (this.stepsLeft <= 0) this.isAlive = false;
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    const reach = this.stepsLeft > PING_STEPS / 2 ? 3 : 2;
    screen.fillRectangle(x + 3, y + 3 - reach, 1, 2 * reach + 1, "#e8e8f0");
    screen.fillRectangle(x + 3 - reach, y + 3, 2 * reach + 1, 1, "#e8e8f0");
    screen.fillRectangle(x + 3, y + 3, 1, 1, "#ffffff");
  }
}

/**
 * An angel in battle (FR7): one C8 definition brought to life. It runs exactly one of the
 * definition's patterns at a time (BR6.1), hurts Elijah on contact, flashes and sounds when struck,
 * shrugs off what it is immune to with a ping, and plays its weakness reaction when its weakness
 * strikes it (FR10).
 *
 * Patterns keep whatever they need between steps in `memory`, and draw their choices from `random`,
 * which is seeded so a fight can be replayed. The chamber, not the angel, decides what happens once
 * it is `defeated`.
 */
export class Angel extends Entity {
  constructor({ definition, x = 0, y = 0, random = Math.random }) {
    const { sheet } = definition;
    super({ x, y, width: sheet.frameWidth, height: sheet.frameHeight });
    this.definition = definition;
    this.angelId = definition.id;
    this.maximumHealth = definition.maximumHealth;
    this.health = definition.maximumHealth;
    this.random = random;
    this.restingFrame = frameNames(sheet)[0];
    this.frame = this.restingFrame;
    this.facing = -1;
    this.memory = {};
    this.patternId = null;
    this.pattern = null;
    this.patternSteps = 0;
    this.reactionSteps = 0;
    this.flashSteps = 0;
    this.invulnerableSteps = 0;
    this.onGround = false;
    this.blockedX = false;
    this.standingOn = null;
    this.visible = true;
    this.whiteOut = false;
    this.defeated = false;
  }

  /** Turns to face the player. */
  faceToward(player) {
    this.facing = player.centreX < this.centreX ? -1 : 1;
  }

  /** Makes `patternId` the one pattern running, from its first step. */
  begin(patternId, world) {
    const pattern = this.definition.patterns[patternId];
    if (!pattern) throw new Error(`Angel "${this.angelId}" has no pattern "${patternId}"`);
    this.patternId = patternId;
    this.pattern = pattern;
    this.patternSteps = 0;
    pattern.enter?.(this, world);
  }

  choose(world) {
    this.begin(this.definition.choosePattern(this, world), world);
  }

  update(world) {
    if (this.flashSteps > 0) this.flashSteps -= 1;
    if (this.invulnerableSteps > 0) this.invulnerableSteps -= 1;
    if (this.patternId === null) this.choose(world);
    this.runPattern(world);
    this.move(world);
    if (overlaps(this, world.player)) world.hurtPlayer(CONTACT_DAMAGE);
  }

  /**
   * One step of the running pattern; `patternSteps` counts this step in. A weakness reaction runs
   * for exactly its duration, whatever its pattern answers, and then the next pattern is chosen.
   */
  runPattern(world) {
    this.patternSteps += 1;
    const next = this.pattern.update(this, world) ?? null;
    if (this.reactionSteps > 0) {
      this.reactionSteps -= 1;
      if (this.reactionSteps === 0) this.choose(world);
      return;
    }
    if (next === CHOOSE) this.choose(world);
    else if (next !== null) this.begin(next, world);
  }

  move(world) {
    if (this.definition.falls !== false) this.vy = Math.min(this.vy + GRAVITY, MAXIMUM_FALL_SPEED);
    const moved = world.moveEntity(this, this.vx, this.vy);
    if (moved.blockedY) this.vy = 0;
    this.onGround = moved.landed;
    this.blockedX = moved.blockedX;
    this.standingOn = moved.platform;
  }

  /**
   * Takes a weapon's hit with the damage the weakness table gave it; `hit.reaction` marks its
   * weakness. Answers whether the shot was spent on it: a hit while it recovers from the last passes
   * through, and a hit it is immune to glances off with a ping.
   */
  takeHit(weaponId, damage, hit = {}) {
    if (this.defeated || this.invulnerableSteps > 0) return false;
    if (damage <= 0) {
      const edgeX = this.world?.player && this.world.player.centreX < this.centreX ? this.x : this.x + this.width;
      this.world?.spawn(new Ping(edgeX, this.centreY));
      return true;
    }
    this.health = Math.max(0, this.health - damage);
    this.flashSteps = FLASH_STEPS;
    this.invulnerableSteps = INVULNERABLE_STEPS;
    this.world?.playEffect("hit-angel");
    if (this.health === 0) this.defeated = true;
    else if (hit.reaction && this.definition.weaknessReaction) this.react();
    return true;
  }

  /** Plays the definition's weakness reaction for its `durationTicks`, cutting off the running pattern. */
  react() {
    const { pattern, durationTicks } = this.definition.weaknessReaction;
    this.begin(pattern, this.world);
    this.reactionSteps = durationTicks;
  }

  draw(screen, camera) {
    if (!this.visible) return;
    const { sheet } = this.definition;
    const white = this.whiteOut || this.flashSteps > 0;
    screen.drawSprite(sheet, this.frame, this.x - camera.x, this.y - camera.y, {
      flipped: this.facing < 0,
      palette: white ? flashPaletteOf(sheet) : sheet.palette,
    });
  }
}
