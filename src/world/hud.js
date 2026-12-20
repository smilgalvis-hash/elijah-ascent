/** Segments in a full health or energy bar. */
export const BAR_SEGMENTS = 28;
export const HEALTH_BAR = Object.freeze({ x: 16, y: 16 });
export const ENERGY_BAR = Object.freeze({ x: 26, y: 16 });

const BAR_WIDTH = 8;
const BAR_HEIGHT = BAR_SEGMENTS * 2 + 1;
const HEALTH_COLOURS = { edge: "#f8d878", core: "#fff8e0" };
export const ENERGY_COLOURS = Object.freeze({ edge: "#58b8f8", core: "#e0f4ff" });

/** Draws one vertical bar of 28 segments, filled from the bottom up to `value`. */
export function drawBar(screen, x, y, value, colours) {
  screen.fillRectangle(x, y, BAR_WIDTH, BAR_HEIGHT, "#000000");
  const filled = Math.max(0, Math.min(BAR_SEGMENTS, Math.round(value)));
  for (let segment = 0; segment < filled; segment += 1) {
    const segmentY = y + BAR_HEIGHT - 2 - segment * 2;
    screen.fillRectangle(x + 1, segmentY, BAR_WIDTH - 2, 1, colours.edge);
    screen.fillRectangle(x + 3, segmentY, 2, 1, colours.core);
  }
}

/** Draws one bar of 28 segments lying on its side, filled from the left up to `value`, as menus show energy. */
export function drawHorizontalBar(screen, x, y, value, colours) {
  screen.fillRectangle(x, y, BAR_HEIGHT, BAR_WIDTH, "#000000");
  const filled = Math.max(0, Math.min(BAR_SEGMENTS, Math.round(value)));
  for (let segment = 0; segment < filled; segment += 1) {
    const segmentX = x + 1 + segment * 2;
    screen.fillRectangle(segmentX, y + 1, 1, BAR_WIDTH - 2, colours.edge);
    screen.fillRectangle(segmentX, y + 3, 1, 2, colours.core);
  }
}

/**
 * Draws the player's health bar at the top-left, and beside it the equipped power's energy bar
 * whenever that power is not the Light Bolt.
 */
export function drawHud(screen, player) {
  drawBar(screen, HEALTH_BAR.x, HEALTH_BAR.y, player.health, HEALTH_COLOURS);
  if (player.weaponId && player.weaponId !== "light-bolt") {
    drawBar(screen, ENERGY_BAR.x, ENERGY_BAR.y, player.energy ?? 0, ENERGY_COLOURS);
  }
}
