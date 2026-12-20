import { MovingPlatform } from "../../world/platform.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** Pixels per step a cloud drifts along its path. */
export const CLOUD_SPEED = 0.5;
/** How far the cloud's puffs rise above the surface Elijah stands on. */
const PUFF_RISE = 3;

export const cloudSheet = {
  name: "tower-cloud",
  palette: ["transparent", "#5a6aa0", "#ffffff", "#dce2f2", "#aab4d8"],
  frameWidth: 16,
  frameHeight: 12,
  frames: {
    "cloud-left": [
      "..........111111",
      ".........1222222",
      ".......112222222",
      ".....11222222222",
      "....122222222222",
      "...1222222222222",
      "...1222222222222",
      "...1333333333333",
      "...1333333333333",
      "....144444444444",
      ".....11444444441",
      ".......11111111.",
    ],
    "cloud-middle": [
      "..11111111222211",
      "1122222222222222",
      "2222222222222222",
      "2222222222222222",
      "2222222222222222",
      "2222222222222222",
      "2222222222222222",
      "3333333333333333",
      "3333333333333333",
      "4444444444444444",
      "4444444444444444",
      "1111111111111111",
    ],
    "cloud-right": [
      "111111..........",
      "2222221.........",
      "22222221........",
      "2222222211......",
      "22222222221.....",
      "222222222221....",
      "222222222221....",
      "333333333331....",
      "333333333331....",
      "44444444441.....",
      "4444444411......",
      "11111111........",
    ],
  },
};

/**
 * A cloud that drifts back and forth on a fixed path, between its tile and `toX`, `toY`: Elijah may
 * stand on it and ride it (a U3 platform, solid from above), and falls through the sky if he misses it.
 */
export class CloudPlatform extends MovingPlatform {
  constructor({ x, y, toX = x, toY = y, width = 3 * TILE_SIZE, speed = CLOUD_SPEED }) {
    super({ x, y, toX, toY, width, height: 8, speed, tileset: cloudSheet });
  }

  draw(screen, camera) {
    const top = this.y - PUFF_RISE - camera.y;
    const last = this.width - TILE_SIZE;
    for (let offset = 0; offset < this.width; offset += TILE_SIZE) {
      const frame = offset === 0 ? "cloud-left" : offset >= last ? "cloud-right" : "cloud-middle";
      screen.drawSprite(cloudSheet, frame, this.x + offset - camera.x, top);
    }
  }
}
