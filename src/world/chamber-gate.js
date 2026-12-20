import { TILE_SIZE } from "./tile-map.js";

/** Steps the chamber gate takes to open, and to close again behind the player. */
export const GATE_STEPS = 30;
/** How far into the chamber the player is carried through the gate, clear of its shutter. */
export const GATE_INSET = 2 * TILE_SIZE;

const tileOf = (edge) => Math.floor(edge / TILE_SIZE);
const tileBefore = (edge) => Math.ceil(edge / TILE_SIZE) - 1;

/**
 * The side of the room whose chamber gate a box is pressed against, or null: the gate must stand
 * directly beside the box and lead out through an exit.
 */
export function gateTouched(box, room) {
  for (const [side, column] of [["right", tileOf(box.x + box.width)], ["left", tileOf(box.x - 1)]]) {
    if (room.exits[side] === undefined) continue;
    for (let row = tileOf(box.y); row <= tileBefore(box.y + box.height); row += 1) {
      if (room.behaviourAt(column, row) === "gate") return side;
    }
  }
  return null;
}

/**
 * The chamber gate's shutter moving in one column of a room: opening, it rises from the bottom
 * tile up; closing, it falls from the top tile down.
 */
export class GateShutter {
  constructor(room, column, closing = false) {
    this.room = room;
    this.column = column;
    this.closing = closing;
    this.rows = [];
    for (let row = 0; row < room.rowCount; row += 1) {
      if (column >= 0 && column < room.columnCount && room.behaviourAt(column, row) === "gate") this.rows.push(row);
    }
    this.steps = 0;
  }

  /** The shutter that opens the gate a box touched on `side`. */
  static opening(room, box, side) {
    const column = side === "right" ? tileOf(box.x + box.width) : tileOf(box.x - 1);
    return new GateShutter(room, column);
  }

  /** The shutter closing behind a player who arrived through the room's `side`. */
  static closingBehind(room, side) {
    return new GateShutter(room, side === "left" ? 0 : room.columnCount - 1, true);
  }

  step() {
    this.steps = Math.min(GATE_STEPS, this.steps + 1);
  }

  get done() {
    return this.steps >= GATE_STEPS;
  }

  /** Whether the shutter's tile in this cell is out of sight at this point of its movement. */
  hides(room, column, row) {
    if (room !== this.room || column !== this.column) return false;
    const position = this.rows.indexOf(row);
    if (position < 0) return false;
    const moved = Math.floor((this.steps / GATE_STEPS) * this.rows.length);
    return this.closing ? position >= moved : position >= this.rows.length - moved;
  }
}
