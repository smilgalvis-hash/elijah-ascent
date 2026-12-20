import { Entity } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Steps one full swing there and back takes. */
export const SWING_PERIOD = 180;
/** How far either way of hanging straight down a censer swings, in radians. */
export const SWING_AMPLITUDE = 0.6;
export const CENSER_WIDTH = 32;
export const CENSER_HEIGHT = 8;

const LINK_SPACING = 6;

export const censerSheet = {
  name: "censer",
  palette: ["transparent", "#2c0c10", "#8a6420", "#d8a838", "#f0d070", "#e85020", "#f8a030", "#fff0a0", "#5c1c28"],
  frameWidth: 32,
  frameHeight: 16,
  frames: {
    // Each row's left half, mirrored to make the right.
    censer: [
      "1444444444444444",
      "1333333333333333",
      "1232232232232232",
      ".122222222222222",
      ".123333333333557",
      "..12323232323567",
      "...1222222222567",
      "....112222222255",
      "......1122222222",
      "........11122233",
      "...........11233",
      ".............123",
      "..............14",
      "..............13",
      "...............1",
      "................",
    ].map((half) => half + [...half].reverse().join("")),
  },
};

/**
 * A golden censer hung from the altar's vault on a chain (FR6): it swings on a pendulum for ever,
 * and its rim is solid from above (C6 `solidTop`), so Elijah rides it across the molten light and
 * leaps off at the top of its swing.
 *
 * `x`, `y` is the pixel at the top-left of the tile it hangs from; `chain` is the chain's length in
 * tiles and `phase` where in its swing it starts, in turns.
 */
export class CenserSwing extends Entity {
  constructor({ x, y, chain = 4, period = SWING_PERIOD, amplitude = SWING_AMPLITUDE, phase = 0 }) {
    super({ width: CENSER_WIDTH, height: CENSER_HEIGHT });
    this.solidTop = true;
    this.pivot = { x: x + TILE_SIZE / 2, y: y + TILE_SIZE / 2 };
    this.length = chain * TILE_SIZE;
    this.period = period;
    this.amplitude = amplitude;
    this.phase = phase;
    this.steps = 0;
    this.place();
  }

  /** The chain's angle from hanging straight down, positive toward the right. */
  get angle() {
    return this.amplitude * Math.sin(2 * Math.PI * (this.steps / this.period + this.phase));
  }

  place() {
    const angle = this.angle;
    this.x = this.pivot.x + Math.sin(angle) * this.length - CENSER_WIDTH / 2;
    this.y = this.pivot.y + Math.cos(angle) * this.length;
  }

  update() {
    this.steps += 1;
    this.place();
  }

  draw(screen, camera) {
    const angle = this.angle;
    const links = Math.floor(this.length / LINK_SPACING);
    for (let link = 0; link < links; link += 1) {
      const along = link * LINK_SPACING;
      const linkX = this.pivot.x + Math.sin(angle) * along - camera.x;
      const linkY = this.pivot.y + Math.cos(angle) * along - camera.y;
      screen.fillRectangle(linkX - 1, linkY - 1, 3, 3, "#8a6420");
      screen.fillRectangle(linkX, linkY - 1, 1, 2, "#d8a838");
    }
    screen.fillRectangle(this.pivot.x - 3 - camera.x, this.pivot.y - 3 - camera.y, 6, 4, "#d8a838");
    screen.drawSprite(censerSheet, "censer", this.x - camera.x, this.y - camera.y);
  }
}
