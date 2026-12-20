// Instruments and screens: compass tape, altitude/speed tapes, artificial
// horizon, fuel/hull/cargo gauges, mission banner, minimap, title and debrief.
// Everything a screenshot needs to read as a flown aeroplane, not a sprite.
import { VIEW, PALETTE, clamp, headingDegrees, compassPoint } from "./config.js";
import { distance2d } from "./world.js";

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PALETTE.hud;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}
function text(ctx, value, x, y, size, color = PALETTE.hudText, align = "center", weight = 700) {
  ctx.font = `${weight} ${size}px Trebuchet MS, Segoe UI, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function drawHud(ctx, state) {
  const p = state.plane;
  drawCompassTape(ctx, state);
  drawTape(ctx, 26, "ALT m", p.y, 0, 420, 50);
  drawTape(ctx, VIEW.width - 118, "SPEED kt", p.speed, 0, 180, 20);
  drawHorizonDial(ctx, state);
  if (state.camera !== 1) drawGauges(ctx, state); // cockpit dials carry fuel instead
  drawMissionBanner(ctx, state);
  drawMinimap(ctx, state);
  drawTargetArrow(ctx, state);
  if (p.stall) banner(ctx, "STALL — nose down, add throttle", PALETTE.warn);
  else if (p.fuel < 18 && p.fuel > 0) banner(ctx, "LOW FUEL — land at Gale Harbor", "#ffd166");
  else if (p.fuel <= 0) banner(ctx, "ENGINE DRY — glide her home", PALETTE.warn);
  else if (state.toast && state.time < state.toast.until) banner(ctx, state.toast.text, "#7CFC9A");
}

function banner(ctx, message, color) {
  panel(ctx, VIEW.width / 2 - 300, 96, 600, 44, 22);
  text(ctx, message, VIEW.width / 2, 125, 22, color);
}

function drawCompassTape(ctx, state) {
  const deg = headingDegrees(state.plane.heading);
  panel(ctx, VIEW.width / 2 - 205, 18, 410, 58);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 197, 22, 394, 50, 12); ctx.clip();
  for (let d = deg - 70; d <= deg + 70; d += 5) {
    const wrapped = ((d % 360) + 360) % 360;
    const x = VIEW.width / 2 + (d - deg) * 3.6;
    const major = wrapped % 45 === 0;
    ctx.strokeStyle = major ? "#ffd696" : "rgba(255,244,220,0.55)";
    ctx.lineWidth = major ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(x, 58); ctx.lineTo(x, major ? 38 : 48); ctx.stroke();
    if (major) text(ctx, compassPoint(wrapped), x, 34, 17, "#ffd696");
    else if (wrapped % 30 === 0) text(ctx, String(wrapped / 10), x, 34, 13, "rgba(255,244,220,0.8)");
  }
  ctx.restore();
  ctx.fillStyle = "#7CFC9A";
  ctx.beginPath();
  ctx.moveTo(VIEW.width / 2 - 9, 18); ctx.lineTo(VIEW.width / 2 + 9, 18); ctx.lineTo(VIEW.width / 2, 32);
  ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(deg).padStart(3, "0")}° ${compassPoint(deg)}`, VIEW.width / 2, 70, 16, "#fff4dc");
}

function drawTape(ctx, x, label, value, min, max, step) {
  const y = 192, h = 356, w = 92;
  panel(ctx, x, y, w, h);
  text(ctx, label, x + w / 2, y + 30, 16, "#ffd696");
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 6, y + 42, w - 12, h - 104, 10); ctx.clip();
  const centreY = y + h / 2;
  for (let v = Math.floor((value - step * 4) / step) * step; v <= value + step * 4; v += step) {
    if (v < min || v > max) continue;
    const ty = centreY - (v - value) * (150 / step);
    ctx.strokeStyle = "rgba(255,244,220,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 12, ty); ctx.lineTo(x + 34, ty); ctx.stroke();
    text(ctx, String(v), x + 62, ty + 6, 16, "rgba(255,244,220,0.92)");
  }
  ctx.restore();
  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(x + w - 4, centreY - 15); ctx.lineTo(x + w + 14, centreY); ctx.lineTo(x + w - 4, centreY + 15);
  ctx.closePath(); ctx.fill();
  panel(ctx, x + 8, y + h - 56, w - 16, 42, 10);
  text(ctx, String(Math.round(value)), x + w / 2, y + h - 27, 27, "#ffe066", "center", 800);
}

