import { KEY_BINDINGS } from "./key-bindings.js";

/**
 * The C2 input snapshot: which actions are held, and which went down or up on this step.
 *
 * Key events arrive whenever the browser delivers them; `step()` turns them into a snapshot that
 * stays fixed for one simulation step, so `pressed` and `released` are true on exactly one step and a
 * tap shorter than a step is never lost.
 */
export class Input {
  constructor(bindings = KEY_BINDINGS) {
    this.bindings = bindings;
    this.keysDown = new Set();
    this.pendingPresses = new Set();
    this.pendingReleases = new Set();
    this.heldActions = new Set();
    this.pressedActions = new Set();
    this.releasedActions = new Set();
  }

  /** Records a key going down; returns whether the key is bound, so the page can keep it from scrolling. */
  keyDown(code) {
    const action = this.bindings[code];
    if (!action) return false;
    if (this.keysDown.has(code)) return true;
    const wasHeld = this.isActionDown(action);
    this.keysDown.add(code);
    if (!wasHeld) this.pendingPresses.add(action);
    return true;
  }

  /** Records a key coming up; returns whether the key is bound. */
  keyUp(code) {
    const action = this.bindings[code];
    if (!action) return false;
    if (!this.keysDown.delete(code)) return true;
    if (!this.isActionDown(action)) this.pendingReleases.add(action);
    return true;
  }

  /** Lets go of every key, as when the window loses focus and its key-up events go elsewhere. */
  releaseAll() {
    for (const code of [...this.keysDown]) this.keyUp(code);
  }

  /** Fixes the snapshot for the next simulation step. */
  step() {
    this.pressedActions = this.pendingPresses;
    this.releasedActions = this.pendingReleases;
    this.pendingPresses = new Set();
    this.pendingReleases = new Set();
    this.heldActions = new Set([...this.keysDown].map((code) => this.bindings[code]));
    for (const action of this.pressedActions) this.heldActions.add(action);
  }

  held(action) {
    return this.heldActions.has(action);
  }

  pressed(action) {
    return this.pressedActions.has(action);
  }

  released(action) {
    return this.releasedActions.has(action);
  }

  isActionDown(action) {
    for (const code of this.keysDown) if (this.bindings[code] === action) return true;
    return false;
  }
}

/** Feeds the window's keyboard into an `Input`; the keyboard is the only device read (NFR6). */
export function attachKeyboard(input, target = globalThis.window) {
  target.addEventListener("keydown", (event) => {
    if (input.keyDown(event.code)) event.preventDefault();
  });
  target.addEventListener("keyup", (event) => {
    if (input.keyUp(event.code)) event.preventDefault();
  });
  target.addEventListener("blur", () => input.releaseAll());
}
