// Scene renderer: sunset sky, glittering sea, projected islands, the water
// runway, lighthouse, target rings, crates, clouds and the seaplane herself.
// A simple pinhole projection rotated by heading — no engine, all canvas.
import { VIEW, PALETTE, clamp, lerp } from "./config.js";
import { hash2 } from "./random.js";

export function project(state, x, y, z) {
  const p = state.plane;
  const dx = x - p.x, dz = z - p.z;
  const sin = Math.sin(p.heading), cos = Math.cos(p.heading);
  const forward = dx * sin + dz * cos;
  const side = dx * cos - dz * sin;
  const horizonY = VIEW.height * VIEW.horizon + p.pitch * 190;
  const scale = VIEW.focal / Math.max(forward, 1);
  return {
    x: VIEW.width / 2 + side * scale,
    y: horizonY - (y - (p.y + 16)) * scale,
    forward, side, scale,
    visible: forward > 12 && forward < 6200,
  };
}

export function drawScene(ctx, state) {
  const p = state.plane;
  drawSky(ctx, state);
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height * VIEW.horizon);
  ctx.rotate(-p.roll * 0.52);
  ctx.translate(-VIEW.width / 2, -VIEW.height * VIEW.horizon);
  drawSea(ctx, state);
  drawSunGlitter(ctx, state);
  drawIslands(ctx, state);
  drawRunway(ctx, state);
  drawLighthouse(ctx, state);
  drawCrates(ctx, state);
  drawRings(ctx, state);
  drawClouds(ctx, state);
  drawBirds(ctx, state);
  ctx.restore();
  drawSpray(ctx, state);
  if (state.camera === 1) drawCockpit(ctx, state);
  else drawSeaplane(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${state.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawSky(ctx, state) {
  const horizonY = VIEW.height * VIEW.horizon + state.plane.pitch * 190;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY, 60));
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, "#c96f4a");
  grad.addColorStop(0.82, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun low over the water, slightly left of the nose.
  const sunX = VIEW.width * 0.62 - Math.sin(state.plane.heading) * 260;
  const sunY = horizonY - 86;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300);
  glow.addColorStop(0, "rgba(255,236,180,0.95)");
  glow.addColorStop(0.18, "rgba(255,190,110,0.55)");
  glow.addColorStop(1, "rgba(255,160,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();
  // Distant headland silhouettes on the horizon.
  ctx.fillStyle = "rgba(38,74,92,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let x = 0; x <= VIEW.width; x += 64) {
    const h = 14 + hash2(x >> 6, 7) * 46;
    ctx.lineTo(x, horizonY - h);
  }
  ctx.lineTo(VIEW.width, horizonY);
  ctx.closePath(); ctx.fill();
}

