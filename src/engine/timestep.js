export const STEP_MILLISECONDS = 1000 / 60;
export const MAXIMUM_STEPS_PER_FRAME = 4;

// Absorbs the rounding of 1000 / 60 so that sixty 60 Hz frames make sixty steps, not fifty-nine.
const TOLERANCE_MILLISECONDS = 1e-6;

/**
 * Turns the real time between animation frames into a whole number of fixed simulation steps.
 *
 * The simulation advances 60 steps per simulated second whatever the display's refresh rate, and a
 * slow or backgrounded tab slows down rather than spiralling into ever longer catch-ups.
 */
export function createTimestep({ stepMilliseconds = STEP_MILLISECONDS, maximumSteps = MAXIMUM_STEPS_PER_FRAME } = {}) {
  let accumulated = 0;
  return {
    /** Returns how many steps to run for a frame that took `elapsedMilliseconds` of real time. */
    advance(elapsedMilliseconds) {
      accumulated += Math.max(0, elapsedMilliseconds);
      let steps = 0;
      while (steps < maximumSteps && accumulated + TOLERANCE_MILLISECONDS >= stepMilliseconds) {
        accumulated -= stepMilliseconds;
        steps += 1;
      }
      if (accumulated + TOLERANCE_MILLISECONDS >= stepMilliseconds) accumulated = 0;
      return steps;
    },
  };
}
