import { LOGICAL_WIDTH } from "../engine/screen.js";
import { Input } from "../engine/input.js";
import { songs, jingles } from "../audio/songs/index.js";
import { TILE_SIZE } from "../world/tile-map.js";
import { isSolid } from "../world/collision.js";
import { Angel } from "./angel.js";
import { createSeededRandom } from "./seeded-random.js";
import { introFill, drawAngelHealthBar } from "./angel-health-bar.js";

/** Steps the light takes to gather at the chamber's centre. */
export const GATHER_STEPS = 40;
/** Steps the angel takes to descend into the light. */
export const DESCEND_STEPS = 40;
/** The step the angel strikes its pose and its banner starts typing. */
export const BANNER_FROM = GATHER_STEPS + DESCEND_STEPS;
/** Steps each letter of the banner takes to type. */
export const STEPS_PER_LETTER = 2;
/** The step the health bar starts filling and the battle song starts. */
export const FILL_FROM = 100;
/** The introduction's length, during which Elijah cannot move: three seconds. */
export const INTRO_STEPS = 180;
/** Steps the overcome angel flashes before its light bursts. */
export const DEFEAT_FLASH_STEPS = 60;
/** The step of the defeat at which Elijah vanishes in light. */
export const VANISH_FROM = 140;
/** The defeat's length, after which the power-received scene starts. */
export const DEFEAT_STEPS = 180;
/** The battle song every angel shares (BR6.6). */
export const BATTLE_SONG_ID = "before-the-throne";

const RING_MOTES = 16;
const RING_EVERY = 12;
const RING_SPEED = 2.5;
const GATHER_RADIUS = 72;
const LIGHT = "#fff6c8";
const LIGHT_CORE = "#ffffff";
// Below the health bars, above the angel's head.
const BANNER_TOP = 84;
const STILL = new Input();

/** Steps from `from` to `steps`, never below 0. */
const since = (steps, from) => Math.max(0, steps - from);

/** The pixel row of the first floor beneath open air at `column` of a room, where an angel lands. */
export function floorBelow(room, column) {
  let open = false;
  for (let row = 0; row < room.rowCount; row += 1) {
    const behaviour = room.behaviourAt(column, row);
    if (open && (isSolid(behaviour) || behaviour === "one-way")) return row * TILE_SIZE;
    if (behaviour === "empty") open = true;
  }
  return room.height;
}

/**
 * The banner's two lines `letters` letters into its typing: the angel's name, then its title, in
 * capitals, the title starting once the name is whole.
 */
export function bannerLines(definition, letters) {
  const name = definition.name.toUpperCase();
  const title = definition.title.toUpperCase();
  return [name.slice(0, letters), title.slice(0, Math.max(0, letters - name.length))];
}

const ring = (screen, centreX, centreY, radius, colour, size = 2) => {
  for (let mote = 0; mote < RING_MOTES; mote += 1) {
    const angle = (mote * 2 * Math.PI) / RING_MOTES;
    screen.fillRectangle(centreX + Math.cos(angle) * radius - size / 2, centreY + Math.sin(angle) * radius - size / 2, size, size, colour);
  }
};

/**
 * One angel's chamber (W1): the introduction that brings the angel down and holds Elijah still,
 * the battle the stage plays while the angel lives, and the defeat that records the trial and its
 * power and hands over to the power-received scene.
 *
 * The stage steps the world during the battle; the chamber steps everything else.
 */
export class Chamber {
  constructor({ definition, world, player, room, audio, progress, seed = 1 }) {
    Object.assign(this, { definition, world, player, room, audio, progress });
    this.phase = "intro";
    this.steps = 0;
    this.angel = new Angel({ definition, random: createSeededRandom(seed) });
    const column = Math.floor(room.columnCount / 2);
    this.centreX = column * TILE_SIZE;
    this.landY = floorBelow(room, column) - this.angel.height;
    Object.assign(this.angel, { x: this.centreX - this.angel.width / 2, y: -this.angel.height, visible: false });
    this.angel.faceToward(player);
    world.spawn(this.angel);
  }

  /** Whether play runs as usual: the angel fights and Elijah moves. */
  get fighting() {
    return this.phase === "battle";
  }

  /** The segments the angel's bar shows now. */
  get barValue() {
    return this.phase === "intro" ? introFill(since(this.steps, FILL_FROM), this.angel.maximumHealth) : this.angel.health;
  }

