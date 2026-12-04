[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/li1233-stack/space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/li1233-stack/space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# STARLIGHT SURVEY

**Chart six worlds. Mind your fuel. Come home.**

## The exploration at its heart

Most space games ask you to *fight* something. STARLIGHT SURVEY asks you to
*come back*. You are the survey ship LANTERN, alone in a new sector with a
full tank and six worlds nobody has charted. Every burn of the thruster costs
fuel, every scan and every dig costs fuel too — and the only fuel for sale is
back at Haven Station, where you started. So every leg of the trip is a small
gamble: fly straight at the next world and arrive with tanks to spare, or
take the long way past a second world and risk the drift home?

The ship drifts, so the flying itself is the puzzle. Thrust is a push, not a
steering wheel: you build up speed, coast, and brake early, or you overshoot
the world you meant to scan and pay for the turn in fuel. A world worth
reaching is always worth a second look — each one hides ore under its surface,
and ore is credits, and credits are the fuel that gets you home.

## Rules

1. **Survey all 6 worlds.** Fly within scan range of a world, slow down, and
   press E (or click SCAN). Each scan logs what you found and pays 40 credits.
2. **Mine ore for credits.** Hold steady over a world's surface and press M
   (or click MINE). Each world holds 2 ore, worth 15 credits each.
3. **Fuel is the real enemy.** Thrusting, scanning and mining all burn it.
   Dock at Haven Station to refuel — fuel costs 1 credit per 4 units.
4. **Dock at Haven to finish.** Once all 6 worlds are surveyed, dock at the
   station to complete the mission. Score is credits plus a bonus for
   finishing fast (par time 5:00).
5. **Run dry far from home and you are stranded.** An empty tank gives you 8
   seconds of drift — reach the station in that time, or the run is over.

## Controls

- **WASD / arrow keys** — thrust (the ship drifts; brake early)
- **E or Space** — scan the nearest world in range
- **M** — mine ore from the nearest world in range
- **Enter** — dock at Haven Station when close
- **Click a world** — target it: distance and scan readiness show on screen
- **Click SCAN / MINE / DOCK** — the same actions, with the mouse
- **R** — fly again after the mission ends

## Running it

No install, no network. Serve `game/` with any static server and open
`index.html` in desktop Chrome:

```
node serve.ts
# then open http://localhost:8080
```

Screenshots are staged with `?shot=start|play|end` (and `?seed=N` for a
fixed chart): the title screen, a survey two worlds in, and a mission played
to completion. Each scene plays the real rules forward from a fresh chart
with a simple autopilot, so the frame is what a short game really looks like.

## Files

- `game/index.html` — the page: canvas, title, play and end screens
- `game/src/main.js` — boot, frame loop, screen machine, input wiring
- `game/src/config.js` — tuning, world kinds, names and findings
- `game/src/random.js` — the seeded generator behind every chart
- `game/src/world.js` — the chart, the ship's flight, scan / mine / dock
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — turns world state into the chart, ship, HUD and log
- `game/src/shots.js` — the three screenshot scenes and their autopilot
- `game/src/style.css` — the page around the canvas
- `main.ts` — the hand-in: copies `game/` + `screenshots/` and writes the dossier
