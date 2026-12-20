import { Entity } from "./entity.js";

export const SPARK_STEPS = 16;
const SPARK_SPEED = 1.5;
const SPARK_COLOURS = ["#fff8e0", "#f8c840"];

/** A short-lived fleck of light thrown out when an enemy is destroyed; it touches nothing. */
export class Spark extends Entity {
  constructor(x, y, vx, vy) {
    super({ x: x - 2, y: y - 2, width: 4, height: 4 });
    this.vx = vx;
    this.vy = vy;
    this.stepsLeft = SPARK_STEPS;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.stepsLeft -= 1;
    if (this.stepsLeft <= 0) this.isAlive = false;
  }

  draw(screen, camera) {
    const colour = SPARK_COLOURS[Math.floor(this.stepsLeft / 2) % 2];
    const x = this.x - camera.x;
    const y = this.y - camera.y;
    screen.fillRectangle(x + 1, y, 2, 4, colour);
    screen.fillRectangle(x, y + 1, 4, 2, colour);
  }
}

/** The explosion of an enemy: `count` sparks flying out diagonally from a point. */
export function burst(x, y, count = 4) {
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 4 + (index * 2 * Math.PI) / count;
    return new Spark(x, y, Math.cos(angle) * SPARK_SPEED, Math.sin(angle) * SPARK_SPEED);
  });
}
