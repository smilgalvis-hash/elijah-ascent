import { createTimestep } from "./timestep.js";

/**
 * Drives the game: fixed 60 Hz updates and one draw per animation frame.
 *
 * `requestFrame` is the browser's `requestAnimationFrame` in play and a recorder in tests.
 */
export function startLoop({ update, draw, requestFrame = globalThis.requestAnimationFrame, timestep = createTimestep() }) {
  let running = true;
  let previousTime = null;

  function frame(time) {
    if (!running) return;
    const elapsed = previousTime === null ? 0 : time - previousTime;
    previousTime = time;
    const steps = timestep.advance(elapsed);
    for (let step = 0; step < steps; step += 1) update();
    draw();
    requestFrame(frame);
  }

  requestFrame(frame);
  return {
    stop() {
      running = false;
    },
  };
}
