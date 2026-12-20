import { Entity } from "../../world/entity.js";
import { MovingPlatform } from "../../world/platform.js";

/** Radians a great wheel turns each step: once round in nine seconds, clockwise. */
export const WHEEL_TURN = (2 * Math.PI) / 540;

const BRONZE = "#b07830";
const BRONZE_LIGHT = "#e0a850";
const RIM_DOTS = 48;

/** The angle of a car `steps` into the turning, `phase` being its share of a turn at the start. */
export const carAngle = (phase, turn, steps) => phase * 2 * Math.PI + turn * steps;

/**
 * One car of a great wheel: a bronze platform carried round the wheel's rim, level as it goes, so
 * whatever stands on it rides along.
 */
export class WheelPlatform extends MovingPlatform {
  constructor({ hubX, hubY, radius, phase = 0, turn = WHEEL_TURN, tileset }) {
    super({ x: hubX, y: hubY, tileset });
    Object.assign(this, { hubX, hubY, radius, phase, turn, steps: 0 });
    this.place();
  }

  update() {
    this.steps += 1;
    this.place();
  }

  place() {
    const angle = carAngle(this.phase, this.turn, this.steps);
    this.x = this.hubX + Math.cos(angle) * this.radius - this.width / 2;
    this.y = this.hubY + Math.sin(angle) * this.radius - this.height / 2;
  }
}

/** A great wheel's bronze rim, spokes and hub, drawn behind its cars; it touches nothing. */
export class GreatWheel extends Entity {
  constructor({ hubX, hubY, radius, cars, turn = WHEEL_TURN }) {
    super({ x: hubX - radius, y: hubY - radius, width: 2 * radius, height: 2 * radius });
    Object.assign(this, { hubX, hubY, radius, cars, turn, steps: 0 });
  }

  update() {
    this.steps += 1;
  }

  draw(screen, camera) {
    const x = this.hubX - camera.x;
    const y = this.hubY - camera.y;
    for (let dot = 0; dot < RIM_DOTS; dot += 1) {
      const angle = (dot * 2 * Math.PI) / RIM_DOTS + this.turn * this.steps;
      screen.fillRectangle(x + Math.cos(angle) * this.radius - 1, y + Math.sin(angle) * this.radius - 1, 2, 2, dot % 4 === 0 ? BRONZE_LIGHT : BRONZE);
    }
    for (let car = 0; car < this.cars; car += 1) {
      const angle = carAngle(car / this.cars, this.turn, this.steps);
      for (let along = 6; along < this.radius; along += 3) {
        screen.fillRectangle(x + Math.cos(angle) * along, y + Math.sin(angle) * along, 1, 1, BRONZE);
      }
    }
    screen.fillRectangle(x - 3, y - 3, 6, 6, BRONZE);
    screen.fillRectangle(x - 2, y - 2, 4, 4, BRONZE_LIGHT);
  }
}
