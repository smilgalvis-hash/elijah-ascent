/**
 * Shown in place of a scene nobody registered, so a mistyped id or a scene not built yet says so
 * on screen instead of leaving it black.
 */
class UnknownScene {
  constructor(id) {
    this.message = `UNKNOWN SCENE: ${id}`;
  }

  enter() {}

  update() {}

  draw(screen) {
    screen.fillRectangle(0, 0, 256, 224, "#000000");
    const lines = this.message.match(/.{1,32}/g);
    lines.forEach((line, row) => {
      const x = Math.floor((256 - line.length * 8) / 2);
      screen.drawText(line, x, 108 - (lines.length - 1) * 5 + row * 10, "#ff5050");
    });
  }

  exit() {}
}

/**
 * Owns which C1 scene is current: every screen of the game registers here, and any scene may
 * change to another by id.
 */
export class SceneManager {
  constructor() {
    this.factories = new Map();
    this.current = null;
    this.currentId = null;
  }

  register(id, factory) {
    if (this.factories.has(id)) throw new Error(`Scene "${id}" is already registered`);
    this.factories.set(id, factory);
  }

  change(id, parameters = {}) {
    const factory = this.factories.get(id);
    const next = factory ? factory() : new UnknownScene(id);
    this.current?.exit?.();
    this.current = next;
    this.currentId = id;
    next.enter?.(parameters);
  }

  update(input) {
    this.current?.update?.(input);
  }

  draw(screen) {
    this.current?.draw?.(screen);
  }
}

/** The game's one scene manager, shared by `main.js` and every scene that changes to another. */
export const scenes = new SceneManager();
