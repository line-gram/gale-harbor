// Deterministic seeded random: the same archipelago every load, so screenshots
// and replays match, and a pilot can learn the islands by heart.
export function makeRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  }
  return {
    next,
    range(low, high) { return low + next() * (high - low); },
    int(low, high) { return Math.floor(low + next() * (high - low + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
  };
}
// Smooth value noise for island silhouettes and gust fields.
export function makeNoise(seed) {
  const rand = makeRandom(seed);
  const grid = new Float32Array(256 * 256);
  for (let i = 0; i < grid.length; i++) grid[i] = rand.next();
  function at(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const cell = (cx, cy) => grid[((cy & 255) << 8) | (cx & 255)];
    const top = cell(xi, yi) + (cell(xi + 1, yi) - cell(xi, yi)) * u;
    const bottom = cell(xi, yi + 1) + (cell(xi + 1, yi + 1) - cell(xi, yi + 1)) * u;
    return top + (bottom - top) * v;
  }
  return { at };
}
export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
