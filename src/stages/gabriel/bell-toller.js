import { Enemy } from "../../world/enemy.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { Ripple } from "./bell-ring.js";

export const TOLLER_HEALTH = 3;
/** How near Elijah must come, sideways and up or down, before a bell-toller rings at him. */
export const TOLLER_HEARING = Object.freeze({ x: 72, y: 40 });
/** Steps it swings its hammer before the ring, and rests after it. */
export const TOLLER_WIND_UP = 20;
export const TOLLER_REST = 90;
/** How far its short push wave carries. */
export const TOLLER_WAVE_REACH = 40;

const HEIGHT = 20;

export const tollerSheet = {
  name: "bell-toller",
  palette: ["transparent", "#141028", "#7a4a20", "#b8783a", "#e0a860", "#f0c848", "#fff6c8", "#a07820", "#ffffff", "#141028"],
  frameWidth: 16,
  frameHeight: HEIGHT,
  frames: {
    "idle-1": [
      "....15555551....",
      "....15555551....",
      "....144333221...",
      "...1443333221...",
      "...14433332221..",
      "...14433332221..",
      "..144433333221..",
      "..144883388221..",
      "..144893389221..",
      ".143489338923211",
      ".133433333322355",
      "1334433223322255",
      "1444433333322255",
      "1445555555555221",
      "1447777777777221",
      ".11111122111111.",
      "....12222221....",
      "....12211221....",
      ".....11..11.....",
      "................",
    ],
    "idle-2": [
      "....15555551....",
      "....15555551....",
      "....144333221...",
      "...1443333221...",
      "...14433332221..",
      "...14433332221..",
      "..144433333221..",
      "..144883388221..",
      "..144893389221..",
      ".14348933892321.",
      ".133433333323311",
      ".134433223322355",
      "1344433333322255",
      "1445555555555255",
      "1447777777777221",
      ".11111122111111.",
      "....12222221....",
      "....12211221....",
      ".....11..11.....",
      "................",
    ],
    "ring-1": [
      "....15555551....",
      "....15555551....",
      "....144333221...",
      "...1443333221.11",
      "...1443333222155",
      ".1.1443333222155",
      "1314443333322155",
      "1334443333322311",
      ".13449933992231.",
      ".14344333332321.",
      ".14443333332221.",
      ".14443322332221.",
      "1444433333322221",
      "1445555555555221",
      "1447777777777221",
      ".11111122111111.",
      "....12222221....",
      "....12211221....",
      ".....11..11.....",
      "................",
    ],
    "ring-2": [
      "....15555551....",
      "....15555551....",
      "....144333221...",
      "...1443333221...",
      "...14433332221..",
      "...14433332221..",
      "..14443333322111",
      "..14443333322155",
      "..14499339922155",
      ".143443333323355",
      ".143433333322211",
      ".13443322332221.",
      "1434433333322221",
      "1345555555555221",
      "1447777777777221",
      ".11111122111111.",
      "....12222221....",
      "....12211221....",
      ".....11..11.....",
      "................",
    ],
  },
};

/**
 * A small bell on legs with a hammer in its hands (health 3). When Elijah comes near it swings the
 * hammer and rings itself, sending a short wave that pushes him away, then rests before it can ring again.
 */
export class BellToller extends Enemy {
  constructor({ x, y }) {
    super({ x, y: y + TILE_SIZE - HEIGHT, width: 16, height: HEIGHT, health: TOLLER_HEALTH, contactDamage: 2, sheet: tollerSheet, frame: "idle-1" });
    this.steps = 0;
    this.windUp = 0;
    this.rest = 0;
  }

  act(world) {
    this.steps += 1;
    this.vx = 0;
    if (this.rest > 0) this.rest -= 1;
    if (this.windUp > 0) {
      this.windUp -= 1;
      this.frame = Math.floor(this.windUp / 5) % 2 === 0 ? "ring-1" : "ring-2";
      if (this.windUp > 0) return;
      world.spawn(new Ripple({ x: this.centreX, y: this.centreY, reach: TOLLER_WAVE_REACH }));
      this.rest = TOLLER_REST;
      return;
    }
    this.frame = Math.floor(this.steps / 20) % 2 === 0 ? "idle-1" : "idle-2";
    const { player } = world;
    const hears = Math.abs(player.centreX - this.centreX) <= TOLLER_HEARING.x && Math.abs(player.centreY - this.centreY) <= TOLLER_HEARING.y;
    if (this.rest === 0 && hears) this.windUp = TOLLER_WIND_UP;
  }
}
