/** Elijah's tuning, in pixels and steps of 1/60 s. */

/** His collision box: narrower and shorter than his 24×32 frame, which his hair and mantle overhang. */
export const ELIJAH_WIDTH = 14;
export const ELIJAH_HEIGHT = 24;

export const RUN_SPEED = 1.5;
export const JUMP_SPEED = -5;
export { GRAVITY, MAXIMUM_FALL_SPEED } from "../world/entity.js";
/** The upward speed a released jump is cut to, if he is rising faster than it. */
export const JUMP_CUT_SPEED = -1;
export const CLIMB_SPEED = 1;
/** Steps a jump pressed in the air is remembered, waiting for the ground. */
export const JUMP_BUFFER_STEPS = 4;
/** Steps after walking off a ledge in which a jump still leaves the ground. */
export const COYOTE_STEPS = 4;

export const MAXIMUM_HEALTH = 28;
export const KNOCKBACK_SPEED = 1;
export const KNOCKBACK_STEPS = 18;
/** Steps of blinking invulnerability that follow the knockback. */
export const BLINK_STEPS = 90;
/** Steps he takes form in a flash of light at the start of a life. */
export const APPEAR_STEPS = 12;
/** Glowing orbs he bursts into when his health runs out. */
export const BURST_ORBS = 8;
export const BURST_SPEED = 1.5;

/** Steps the `-fire` pose is held after a shot. */
export const FIRE_POSE_STEPS = 15;
/** Steps fire must be held for a medium bolt, and for a Great Bolt. */
export const MEDIUM_CHARGE_STEPS = 40;
export const GREAT_CHARGE_STEPS = 80;
export const BOLT_SPEED = 4.5;
export const MAXIMUM_BOLTS = 3;
