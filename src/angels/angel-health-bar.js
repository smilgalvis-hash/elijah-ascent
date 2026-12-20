import { BAR_SEGMENTS, drawBar } from "../world/hud.js";

/** Where the angel's bar stands: beside Elijah's health bar and the slot of his energy bar. */
export const ANGEL_BAR = Object.freeze({ x: 36, y: 16 });
export const ANGEL_COLOURS = Object.freeze({ edge: "#f07890", core: "#ffe8ee" });
/** Steps each segment takes to appear while the bar fills in the introduction. */
export const STEPS_PER_SEGMENT = 2;

/** The segments the bar shows `steps` into its filling, one at a time up to `maximum`. */
export function introFill(steps, maximum = BAR_SEGMENTS) {
  return Math.max(0, Math.min(maximum, Math.floor(steps / STEPS_PER_SEGMENT)));
}

/** Draws the angel's 28-segment health bar, filled to `value`. */
export function drawAngelHealthBar(screen, value) {
  drawBar(screen, ANGEL_BAR.x, ANGEL_BAR.y, value, ANGEL_COLOURS);
}
