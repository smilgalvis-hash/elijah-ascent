import { TILE_SIZE } from "./tile-map.js";

const SOLID = new Set(["solid", "gate"]);

/** Whether a behaviour blocks movement from every side. */
export const isSolid = (behaviour) => SOLID.has(behaviour);

/** The tile holding pixel `edge`. */
const tileOf = (edge) => Math.floor(edge / TILE_SIZE);
/** The tile holding the last pixel before `edge`: the far tile of a box ending at `edge`. */
const tileBefore = (edge) => Math.ceil(edge / TILE_SIZE) - 1;

/**
 * Whether the top of a tile stops a box falling onto it: a solid, a one-way platform, or the top
 * rung of a ladder. `passOneWay` lets a climber go down through the last two.
 */
export function stopsFall(behaviourAt, column, row, passOneWay = false) {
  const behaviour = behaviourAt(column, row);
  if (isSolid(behaviour)) return true;
  if (passOneWay) return false;
  return behaviour === "one-way" || (behaviour === "ladder" && behaviourAt(column, row - 1) !== "ladder");
}

/**
 * Moves a box by `dx` and then `dy`, stopping it flush against the first tile in its path on each
 * axis. The whole path is swept, so no speed carries a box through a wall.
 *
 * A one-way platform stops only a box falling from above it, since only rows the box's bottom had
 * not yet reached are tested on the way down.
 */
export function moveBox(box, dx, dy, behaviourAt, { passOneWay = false } = {}) {
  const { width, height } = box;
  let { x, y } = box;
  let blockedX = false;
  let blockedY = false;
  let landed = false;

  const top = tileOf(y);
  const bottom = tileBefore(y + height);
  const solidInColumn = (column) => {
    for (let row = top; row <= bottom; row += 1) if (isSolid(behaviourAt(column, row))) return true;
    return false;
  };
  if (dx > 0) {
    for (let column = Math.ceil((x + width) / TILE_SIZE); column <= tileBefore(x + width + dx); column += 1) {
      if (solidInColumn(column)) {
        x = column * TILE_SIZE - width;
        blockedX = true;
        break;
      }
    }
    if (!blockedX) x += dx;
  } else if (dx < 0) {
    for (let column = tileOf(x) - 1; column >= tileOf(x + dx); column -= 1) {
      if (solidInColumn(column)) {
        x = (column + 1) * TILE_SIZE;
        blockedX = true;
        break;
      }
    }
    if (!blockedX) x += dx;
  }

  const left = tileOf(x);
  const right = tileBefore(x + width);
  if (dy > 0) {
    for (let row = Math.ceil((y + height) / TILE_SIZE); row <= tileBefore(y + height + dy) && !blockedY; row += 1) {
      for (let column = left; column <= right; column += 1) {
        if (stopsFall(behaviourAt, column, row, passOneWay)) {
          y = row * TILE_SIZE - height;
          blockedY = true;
          landed = true;
          break;
        }
      }
    }
    if (!blockedY) y += dy;
  } else if (dy < 0) {
    for (let row = tileOf(y) - 1; row >= tileOf(y + dy) && !blockedY; row -= 1) {
      for (let column = left; column <= right; column += 1) {
        if (isSolid(behaviourAt(column, row))) {
          y = (row + 1) * TILE_SIZE;
          blockedY = true;
          break;
        }
      }
    }
    if (!blockedY) y += dy;
  }

  return { x, y, blockedX, blockedY, landed };
}

/** Whether any tile a box overlaps has one of `behaviours`. */
export function touchesBehaviour(box, behaviourAt, behaviours) {
  for (let row = tileOf(box.y); row <= tileBefore(box.y + box.height); row += 1) {
    for (let column = tileOf(box.x); column <= tileBefore(box.x + box.width); column += 1) {
      if (behaviours.includes(behaviourAt(column, row))) return true;
    }
  }
  return false;
}