function drawSea(ctx, state) {
  const horizonY = VIEW.height * VIEW.horizon + state.plane.pitch * 190;
  const grad = ctx.createLinearGradient(0, horizonY, 0, VIEW.height);
  grad.addColorStop(0, "#e8955a");
  grad.addColorStop(0.12, "#2e7d8c");
  grad.addColorStop(0.45, PALETTE.seaLight);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(-260, horizonY, VIEW.width + 520, VIEW.height - horizonY + 260);
  // Wave flecks on a world grid so the water streams past as you fly.
  const p = state.plane;
  const cell = 90;
  const baseX = Math.floor(p.x / cell), baseZ = Math.floor(p.z / cell);
  ctx.strokeStyle = "rgba(232,251,255,0.5)";
  ctx.lineWidth = 2;
  for (let gz = 0; gz < 34; gz++) {
    for (let gx = -16; gx < 16; gx++) {
      const wx = (baseX + gx) * cell + hash2(baseX + gx, baseZ + gz) * 60;
      const wz = (baseZ + gz) * cell + hash2(baseZ + gz, baseX + gx) * 60;
      const pt = project(state, wx, 0, wz);
      if (!pt.visible || pt.y < horizonY + 2 || pt.y > VIEW.height + 30) continue;
      const len = clamp(pt.scale * 16, 2, 46);
      ctx.globalAlpha = clamp(1.15 - pt.forward / 2600, 0.08, 0.75);
      ctx.beginPath();
      ctx.moveTo(pt.x - len / 2, pt.y);
      ctx.quadraticCurveTo(pt.x, pt.y - len * 0.12, pt.x + len / 2, pt.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSunGlitter(ctx, state) {
  const horizonY = VIEW.height * VIEW.horizon + state.plane.pitch * 190;
  const sunX = VIEW.width * 0.62 - Math.sin(state.plane.heading) * 260;
  ctx.fillStyle = "rgba(255,214,140,0.5)";
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = horizonY + 6 + t * t * (VIEW.height - horizonY);
    const w = 26 + t * 330 * (0.5 + hash2(i, Math.floor(state.time * 2)) * 0.7);
    const x = sunX + (hash2(i * 3, 11) - 0.5) * (40 + t * 260);
    ctx.globalAlpha = 0.5 - t * 0.28;
    ctx.fillRect(x - w / 2, y, w, 2.5 + t * 4);
  }
  ctx.globalAlpha = 1;
}

function polygon(ctx, points, fill) {
  if (points.length < 3) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath(); ctx.fill();
}

function drawIslands(ctx, state) {
  const p = state.plane;
  const sorted = [...state.world.islands]
    .map((isle) => ({ isle, d: Math.hypot(isle.x - p.x, isle.z - p.z) }))
    .filter((entry) => entry.d < 5600)
    .sort((a, b) => b.d - a.d);
  for (const { isle, d } of sorted) {
    const centre = project(state, isle.x, 0, isle.z);
    if (centre.forward < -isle.radius) continue;
    const rim = isle.rim.map((pt) => {
      const q = project(state, pt.x, 0, pt.z);
      return { x: q.x, y: q.y, forward: q.forward };
    });
    if (rim.some((pt) => pt.forward < 18)) continue;
    // Foam collar, sand rim, grass interior, shaded peak.
    polygon(ctx, rim.map((pt) => ({ x: lerp(centre.x, pt.x, 1.07), y: pt.y + 3 })), "rgba(232,251,255,0.75)");
    polygon(ctx, rim, PALETTE.sand);
    const inner = rim.map((pt) => ({ x: lerp(centre.x, pt.x, 0.8), y: lerp(centre.y, pt.y, 0.8) - isle.height * centre.scale * 0.32 }));
    polygon(ctx, inner, PALETTE.grass);
    const peak = project(state, isle.x, isle.height, isle.z);
    const left = inner[3], right = inner[10 % inner.length];
    polygon(ctx, [left, { x: peak.x, y: peak.y }, right], PALETTE.grassDark);
    polygon(ctx, [{ x: peak.x, y: peak.y }, right, { x: centre.x, y: centre.y - isle.height * centre.scale * 0.3 }], "rgba(90,70,50,0.35)");
    if (d < 1900) drawPalms(ctx, state, isle);
    if (isle.name && d < 2600 && centre.forward > 60) {
      ctx.font = `600 ${clamp(centre.scale * 30, 11, 21)}px Trebuchet MS, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(16,34,43,0.72)";
      ctx.fillText(isle.name, centre.x + 1, peak.y - 9);
      ctx.fillStyle = "#fff4dc";
      ctx.fillText(isle.name, centre.x, peak.y - 10);
    }
  }
}

function drawPalms(ctx, state, isle) {
  ctx.strokeStyle = "#1d5c38";
  ctx.lineCap = "round";
  for (const palm of isle.palms) {
    const base = project(state, palm.x, isle.height * 0.32, palm.z);
    if (!base.visible) continue;
    const h = palm.h * base.scale;
    if (h < 3) continue;
    const topX = base.x + palm.lean * h, topY = base.y - h;
    ctx.lineWidth = clamp(base.scale * 2.4, 1, 4);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.quadraticCurveTo(base.x + palm.lean * h * 0.4, base.y - h * 0.6, topX, topY);
    ctx.stroke();
    ctx.lineWidth = clamp(base.scale * 1.7, 1, 3);
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + f * h * 0.34, topY - h * 0.22, topX + f * h * 0.52, topY + h * 0.12);
      ctx.stroke();
    }
  }
}

function drawRunway(ctx, state) {
  const r = state.world.runway;
  const corners = [
    project(state, r.x - r.width, 0, r.z - r.length / 2),
    project(state, r.x + r.width, 0, r.z - r.length / 2),
    project(state, r.x + r.width, 0, r.z + r.length / 2),
    project(state, r.x - r.width, 0, r.z + r.length / 2),
  ];
  if (corners.some((c) => c.forward < 14)) return;
  polygon(ctx, corners, "rgba(10,70,88,0.88)");
  // Centreline dashes and threshold bars, projected segment by segment.
  ctx.fillStyle = "#fff4dc";
  for (let i = 0; i < 9; i++) {
    const z0 = r.z - r.length / 2 + 34 + i * 56;
    const a = project(state, r.x - 2.4, 0, z0), b = project(state, r.x + 2.4, 0, z0);
    const c = project(state, r.x + 2.4, 0, z0 + 26), d = project(state, r.x - 2.4, 0, z0 + 26);
    if ([a, b, c, d].every((q) => q.forward > 14)) polygon(ctx, [a, b, c, d], "#fff4dc");
  }
  // Amber edge buoys with blinking lights guide the water landing.
  for (let i = 0; i <= 8; i++) {
    const z = r.z - r.length / 2 + (i / 8) * r.length;
    for (const side of [-1, 1]) {
      const pt = project(state, r.x + side * (r.width + 7), 2, z);
      if (!pt.visible) continue;
      const s = clamp(pt.scale * 7, 2, 15);
      const blink = Math.sin(state.time * 4 + i * 0.9) > 0;
      ctx.fillStyle = blink ? "#ffd166" : "#b96a2c";
      ctx.beginPath(); ctx.arc(pt.x, pt.y - s * 0.7, s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d94f30";
      ctx.fillRect(pt.x - s * 0.5, pt.y - s * 0.35, s, s * 0.42);
    }
  }
  const label = project(state, r.x, 26, r.z + r.length / 2);
  if (label.visible && label.forward < 2400) {
    ctx.font = "700 17px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff4dc";
    ctx.fillText("GALE HARBOR · WATER RUNWAY 36", label.x, label.y);
  }
}

function drawLighthouse(ctx, state) {
  const lh = state.world.lighthouse;
  const base = project(state, lh.x, 0, lh.z);
  if (!base.visible || base.forward < 30) return;
  const top = project(state, lh.x, lh.height, lh.z);
  const w = clamp(base.scale * 17, 3, 44);
  for (let i = 0; i < 5; i++) {
    const y0 = lerp(base.y, top.y, i / 5), y1 = lerp(base.y, top.y, (i + 1) / 5);
    const w0 = w * (1 - i * 0.09), w1 = w * (1 - (i + 1) * 0.09);
    polygon(ctx, [
      { x: base.x - w0 / 2, y: y0 }, { x: base.x + w0 / 2, y: y0 },
      { x: base.x + w1 / 2, y: y1 }, { x: base.x - w1 / 2, y: y1 },
    ], i % 2 ? "#f7f3e8" : "#d94f30");
  }
  ctx.fillStyle = "#10222b";
  ctx.fillRect(top.x - w * 0.34, top.y - w * 0.42, w * 0.68, w * 0.42);
  const beamAngle = state.time * 0.55;
  const beam = ctx.createLinearGradient(top.x, top.y, top.x + Math.cos(beamAngle) * 460, top.y + Math.sin(beamAngle) * 90);
  beam.addColorStop(0, "rgba(255,240,180,0.5)");
  beam.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y - w * 0.2);
  ctx.lineTo(top.x + Math.cos(beamAngle) * 470, top.y + Math.sin(beamAngle) * 95 - 34);
  ctx.lineTo(top.x + Math.cos(beamAngle) * 470, top.y + Math.sin(beamAngle) * 95 + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath(); ctx.arc(top.x, top.y - w * 0.2, clamp(w * 0.2, 2, 9), 0, Math.PI * 2); ctx.fill();
}

function drawRings(ctx, state) {
  const mission = state.mission;
  if (!mission) return;
  // Dotted guide line from the nose to the next target.
  const next = mission.targets[mission.index];
  if (next) {
    const pt = project(state, next.x, next.y, next.z);
    if (pt.forward > 20) {
      ctx.strokeStyle = "rgba(124,252,154,0.55)";
      ctx.lineWidth = 3;
      ctx.setLineDash([2, 14]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(VIEW.width / 2, VIEW.height * 0.62);
      ctx.quadraticCurveTo(VIEW.width / 2, (VIEW.height * 0.62 + pt.y) / 2, clamp(pt.x, 60, VIEW.width - 60), clamp(pt.y, 70, VIEW.height - 90));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const ordered = mission.targets
    .map((target, i) => ({ target, i, pt: project(state, target.x, target.y, target.z) }))
    .filter((e) => e.target.kind === "ring" && !e.target.taken)
    .sort((a, b) => b.pt.forward - a.pt.forward);
  for (const { target, i, pt } of ordered) {
    if (!pt.visible) continue;
    const isNext = i === mission.index;
    const radius = target.radius * pt.scale;
    if (radius < 4) continue;
    const squash = clamp(Math.abs(Math.cos(state.plane.heading - target.heading)), 0.24, 1);
    const pulse = isNext ? 1 + Math.sin(state.time * 5) * 0.045 : 1;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.scale(squash * pulse, pulse);
    ctx.shadowColor = isNext ? "#7CFC9A" : "#ffe066";
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.strokeStyle = isNext ? PALETTE.ringNext : PALETTE.ring;
    ctx.lineWidth = clamp(radius * 0.085, 3, 17);
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = clamp(radius * 0.028, 1.5, 6);
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2); ctx.stroke();
    // Chevron studs around the rim read as a gate, not a soap bubble.
    ctx.fillStyle = isNext ? "#eaffea" : "#fff3cf";
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + state.time * (isNext ? 0.7 : 0.15);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, clamp(radius * 0.055, 2, 9), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (radius > 26) {
      ctx.font = `800 ${clamp(radius * 0.34, 15, 44)}px Trebuchet MS, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = isNext ? "#eaffea" : "rgba(255,243,207,0.92)";
      ctx.fillText(String(i + 1), pt.x, pt.y + radius * 0.13);
    }
  }
}

function drawCrates(ctx, state) {
  const mission = state.mission;
  if (!mission) return;
  mission.targets.forEach((target, i) => {
    if (target.kind !== "crate" || target.taken) return;
    const bob = Math.sin(state.time * 2 + target.bob) * 2.2;
    const pt = project(state, target.x, 7 + bob, target.z);
    if (!pt.visible) return;
    const s = clamp(pt.scale * 30, 5, 92);
    const isNext = i === mission.index;
    // Foam ring, striped buoy, mail crate and a waving flag.
    ctx.strokeStyle = isNext ? "rgba(124,252,154,0.9)" : "rgba(255,224,102,0.8)";
    ctx.lineWidth = clamp(s * 0.07, 2, 7);
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y + s * 0.34, s * 0.95, s * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#d94f30";
    ctx.fillRect(pt.x - s * 0.34, pt.y - s * 0.05, s * 0.68, s * 0.4);
    ctx.fillStyle = "#f7f3e8";
    ctx.fillRect(pt.x - s * 0.34, pt.y + s * 0.1, s * 0.68, s * 0.12);
    ctx.fillStyle = "#b5793c";
    ctx.fillRect(pt.x - s * 0.42, pt.y - s * 0.72, s * 0.84, s * 0.62);
    ctx.strokeStyle = "#7a4d20";
    ctx.lineWidth = clamp(s * 0.045, 1.5, 5);
    ctx.strokeRect(pt.x - s * 0.42, pt.y - s * 0.72, s * 0.84, s * 0.62);
    ctx.beginPath();
    ctx.moveTo(pt.x - s * 0.42, pt.y - s * 0.72); ctx.lineTo(pt.x + s * 0.42, pt.y - s * 0.1);
    ctx.moveTo(pt.x + s * 0.42, pt.y - s * 0.72); ctx.lineTo(pt.x - s * 0.42, pt.y - s * 0.1);
    ctx.stroke();
    ctx.strokeStyle = "#10222b";
    ctx.beginPath(); ctx.moveTo(pt.x + s * 0.42, pt.y - s * 0.72); ctx.lineTo(pt.x + s * 0.42, pt.y - s * 1.45); ctx.stroke();
    ctx.fillStyle = isNext ? "#7CFC9A" : "#ffe066";
    const wave = Math.sin(state.time * 7 + i) * s * 0.08;
    ctx.beginPath();
    ctx.moveTo(pt.x + s * 0.42, pt.y - s * 1.45);
    ctx.lineTo(pt.x + s * 1.08, pt.y - s * 1.3 + wave);
    ctx.lineTo(pt.x + s * 0.42, pt.y - s * 1.08);
    ctx.closePath(); ctx.fill();
  });
}

function drawClouds(ctx, state) {
  const p = state.plane;
  for (const cloud of state.world.clouds) {
    const x = cloud.x + ((state.time * cloud.drift) % 900);
    const pt = project(state, x, cloud.y, cloud.z);
    if (!pt.visible || pt.forward < 260) continue;
    const w = cloud.scale * pt.scale;
    if (w < 18 || pt.x < -w || pt.x > VIEW.width + w) continue;
    const warm = clamp(1 - pt.forward / 5200, 0.25, 0.9);
    ctx.fillStyle = `rgba(255,${Math.round(226 - warm * 30)},${Math.round(205 - warm * 55)},${0.34 + warm * 0.3})`;
    for (const [ox, oy, r] of [[-0.42, 0.08, 0.34], [-0.14, -0.1, 0.46], [0.2, -0.04, 0.4], [0.46, 0.1, 0.28]]) {
      ctx.beginPath();
      ctx.ellipse(pt.x + ox * w, pt.y + oy * w * 0.4, r * w, r * w * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    void p;
  }
}

function drawBirds(ctx, state) {
  ctx.strokeStyle = "rgba(16,34,43,0.75)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 173 + state.time * (26 + i * 4)) % (VIEW.width + 160)) - 80;
    const by = 120 + i * 26 + Math.sin(state.time * 2 + i * 1.7) * 9;
    const flap = Math.sin(state.time * 9 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawSpray(ctx, state) {
  const p = state.plane;
  if (p.spray <= 0.03) return;
  ctx.fillStyle = "rgba(232,251,255,0.8)";
  for (let i = 0; i < 42; i++) {
    const side = i % 2 ? 1 : -1;
    const t = hash2(i, Math.floor(state.time * 9));
    const x = VIEW.width / 2 + side * (90 + t * 210) * p.spray;
    const y = VIEW.height * 0.78 + hash2(i * 7, 3) * 70 - t * 46;
    ctx.globalAlpha = 0.75 - t * 0.5;
    ctx.beginPath(); ctx.arc(x, y, 2 + t * 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The hero: a cream-and-ember seaplane seen from behind and above, banking
// with the roll, propeller blurred, twin floats throwing spray at low level.
export function drawSeaplane(ctx, state) {
  const p = state.plane;
  const cx = VIEW.width / 2;
  const cy = VIEW.height * 0.66 + Math.sin(state.time * 2.1) * 3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.roll * 0.82);
  const bob = clamp(-p.vertical * 0.35, -12, 12);
  ctx.translate(0, bob);
  // Soft shadow of the wing on the water when low.
  if (p.y < 130) {
    ctx.fillStyle = `rgba(4,32,44,${0.34 - p.y / 520})`;
    ctx.beginPath();
    ctx.ellipse(26, 196 - p.y * 0.55, 250, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Main wing with ember tips and aileron lines.
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, "#d94f30"); wing.addColorStop(0.14, PALETTE.wing);
  wing.addColorStop(0.5, "#ffd696"); wing.addColorStop(0.86, PALETTE.wing);
  wing.addColorStop(1, "#d94f30");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-338, -34); ctx.quadraticCurveTo(-180, -62, -58, -54);
  ctx.lineTo(58, -54); ctx.quadraticCurveTo(180, -62, 338, -34);
  ctx.quadraticCurveTo(346, -8, 318, 2); ctx.quadraticCurveTo(160, -20, 52, -14);
  ctx.lineTo(-52, -14); ctx.quadraticCurveTo(-160, -20, -318, 2);
  ctx.quadraticCurveTo(-346, -8, -338, -34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(122,58,28,0.55)";
  ctx.lineWidth = 3;
  for (const sx of [-268, -196, 196, 268]) {
    ctx.beginPath(); ctx.moveTo(sx, -48 + Math.abs(sx) * 0.045); ctx.lineTo(sx, -8); ctx.stroke();
  }
  // Roundels.
  for (const sx of [-232, 232]) {
    ctx.fillStyle = "#0b4a5e";
    ctx.beginPath(); ctx.ellipse(sx, -30, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe066";
    ctx.beginPath(); ctx.ellipse(sx, -30, 15, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Fuselage tapering to the tail (nearest the camera).
  const body = ctx.createLinearGradient(0, -120, 0, 150);
  body.addColorStop(0, "#fffaf0"); body.addColorStop(0.55, PALETTE.hull); body.addColorStop(1, "#d9c9a8");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.quadraticCurveTo(44, -104, 48, -38);
  ctx.quadraticCurveTo(50, 44, 30, 118);
  ctx.quadraticCurveTo(16, 148, 0, 150);
  ctx.quadraticCurveTo(-16, 148, -30, 118);
  ctx.quadraticCurveTo(-50, 44, -48, -38);
  ctx.quadraticCurveTo(-44, -104, 0, -128);
  ctx.closePath(); ctx.fill();
  // Ember cheatline and cargo door.
  ctx.fillStyle = PALETTE.trim;
  ctx.beginPath();
  ctx.moveTo(-47, -6); ctx.quadraticCurveTo(0, 10, 47, -6);
  ctx.lineTo(43, 18); ctx.quadraticCurveTo(0, 34, -43, 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(16,34,43,0.4)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-24, 44, 48, 52);
  // Canopy glass with a pilot silhouette and sunset glint.
  const glass = ctx.createLinearGradient(-34, -112, 34, -44);
  glass.addColorStop(0, "#bfe9f2"); glass.addColorStop(0.5, "#2e7d8c"); glass.addColorStop(1, "#123f52");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -116);
  ctx.quadraticCurveTo(36, -100, 38, -58);
  ctx.quadraticCurveTo(20, -38, 0, -38);
  ctx.quadraticCurveTo(-20, -38, -38, -58);
  ctx.quadraticCurveTo(-36, -100, 0, -116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(16,34,43,0.85)";
  ctx.beginPath(); ctx.arc(0, -72, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-15, -62, 30, 24);
  ctx.strokeStyle = "rgba(255,244,220,0.75)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-24, -104); ctx.quadraticCurveTo(-8, -88, -14, -56); ctx.stroke();
  // Tailplane and fin, closest to the chase camera.
  ctx.fillStyle = PALETTE.wing;
  ctx.beginPath();
  ctx.moveTo(-128, 116); ctx.quadraticCurveTo(0, 96, 128, 116);
  ctx.quadraticCurveTo(132, 140, 104, 146); ctx.quadraticCurveTo(0, 128, -104, 146);
  ctx.quadraticCurveTo(-132, 140, -128, 116);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.trim;
  ctx.beginPath();
  ctx.moveTo(-7, 52); ctx.quadraticCurveTo(4, 96, 7, 142);
  ctx.lineTo(-7, 142); ctx.quadraticCurveTo(-5, 96, -7, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff4dc";
  ctx.font = "800 21px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("GH-7", 0, 122);
  // Twin floats on struts.
  for (const sx of [-104, 104]) {
    ctx.strokeStyle = "#5c4a36";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sx * 0.42, 6); ctx.lineTo(sx, 74);
    ctx.moveTo(sx * 0.5, 58); ctx.lineTo(sx, 80);
    ctx.stroke();
    const floatGrad = ctx.createLinearGradient(sx - 24, 0, sx + 24, 0);
    floatGrad.addColorStop(0, "#c94a2e"); floatGrad.addColorStop(0.5, "#f2a541"); floatGrad.addColorStop(1, "#a83a24");
    ctx.fillStyle = floatGrad;
    ctx.beginPath();
    ctx.moveTo(sx, 34);
    ctx.quadraticCurveTo(sx + 25, 62, sx + 20, 116);
    ctx.quadraticCurveTo(sx + 12, 142, sx, 144);
    ctx.quadraticCurveTo(sx - 12, 142, sx - 20, 116);
    ctx.quadraticCurveTo(sx - 25, 62, sx, 34);
    ctx.closePath(); ctx.fill();
  }
  // Propeller disc at the nose, blurred by speed.
  ctx.save();
  ctx.translate(0, -132);
  ctx.fillStyle = `rgba(30,30,34,${0.1 + p.throttle * 0.13})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 96, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(p.propPhase) * 0.24);
  ctx.fillStyle = "rgba(52,38,28,0.88)";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 52, 0, 52, 8.5, dir * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#d94f30";
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// Cockpit camera: nose, spinning prop arc and a lit instrument coaming.
export function drawCockpit(ctx, state) {
  const p = state.plane;
  const cx = VIEW.width / 2;
  ctx.save();
  ctx.translate(cx, VIEW.height);
  ctx.rotate(p.roll * 0.35);
  ctx.translate(-cx, -VIEW.height);
  const nose = ctx.createLinearGradient(0, VIEW.height - 330, 0, VIEW.height);
  nose.addColorStop(0, "#f7f3e8"); nose.addColorStop(1, "#c9b48c");
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(cx - 168, VIEW.height);
  ctx.quadraticCurveTo(cx - 96, VIEW.height - 248, cx, VIEW.height - 262);
  ctx.quadraticCurveTo(cx + 96, VIEW.height - 248, cx + 168, VIEW.height);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.trim;
  ctx.beginPath();
  ctx.moveTo(cx - 150, VIEW.height - 120);
  ctx.quadraticCurveTo(cx, VIEW.height - 168, cx + 150, VIEW.height - 120);
  ctx.lineTo(cx + 168, VIEW.height - 74);
  ctx.quadraticCurveTo(cx, VIEW.height - 124, cx - 168, VIEW.height - 74);
  ctx.closePath(); ctx.fill();
  // Prop arc.
  ctx.strokeStyle = `rgba(30,30,34,${0.16 + p.throttle * 0.2})`;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.ellipse(cx, VIEW.height - 266, 262, 78, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // Coaming and three lit dials.
  ctx.fillStyle = "#10222b";
  ctx.beginPath();
  ctx.moveTo(90, VIEW.height);
  ctx.quadraticCurveTo(cx, VIEW.height - 210, VIEW.width - 90, VIEW.height);
  ctx.closePath(); ctx.fill();
  const dials = [
    { x: cx - 252, label: "ALT", value: Math.round(p.y), max: 420 },
    { x: cx, label: "SPEED", value: Math.round(p.speed), max: 180 },
    { x: cx + 252, label: "FUEL", value: Math.round(p.fuel), max: 100 },
  ];
  for (const dial of dials) {
    const y = VIEW.height - 78;
    ctx.fillStyle = "#0a2e3e";
    ctx.beginPath(); ctx.arc(dial.x, y, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.hudLine; ctx.lineWidth = 3; ctx.stroke();
    const angle = Math.PI * 0.75 + clamp(dial.value / dial.max, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(dial.x, y);
    ctx.lineTo(dial.x + Math.cos(angle) * 38, y + Math.sin(angle) * 38);
    ctx.stroke();
    ctx.fillStyle = "#fff4dc";
    ctx.font = "800 19px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(dial.value), dial.x, y + 34);
    ctx.font = "700 13px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#ffd696";
    ctx.fillText(dial.label, dial.x, y - 40);
  }
  ctx.restore();
}