function drawHorizonDial(ctx, state) {
  const p = state.plane;
  const cx = 150, cy = VIEW.height - 118, r = 74;
  panel(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2, 22);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-p.roll);
  const pitchPx = clamp(p.pitch, -0.7, 0.7) * 74;
  ctx.fillStyle = "#2e7d8c";
  ctx.fillRect(-r - 20, -r - 20 + pitchPx, (r + 20) * 2, r + 20);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(-r - 20, pitchPx, (r + 20) * 2, r + 20);
  ctx.strokeStyle = "#fff4dc"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, pitchPx); ctx.lineTo(r, pitchPx); ctx.stroke();
  ctx.strokeStyle = "rgba(255,244,220,0.65)"; ctx.lineWidth = 2;
  for (const off of [-44, -22, 22, 44]) {
    ctx.beginPath(); ctx.moveTo(-26, pitchPx + off); ctx.lineTo(26, pitchPx + off); ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol over the moving horizon.
  ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy); ctx.lineTo(cx - 14, cy); ctx.lineTo(cx - 14, cy + 10);
  ctx.moveTo(cx + 46, cy); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx + 14, cy + 10);
  ctx.stroke();
  ctx.fillStyle = "#ffe066";
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, "ATTITUDE", cx, cy - r - 2, 13, "#ffd696");
}

function gauge(ctx, x, y, w, label, value, color) {
  text(ctx, label, x, y + 5, 15, "#ffd696", "left");
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(x + 74, y - 11, w, 17, 8); ctx.fill();
  ctx.fillStyle = value < 22 ? PALETTE.warn : color;
  ctx.beginPath(); ctx.roundRect(x + 74, y - 11, Math.max(6, (w * clamp(value, 0, 100)) / 100), 17, 8); ctx.fill();
  text(ctx, `${Math.round(value)}`, x + 84 + w, y + 5, 16, "#fff4dc", "left", 800);
}

function drawGauges(ctx, state) {
  const p = state.plane;
  const x = VIEW.width - 392, y = VIEW.height - 162;
  panel(ctx, x, y, 366, 138, 18);
  gauge(ctx, x + 18, y + 34, 190, "FUEL", p.fuel, "#f2a541");
  gauge(ctx, x + 18, y + 68, 190, "HULL", p.hull, "#7CFC9A");
  gauge(ctx, x + 18, y + 102, 190, "THR", p.throttle * 100, "#7cc7fc");
  text(ctx, `CARGO ${p.cargo} · SCORE ${state.score}`, x + 183, y + 128, 14, "rgba(255,244,220,0.85)");
}

function drawMissionBanner(ctx, state) {
  const mission = state.mission;
  panel(ctx, 26, 18, 352, 84, 16);
  if (!mission) {
    text(ctx, "Free flight over the archipelago", 202, 52, 18, "#ffd696");
    text(ctx, "Enter starts a sortie", 202, 80, 16);
    return;
  }
  const done = mission.index;
  const total = mission.targets.length;
  text(ctx, mission.kind.label.toUpperCase(), 44, 48, 15.5, "#ffd696", "left", 800);
  const next = mission.targets[mission.index];
  const p = state.plane;
  const detail = mission.done
    ? "Targets complete — land on runway 36"
    : next
      ? `${next.kind === "ring" ? "Ring" : "Crate"} ${done + 1}/${total} · ${Math.round(distance2d(p.x, p.z, next.x, next.z))} m`
      : "";
  text(ctx, detail, 46, 80, 18, "#fff4dc", "left");
  // Progress pips.
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < done ? "#7CFC9A" : i === done ? "#ffe066" : "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.arc(252 + i * 22, 82, 7, 0, Math.PI * 2); ctx.fill();
  }
  const elapsed = Math.max(0, state.time - mission.startedAt);
  text(ctx, `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, "0")}`, 46, 98, 14, "rgba(255,244,220,0.75)", "left");
}

