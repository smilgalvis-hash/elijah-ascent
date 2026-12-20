import { moveBox, isSolid } from "./collision.js";
import { TILE_SIZE } from "./tile-map.js";

const LANDING_TOLERANCE = 0.001;

const sideBySide = (a, ax, b) => ax < b.x + b.width && b.x < ax + a.width;

/**
 * The C6 world: the current room's tiles, the player and the room's entities, and what entities may
 * do to them — spawn, test for walls, move through tiles, push, launch, hurt and heal the player.
 *
 * It steps one room at a time; the stage scene decides which room that is and when play is frozen.
 */
export class World {
  constructor({ player, audio = null, random = Math.random }) {
    this.player = player;
    this.audio = audio;
    this.random = random;
    this.room = null;
    this.entities = [];
    this.platformTopsBefore = new Map();
    /** The left edge of the view the stage shows, so a shot knows when it has left the screen. */
    this.cameraX = 0;
    this.shake = { pixels: 0, steps: 0 };
    this.behaviourAt = (column, row) => this.room.behaviourAt(column, row);
  }

  /**
   * Makes `room` current with only its own spawns alive, so a room's enemies return each time it
   * is entered. Each spawn's type is built from `enemyTypes` with the pixel position of its tile.
   */
  enterRoom(room, spawns = [], enemyTypes = {}) {
    this.room = room;
    this.entities = [];
    for (const spawn of spawns) {
      if (spawn.room !== room.index) continue;
      this.spawn(enemyTypes[spawn.type]({ x: spawn.x * TILE_SIZE, y: spawn.y * TILE_SIZE, spawn }));
    }
  }

  spawn(entity) {
    entity.world = this;
    this.entities.push(entity);
    return entity;
  }

  isSolidAt(x, y) {
    return isSolid(this.behaviourAt(Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)));
  }

  /**
   * Moves an entity through the room's tiles and onto any platform it falls on, and answers how it
   * was stopped: `blockedX`, `blockedY`, `landed`, and the `platform` it landed on, if any.
   *
   * A faller lands on a platform whose top it was above at the start of the step, wherever the
   * platform has moved to since, so a rising platform cannot slip past it; unless a ceiling holds
   * the faller below that top, as when a platform lifts it into one and rises on past.
   */
  moveEntity(entity, dx, dy, options = {}) {
    const previousBottom = entity.y + entity.height;
    const moved = moveBox(entity, dx, dy, this.behaviourAt, options);
    let platform = null;
    if (dy > 0 && !options.passOneWay) {
      for (const candidate of this.entities) {
        if (!candidate.solidTop || candidate === entity || !candidate.isAlive) continue;
        const lowestTop = Math.max(candidate.y, this.platformTopsBefore.get(candidate) ?? candidate.y);
        if (previousBottom > lowestTop + LANDING_TOLERANCE || moved.y + entity.height < candidate.y) continue;
        if (!sideBySide(entity, moved.x, candidate)) continue;
        if (!this.canRiseTo(entity, moved.x, candidate.y - entity.height)) continue;
        if (!platform || candidate.y < platform.y) platform = candidate;
      }
    }
    if (platform) Object.assign(moved, { y: platform.y - entity.height, blockedY: true, landed: true });
    entity.x = moved.x;
    entity.y = moved.y;
    return { ...moved, platform };
  }

  canRiseTo(entity, x, y) {
    if (y >= entity.y) return true;
    const box = { x, y: entity.y, width: entity.width, height: entity.height };
    return !moveBox(box, 0, y - entity.y, this.behaviourAt, { passOneWay: true }).blockedY;
  }

  pushPlayer(dx, dy) {
    return this.moveEntity(this.player, dx, dy);
  }

  /** Throws the player upward at `vy` pixels per step, off any ground or ladder. */
  launchPlayer(vy) {
    Object.assign(this.player, { vy, onGround: false, standingOn: null, climbing: false });
  }

  hurtPlayer(damage) {
    this.player.takeDamage?.(damage, this);
  }

  healPlayer(amount) {
    this.player.heal?.(amount);
  }

  restoreEnergy(amount) {
    this.player.restoreEnergy?.(amount);
  }

  playEffect(name) {
    this.audio?.playEffect(name);
  }

  /** Shakes the view by `pixels` for the next `steps` steps of play. */
  shakeScreen(pixels, steps) {
    this.shake = { pixels, steps };
  }

  /** How far the view is thrown sideways on this step: alternately left and right while it shakes. */
  shakeOffset() {
    if (this.shake.steps <= 0) return 0;
    return this.shake.steps % 2 === 0 ? this.shake.pixels : -this.shake.pixels;
  }

  /** One step of play: platforms move and carry their riders, then the player, then everything else. */
  step(input) {
    if (this.shake.steps > 0) this.shake.steps -= 1;
    const platforms = this.entities.filter((entity) => entity.solidTop && entity.isAlive);
    this.platformTopsBefore = new Map(platforms.map((platform) => [platform, platform.y]));
    for (const platform of platforms) this.carry(platform);
    this.player.update(this, input);
    for (const entity of [...this.entities]) if (!entity.solidTop && entity.isAlive) entity.update(this);
    this.entities = this.entities.filter((entity) => entity.isAlive);
    this.platformTopsBefore.clear();
  }

  carry(platform) {
    const fromX = platform.x;
    const fromY = platform.y;
    platform.update(this);
    const dx = platform.x - fromX;
    const dy = platform.y - fromY;
    if (dx === 0 && dy === 0) return;
    for (const rider of [this.player, ...this.entities]) {
      if (rider !== platform && rider.standingOn === platform) this.moveEntity(rider, dx, dy);
    }
  }

  draw(screen, camera) {
    for (const entity of this.entities) entity.draw(screen, camera);
  }
}
