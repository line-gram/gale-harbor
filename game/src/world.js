// The archipelago: islands, the home water-runway, lighthouse, rings and crates.
// Coordinates are metres: x east, z north, y up. Heading 0 flies north (+z).
import { WORLD } from "./config.js";
import { makeRandom, makeNoise } from "./random.js";

export function buildArchipelago(seed = 20261220) {
  const rand = makeRandom(seed);
  const noise = makeNoise(seed ^ 0x9e3779b9);
  const islands = [];
  // Hand-placed landmarks first so every screenshot has a readable shoreline.
  islands.push(island(-680, 1150, 340, 92, "Palm Holm", noise));
  islands.push(island(780, 1450, 420, 128, "Gull Rock", noise));
  islands.push(island(-980, 2100, 560, 170, "Ember Isle", noise));
  islands.push(island(900, 2400, 620, 150, "Turtle Cay", noise));
  islands.push(island(-260, 3300, 480, 190, "Widow's Peak", noise));
  islands.push(island(1500, 700, 380, 84, "Salt Pan", noise));
  islands.push(island(-1600, 500, 430, 104, "Crab Shoal", noise));
  for (let i = islands.length; i < WORLD.islandCount; i++) {
    const angle = rand.range(0, Math.PI * 2);
    const dist = rand.range(900, 5200);
    const x = Math.sin(angle) * dist;
    const z = 1600 + Math.cos(angle) * dist;
    if (Math.abs(x) < 360 && z > -700 && z < 1100) continue; // keep the approach clear
    islands.push(island(x, z, rand.range(160, 620), rand.range(36, 210), "", noise));
  }
  const clouds = [];
  for (let i = 0; i < WORLD.cloudCount; i++) {
    clouds.push({
      x: rand.range(-4200, 4200), y: rand.range(230, 430),
      z: rand.range(-900, 6200), scale: rand.range(90, 320),
      drift: rand.range(1.5, 5),
    });
  }
  return {
    islands, clouds, noise,
    runway: { x: 0, z: 0, heading: 0, length: WORLD.runwayLength, width: WORLD.runwayWidth },
    lighthouse: { x: 430, z: 980, height: 118 },
    harbour: { x: -210, z: -180 },
  };
}

function island(x, z, radius, height, name, noise) {
  const rim = [];
  const points = 14;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 0.72 + noise.at(x * 0.01 + Math.cos(a) * 2.4, z * 0.01 + Math.sin(a) * 2.4) * 0.55;
    rim.push({ x: x + Math.cos(a) * radius * wobble, z: z + Math.sin(a) * radius * wobble * 0.82 });
  }
  const palms = [];
  const rand = makeRandom((x * 31 + z * 17) | 0);
  const palmCount = Math.min(26, Math.floor(radius / 26));
  for (let i = 0; i < palmCount; i++) {
    const a = rand.range(0, Math.PI * 2), d = rand.range(0.15, 0.72) * radius;
    palms.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d * 0.8, lean: rand.range(-0.3, 0.3), h: rand.range(16, 30) });
  }
  return { x, z, radius, height, name, rim, palms };
}

export function islandHeightAt(world, x, z) {
  let best = 0;
  for (const isle of world.islands) {
    const dx = x - isle.x, dz = (z - isle.z) / 0.82;
    const d = Math.hypot(dx, dz) / isle.radius;
    if (d < 1) best = Math.max(best, isle.height * Math.pow(1 - d * d, 1.35));
  }
  return best;
}

// A mission lays its targets ahead of the pilot in a readable slalom.
export function layMission(world, kind, start, seed) {
  const rand = makeRandom(seed);
  const targets = [];
  let heading = start.heading;
  let x = start.x, z = start.z;
  for (let i = 0; i < kind.goal; i++) {
    heading += rand.range(-0.42, 0.42);
    const leg = rand.range(620, 940);
    x += Math.sin(heading) * leg;
    z += Math.cos(heading) * leg;
    if (kind.id === "cargo") {
      targets.push({ kind: "crate", x, y: 6, z, taken: false, bob: rand.range(0, 6) });
    } else {
      targets.push({
        kind: "ring", x, z, heading,
        y: rand.range(95, 235), radius: WORLD.ringRadius, taken: false,
      });
    }
  }
  return { kind, targets, index: 0, startedAt: 0, par: kind.goal * 26 + 40 };
}

export function distance2d(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }

export function onRunway(world, plane) {
  const r = world.runway;
  const along = plane.z - (r.z - r.length / 2);
  return Math.abs(plane.x - r.x) < r.width && along > 0 && along < r.length;
}
