// Flight model and sortie rules: throttle, banked turns, stall, gusts, fuel,
// hull damage, ring/crate capture and water landings. Pure state in, events out.
import { PLANE, WORLD, clamp, wrapAngle } from "./config.js";
import { islandHeightAt, onRunway, distance2d } from "./world.js";

export function newPlane() {
  return {
    x: 0, y: 150, z: -620, heading: 0, pitch: 0, roll: 0,
    speed: 92, throttle: PLANE.cruiseThrottle, vertical: 0,
    fuel: 100, hull: 100, cargo: 0, airborne: true, landed: false,
    propPhase: 0, spray: 0, stall: false, gust: 0,
  };
}

export function stepFlight(state, input, dt) {
  const p = state.plane;
  const events = [];
  const rollInput = clamp(input.axis("roll") + (input.mouseActive ? input.mouseX * 1.15 : 0), -1, 1);
  const pitchInput = clamp(input.axis("pitch") + (input.mouseActive ? -input.mouseY * 0.9 : 0), -1, 1);
  p.throttle = clamp(p.throttle + input.axis("throttle") * dt * 0.55, 0, 1);

  // Bank rolls in smoothly and self-levels; heading follows the bank, so a
  // steep turn bleeds speed and needs throttle — turn discipline matters.
  const targetRoll = rollInput * 0.95;
  p.roll += (targetRoll - p.roll) * Math.min(1, dt * 4.2);
  p.pitch += (pitchInput * 0.62 - p.pitch) * Math.min(1, dt * 3.4);
  const authority = clamp(p.speed / 95, 0.35, 1.25);
  p.heading = wrapAngle(p.heading + Math.sin(p.roll) * PLANE.turnRate * authority * dt);

  const squall = state.mission?.kind.id === "storm" ? 1.9 : 1;
  p.gust = Math.sin(state.time * 0.7 + p.z * 0.002) * PLANE.gustStrength * squall
         + Math.sin(state.time * 2.3 + p.x * 0.004) * 2.4 * squall;

  const thrustSpeed = PLANE.minSpeed + p.throttle * (PLANE.maxSpeed - PLANE.minSpeed);
  const drag = Math.abs(p.roll) * 16 + Math.max(0, p.pitch) * 22;
  p.speed += ((thrustSpeed - drag) - p.speed) * Math.min(1, dt * 0.55);
  if (p.fuel <= 0) p.speed += (34 - p.speed) * Math.min(1, dt * 0.4);
  p.speed = clamp(p.speed, 12, PLANE.maxSpeed + 18);

  p.stall = p.speed < PLANE.minSpeed + 6 && p.y > 4;
  const climb = p.pitch * PLANE.climbRate * clamp(p.speed / 100, 0.3, 1.3)
              + (p.stall ? -PLANE.stallDrop : 0) + p.gust * 0.35;
  p.vertical += (climb - p.vertical) * Math.min(1, dt * 2.6);

  const groundSpeed = p.speed * 0.92;
  p.x += Math.sin(p.heading) * groundSpeed * dt + p.gust * dt * 0.6;
  p.z += Math.cos(p.heading) * groundSpeed * dt;
  p.y += p.vertical * dt;
  p.propPhase += dt * (6 + p.throttle * 46);
  p.fuel = clamp(p.fuel - PLANE.fuelBurn * p.throttle * dt, 0, 100);

  const terrain = islandHeightAt(state.world, p.x, p.z);
  const floor = Math.max(WORLD.seaLevel, terrain);
  if (p.y <= floor + 3) {
    const gentle = p.vertical > -13 && Math.abs(p.roll) < 0.42;
    const onWater = terrain < 2;
    if (gentle && onWater) {
      p.y = 3; p.vertical = 0; p.spray = clamp(p.speed / 90, 0, 1.4);
      if (!p.landed && p.speed < 58) {
        p.landed = true; p.airborne = false;
        events.push(onRunway(state.world, p) ? "landed-home" : "landed-water");
      }
    } else {
      p.hull = clamp(p.hull - (gentle ? 9 : 34), 0, 100);
      p.y = floor + 16; p.vertical = Math.abs(p.vertical) * 0.45 + 7;
      p.speed *= 0.72;
      events.push(p.hull <= 0 ? "crashed" : "scraped");
    }
  } else {
    p.spray = Math.max(0, p.spray - dt * 2);
    if (p.y > 14) { p.airborne = true; p.landed = false; }
  }
  p.y = clamp(p.y, 3, WORLD.ceiling);
  if (p.y >= WORLD.ceiling) p.vertical = Math.min(p.vertical, 0);

  captureTarget(state, events);
  return events;
}

function captureTarget(state, events) {
  const mission = state.mission;
  if (!mission || mission.index >= mission.targets.length) return;
  const target = mission.targets[mission.index];
  const p = state.plane;
  if (target.kind === "ring") {
    // Crossing the ring's plane near its centre threads it; a near miss still
    // counts as a graze so one sloppy line never bricks a sortie.
    const dx = p.x - target.x, dz = p.z - target.z;
    const along = dx * Math.sin(target.heading) + dz * Math.cos(target.heading);
    const side = dx * Math.cos(target.heading) - dz * Math.sin(target.heading);
    const dy = p.y - target.y;
    if (Math.abs(along) < 26 && Math.hypot(side, dy) < target.radius) {
      target.taken = true; mission.index += 1;
      state.score += Math.hypot(side, dy) < 12 ? 300 : 180;
      events.push("ring");
    }
  } else {
    const near = distance2d(p.x, p.z, target.x, target.z) < 54;
    if (near && p.y < 42) {
      target.taken = true; mission.index += 1;
      p.cargo += 1; state.score += 240;
      events.push("crate");
    }
  }
  if (mission.index >= mission.targets.length && !mission.done) {
    mission.done = true;
    events.push("targets-done");
  }
}

export function refuelAndRepair(state) {
  state.plane.fuel = 100;
  state.plane.hull = clamp(state.plane.hull + 45, 0, 100);
  state.plane.cargo = 0;
}
