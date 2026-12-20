import { Entity, overlaps } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Steps in one beat of the jets' rhythm. */
export const BEAT_STEPS = 40;
/** Beats in one bar of the rhythm: a jet bursts on one of them. */
export const BEATS_PER_CYCLE = 3;
export const CYCLE_STEPS = BEAT_STEPS * BEATS_PER_CYCLE;
/** Steps a jet bursts for: one beat. */
export const BURST_STEPS = BEAT_STEPS;
/** Steps a jet flickers before each burst (BR8.2). */
export const FLICKER_STEPS = 30;
/** What a burst costs Elijah. */
export const JET_DAMAGE = 4;

const QUIET_STEPS = CYCLE_STEPS - BURST_STEPS - FLICKER_STEPS;
/** How far in from each side of its tile the flame's harmful core starts. */
const CORE_INSET = 3;
const FLAME = ["#fff0a0", "#f8a030", "#e85020", "#8c1c24"];

/**
 * What a jet is doing `steps` after its room was entered, if it bursts on beat `beat` of the
 * three: `"idle"`, `"flicker"` or `"burst"`. Every jet is idle when the room is entered, waits
 * `beat` beats, then repeats quiet, flicker and burst for ever — a pure function of time, so the
 * rhythm is the same every visit (BR8.2).
 */
export function jetPhase(steps, beat = 0) {
  const intoCycle = steps - beat * BEAT_STEPS;
  if (intoCycle < 0) return "idle";
  const at = intoCycle % CYCLE_STEPS;
  if (at < QUIET_STEPS) return "idle";
  return at < QUIET_STEPS + FLICKER_STEPS ? "flicker" : "burst";
}

/**
 * A fire jet in the altar's floor or ceiling (FR6): from its nozzle tile it bursts into a column of
 * flame `length` tiles long on its beat, after a flicker at the nozzle that is the only warning
 * anyone needs, sound or none. Only the burst hurts.
 */
export class FireJet extends Entity {
  constructor({ x, y, direction = "up", length = 3, beat = 0 }) {
    const height = length * TILE_SIZE;
    super({ x, y: direction === "up" ? y - height : y + TILE_SIZE, width: TILE_SIZE, height });
    this.direction = direction;
    this.beat = beat;
    this.steps = 0;
    this.phase = jetPhase(0, beat);
  }

  /** The part of the column that burns: narrower than the tile, so a graze at its edge is spared. */
  get core() {
    return { x: this.x + CORE_INSET, y: this.y, width: this.width - 2 * CORE_INSET, height: this.height };
  }

  update(world) {
    this.steps += 1;
    this.phase = jetPhase(this.steps, this.beat);
    if (this.phase === "burst" && overlaps(this.core, world.player)) world.hurtPlayer(JET_DAMAGE);
  }

  /** Where the flame meets the nozzle, and which way it runs from there. */
  get mouth() {
    return this.direction === "up" ? { y: this.y + this.height, sign: -1 } : { y: this.y, sign: 1 };
  }

  draw(screen, camera) {
    const x = this.x - camera.x;
    const { y: mouthY, sign } = this.mouth;
    const flameAt = (from, length, inset, colour) => {
      const top = sign < 0 ? mouthY - from - length : mouthY + from;
      screen.fillRectangle(x + inset, top - camera.y, TILE_SIZE - 2 * inset, length, colour);
    };
    if (this.phase === "flicker") {
      // Tongues lick at the nozzle, quicker as the burst nears.
      const period = this.flickerPeriod();
      if (Math.floor(this.steps / period) % 2 === 0) {
        flameAt(0, 6, 4, FLAME[2]);
        flameAt(0, 3, 6, FLAME[1]);
      }
      return;
    }
    if (this.phase !== "burst") return;
    const wave = this.steps % 6 < 3 ? 0 : 1;
    flameAt(0, this.height, 1, FLAME[3]);
    flameAt(0, this.height - 2 - wave * 2, 2, FLAME[2]);
    flameAt(0, this.height - 8 - wave * 4, 4, FLAME[1]);
    flameAt(0, this.height - 20 + wave * 4, 6, FLAME[0]);
  }

  /** Steps each flash of the flicker lasts: four early on, two in its last third. */
  flickerPeriod() {
    const intoCycle = (this.steps - this.beat * BEAT_STEPS) % CYCLE_STEPS;
    return intoCycle - QUIET_STEPS < (2 * FLICKER_STEPS) / 3 ? 4 : 2;
  }
}
