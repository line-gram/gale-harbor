// Deterministic screenshot staging (?shot=1..4): fixed plane, mission and
// clock so the four dossier screenshots render identically on every machine.
// These are real frames of the game code, posed — never composited images.
import { MISSION_KINDS } from "./config.js";
import { layMission } from "./world.js";

export function stageShot(state, shot) {
  const p = state.plane;
  state.mode = "flying";
  state.time = 42;
  if (shot === 1) {
    // Cover: chase view, banked gently, first green ring dead ahead over the
    // runway with islands, lighthouse and full instruments in frame.
    Object.assign(p, { x: -90, y: 148, z: -920, heading: 0.06, pitch: 0.1, roll: -0.24, speed: 104, throttle: 0.66, fuel: 86, hull: 100, cargo: 1 });
    state.mission = layMission(state.world, MISSION_KINDS[0], { x: p.x, z: p.z, heading: 0 }, 777);
    state.mission.targets[0] = { kind: "ring", x: 150, y: 182, z: -540, heading: 0, radius: 34, taken: false };
    state.mission.targets[1] = { kind: "ring", x: -240, y: 210, z: 620, heading: -0.3, radius: 34, taken: false };
    state.mission.startedAt = state.time - 38;
    state.score = 540;
    state.camera = 0;
  } else if (shot === 2) {
    // Cockpit: lit dials, prop arc, crate flag and island shoreline ahead.
    Object.assign(p, { x: -320, y: 96, z: 260, heading: 0.34, pitch: -0.05, roll: 0.18, speed: 88, throttle: 0.52, fuel: 64, hull: 92, cargo: 2 });
    state.mission = layMission(state.world, MISSION_KINDS[1], { x: p.x, z: p.z, heading: 0.3 }, 4242);
    state.mission.targets[0] = { kind: "crate", x: 60, y: 6, z: 980, taken: false, bob: 1 };
    state.mission.index = 1;
    state.mission.targets[1] = { kind: "crate", x: 180, y: 6, z: 1500, taken: false, bob: 3 };
    state.mission.startedAt = state.time - 74;
    state.score = 780;
    state.camera = 1;
  } else if (shot === 3) {
    // Title over a live sunset approach.
    Object.assign(p, { x: 120, y: 190, z: -980, heading: -0.08, pitch: 0.04, roll: 0.14, speed: 96, throttle: 0.58, fuel: 100, hull: 100, cargo: 0 });
    state.mission = layMission(state.world, MISSION_KINDS[3], { x: p.x, z: p.z, heading: 0 }, 9001);
    state.mission.startedAt = state.time;
    state.mode = "title";
    state.camera = 0;
  } else {
    // Debrief after a clean water landing at dusk.
    Object.assign(p, { x: 4, y: 5, z: 120, heading: 0, pitch: 0, roll: 0.03, speed: 34, throttle: 0.18, fuel: 41, hull: 88, cargo: 0, spray: 0.9, landed: true });
    state.mission = layMission(state.world, MISSION_KINDS[0], { x: 0, z: -600, heading: 0 }, 777);
    state.mission.targets.forEach((t) => { t.taken = true; });
    state.mission.index = state.mission.targets.length;
    state.mission.done = true;
    state.mission.startedAt = state.time - 161;
    state.score = 1980;
    state.best = 1980;
    state.sorties = 3;
    state.result = { won: true, title: "SORTIE COMPLETE", line: "Every ring threaded and a greased water landing. The harbourmaster approves." };
    state.mode = "debrief";
    state.camera = 0;
  }
  return state;
}
