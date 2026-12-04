// STARLIGHT SURVEY — the world and its rules.
// One file, one job: build a seeded star chart, move the ship through it, and
// settle scan / mine / dock / stranded. No drawing and no input live here.

import {
  FUEL, LAYOUT, MISSION, RANGE, SHIP, STATION, STEP,
  STRANDED_AFTER_SECONDS, VIEW, WORLD_KINDS, WORLD_NAMES,
} from './config.js';
import { int, makeRandom, pick, range, shuffled } from './random.js';

/** The three ways a run can stand. */
export const STATUS_PLAYING = 'playing';
export const STATUS_COMPLETE = 'complete';
export const STATUS_STRANDED = 'stranded';

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Surface detail for one world, dealt from the seed so it never changes. */
function makeDetail(rng, radius) {
  const spots = [];
  const count = int(rng, 4, 6);
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const reach = rng() * (radius - 8);
    spots.push({
      dx: Math.cos(angle) * reach,
      dy: Math.sin(angle) * reach,
      r: range(rng, 3, 8),
    });
  }
  const bands = [];
  for (let i = 0; i < 4; i += 1) bands.push(range(rng, -radius * 0.8, radius * 0.8));
  return { spots, bands };
}

/** Deal one world's place on the chart, clear of the station and the others. */
function placeWorld(rng, placed) {
  for (let tries = 0; tries < 400; tries += 1) {
    const x = range(rng, LAYOUT.marginX, VIEW.width - LAYOUT.marginRight);
    const y = range(rng, LAYOUT.marginTop, VIEW.height - LAYOUT.marginBottom);
    if (distance(x, y, STATION.x, STATION.y) < 220) continue;
    let clear = true;
    for (const other of placed) {
      if (distance(x, y, other.x, other.y) < LAYOUT.minSeparation) {
        clear = false;
        break;
      }
    }
    if (clear) return { x, y };
  }
  return { x: range(rng, 300, 1100), y: range(rng, 180, 640) };
}

/** Build a fresh chart from a seed: worlds, station, stars and nebulae. */
export function buildChart(seed) {
  const rng = makeRandom(seed);
  const kinds = shuffled(rng, WORLD_KINDS).slice(0, MISSION.worlds);
  const names = shuffled(rng, WORLD_NAMES).slice(0, MISSION.worlds);
  const placed = [];
  const worlds = kinds.map((kind, i) => {
    const at = placeWorld(rng, placed);
    placed.push(at);
    const radius = kind.key === 'gas' ? range(rng, 44, 52) : range(rng, 26, 40);
    return {
      x: at.x,
      y: at.y,
      radius,
      kind,
      name: names[i],
      finding: pick(rng, kind.findings),
      oreLeft: 2,
      scanned: false,
      detail: makeDetail(rng, radius),
    };
  });
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      r: range(rng, 0.5, 1.9),
      tw: rng() * Math.PI * 2,
    });
  }
  const nebulae = [
    { x: 950, y: 180, r: 260, color: '#1c2a6e' },
    { x: 420, y: 640, r: 220, color: '#3a1a5e' },
    { x: 1120, y: 620, r: 200, color: '#0e3a4a' },
  ];
  return { seed, worlds, stars, nebulae };
}

/** A fresh run on a fresh chart. */
export function createWorld(seed) {
  const chart = buildChart(seed);
  const state = {
    seed,
    chart,
    ship: {
      x: STATION.x + STATION.radius + 34,
      y: STATION.y,
      vx: 0,
      vy: 0,
      angle: 0,
      thrusting: false,
      trail: [],
    },
    fuel: FUEL.start,
    credits: 0,
    ore: 0,
    time: 0,
    surveyed: 0,
    status: STATUS_PLAYING,
    strandedTimer: 0,
    score: 0,
    log: [],
    message: '',
    messageTimer: 0,
    selectedIndex: -1,
  };
  addLog(state, 'Lantern away from Haven Station. Survey all six worlds, then come home.');
  return { state, step, tryScan, tryMine, tryDock, selectAt, reset };

  function reset(newSeed) {
    const fresh = createWorld(newSeed ?? seed);
    state.seed = fresh.state.seed;
    state.chart = fresh.state.chart;
    state.ship = fresh.state.ship;
    state.fuel = FUEL.start;
    state.credits = 0;
    state.ore = 0;
    state.time = 0;
    state.surveyed = 0;
    state.status = STATUS_PLAYING;
    state.strandedTimer = 0;
    state.score = 0;
    state.log = fresh.state.log;
    state.message = '';
    state.messageTimer = 0;
    state.selectedIndex = -1;
  }
}

/** Write a line into the discovery log, stamped with the mission clock. */
export function addLog(state, text) {
  state.log.push({ time: state.time, text });
  if (state.log.length > 40) state.log.shift();
}

/** The nearest world the predicate accepts, and how far its edge is from the ship. */
function nearestWorld(state, predicate) {
  let best = null;
  let bestGap = Infinity;
  for (const world of state.chart.worlds) {
    if (!predicate(world)) continue;
    const gap = distance(state.ship.x, state.ship.y, world.x, world.y) - world.radius;
    if (gap < bestGap) {
      bestGap = gap;
      best = world;
    }
  }
  return { world: best, gap: bestGap };
}

