import {
  MAXIMUM_HEALTH, KNOCKBACK_SPEED, KNOCKBACK_STEPS, BLINK_STEPS, BURST_ORBS, BURST_SPEED,
} from "./constants.js";

/** Elijah unhurt, at `health`. */
export function unhurt(health = MAXIMUM_HEALTH) {
  return { health, knockbackSteps: 0, blinkSteps: 0 };
}

/** Whether a hit would pass him by: knocked back, blinking, or already dead. */
export function isProtected(state) {
  return state.health <= 0 || state.knockbackSteps > 0 || state.blinkSteps > 0;
}

/**
 * A hit of `damage` (FR3, FR5): he loses that much health and is knocked back with his controls lost,
 * then blinks, untouchable, until both have run out. A hit while protected does nothing.
 *
 * Returns the next state, and whether he was `hurt` and whether the hit `died` him.
 */
export function takeDamage(state, damage) {
  if (isProtected(state) || damage <= 0) return { state, hurt: false, died: false };
  const health = Math.max(0, state.health - damage);
  if (health === 0) return { state: { health, knockbackSteps: 0, blinkSteps: 0 }, hurt: true, died: true };
  return { state: { health, knockbackSteps: KNOCKBACK_STEPS, blinkSteps: BLINK_STEPS }, hurt: true, died: false };
}

/** One step of recovery: the knockback runs out first, then the blinking. */
export function stepHurt(state) {
  if (state.knockbackSteps > 0) return { ...state, knockbackSteps: state.knockbackSteps - 1 };
  if (state.blinkSteps > 0) return { ...state, blinkSteps: state.blinkSteps - 1 };
  return state;
}

/** His speed while knocked back: away from where he faces, which is where the blow came from. */
export function knockbackSpeed(state, facing) {
  return state.knockbackSteps > 0 ? -facing * KNOCKBACK_SPEED : 0;
}

/** Whether he is drawn on this step of his blinking. */
export function visibleWhileBlinking(state) {
  return state.blinkSteps === 0 || Math.floor(state.blinkSteps / 3) % 2 === 0;
}

/** Where his death's eight glowing orbs are, `steps` after the burst, flying out evenly from his centre. */
export function burstOrbs(centreX, centreY, steps) {
  return Array.from({ length: BURST_ORBS }, (_, index) => {
    const angle = (index * 2 * Math.PI) / BURST_ORBS;
    return {
      x: centreX + Math.cos(angle) * BURST_SPEED * steps,
      y: centreY + Math.sin(angle) * BURST_SPEED * steps,
    };
  });
}
