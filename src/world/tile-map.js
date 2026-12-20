export const TILE_SIZE = 16;
export const SCREEN_COLUMNS = 16;
export const ROOM_ROWS = 14;

/**
 * The tile characters every stage shares, each naming its tileset frame and its behaviour. A stage
 * adds its own characters in `tileTypes`, each mapped to a frame and to one of these behaviours.
 */
export const BASE_TILE_TYPES = Object.freeze({
  ".": { behaviour: "empty", frame: null },
  "#": { behaviour: "solid", frame: "solid" },
  "=": { behaviour: "one-way", frame: "one-way" },
  H: { behaviour: "ladder", frame: "ladder" },
  "^": { behaviour: "spikes", frame: "spikes" },
  "~": { behaviour: "pit", frame: "pit" },
  G: { behaviour: "gate", frame: "gate" },
});

export const BEHAVIOURS = Object.freeze(["empty", "solid", "one-way", "ladder", "spikes", "pit", "gate"]);

const WALL = Object.freeze({ behaviour: "solid", frame: null });

const clamp = (value, lowest, highest) => Math.min(highest, Math.max(lowest, value));

/**
 * One room of a stage as tiles: what each 16×16 cell is and how it behaves.
 *
 * Beyond the room's sides lies a wall, unless an exit leaves on that side; above and below, the
 * edge row carries on, so a ladder climbs out of the top and a pit stays open at the bottom.
 */
export class TileMap {
  constructor(rows, { tileTypes = {}, exits = {}, index = 0, name = `room ${index}` } = {}) {
    this.types = { ...BASE_TILE_TYPES, ...tileTypes };
    this.rows = rows;
    this.exits = exits;
    this.index = index;
    this.columnCount = rows[0]?.length ?? 0;
    this.rowCount = rows.length;
    this.width = this.columnCount * TILE_SIZE;
    this.height = this.rowCount * TILE_SIZE;
    rows.forEach((row, rowIndex) => {
      if (row.length !== this.columnCount) {
        throw new Error(`${name}, row ${rowIndex}: ${row.length} characters, not ${this.columnCount}`);
      }
      for (const character of row) {
        if (!this.types[character]) throw new Error(`${name}, row ${rowIndex}: unknown tile "${character}"`);
      }
    });
  }

  typeAt(column, row) {
    if (column < 0 && this.exits.left === undefined) return WALL;
    if (column >= this.columnCount && this.exits.right === undefined) return WALL;
    const character = this.rows[clamp(row, 0, this.rowCount - 1)][clamp(column, 0, this.columnCount - 1)];
    return this.types[character];
  }

  behaviourAt(column, row) {
    return this.typeAt(column, row).behaviour;
  }

  /** The tileset frame drawn in a cell inside the room, or null for an empty one. */
  frameAt(column, row) {
    return this.types[this.rows[row][column]].frame;
  }
}
