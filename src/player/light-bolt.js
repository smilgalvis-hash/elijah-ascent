import { LOGICAL_WIDTH } from "../engine/screen.js";
import { Entity, overlaps } from "../world/entity.js";
import { BOLT_SPEED, MAXIMUM_BOLTS } from "./constants.js";
import { damageAgainst } from "../combat/damage-table.js";
import { strike } from "../combat/weapons.js";

export const WEAPON_ID = "light-bolt";

/** Each bolt's size by charge; its damage is the weakness table's. */
export const BOLTS = Object.freeze({
  light: Object.freeze({ width: 8, height: 6 }),
  medium: Object.freeze({ width: 12, height: 10 }),
  great: Object.freeze({ width: 20, height: 16 }),
});

export const boltSheet = {
  name: "light-bolt",
  palette: ["transparent", "#b08020", "#f2c440", "#fff6a8", "#ffffff"],
  frameWidth: 20,
  frameHeight: 16,
  frames: {
    light: [
      ...Array(5).fill("...................."),
      "....122.............",
      ".1123442............",
      "12344443............",
      "12344443............",
      ".1123442............",
      "....122.............",
      ...Array(5).fill("...................."),
    ],
    medium: [
      ...Array(3).fill("...................."),
      "......1222..........",
      "...11233332.........",
      "..1223344443........",
      ".12334444443........",
      "123344444443........",
      "123344444443........",
      ".12334444443........",
      "..1223344443........",
      "...11233332.........",
      "......1222..........",
      ...Array(3).fill("...................."),
    ],
    great: [
      "...........12222....",
      "........1122333322..",
      "......112233444432..",
      "....11223344444443..",
      "..11223344444444443.",
      ".1122334444444444443",
      "11223344444444444443",
      "12233444444444444443",
      "12233444444444444443",
      "11223344444444444443",
      ".1122334444444444443",
      "..11223344444444443.",
      "....11223344444443..",
      "......112233444432..",
      "........1122333322..",
      "...........12222....",
    ],
  },
};

/** Whether another bolt may leave his hand: fewer than three of his are still flying. */
export function canFire(entities) {
  return entities.filter((entity) => entity instanceof LightBolt && entity.isAlive).length < MAXIMUM_BOLTS;
}

/**
 * A bolt of light from Elijah's palm (FR4): it flies straight until it leaves the screen, and is
 * spent on the first enemy it strikes, except that a Great Bolt flies on through any enemy it kills.
 */
export class LightBolt extends Entity {
  constructor({ level = "light", centreY, handX, facing }) {
    const { width, height } = BOLTS[level];
    super({ x: facing > 0 ? handX : handX - width, y: Math.round(centreY - height / 2), width, height });
    this.level = level;
    this.damage = damageAgainst(WEAPON_ID, null, level);
    this.facing = facing;
    this.vx = facing * BOLT_SPEED;
    this.struck = new Set();
  }

  update(world) {
    this.x += this.vx;
    const viewX = world.cameraX ?? 0;
    if (this.x + this.width < viewX || this.x > viewX + LOGICAL_WIDTH) {
      this.isAlive = false;
      return;
    }
    for (const target of world.entities) {
      if (target === this || !target.isAlive || !target.takeHit || this.struck.has(target)) continue;
      if (!overlaps(this, target)) continue;
      this.struck.add(target);
      if (!strike(target, WEAPON_ID, this.level)) continue;
      if (this.level === "great" && !target.isAlive) continue;
      this.isAlive = false;
      return;
    }
  }

  draw(screen, camera) {
    const offsetY = (boltSheet.frameHeight - this.height) / 2;
    const left = this.facing > 0 ? this.x : this.x - (boltSheet.frameWidth - this.width);
    screen.drawSprite(boltSheet, this.level, left - camera.x, this.y - offsetY - camera.y, { flipped: this.facing < 0 });
  }
}
