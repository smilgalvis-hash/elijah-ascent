import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { drawHorizontalBar, ENERGY_COLOURS } from "../world/hud.js";
import { MAXIMUM_ENERGY } from "./energy.js";
import { ownedWeapons, WEAPONS } from "./weapons.js";
import { iconSheet } from "./power-sprites.js";

export const PANEL_WIDTH = 208;
export const ROW_HEIGHT = 16;
const HEADER_HEIGHT = 24;
const NAMES = Object.fromEntries(WEAPONS.map(({ id, name }) => [id, name]));

/**
 * The pause menu (FR11): the weapons Elijah owns, each with its icon, name and energy, the equipped
 * one marked. Up and down choose, Enter equips the choice, Escape leaves it as it was.
 */
export class WeaponMenu {
  constructor({ player, ownsPower, playEffect = () => {} }) {
    this.player = player;
    this.playEffect = playEffect;
    this.weapons = ownedWeapons(ownsPower);
    this.cursor = Math.max(0, this.weapons.indexOf(player.weaponId));
  }

  get chosen() {
    return this.weapons[this.cursor];
  }

  /**
   * One step of the open menu. Returns null while it stays open, `{ weaponId }` when Enter equips a
   * weapon, and `{ weaponId: null }` when Escape closes it unchanged.
   */
  update(input) {
    if (input.pressed("start")) return { weaponId: this.chosen };
    if (input.pressed("back")) return { weaponId: null };
    const direction = (input.pressed("down") ? 1 : 0) - (input.pressed("up") ? 1 : 0);
    if (direction !== 0 && this.weapons.length > 1) {
      this.cursor = (this.cursor + direction + this.weapons.length) % this.weapons.length;
      this.playEffect("select");
    }
    return null;
  }

  /** The panel's box on the screen, centred, one row per weapon. */
  panel() {
    const height = HEADER_HEIGHT + this.weapons.length * ROW_HEIGHT + 8;
    return { x: (LOGICAL_WIDTH - PANEL_WIDTH) / 2, y: Math.floor((LOGICAL_HEIGHT - height) / 2), width: PANEL_WIDTH, height };
  }

  draw(screen) {
    const { x, y, width, height } = this.panel();
    screen.fillRectangle(x, y, width, height, "#f2c440");
    screen.fillRectangle(x + 1, y + 1, width - 2, height - 2, "#2a1830");
    screen.fillRectangle(x + 2, y + 2, width - 4, height - 4, "#141024");
    screen.drawText("PAUSE", x + (width - 5 * 8) / 2, y + 8, "#fff6a8");
    this.weapons.forEach((weaponId, index) => {
      const rowY = y + HEADER_HEIGHT + index * ROW_HEIGHT;
      const equipped = weaponId === this.player.weaponId;
      if (equipped) screen.fillRectangle(x + 4, rowY - 4, width - 8, ROW_HEIGHT, "#3a2c5c");
      if (index === this.cursor) drawPointer(screen, x + 8, rowY);
      screen.drawSprite(iconSheet, weaponId, x + 20, rowY);
      screen.drawText(NAMES[weaponId], x + 32, rowY, equipped ? "#f2c440" : "#f8f2e4");
      const energy = this.player.energies?.[weaponId] ?? MAXIMUM_ENERGY;
      drawHorizontalBar(screen, x + 136, rowY, energy, ENERGY_COLOURS);
    });
  }
}

/** The small arrow beside the weapon the cursor is on. */
function drawPointer(screen, x, y) {
  for (let column = 0; column < 4; column += 1) {
    screen.fillRectangle(x + column, y + column, 1, 7 - 2 * column, "#fff6a8");
  }
}
