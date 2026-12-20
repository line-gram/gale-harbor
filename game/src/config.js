// Gale Harbor tuning: one place for every number the flight model and HUD share.
export const VIEW = { width: 1280, height: 800, horizon: 0.46, focal: 620 };
export const PLANE = {
  minSpeed: 26,          // knots-ish; below this the wing stops holding her up
  maxSpeed: 168,
  cruiseThrottle: 0.58,
  turnRate: 0.62,        // radians of heading per second at full bank
  climbRate: 34,         // metres per second at full pitch and cruise speed
  stallDrop: 26,
  fuelBurn: 0.55,        // percent per second at full throttle
  gustStrength: 7,
};
export const WORLD = {
  seaLevel: 0,
  ceiling: 420,
  islandCount: 46,
  cloudCount: 90,
  ringRadius: 34,
  runwayLength: 520,
  runwayWidth: 46,
};
export const PALETTE = {
  skyTop: "#2b6f8e", skyMid: "#e98a52", skyLow: "#ffd696",
  seaDeep: "#0b4a5e", seaLight: "#1b7f8c", foam: "#e8fbff",
  sand: "#f4cf8e", grass: "#3f9e63", grassDark: "#256b45", rock: "#7a6a5c",
  hull: "#f7f3e8", trim: "#d94f30", wing: "#f2a541", ink: "#10222b",
  ring: "#ffe066", ringNext: "#7CFC9A", hud: "rgba(6,30,42,0.72)",
  hudLine: "rgba(255,214,150,0.55)", hudText: "#fff4dc", warn: "#ff6b57",
};
export const MISSION_KINDS = [
  { id: "rings", label: "Thread the harbour rings", goal: 5 },
  { id: "cargo", label: "Snatch the floating mail crates", goal: 3 },
  { id: "storm", label: "Beat the squall to the lighthouse", goal: 4 },
  { id: "dusk", label: "Last light: rings, then land home", goal: 6 },
];
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}
export function headingDegrees(heading) {
  const deg = Math.round(((heading * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}
export function compassPoint(degrees) {
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round(degrees / 45) % 8];
}
