import { Entity } from "../world/entity.js";
import { TILE_SIZE } from "../world/tile-map.js";
import { ELIJAH_WIDTH, ELIJAH_HEIGHT, MAXIMUM_HEALTH, APPEAR_STEPS, FIRE_POSE_STEPS } from "./constants.js";
import { restingBody, controlsFrom, stepMovement } from "./movement.js";
import { unhurt, takeDamage, stepHurt, knockbackSpeed, visibleWhileBlinking, burstOrbs } from "./hurt.js";
import { stepCharge, chargeLevel } from "./charge.js";
import { LightBolt, canFire, WEAPON_ID } from "./light-bolt.js";
import { elijahSheet, animationFrame } from "./elijah-sheet.js";

/** Steps the `land` pose is held after touching down. */
const LAND_STEPS = 4;
const BODY_FIELDS = Object.keys(restingBody(0, 0, 0, 0));
const GLOW = "#fff6a8";
const BEAM = "rgba(255, 246, 168, 0.7)";
const glowPalette = elijahSheet.palette.map((colour, index) => (index === 0 ? colour : GLOW));

export const glowSheet = {
  name: "elijah-glow",
  palette: ["transparent", "#f2c440", "#fff6a8", "#ffffff"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    soft: ["........", "...11...", "..1221..", ".122221.", ".122221.", "..1221..", "...11...", "........"],
    bright: ["..1111..", ".122221.", "12233221", "12333321", "12333321", "12233221", ".122221.", "..1111.."],
  },
};

/**
 * Elijah, the hero every stage is played with (FR3–FR5): he runs, jumps, climbs, fires and charges the
 * Light Bolt, is knocked back and blinks when hurt, and bursts into light when his health runs out.
 */
export class Elijah extends Entity {
  constructor() {
    super({ width: ELIJAH_WIDTH, height: ELIJAH_HEIGHT });
    this.maximumHealth = MAXIMUM_HEALTH;
    this.weaponId = WEAPON_ID;
    this.reset(0, 0);
  }

  /** Begins a life standing in the tile whose top-left is `x`, `y`: full health, appearing in light. */
  reset(x, y) {
    const body = restingBody(x + (TILE_SIZE - this.width) / 2, y + TILE_SIZE - this.height, this.width, this.height);
    Object.assign(this, body, {
      hurt: unhurt(this.maximumHealth), chargeSteps: 0, firePoseSteps: 0, landSteps: 0,
      appearSteps: APPEAR_STEPS, vanishSteps: 0, vanished: false, dyingSteps: null, pose: "idle", poseSteps: 0,
      moving: false,
    });
  }

  get health() {
    return this.hurt.health;
  }

  set health(value) {
    this.hurt = { ...this.hurt, health: value };
  }

  get appearing() {
    return this.appearSteps > 0;
  }

  update(world, input) {
    if (this.appearSteps > 0) {
      this.appearSteps -= 1;
      return;
    }
    if (this.vanishSteps > 0 || this.vanished) {
      this.stepVanish();
      return;
    }
    const knockback = knockbackSpeed(this.hurt, this.facing);
    this.hurt = stepHurt(this.hurt);
    const controls = knockback === 0 ? controlsFrom(input) : { direction: 0, vertical: 0, jumpPressed: false, jumpHeld: false, knockback };
    const body = Object.fromEntries(BODY_FIELDS.map((field) => [field, this[field]]));
    const terrain = { move: (box, dx, dy, options) => world.moveEntity({ ...box }, dx, dy, options), behaviourAt: world.behaviourAt };
    const moved = stepMovement(body, controls, terrain);
    this.moving = moved.body.x !== this.x || moved.body.y !== this.y;
    Object.assign(this, moved.body);
    if (moved.landed) {
      this.landSteps = LAND_STEPS;
      world.playEffect("land");
    } else if (this.landSteps > 0) {
      this.landSteps -= 1;
    }
    this.useWeapon(world, input, knockback !== 0);
    this.choosePose();
  }

  /**
   * Fires on a press, charges while fire is held, and releases a charged bolt when it is let go.
   * A knockback takes the weapon from him with his other controls, and the blow breaks any charge.
   */
  useWeapon(world, input, knockedBack) {
    if (this.firePoseSteps > 0) this.firePoseSteps -= 1;
    if (knockedBack) {
      this.chargeSteps = 0;
      return;
    }
    const charge = stepCharge(this.chargeSteps, { firePressed: input.pressed("fire"), fireHeld: input.held("fire") });
    this.chargeSteps = charge.steps;
    if (charge.charged) world.playEffect("charge");
    if (charge.shot) this.fire(world, charge.shot);
  }

  fire(world, level) {
    if (!canFire(world.entities)) return;
    this.firePoseSteps = FIRE_POSE_STEPS;
    const [handX, centreY] = this.palm();
    world.spawn(new LightBolt({ level, handX, centreY, facing: this.facing }));
    world.playEffect(level === "light" ? "fire" : "charged-fire");
  }

