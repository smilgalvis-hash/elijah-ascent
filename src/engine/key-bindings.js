/** The actions of the C2 input snapshot: every scene reads these, never a key. */
export const ACTIONS = Object.freeze([
  "left", "right", "up", "down", "jump", "fire", "previous-weapon", "next-weapon", "start", "back", "mute",
]);

/**
 * Keyboard bindings per NFR6, by `KeyboardEvent.code` so they follow the key's position, not its
 * layout's letter: arrows or WASD move, Z or J jumps, X or K fires, Q and E cycle weapons, Enter
 * starts or pauses, Escape backs out and M mutes.
 */
export const KEY_BINDINGS = Object.freeze({
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
  KeyZ: "jump",
  KeyJ: "jump",
  KeyX: "fire",
  KeyK: "fire",
  KeyQ: "previous-weapon",
  KeyE: "next-weapon",
  Enter: "start",
  NumpadEnter: "start",
  Escape: "back",
  KeyM: "mute",
});
