import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from "../engine/screen.js";
import { TileMap, BEHAVIOURS, SCREEN_COLUMNS, ROOM_ROWS } from "./tile-map.js";
import { entryX } from "./camera.js";

export const TRANSITION_STEPS = 60;
export const SIDES = Object.freeze(["left", "right", "up", "down"]);

const OFFSETS = Object.freeze({
  right: { x: LOGICAL_WIDTH, y: 0 },
  left: { x: -LOGICAL_WIDTH, y: 0 },
  up: { x: 0, y: -LOGICAL_HEIGHT },
  down: { x: 0, y: LOGICAL_HEIGHT },
});

const placeInRoom = (rooms, place) => Number.isInteger(place.room) && place.room >= 0 && place.room < rooms.length;

/**
 * Refuses a C5 stage definition that cannot be played, naming the stage, room and row at fault:
 * a room of the wrong size, an unknown tile, an exit or a spawn into a room that does not exist, a
 * spawn of a type the stage does not define, or a tile drawn with a frame its tileset lacks.
 */
export function validateStage(stage) {
  const name = `Stage "${stage.id}"`;
  const fail = (message) => {
    throw new Error(`${name}: ${message}`);
  };
  const { rooms = [], spawns = [], tileTypes = {}, enemyTypes = {}, tileset } = stage;
  if (rooms.length === 0) fail("it has no rooms");
  for (const [character, type] of Object.entries(tileTypes)) {
    if (!BEHAVIOURS.includes(type.behaviour)) fail(`tile "${character}" has no behaviour "${type.behaviour}"`);
  }
  rooms.forEach((room, index) => {
    const columns = SCREEN_COLUMNS * (room.widthInScreens ?? 1);
    if (room.tiles.length !== ROOM_ROWS) fail(`room ${index} has ${room.tiles.length} rows, not ${ROOM_ROWS}`);
    room.tiles.forEach((row, rowIndex) => {
      if (row.length !== columns) fail(`room ${index}, row ${rowIndex}: ${row.length} characters, not ${columns}`);
    });
    for (const [side, target] of Object.entries(room.exits ?? {})) {
      if (!SIDES.includes(side)) fail(`room ${index} has an exit "${side}"`);
      if (!placeInRoom(rooms, { room: target })) fail(`room ${index}'s ${side} exit leads to no room ${target}`);
    }
  });
  spawns.forEach((spawn, index) => {
    if (!placeInRoom(rooms, spawn)) fail(`spawn ${index} is in no room ${spawn.room}`);
    if (!enemyTypes[spawn.type]) fail(`spawn ${index} has no type "${spawn.type}"`);
  });
  for (const field of ["start", "checkpoint"]) {
    if (stage[field] && !placeInRoom(rooms, stage[field])) fail(`its ${field} is in no room ${stage[field].room}`);
  }
  const maps = createMaps(stage);
  const frames = new Set(Object.keys(tileset?.frames ?? {}));
  for (const map of maps) {
    map.rows.forEach((row, rowIndex) => {
      for (const character of row) {
        const frame = map.types[character].frame;
        if (frame && !frames.has(frame)) fail(`room ${map.index}, row ${rowIndex}: its tileset has no frame "${frame}"`);
      }
    });
  }
  return maps;
}

function createMaps(stage) {
  return stage.rooms.map((room, index) => new TileMap(room.tiles, {
    tileTypes: stage.tileTypes,
    exits: room.exits ?? {},
    index,
    name: `Stage "${stage.id}", room ${index}`,
  }));
}

/** The rooms of a C5 stage as tile maps, after refusing a stage that cannot be played. */
export function createRooms(stage) {
  return validateStage(stage);
}

/**
 * The exit a box has crossed, by side, once its centre has left the room through it; null while it
 * is inside or where the room has no exit on that side.
 */
export function exitCrossed(room, box) {
  const centreX = box.x + box.width / 2;
  const centreY = box.y + box.height / 2;
  const crossed = (centreX >= room.width && "right") || (centreX < 0 && "left")
    || (centreY < 0 && "up") || (centreY >= room.height && "down");
  return crossed && room.exits[crossed] !== undefined ? crossed : null;
}

/** Whether a box has fallen wholly below a room that has no exit downward. */
export function fellOut(room, box) {
  return box.y >= room.height && room.exits.down === undefined;
}

const lerp = (from, to, progress) => from + (to - from) * progress;

/**
 * One scroll from a room to its neighbour through an exit: the camera pans a whole screen over
 * `TRANSITION_STEPS` steps while the player is carried across into the new room.
 *
 * Positions are the new room's; the player ends at least `inset` pixels inside it.
 */
export class RoomTransition {
  constructor({ from, to, side, cameraX, box, inset = 0 }) {
    this.from = from;
    this.to = to;
    this.side = side;
    this.steps = 0;
    this.offset = OFFSETS[side];
    this.fromCameraX = cameraX;
    this.toCameraX = entryX(to.width, side, cameraX);
    this.start = { x: box.x + this.toCameraX - cameraX - this.offset.x, y: box.y - this.offset.y };
    this.end = { ...this.start };
    if (side === "right") this.end.x = Math.max(this.start.x, inset);
    if (side === "left") this.end.x = Math.min(this.start.x, to.width - box.width - inset);
    if (side === "up") this.end.y = Math.min(this.start.y, to.height - box.height - inset);
    if (side === "down") this.end.y = Math.max(this.start.y, inset);
  }

  step() {
    this.steps = Math.min(TRANSITION_STEPS, this.steps + 1);
  }

  get progress() {
    return this.steps / TRANSITION_STEPS;
  }

  get done() {
    return this.steps >= TRANSITION_STEPS;
  }

  playerPosition() {
    return { x: lerp(this.start.x, this.end.x, this.progress), y: lerp(this.start.y, this.end.y, this.progress) };
  }

  /** The camera each room is drawn with at this point of the scroll. */
  cameras() {
    const progress = this.progress;
    return {
      from: { x: this.fromCameraX + progress * this.offset.x, y: 0 + progress * this.offset.y },
      to: { x: this.toCameraX - (1 - progress) * this.offset.x, y: 0 - (1 - progress) * this.offset.y },
    };
  }
}