  /** The middle of his open palm in the room, where a bolt leaves it and a charge glows. */
  palm() {
    const [palmX, palmY] = elijahSheet.palms[this.frameName()];
    const { left, top } = this.frameOrigin();
    return [left + (this.facing > 0 ? palmX : elijahSheet.frameWidth - palmX), top + palmY];
  }

  /** Takes a blow from an enemy or a projectile, unless he is appearing or still recovering from the last. */
  takeDamage(amount, world) {
    if (this.appearing) return;
    const result = takeDamage(this.hurt, amount);
    if (!result.hurt) return;
    this.hurt = result.state;
    this.climbing = false;
    world?.playEffect("hurt");
  }

  heal(amount) {
    this.hurt = { ...this.hurt, health: Math.min(this.maximumHealth, this.hurt.health + amount) };
  }

  /** Bursts into eight orbs of light as this life ends. */
  die(world) {
    this.dyingSteps = 0;
    world?.playEffect("die");
  }

  stepDying() {
    if (this.dyingSteps !== null) this.dyingSteps += 1;
  }

  /** Fades him out in light, as when an angel is defeated; `vanished` once he is gone. */
  vanish() {
    this.vanishSteps = APPEAR_STEPS;
  }

  stepVanish() {
    if (this.vanishSteps === 0) return;
    this.vanishSteps -= 1;
    if (this.vanishSteps === 0) this.vanished = true;
  }

  /** Names the animation his state calls for, restarting its clock when it changes. */
  choosePose() {
    let pose = "idle";
    if (this.hurt.knockbackSteps > 0) pose = "hurt";
    else if (this.climbing) pose = "climb";
    else if (!this.onGround) pose = this.vy < 0 ? "jump-up" : "fall";
    else if (this.landSteps > 0 && this.firePoseSteps === 0) pose = "land";
    else if (this.vx !== 0) pose = "run";
    if (pose !== this.pose) Object.assign(this, { pose, poseSteps: 0 });
    else if (pose !== "climb" || this.moving) this.poseSteps += 1;
  }

  /** The frame his pose shows now: its `-fire` variant for a moment after each shot. */
  frameName() {
    const firing = this.firePoseSteps > 0 && this.pose !== "hurt" && this.pose !== "land";
    const pose = firing ? `${this.pose}-fire` : this.pose;
    const animation = elijahSheet.animations[pose] ?? elijahSheet.animations[this.pose];
    return animationFrame(animation, this.poseSteps);
  }

  /** The top-left of his 24×32 frame, centred on his box and standing on its bottom. */
  frameOrigin() {
    return {
      left: this.x + this.width / 2 - elijahSheet.frameWidth / 2,
      top: this.y + this.height - elijahSheet.frameHeight,
    };
  }

  draw(screen, camera) {
    if (this.dyingSteps !== null) {
      this.drawBurst(screen, camera);
      return;
    }
    if (this.vanished) return;
    const { left, top } = this.frameOrigin();
    const x = left - camera.x;
    const y = top - camera.y;
    if (this.appearSteps > 0 || this.vanishSteps > 0) {
      this.drawLight(screen, x, y, this.appearSteps || APPEAR_STEPS + 1 - this.vanishSteps);
      return;
    }
    if (!visibleWhileBlinking(this.hurt)) return;
    screen.drawSprite(elijahSheet, this.frameName(), x, y, { flipped: this.facing < 0 });
    this.drawGlow(screen, camera);
  }

  /** His hands glow from the first charge on, pulsing brighter at a Great Bolt, and flare as a bolt leaves. */
  drawGlow(screen, camera) {
    const level = chargeLevel(this.chargeSteps);
    const flare = this.firePoseSteps > FIRE_POSE_STEPS - 4;
    if (level === 0 && !flare) return;
    const pulse = level === 2 ? Math.floor(this.chargeSteps / 4) % 2 === 0 : Math.floor(this.chargeSteps / 8) % 2 === 0;
    const frame = flare || (level === 2 && pulse) ? "bright" : "soft";
    if (level === 1 && !pulse && !flare) return;
    const [handX, handY] = this.palm();
    screen.drawSprite(glowSheet, frame, handX - 4 - camera.x, handY - 4 - camera.y);
  }

  /** The flash he takes form in: a column of light narrowing onto a glowing figure. */
  drawLight(screen, x, y, stepsLeft) {
    const beam = 2 * stepsLeft;
    screen.fillRectangle(x + 12 - beam / 2, 0, beam, y + elijahSheet.frameHeight, BEAM);
    if (stepsLeft <= APPEAR_STEPS / 2) {
      screen.drawSprite(elijahSheet, "idle-1", x, y, { flipped: this.facing < 0, palette: glowPalette });
    }
  }

  drawBurst(screen, camera) {
    const frame = Math.floor(this.dyingSteps / 4) % 2 === 0 ? "bright" : "soft";
    for (const orb of burstOrbs(this.centreX, this.centreY, this.dyingSteps)) {
      screen.drawSprite(glowSheet, frame, orb.x - 4 - camera.x, orb.y - 4 - camera.y);
    }
  }
}
