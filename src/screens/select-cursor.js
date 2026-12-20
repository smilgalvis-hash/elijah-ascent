/** The three trials in the order the stage select lists them; each id names its angel and its stage. */
export const ANGEL_IDS = Object.freeze(["kerubiel", "seraphiel", "gabriel"]);

/** The centre slot once it holds the Gates of Heaven rather than Elijah's portrait. */
export const GATES = "gates";

/** Where each choosable slot sits on the 3×3 grid, column and row counted from the top-left. */
export const SELECT_SLOTS = Object.freeze([
  Object.freeze({ id: "kerubiel", column: 0, row: 0 }),
  Object.freeze({ id: "seraphiel", column: 2, row: 0 }),
  Object.freeze({ id: "gabriel", column: 1, row: 2 }),
  Object.freeze({ id: GATES, column: 1, row: 1 }),
]);

/** The four ways the cursor is pushed, as C2 actions. */
export const DIRECTIONS = Object.freeze(["left", "right", "up", "down"]);

const VECTORS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const slotOf = (id) => SELECT_SLOTS.find((slot) => slot.id === id);

/** The slots the cursor may rest on: the three angels, and the gates once every trial is cleared (BR10.2). */
export function selectableSlots(progress) {
  return progress.allTrialsCleared() ? [...ANGEL_IDS, GATES] : [...ANGEL_IDS];
}

/** Where the cursor starts: on the gates once they are open, else on the first angel. */
export function startingSlot(progress) {
  return progress.allTrialsCleared() ? GATES : ANGEL_IDS[0];
}

/**
 * The slot the cursor goes to when pushed `direction` from `fromId`, decided by progress alone: the
 * nearest choosable slot that way, a slot straight ahead preferred to one off to the side, and the
 * slot it is on when there is none.
 *
 * A move from a slot that cannot be chosen — the gates before they open — goes to the starting slot.
 */
export function moveCursor(fromId, direction, progress) {
  const choosable = selectableSlots(progress);
  if (!choosable.includes(fromId)) return startingSlot(progress);
  const from = slotOf(fromId);
  const [dx, dy] = VECTORS[direction];
  let best = null;
  for (const id of choosable) {
    const slot = slotOf(id);
    const across = slot.column - from.column;
    const down = slot.row - from.row;
    const ahead = across * dx + down * dy;
    if (ahead <= 0) continue;
    const aside = Math.abs(across * dy - down * dx);
    const distance = ahead + 2 * aside;
    if (!best || distance < best.distance) best = { id, distance };
  }
  return best ? best.id : fromId;
}