/** One fixed step of flight: thrust, drift, fuel, and the stranded clock. */
function step(dt, keys) {
  const state = this.state;
  if (state.status !== STATUS_PLAYING) return;
  const ship = state.ship;
  const ax = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const ay = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const thrusting = (ax !== 0 || ay !== 0) && state.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
    state.fuel = Math.max(0, state.fuel - FUEL.thrustPerSecond * dt);
  }
  const drag = 1 - SHIP.drag * dt;
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > VIEW.width - SHIP.radius) { ship.x = VIEW.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > VIEW.height - SHIP.radius) { ship.y = VIEW.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (speed > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 16) ship.trail.shift();
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.fuel <= 0) {
    state.strandedTimer += dt;
    if (state.strandedTimer >= STRANDED_AFTER_SECONDS) {
      state.status = STATUS_STRANDED;
      addLog(state, 'Fuel gone. The Lantern drifts, silent, among the stars.');
    }
  } else if (state.strandedTimer > 0) {
    state.strandedTimer = Math.max(0, state.strandedTimer - dt);
  }
}

/** Scan the nearest unsurveyed world in range: log the finding, pay the reward. */
function tryScan() {
  const state = this.state;
  if (state.status !== STATUS_PLAYING) return false;
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > 70) {
    state.message = 'Too fast to scan — slow down first.';
    state.messageTimer = 2;
    return false;
  }
  const { world, gap } = nearestWorld(state, (w) => !w.scanned);
  if (world === null || gap > RANGE.scan) {
    state.message = 'No unsurveyed world in scan range — fly closer.';
    state.messageTimer = 2.5;
    return false;
  }
  world.scanned = true;
  state.surveyed += 1;
  state.credits += MISSION.scanReward;
  state.fuel = Math.max(0, state.fuel - FUEL.scanCost);
  addLog(state, `Scanned ${world.name} (${world.kind.label}): ${world.finding}. +${MISSION.scanReward} cr`);
  if (state.surveyed === MISSION.worlds) {
    addLog(state, 'All six worlds surveyed. Return to Haven Station and dock.');
  }
  return true;
}

/** Mine one unit of ore from the nearest world in range that still holds any. */
function tryMine() {
  const state = this.state;
  if (state.status !== STATUS_PLAYING) return false;
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > 50) {
    state.message = 'Too fast to mine — hold steady over the world.';
    state.messageTimer = 2;
    return false;
  }
  const { world, gap } = nearestWorld(state, (w) => w.oreLeft > 0);
  if (world === null || gap > RANGE.mine) {
    state.message = 'Nothing to mine here — skim a world\'s surface to dig.';
    state.messageTimer = 2.5;
    return false;
  }
  world.oreLeft -= 1;
  state.ore += 1;
  state.credits += MISSION.oreValue;
  state.fuel = Math.max(0, state.fuel - FUEL.mineCost);
  addLog(state, `Mined 1 ore on ${world.name}. +${MISSION.oreValue} cr`);
  return true;
}

/** Dock at Haven Station: refuel for credits, or finish the mission when surveyed. */
function tryDock() {
  const state = this.state;
  if (state.status !== STATUS_PLAYING) return false;
  const gap = distance(state.ship.x, state.ship.y, STATION.x, STATION.y) - STATION.radius;
  if (gap > RANGE.dock) {
    state.message = 'Too far from Haven Station to dock.';
    state.messageTimer = 2.5;
    return false;
  }
  if (state.surveyed === MISSION.worlds) {
    state.status = STATUS_COMPLETE;
    const bonus = Math.max(0, Math.round((MISSION.parSeconds - state.time) * MISSION.timeBonusPerSecond));
    state.score = state.credits + bonus;
    addLog(state, `Mission complete — the Lantern is home. Score ${state.score} (credits ${state.credits} + time bonus ${bonus}).`);
    return true;
  }
  const need = FUEL.max - state.fuel;
  if (need < 1) {
    state.message = 'Tanks already full.';
    state.messageTimer = 2;
    return false;
  }
  const cost = Math.ceil(need * FUEL.refuelPrice);
  if (state.credits < cost) {
    const afford = Math.floor(state.credits / FUEL.refuelPrice);
    if (afford < 1) {
      state.message = 'No credits to buy fuel — scan a world first.';
      state.messageTimer = 2.5;
      return false;
    }
    state.fuel += afford;
    state.credits -= Math.ceil(afford * FUEL.refuelPrice);
    addLog(state, `Bought ${afford} fuel for ${state.credits} cr — tanks part full.`);
    return true;
  }
  state.fuel = FUEL.max;
  state.credits -= cost;
  addLog(state, `Refuelled to full at Haven Station. Paid ${cost} cr.`);
  return true;
}

/** Point at a world (or the station) with the mouse: -1 clears the target. */
function selectAt(x, y) {
  const state = this.state;
  let best = -1;
  let bestGap = Infinity;
  state.chart.worlds.forEach((world, i) => {
    const gap = distance(x, y, world.x, world.y) - world.radius;
    if (gap < 24 && gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  if (best === -1) {
    const gap = distance(x, y, STATION.x, STATION.y) - STATION.radius;
    if (gap < 24) best = -2;
  }
  state.selectedIndex = best;
  return best;
}

export { STEP };