  /**
   * One step of the introduction or the defeat, Elijah standing still through both with any charge
   * let go unfired. Answers the scene to change to once the defeat is over, else null.
   */
  step() {
    this.steps += 1;
    this.player.dropCharge();
    this.player.update(this.world, STILL);
    if (this.phase === "intro") this.stepIntro();
    else if (this.phase === "defeat") return this.stepDefeat();
    return null;
  }

  stepIntro() {
    const { angel, steps } = this;
    if (steps > GATHER_STEPS) {
      const progress = Math.min(1, since(steps, GATHER_STEPS) / DESCEND_STEPS);
      Object.assign(angel, { visible: true, y: -angel.height + (this.landY + angel.height) * progress });
    }
    if (steps === BANNER_FROM && this.definition.introPose) angel.frame = this.definition.introPose;
    if (steps === FILL_FROM) this.audio.playSong(songs[BATTLE_SONG_ID]);
    if (steps < INTRO_STEPS) return;
    angel.frame = angel.restingFrame;
    Object.assign(this, { phase: "battle", steps: 0 });
  }

  /** After each step of battle: if the angel has fallen, begins the defeat and answers true. */
  checkDefeat() {
    if (!this.angel.defeated) return false;
    Object.assign(this, { phase: "defeat", steps: 0 });
    this.world.entities = [this.angel];
    Object.assign(this.angel, { vx: 0, vy: 0 });
    this.audio.stopSong();
    this.audio.playJingle(jingles["angel-defeated"]);
    this.record();
    return true;
  }

  /** Clears the trial and grants its power; an angel with no power to give records nothing. */
  record() {
    const { id, power } = this.definition;
    if (!power) return;
    this.progress.clearTrial(id);
    this.progress.grantPower(power);
  }

  stepDefeat() {
    const { angel, steps } = this;
    angel.whiteOut = steps < DEFEAT_FLASH_STEPS && Math.floor(steps / 4) % 2 === 0;
    if (steps === DEFEAT_FLASH_STEPS) angel.visible = false;
    if (steps === VANISH_FROM) this.player.vanish();
    if (steps < DEFEAT_STEPS) return null;
    return { sceneId: "power-received", parameters: { angelId: this.definition.id, power: this.definition.power ?? null } };
  }

  draw(screen, camera) {
    if (this.phase === "intro") this.drawIntro(screen, camera);
    if (this.phase === "defeat") this.drawBurst(screen, camera);
    drawAngelHealthBar(screen, this.barValue);
  }

  /** Light gathering in rings at the centre, holding there while the angel descends, then the banner. */
  drawIntro(screen, camera) {
    const centreX = this.centreX - camera.x;
    const centreY = this.landY + this.angel.height / 2 - camera.y;
    if (this.steps < BANNER_FROM) {
      for (let wave = 0; wave < 3; wave += 1) {
        ring(screen, centreX, centreY, GATHER_RADIUS - ((this.steps * 2 + wave * 24) % GATHER_RADIUS), LIGHT);
      }
      const core = 2 + Math.floor(10 * Math.min(1, this.steps / GATHER_STEPS));
      screen.fillRectangle(centreX - core / 2, centreY - core / 2, core, core, LIGHT_CORE);
    }
    if (this.steps < BANNER_FROM) return;
    const [name, title] = bannerLines(this.definition, Math.floor(since(this.steps, BANNER_FROM) / STEPS_PER_LETTER));
    screen.fillRectangle(0, BANNER_TOP, LOGICAL_WIDTH, 30, "rgba(16, 12, 32, 0.8)");
    screen.fillRectangle(0, BANNER_TOP, LOGICAL_WIDTH, 1, "#f2c440");
    screen.fillRectangle(0, BANNER_TOP + 29, LOGICAL_WIDTH, 1, "#f2c440");
    const centred = (text, full) => Math.floor((LOGICAL_WIDTH - full.length * 8) / 2);
    screen.drawText(name, centred(name, this.definition.name), BANNER_TOP + 6, "#f2c440");
    screen.drawText(title, centred(title, this.definition.title), BANNER_TOP + 17, "#f8f2e4");
  }

  /** The angel's light bursting outward in rings once it has flashed. */
  drawBurst(screen, camera) {
    if (this.steps < DEFEAT_FLASH_STEPS) return;
    const centreX = this.angel.centreX - camera.x;
    const centreY = this.angel.centreY - camera.y;
    const burst = this.steps - DEFEAT_FLASH_STEPS;
    for (let start = 0; start <= burst; start += RING_EVERY) {
      ring(screen, centreX, centreY, (burst - start) * RING_SPEED, start % (2 * RING_EVERY) === 0 ? LIGHT : LIGHT_CORE, 3);
    }
  }
}
