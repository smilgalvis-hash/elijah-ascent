import { Entity, overlaps } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";

/** The upward speed a trumpet spring gives Elijah, in pixels per step: a jump of about eight tiles. */
export const SPRING_LAUNCH = -8;
/** Steps the horn stays open after it blares. */
export const BLARE_STEPS = 14;
/** The height of the pad at the floor of its tile that Elijah must stand on. */
const PAD_HEIGHT = 6;

export const springSheet = {
  name: "trumpet-spring",
  palette: ["transparent", "#141028", "#a07820", "#f0c848", "#f8e898", "#fff6c8", "#f4f4f8", "#c0c4d4"],
  frameWidth: 16,
  frameHeight: 16,
  frames: {
    "rest": [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..11111111111...",
      ".1455555555551..",
      "..14443333321...",
      "...144333331....",
      "....14333331....",
      "....13333331....",
      ".11112222221111.",
      "1666666666666661",
      "1666666666666661",
      "1777777777777771",
    ],
    "blare": [
      ".151.1.1511511..",
      "..1.151.1..1151.",
      "..111111111111..",
      ".14555555555541.",
      "..144433333221..",
      "..144433333221..",
      "...1443333321...",
      "...1443333321...",
      "....14333331....",
      "....14333331....",
      "....13333331....",
      "....13333331....",
      ".11112222221111.",
      "1666666666666661",
      "1666666666666661",
      "1777777777777771",
    ],
  },
};

/**
 * A horn-shaped pad set in the floor: Elijah stepping onto it is blown high into the air as the
 * horn blares, far higher than he can jump.
 */
export class TrumpetSpring extends Entity {
  constructor({ x, y, launch = SPRING_LAUNCH }) {
    super({ x, y: y + TILE_SIZE - PAD_HEIGHT, width: TILE_SIZE, height: PAD_HEIGHT });
    this.launch = launch;
    this.blareSteps = 0;
  }

  update(world) {
    if (this.blareSteps > 0) this.blareSteps -= 1;
    if (!overlaps(this, world.player) || !world.player.onGround) return;
    world.launchPlayer(this.launch);
    world.playEffect("trumpet-call");
    this.blareSteps = BLARE_STEPS;
  }

  draw(screen, camera) {
    const frame = this.blareSteps > 0 ? "blare" : "rest";
    screen.drawSprite(springSheet, frame, this.x - camera.x, this.y + PAD_HEIGHT - TILE_SIZE - camera.y);
  }
}
