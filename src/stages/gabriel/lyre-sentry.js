import { Entity, overlaps } from "../../world/entity.js";
import { Enemy } from "../../world/enemy.js";
import { TILE_SIZE } from "../../world/tile-map.js";

export const LYRE_HEALTH = 4;
/** Steps from one volley of notes to the next, the steps its strings shine first, and the gap between notes. */
export const PLUCK_EVERY = 150;
export const PLUCK_WIND_UP = 24;
export const NOTES_PER_VOLLEY = 3;
export const NOTE_GAP = 10;
/** How near Elijah must be, sideways, for the lyre to play at him. */
export const LYRE_HEARING = 200;
/** A note's speed in pixels per step, the most it turns toward Elijah each step, its life and its cost. */
export const NOTE_SPEED = 0.75;
export const NOTE_TURN = 0.035;
export const NOTE_LIFE = 240;
export const NOTE_DAMAGE = 2;

const HEIGHT = 24;

export const lyreSheet = {
  name: "lyre-sentry",
  palette: ["transparent", "#141028", "#a07820", "#f0c848", "#f8e898", "#fff8f0", "#fff6c8", "#f4f4f8", "#c0c4d4"],
  frameWidth: 16,
  frameHeight: HEIGHT,
  frames: {
    "idle": [
      "...11111111111..",
      "..1333333333331.",
      "..1222222222221.",
      "..143.5.5.5.321.",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      ".1431.5.5.5.1321",
      "..143.5.5.5.321.",
      "..143.5.5.5.321.",
      "..1433333333321.",
      "...13333333331..",
      "...12222222221..",
      "....117778111...",
      ".....177781.....",
      ".....177781.....",
      "...1117778111...",
      "..177777777771..",
      "..177777777771..",
      "..188888888881..",
    ],
    "pluck": [
      "...11111611111..",
      "..1333333333331.",
      "..1222222222221.",
      "..143.6.6.6.321.",
      ".1431.6.6.6.1361",
      ".6431.6.6.6.1321",
      ".1431.6.6.6.1321",
      ".1431.6.6.6.1321",
      ".1431.6.6.6.1321",
      ".1431.6.6.6.1321",
      "61431.6.6.6.1321",
      ".1431.6.6.6.1326",
      "..143.6.6.6.321.",
      "..143.6.6.6.321.",
      "..1433333333321.",
      "...13333333331..",
      "...12222222221..",
      "....117778111...",
      ".....177781.....",
      ".....177781.....",
      "...1117778111...",
      "..177777777771..",
      "..177777777771..",
      "..188888888881..",
    ],
  },
};

export const noteSheet = {
  name: "lyre-note",
  palette: ["transparent", "#a07820", "#f0c848", "#141028", "#fff6c8"],
  frameWidth: 8,
  frameHeight: 8,
  frames: {
    "orb-1": [
      "........",
      "..2233..",
      ".222323.",
      ".222322.",
      ".224322.",
      ".223322.",
      "..2222..",
      "........",
    ],
    "orb-2": [
      "..2222..",
      ".222332.",
      "22223232",
      "22223222",
      "22243222",
      "22233222",
      ".222222.",
      "..2222..",
    ],
  },
};

/** A plucked note: a slow orb that bends its course toward Elijah until it strikes him, a wall, or fades. */
export class NoteOrb extends Entity {
  constructor({ x, y, angle }) {
    super({ x: x - 4, y: y - 4, width: 8, height: 8 });
    this.angle = angle;
    this.life = NOTE_LIFE;
    this.hostileProjectile = true;
  }

  update(world) {
    const { player } = world;
    const wanted = Math.atan2(player.centreY - this.centreY, player.centreX - this.centreX);
    let turn = wanted - this.angle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle += Math.max(-NOTE_TURN, Math.min(NOTE_TURN, turn));
    this.x += Math.cos(this.angle) * NOTE_SPEED;
    this.y += Math.sin(this.angle) * NOTE_SPEED;
    this.life -= 1;
    if (this.life <= 0 || world.isSolidAt(this.centreX, this.centreY)) {
      this.isAlive = false;
      return;
    }
    if (!overlaps(this, player)) return;
    world.hurtPlayer(NOTE_DAMAGE);
    this.isAlive = false;
  }

  draw(screen, camera) {
    screen.drawSprite(noteSheet, Math.floor(this.life / 8) % 2 === 0 ? "orb-1" : "orb-2", this.x - camera.x, this.y - camera.y);
  }
}

/**
 * A golden lyre on a marble stand (health 4) that never moves. Every 150 steps, if Elijah is within
 * hearing, its strings shine and it plucks three notes at him, one after another.
 */
export class LyreSentry extends Enemy {
  constructor({ x, y, phase = 0 }) {
    super({ x, y: y + TILE_SIZE - HEIGHT, width: 16, height: HEIGHT, health: LYRE_HEALTH, contactDamage: 2, sheet: lyreSheet, frame: "idle" });
    this.steps = phase % PLUCK_EVERY;
  }

  act(world) {
    this.vx = 0;
    this.steps = (this.steps + 1) % PLUCK_EVERY;
    const playing = this.steps >= PLUCK_EVERY - PLUCK_WIND_UP || this.steps < NOTES_PER_VOLLEY * NOTE_GAP;
    this.frame = playing ? "pluck" : "idle";
    if (this.steps % NOTE_GAP !== 0 || this.steps >= NOTES_PER_VOLLEY * NOTE_GAP) return;
    const { player } = world;
    if (Math.abs(player.centreX - this.centreX) > LYRE_HEARING) return;
    const angle = Math.atan2(player.centreY - this.y, player.centreX - this.centreX);
    world.spawn(new NoteOrb({ x: this.centreX, y: this.y + 6, angle }));
  }
}
