import { LOGICAL_WIDTH } from "../engine/screen.js";

/** How far, in pixels, the player may move about the screen's centre before the camera follows. */
export const DEAD_ZONE = 32;

const clamp = (value, lowest, highest) => Math.min(highest, Math.max(lowest, value));
const maximumX = (roomWidth) => Math.max(0, roomWidth - LOGICAL_WIDTH);

/**
 * The camera's next left edge in a room wider than one screen: it moves only once `focusX` leaves
 * the dead zone at the screen's centre, and never shows past the room's ends.
 */
export function followX(cameraX, focusX, roomWidth) {
  const zoneLeft = cameraX + (LOGICAL_WIDTH - DEAD_ZONE) / 2;
  const zoneRight = zoneLeft + DEAD_ZONE;
  let next = cameraX;
  if (focusX < zoneLeft) next = focusX - (LOGICAL_WIDTH - DEAD_ZONE) / 2;
  if (focusX > zoneRight) next = focusX - (LOGICAL_WIDTH + DEAD_ZONE) / 2;
  return clamp(Math.round(next), 0, maximumX(roomWidth));
}

/** The camera's left edge with `focusX` centred, as when play starts or restarts in a room. */
export function centredX(focusX, roomWidth) {
  return clamp(Math.round(focusX - LOGICAL_WIDTH / 2), 0, maximumX(roomWidth));
}

/** Where the camera stands on arriving in a room through its `side` exit. */
export function entryX(roomWidth, side, previousX) {
  if (side === "right") return 0;
  if (side === "left") return maximumX(roomWidth);
  return clamp(previousX, 0, maximumX(roomWidth));
}
