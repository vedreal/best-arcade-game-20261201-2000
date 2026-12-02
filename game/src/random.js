// Seeded random numbers (mulberry32). One tiny generator shared by the whole
// game so staged screenshots and the self-test can replay the exact same
// spawn patterns from a fixed seed, while live play seeds from the clock.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rangeRandom(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomEdgePoint(rng, width, height, margin) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: rangeRandom(rng, margin, width - margin), y: -margin };
  if (side === 1) return { x: rangeRandom(rng, margin, width - margin), y: height + margin };
  if (side === 2) return { x: -margin, y: rangeRandom(rng, margin, height - margin) };
  return { x: width + margin, y: rangeRandom(rng, margin, height - margin) };
}
