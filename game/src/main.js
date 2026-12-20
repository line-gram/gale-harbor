// Gale Harbor boot and game loop: title, sorties, pause, debrief.
// Fixed-step simulation (1/60 s) so flight feel is identical at any refresh.
import { MISSION_KINDS } from "./config.js";
import { buildArchipelago, layMission } from "./world.js";
import { newPlane, stepFlight, refuelAndRepair } from "./flight.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { drawScene } from "./render.js";
import { drawHud, drawTitle, drawDebrief, drawPaused } from "./hud.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();

const state = {
  world: buildArchipelago(),
  plane: newPlane(),
  mission: null,
  mode: "title", // title | flying | paused | debrief
  camera: 0,
  time: 0,
  score: 0,
  best: Number(localStorage.getItem("gale-harbor-best") || 0),
  sorties: 0,
  flash: 0,
  toast: null,
  result: null,
  missionSeed: 1000,
};

const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) {
  document.getElementById("help").style.display = "none";
  stageShot(state, Math.min(4, Math.max(1, Number(shotParam) || 1)));
}

function startSortie() {
  state.sorties += 1;
  state.missionSeed += 137;
  const kind = MISSION_KINDS[(state.sorties - 1) % MISSION_KINDS.length];
  state.plane = newPlane();
  state.mission = layMission(state.world, kind, { x: 0, z: -620, heading: 0 }, state.missionSeed);
  state.mission.startedAt = state.time;
  state.score = 0;
  state.result = null;
  state.mode = "flying";
  toast(`${kind.label} — then land on runway 36`);
  audio.unlock();
}

function toast(text) {
  state.toast = { text, until: state.time + 4.2 };
}

function finishSortie(won, title, line) {
  if (won) {
    const elapsed = state.time - state.mission.startedAt;
    const timeBonus = Math.max(0, Math.round((state.mission.par - elapsed) * 6));
    state.score += 500 + timeBonus + Math.round(state.plane.fuel * 2);
    audio.fanfare();
  }
  state.best = Math.max(state.best, state.score);
  localStorage.setItem("gale-harbor-best", String(state.best));
  state.result = { won, title, line };
  state.mode = "debrief";
}

function handleEvents(events) {
  for (const event of events) {
    if (event === "ring") {
      audio.ring(); state.flash = 0.8;
      toast(`Ring threaded! ${state.mission.index}/${state.mission.targets.length}`);
    } else if (event === "crate") {
      audio.crate(); state.flash = 0.8;
      toast(`Mail crate aboard (${state.plane.cargo}) — keep her low and slow`);
    } else if (event === "targets-done") {
      toast("All targets done — bring her home to runway 36");
    } else if (event === "landed-home") {
      audio.splash();
      if (state.mission?.done) {
        finishSortie(true, "SORTIE COMPLETE", "Targets done and a clean water landing. The harbourmaster approves.");
      } else {
        refuelAndRepair(state);
        toast("Refuelled and patched at Gale Harbor — take off and finish the sortie");
        state.plane.landed = false;
        state.plane.y = 40; state.plane.speed = 78; state.plane.throttle = 0.62;
      }
    } else if (event === "landed-water") {
      audio.splash();
      toast("Down on open water — throttle up and lift off again");
      state.plane.landed = false;
      state.plane.y = 36; state.plane.speed = 74; state.plane.throttle = 0.6;
    } else if (event === "scraped") {
      audio.thud();
      toast(`Hull scraped — ${Math.round(state.plane.hull)}% remaining`);
    } else if (event === "crashed") {
      audio.thud();
      finishSortie(false, "SHE'S DOWN", "The floats gave up before the mission did. The gulls send their regards.");
    }
  }
}

function tick(dt) {
  state.time += dt;
  state.flash = Math.max(0, state.flash - dt * 2.4);
  if (input.consume("m")) toast(audio.toggleMute() ? "Sound off" : "Sound on");
  if (input.consume("c") && state.mode === "flying") {
    state.camera = state.camera === 0 ? 1 : 0;
    toast(state.camera === 1 ? "Cockpit camera" : "Chase camera");
  }
  if (state.mode === "title" || state.mode === "debrief") {
    // Gentle autopilot drift behind the title so the world feels alive.
    const drift = { axis: () => 0, mouseActive: false };
    if (!shotParam) stepFlight(state, drift, dt * 0.55);
    if (input.consume("enter") || input.consume(" ")) startSortie();
  } else if (state.mode === "flying") {
    if (input.consume("p")) { state.mode = "paused"; return; }
    if (!shotParam) handleEvents(stepFlight(state, input, dt));
    if (state.plane.fuel < 18 && Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) audio.warning();
  } else if (state.mode === "paused") {
    if (input.consume("p") || input.consume("enter")) state.mode = "flying";
  }
  audio.update(state.plane.throttle, state.plane.speed, state.mode === "flying");
}

function draw() {
  drawScene(ctx, state);
  if (state.mode !== "title") drawHud(ctx, state);
  if (state.mode === "title") drawTitle(ctx, state);
  if (state.mode === "debrief") drawDebrief(ctx, state);
  if (state.mode === "paused") drawPaused(ctx);
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  const step = 1 / 60;
  while (accumulator >= step) {
    tick(step);
    accumulator -= step;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