function drawMinimap(ctx, state) {
  const x = VIEW.width - 218, y = 18, w = 192, h = 150;
  panel(ctx, x, y, w, h, 16);
  const p = state.plane;
  const scale = 0.016;
  const toMap = (wx, wz) => ({
    x: x + w / 2 + (wx - p.x) * scale,
    y: y + h / 2 - (wz - p.z) * scale,
  });
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 12); ctx.clip();
  ctx.fillStyle = "#0b4a5e";
  ctx.fillRect(x, y, w, h);
  for (const isle of state.world.islands) {
    const pt = toMap(isle.x, isle.z);
    if (pt.x < x - 40 || pt.x > x + w + 40 || pt.y < y - 40 || pt.y > y + h + 40) continue;
    ctx.fillStyle = "#3f9e63";
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, Math.max(3, isle.radius * scale), Math.max(2, isle.radius * scale * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const runway = toMap(state.world.runway.x, state.world.runway.z);
  ctx.fillStyle = "#ffd696";
  ctx.fillRect(runway.x - 3, runway.y - 14, 6, 28);
  if (state.mission) {
    state.mission.targets.forEach((target, i) => {
      if (target.taken) return;
      const pt = toMap(target.x, target.z);
      ctx.strokeStyle = i === state.mission.index ? "#7CFC9A" : "#ffe066";
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(clamp(pt.x, x + 12, x + w - 12), clamp(pt.y, y + 12, y + h - 12), 7, 0, Math.PI * 2); ctx.stroke();
    });
  }
  ctx.restore();
  // Pilot arrow, always centred, rotated to heading.
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(p.heading);
  ctx.fillStyle = "#ffe066";
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, "CHART", x + w / 2, y + h - 8, 12, "#ffd696");
}

function drawTargetArrow(ctx, state) {
  const mission = state.mission;
  if (!mission || mission.done) return;
  const next = mission.targets[mission.index];
  if (!next) return;
  const p = state.plane;
  const bearing = Math.atan2(next.x - p.x, next.z - p.z);
  let rel = bearing - p.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) < 0.32) return; // already looking at it
  const cx = VIEW.width / 2 + Math.sign(rel) * 430;
  const cy = VIEW.height * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rel);
  ctx.fillStyle = "rgba(124,252,154,0.92)";
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(18, 14); ctx.lineTo(0, 4); ctx.lineTo(-18, 14);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, `${Math.round(distance2d(p.x, p.z, next.x, next.z))} m`, cx, cy + 48, 16, "#7CFC9A");
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(4,24,34,0.34)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 430, 92, 860, 300, 28);
  text(ctx, "GALE HARBOR", VIEW.width / 2, 190, 82, "#ffe066", "center", 900);
  text(ctx, "A seaplane, a sunset archipelago, and the mail won't wait.", VIEW.width / 2, 238, 25, "#fff4dc");
  text(ctx, "Thread the rings · snatch the crates · mind the fuel · land on the water", VIEW.width / 2, 282, 21, "#ffd696");
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, "PRESS ENTER TO FLY", VIEW.width / 2, 348, 30, "#7CFC9A", "center", 900);
  ctx.globalAlpha = 1;
  panel(ctx, VIEW.width / 2 - 470, 560, 940, 132, 22);
  text(ctx, "Arrows / WASD — bank, climb, dive        R / F — throttle        Mouse — steer", VIEW.width / 2, 606, 21);
  text(ctx, "C — chase / cockpit camera      P — pause      M — mute      Land slow & level on runway 36", VIEW.width / 2, 646, 20);
}

export function drawDebrief(ctx, state) {
  const result = state.result;
  ctx.fillStyle = "rgba(4,24,34,0.42)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 380, 150, 760, 420, 28);
  text(ctx, result.title, VIEW.width / 2, 238, 54, result.won ? "#7CFC9A" : "#ff8a75", "center", 900);
  text(ctx, result.line, VIEW.width / 2, 292, 24, "#fff4dc");
  const rows = [
    ["Score", String(state.score)],
    ["Best", String(state.best)],
    ["Sorties flown", String(state.sorties)],
    ["Hull remaining", `${Math.round(state.plane.hull)}%`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 352 + i * 44;
    text(ctx, label, VIEW.width / 2 - 190, y, 22, "#ffd696", "left");
    text(ctx, value, VIEW.width / 2 + 190, y, 24, "#fff4dc", "right", 800);
  });
  text(ctx, "PRESS ENTER FOR THE NEXT SORTIE", VIEW.width / 2, 540, 24, "#7CFC9A", "center", 900);
}

export function drawPaused(ctx) {
  ctx.fillStyle = "rgba(4,24,34,0.45)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, "PAUSED", VIEW.width / 2, VIEW.height / 2, 64, "#ffe066", "center", 900);
  text(ctx, "P to resume", VIEW.width / 2, VIEW.height / 2 + 52, 24);
}
