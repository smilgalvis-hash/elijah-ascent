import { Entity } from "../../world/entity.js";
import { TILE_SIZE } from "../../world/tile-map.js";
import { ANGEL_IDS, hitAgainst } from "../../combat/damage-table.js";

/** Steps a hit's numbers float above the dummy before they fade. */
export const READOUT_STEPS = 90;
/** Pixels the numbers rise over that time. */
const RISE = 12;
const LINE_HEIGHT = 10;
const FLASH_STEPS = 6;

export const dummySheet = {
  name: "training-dummy",
  palette: ["transparent", "#2a1830", "#8a5a30", "#b88050", "#e8c868", "#b89838", "#c02c40", "#f8f2e4"],
  frameWidth: 16,
  frameHeight: 32,
  frames: {
    stand: [
      "................",
      ".....111111.....",
      "....14444441....",
      "...1447777441...",
      "...1476666741...",
      "...1476776741...",
      "...1476666741...",
      "...1447777441...",
      "....14444441....",
      ".....111111.....",
      "......1331......",
      "..111113311111..",
      ".14444433444441.",
      ".15555533555551.",
      "..111114411111..",
      "......1441......",
      ".....144441.....",
      "....14444441....",
      "....14544541....",
      "....14444441....",
      "....14544541....",
      "....14444441....",
      ".....155551.....",
      "......1331......",
      "......1331......",
      "......1331......",
      "......1331......",
      "......1331......",
      "......1331......",
      "....11133111....",
      "...1222332221...",
      "...1111111111...",
    ],
  },
};

const flashPalette = dummySheet.palette.map((colour, index) => (index === 0 ? colour : "#ffffff"));

/**
 * A straw dummy on a post that every weapon can be tried on (W2): it never falls, and each hit floats
 * up the damage that weapon would deal each angel, a weakness in gold, so the table is seen in play.
 */
export class TrainingDummy extends Entity {
  constructor({ x, y }) {
    super({ x, y: y + TILE_SIZE - 32, width: 16, height: 32 });
    this.readout = null;
    this.readoutSteps = 0;
    this.flashSteps = 0;
  }

  /** Absorbs every hit, showing what the same blow deals each angel; `hit.level` is the Light Bolt's charge. */
  takeHit(weaponId, damage, hit = {}) {
    this.readout = ANGEL_IDS.map((angelId) => ({ angelId, ...hitAgainst(weaponId, angelId, hit.level) }));
    this.readoutSteps = 0;
    this.flashSteps = FLASH_STEPS;
    this.world?.playEffect("hit-enemy");
    return true;
  }

  /** The lines floating above the dummy now, top first, such as `KERUBIEL 4`. */
  readoutLines() {
    return (this.readout ?? []).map(({ angelId, damage, reaction }) => ({ text: `${angelId.toUpperCase()} ${damage}`, reaction }));
  }

  update() {
    if (this.flashSteps > 0) this.flashSteps -= 1;
    if (!this.readout) return;
    this.readoutSteps += 1;
    if (this.readoutSteps >= READOUT_STEPS) this.readout = null;
  }

  draw(screen, camera) {
    const flashing = this.flashSteps > 0 && this.flashSteps % 2 === 0;
    screen.drawSprite(dummySheet, "stand", this.x - camera.x, this.y - camera.y, { palette: flashing ? flashPalette : dummySheet.palette });
    const lines = this.readoutLines();
    const rise = Math.floor((this.readoutSteps * RISE) / READOUT_STEPS);
    lines.forEach(({ text, reaction }, index) => {
      const width = text.length * 8;
      const x = Math.max(0, Math.min(256 - width, Math.round(this.centreX - camera.x - width / 2)));
      const y = this.y - camera.y - 4 - rise - (lines.length - index) * LINE_HEIGHT;
      screen.fillRectangle(x - 1, y - 1, width + 1, 9, "rgba(20, 16, 36, 0.7)");
      screen.drawText(text, x, y, reaction ? "#f2c440" : "#f8f2e4");
    });
  }
}
