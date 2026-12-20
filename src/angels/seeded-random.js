/**
 * A source of random numbers in [0, 1) that repeats exactly from the same seed (BR6.1), so an angel's
 * choices can be replayed in a test and still vary from one fight to the next in play.
 */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from `lowest` to `highest`, both included, drawn from `random`. */
export function randomInteger(random, lowest, highest) {
  return lowest + Math.floor(random() * (highest - lowest + 1));
}
