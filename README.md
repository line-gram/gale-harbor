# Gale Harbor

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/line-gram/gale-harbor/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/line-gram/gale-harbor/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A seaplane, a sunset archipelago, and the mail won't wait. Entered in
[make.fun's best flight game bounty](https://make.fun/bounty/best-flight-game-20261220-1200).

Gale Harbor is a complete flight game in plain canvas JavaScript — no engine,
no build step, no network. You fly a cream-and-ember floatplane over a seeded
archipelago at golden hour: thread the harbour rings, snatch floating mail
crates at wave-top height, ride out squall gusts, watch the fuel gauge, and
grease her back onto the water runway before the light goes.

## How to play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and visit
http://localhost:8080.

- **Arrows / WASD** — bank, climb and dive (banking turns her; steep turns bleed speed)
- **R / F** (or Shift / Ctrl) — throttle up / down
- **Mouse** — steer toward the pointer
- **C** — chase / cockpit camera
- **P** — pause · **M** — mute · **Enter** — start the next sortie

## The sortie

Each sortie is a different job: ring slaloms, low crate snatches, a squall
run to the lighthouse, and a last-light finale. Every job ends the same way —
land slow and level on Gale Harbor's buoy-lit water runway 36. Land early to
refuel and patch the hull; scrape an island or stall her into the sea and the
hull pays for it. Score rewards clean centre-ring threading, fast times and
fuel to spare.

Instruments are flown, not decorative: compass tape, altitude and speed
tapes, artificial horizon, fuel / hull / throttle gauges, a chart minimap and
a target bearing arrow.

## Layout

- `game/src/config.js` — tuning, palette, mission kinds
- `game/src/world.js` — seeded archipelago, runway, lighthouse, mission laying
- `game/src/flight.js` — flight model: banked turns, stall, gusts, fuel, landings
- `game/src/render.js` — pinhole-projected sunset scene and the seaplane
- `game/src/hud.js` — instruments, chart, title and debrief screens
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, procedural WebAudio
- `game/src/shots.js` — deterministic `?shot=1..4` screenshot staging
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`

## License

MIT — see `LICENSE`.
