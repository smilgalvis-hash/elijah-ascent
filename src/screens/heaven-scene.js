import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { scenes } from "../engine/scenes.js";
import { audio as defaultAudio } from "../audio/audio.js";
import { theGatesOfPearl } from "../audio/songs/the-gates-of-pearl.js";
import { stages as defaultStages } from "../stages/index.js";
import { elijahSheet, animationFrame } from "../player/elijah-sheet.js";
import { SKIES, drawSky, drawHill, drawElijahOnHill, mantleSheet, ELIJAH_ON_HILL } from "./title-art.js";
import { drawChariot, drawWhirlwind, drawCloud, drawGates, withBow } from "./heaven-art.js";
import { ANGEL_IDS } from "./select-cursor.js";
import { Credits } from "./credits.js";

/** Steps of each part of the ending, in order (W3.2), before the credits. */
export const PHASES = Object.freeze([
  Object.freeze({ id: "dawn", steps: 300 }),
  Object.freeze({ id: "ascent", steps: 720 }),
  Object.freeze({ id: "gates", steps: 360 }),
]);
export const ENDING_STEPS = PHASES.reduce((total, phase) => total + phase.steps, 0);
/** Steps the white of the gates takes to fade from the credits. */
const WHITE_FADE_STEPS = 60;

/** The part of the ending `steps` in, and how far into it: the credits once the rest is over. */
export function phaseAt(steps) {
  let start = 0;
  for (const phase of PHASES) {
    if (steps < start + phase.steps) return { id: phase.id, t: steps - start };
    start += phase.steps;
  }
  return { id: "credits", t: steps - start };
}

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const ease = (value) => 1 - (1 - clamp01(value)) ** 2;
const mix = (from, to, amount) => from + (to - from) * amount;
/** A `#rrggbb` colour at `opacity`, so one sky can fade into another. */
const translucent = (hex, opacity) => {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
};

/** Where the chariot is `t` into the dawn: sweeping down in an arc to settle beside Elijah, or not yet come. */
export function chariotAtDawn(t) {
  const amount = ease((t - 110) / 160);
  if (t < 110) return null;
  const [x0, y0, x1, y1, x2, y2] = [-90, 10, 90, 10, ELIJAH_ON_HILL.x + 26, ELIJAH_ON_HILL.y - 4];
  const inverse = 1 - amount;
  return {
    x: Math.round(inverse * inverse * x0 + 2 * inverse * amount * x1 + amount * amount * x2),
    y: Math.round(inverse * inverse * y0 + 2 * inverse * amount * y1 + amount * amount * y2),
  };
}

/** Where Elijah and the chariot ride once risen: the middle of the screen, gently bobbing. */
const RIDE = Object.freeze({ x: 84, y: 92 });
/** How low the rider settles beneath the Gates of Pearl as they come down into view. */
const GATE_RIDE_Y = 176;

/** The sky high above the hill, pale gold below a soft blue. */
const HEIGHTS = { bands: ["#5a70c8", "#7890d8", "#98aee4", "#bcc8ee", "#dcdcf0", "#f8ecd8"] };

const CLOUDS = [
  { x: -10, y: 40, width: 60, speed: 0.9 }, { x: 180, y: 110, width: 72, speed: 1.1 }, { x: 90, y: 180, width: 48, speed: 0.7 },
  { x: 200, y: 10, width: 40, speed: 0.6 }, { x: 20, y: 150, width: 56, speed: 1.3 }, { x: 130, y: 60, width: 36, speed: 0.5 },
];

/** Each trial glimpsed in passing: a scrap of its ground on a cloud with its angel, who bows as Elijah rises by. */
const GLIMPSES = [
  { angelId: "kerubiel", tile: "hedge", x: 10, enter: 60, frame: "stand", waist: 20, flipped: false },
  { angelId: "seraphiel", tile: "solid", x: 186, enter: 250, frame: "hover", waist: 26, flipped: true },
  { angelId: "gabriel", tile: "solid", x: 10, enter: 440, frame: "stand", waist: 26, flipped: false },
];
const GLIMPSE_SPEED = 0.6;

/** Elijah as he rides: his mantle streaming behind him. */
function drawRider(screen, x, y, steps) {
  screen.drawSprite(mantleSheet, "stir-3", x - 3, y + 20);
  screen.drawSprite(elijahSheet, animationFrame(elijahSheet.animations.idle, steps), x, y);
}

/**
 * The `heaven` scene (W3.2): the ending. At dawn on the title's hill a whirlwind gathers about Elijah
 * and a chariot of fire sweeps down beside him; he rises with it through the clouds past the three
 * trials, whose angels bow; the Gates of Pearl open in white light and he passes through; then the
 * credits roll, and Start returns to the title.
 */
export class HeavenScene {
  constructor({ audio = defaultAudio, changeScene = (id) => scenes.change(id), stages = defaultStages } = {}) {
    Object.assign(this, { audio, changeScene });
    this.angels = ANGEL_IDS.map((id) => stages[id].angel);
    this.glimpses = GLIMPSES.map((glimpse) => {
      const stage = stages[glimpse.angelId];
      return { ...glimpse, stage, sheet: withBow(stage.angel.sheet, glimpse.frame, glimpse.waist, 8) };
    });
  }

  enter() {
    Object.assign(this, { steps: 0, credits: new Credits(this.angels), leaving: false, gatesSounded: false });
    this.audio.playSong(theGatesOfPearl);
  }

