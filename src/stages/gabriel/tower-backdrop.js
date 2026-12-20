import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../../engine/screen.js";

/** The sky from the tower's foot to its summit: blue, then deep blue, then the violet of night. */
export const SKY_RAMP = Object.freeze(["#5a8ad8", "#4a74c4", "#3c5cac", "#2c3a8c", "#252e74", "#1f205a", "#1a1440"]);
/** How much darker than the horizon each band of sky is, from the top of the screen down. */
const BAND_DARKNESS = [2, 2, 2, 1, 1, 1, 0, 0, 0, 0];
/** The tier of climb, in screens, from which the first stars show. */
const FIRST_STARS = 2;

const STARS = Array.from({ length: 28 }, (_, index) => ({
  x: (index * 97 + 13) % LOGICAL_WIDTH,
  y: (index * 53 + 7) % 150,
  tier: FIRST_STARS + (index % 5),
  phase: index * 11,
}));

const CLOUD_LAYERS = [
  { colour: "#9aaee0", parallax: 0.2, drift: 0.05, top: 40, puffs: [[0, 0, 26], [40, 6, 18], [120, -4, 30], [190, 4, 20]] },
  { colour: "#dce4f6", parallax: 0.45, drift: 0.12, top: 150, puffs: [[20, 0, 34], [110, 8, 24], [170, -2, 30], [250, 6, 22]] },
];
const WRAP = LOGICAL_WIDTH + 80;

const wrap = (value, span) => ((value % span) + span) % span;

/** The climb a camera has made, in whole screens, from the tower's foot. */
export function climbTier(travelY) {
  return Math.max(0, Math.min(SKY_RAMP.length - 1, Math.floor(-travelY / LOGICAL_HEIGHT)));
}

/** The colour of each band of sky, top to bottom, at a tier of the climb. */
export function skyBands(tier) {
  return BAND_DARKNESS.map((darkness) => SKY_RAMP[Math.min(SKY_RAMP.length - 1, tier + darkness)]);
}

const puff = (screen, x, y, radius, colour) => {
  for (let row = -radius; row <= radius; row += 2) {
    const half = Math.round(Math.sqrt(radius * radius - row * row) * 1.6);
    screen.fillRectangle(x - half, y + row / 2, 2 * half, 2, colour);
  }
};

/**
 * The Herald's Tower's sky (C5 `backdrop`): it darkens from day-blue to a violet night as Elijah
 * climbs, stars coming out above the clouds, while two layers of cloud drift past at their own
 * pace and slide with the camera.
 */
export const towerBackdrop = {
  frames: 0,
  draw(screen, camera) {
    this.frames += 1;
    const travelX = camera.travelX ?? 0;
    const travelY = camera.travelY ?? 0;
    const tier = climbTier(travelY);
    const bands = skyBands(tier);
    const bandHeight = Math.ceil(LOGICAL_HEIGHT / bands.length);
    bands.forEach((colour, band) => screen.fillRectangle(0, band * bandHeight, LOGICAL_WIDTH, bandHeight, colour));
    for (const star of STARS) {
      if (star.tier > tier) continue;
      screen.fillRectangle(star.x, star.y, 1, 1, "#fff8e0");
      if (Math.floor((this.frames + star.phase) / 40) % 3 === 0) {
        screen.fillRectangle(star.x - 1, star.y, 3, 1, "#d8d0f8");
        screen.fillRectangle(star.x, star.y - 1, 1, 3, "#d8d0f8");
      }
    }
    for (const layer of CLOUD_LAYERS) {
      const shiftX = this.frames * layer.drift - travelX * layer.parallax;
      const shiftY = wrap(-travelY * layer.parallax * 0.5, LOGICAL_HEIGHT + 60) - 30;
      for (const [x, y, radius] of layer.puffs) {
        const left = wrap(x + shiftX, WRAP) - 40;
        const top = wrap(layer.top + y + shiftY, LOGICAL_HEIGHT + 60) - 30;
        puff(screen, left, top, radius / 2, layer.colour);
      }
    }
  },
};
