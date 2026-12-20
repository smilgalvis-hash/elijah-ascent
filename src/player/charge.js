import { MEDIUM_CHARGE_STEPS, GREAT_CHARGE_STEPS } from "./constants.js";

/** Bolt sizes by charge, smallest first: what a shot is, and what holding fire builds toward. */
export const BOLT_LEVELS = Object.freeze(["light", "medium", "great"]);

/** The charge a hold of `steps` has built: 0 none, 1 medium, 2 a Great Bolt. */
export function chargeLevel(steps) {
  if (steps >= GREAT_CHARGE_STEPS) return 2;
  if (steps >= MEDIUM_CHARGE_STEPS) return 1;
  return 0;
}

/**
 * One step of the fire button: a press shoots a Light Bolt at once and starts counting, holding it
 * charges, and releasing a charge shoots the bolt it built.
 *
 * It returns the steps held so far, the `shot` to fire on this step (a `BOLT_LEVELS` name, or null)
 * and whether the charge just became audible (`charged`), at the step it reaches a medium bolt.
 */
export function stepCharge(steps, { firePressed, fireHeld }) {
  if (firePressed) return { steps: 1, shot: "light", charged: false };
  if (fireHeld && steps > 0) {
    const held = steps + 1;
    return { steps: held, shot: null, charged: held === MEDIUM_CHARGE_STEPS };
  }
  const level = chargeLevel(steps);
  return { steps: 0, shot: steps > 0 && level > 0 ? BOLT_LEVELS[level] : null, charged: false };
}