  get phase() {
    return phaseAt(this.steps);
  }

  update(input) {
    if (this.leaving) return;
    this.steps += 1;
    const { id, t } = this.phase;
    if (id === "gates" && t >= 110 && !this.gatesSounded) {
      this.gatesSounded = true;
      this.audio.playEffect("gate-open");
    }
    if (id !== "credits") return;
    if (this.credits.update(input)) {
      this.leaving = true;
      this.changeScene("title");
    }
  }

  draw(screen) {
    const { id, t } = this.phase;
    if (id === "dawn") this.drawDawn(screen, t);
    if (id === "ascent") this.drawAscent(screen, t);
    if (id === "gates") this.drawGatesOpening(screen, t);
    if (id === "credits") {
      this.credits.draw(screen);
      if (t < WHITE_FADE_STEPS) screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(255, 255, 255, ${1 - t / WHITE_FADE_STEPS})`);
    }
  }

  drawDawn(screen, t) {
    drawSky(screen, SKIES.dawn);
    drawHill(screen, SKIES.dawn);
    const strength = clamp01((t - 30) / 150);
    const centreX = ELIJAH_ON_HILL.x + elijahSheet.frameWidth / 2;
    const footY = ELIJAH_ON_HILL.y + elijahSheet.frameHeight;
    drawElijahOnHill(screen, this.steps);
    drawWhirlwind(screen, centreX, footY, this.steps, strength);
    const chariot = chariotAtDawn(t);
    if (chariot) drawChariot(screen, chariot.x, chariot.y, this.steps);
    if (t < 30) screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(0, 0, 0, ${1 - t / 30})`);
  }

  /** Where the rider is `t` into the ascent: lifting from the hill into the middle of the sky. */
  riderAt(t) {
    const lift = ease(t / 140);
    const bob = 2 * Math.sin(this.steps / 24) * clamp01((t - 140) / 40) * clamp01((PHASES[1].steps - t) / 40);
    return {
      x: Math.round(mix(ELIJAH_ON_HILL.x, RIDE.x, lift)),
      y: Math.round(mix(ELIJAH_ON_HILL.y, RIDE.y, lift) + bob),
    };
  }

  drawAscent(screen, t) {
    drawSky(screen, HEIGHTS);
    const dawn = 1 - clamp01(t / 240);
    if (dawn > 0) drawSky(screen, { bands: SKIES.dawn.bands.map((colour) => translucent(colour, dawn)) });
    drawHill(screen, SKIES.dawn, Math.round(t * 0.9));
    this.drawClouds(screen, t, 0, 3);
    for (const glimpse of this.glimpses) this.drawGlimpse(screen, glimpse, t);
    const rider = this.riderAt(t);
    drawWhirlwind(screen, rider.x + 12, rider.y + 32, this.steps, 1);
    drawRider(screen, rider.x, rider.y, this.steps);
    drawChariot(screen, rider.x + 26, rider.y - 4, this.steps);
    this.drawClouds(screen, t, 3, 6);
  }

  drawClouds(screen, t, from, to) {
    for (const cloud of CLOUDS.slice(from, to)) {
      const span = LOGICAL_HEIGHT + 40;
      const y = ((cloud.y + t * cloud.speed) % span) - 10;
      drawCloud(screen, cloud.x, y, cloud.width);
    }
  }

  drawGlimpse(screen, glimpse, t) {
    const groundY = Math.round(-30 + (t - glimpse.enter) * GLIMPSE_SPEED);
    if (groundY < -70 || groundY > LOGICAL_HEIGHT + 30) return;
    const { sheet, stage } = glimpse;
    for (let tile = 0; tile < 4; tile += 1) screen.drawSprite(stage.tileset, glimpse.tile, glimpse.x + tile * 16, groundY);
    drawCloud(screen, glimpse.x - 6, groundY + 24, 76);
    const bowing = groundY > RIDE.y - 10;
    const angelX = glimpse.x + 32 - sheet.frameWidth / 2;
    screen.drawSprite(sheet, bowing ? "bow" : glimpse.frame, angelX, groundY - sheet.frameHeight + (bowing ? 3 : 0), { flipped: glimpse.flipped });
  }

  drawGatesOpening(screen, t) {
    drawSky(screen, HEIGHTS);
    this.drawClouds(screen, 720 + t * 0.4, 0, 3);
    const arrival = ease(t / 100);
    const gates = { x: 56, width: 144, height: 150, y: Math.round(mix(-170, 6, arrival)) };
    const openness = clamp01((t - 110) / 100);
    drawGates(screen, gates.x, gates.y, gates.width, gates.height, { openness, glow: 0.5 + 0.5 * Math.sin(this.steps / 10) * (1 - openness) });
    const rider = { x: RIDE.x, y: Math.round(mix(RIDE.y, GATE_RIDE_Y, arrival)) };
    drawChariot(screen, rider.x + 26, rider.y - 4, this.steps);
    const passing = ease((t - 160) / 90);
    const elijah = {
      x: Math.round(mix(rider.x, LOGICAL_WIDTH / 2 - elijahSheet.frameWidth / 2, passing)),
      y: Math.round(mix(rider.y, gates.y + gates.height - 70, passing)),
    };
    drawRider(screen, elijah.x, elijah.y, this.steps);
    const wash = clamp01((t - 220) / 100);
    if (wash > 0) screen.fillRectangle(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, `rgba(255, 255, 255, ${wash})`);
  }

  exit() {}
}
