// A tiny seeded random generator (mulberry32): the same seed always deals the same sky,
// so screenshot scenes and practice runs are reproducible to the frame.

/** Returns a function that yields the seed's stream of numbers in [0, 1). */
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random float in [min, max) drawn from the stream. */
export function range(next, min, max) {
  return min + next() * (max - min);
}

/** A random integer in [min, max] drawn from the stream. */
export function integer(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}

/** One of the stream's picks from a list. */
export function pick(next, list) {
  return list[Math.floor(next() * list.length)];
}
