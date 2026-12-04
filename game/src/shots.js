// STARLIGHT SURVEY — the screenshot scenes behind ?shot=start|play|end.
// One file, one job: play the real rules forward from a fresh world for a
// fixed number of steps, steered by a simple autopilot, so each frame is what
// a short game really looks like and the same seed always gives the same frame.

import { MISSION, RANGE, STATION, STEP } from './config.js';
import { STATUS_COMPLETE, STATUS_STRANDED } from './world.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 10;
const END_LIMIT_SECONDS = 600;

/** Thrust toward a point, braking as it arrives, and say which keys that is. */
function steerKeys(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantSpeed = Math.min(190, Math.max(0, dist * 1.1));
  const wantVx = dist === 0 ? 0 : (dx / dist) * wantSpeed;
  const wantVy = dist === 0 ? 0 : (dy / dist) * wantSpeed;
  const pushX = wantVx - ship.vx;
  const pushY = wantVy - ship.vy;
  return {
    up: pushY < -25,
    down: pushY > 25,
    left: pushX < -25,
    right: pushX > 25,
  };
}

function gapTo(state, x, y, radius) {
  return Math.hypot(state.ship.x - x, state.ship.y - y) - radius;
}

/**
 * One autopilot beat: pick the next job, steer for it, and act when in range.
 * Returns true when the mission is over (complete or stranded).
 */
function autopilotBeat(world, mined) {
  const state = world.state;
  if (state.status !== 'playing') return true;
  const ship = state.ship;
  const stationGap = gapTo(state, STATION.x, STATION.y, STATION.radius);
  const needFuel = state.fuel < 30 && state.surveyed < MISSION.worlds;
  if (needFuel && stationGap > RANGE.dock) {
    world.step(STEP, steerKeys(state, STATION.x, STATION.y));
    return false;
  }
  if (needFuel && stationGap <= RANGE.dock) {
    world.tryDock();
    return false;
  }
  if (state.surveyed === MISSION.worlds) {
    if (stationGap <= RANGE.dock) {
      world.tryDock();
      return state.status !== 'playing';
    }
    world.step(STEP, steerKeys(state, STATION.x, STATION.y));
    return false;
  }
  let target = null;
  let targetGap = Infinity;
  for (const planet of state.chart.worlds) {
    // A world is still a job while it is unscanned, or while it still holds
    // ore the pilot has not dug yet: the pilot finishes a world before moving on.
    const jobLeft = !planet.scanned || (planet.oreLeft > 0 && !mined.has(planet.name));
    if (!jobLeft) continue;
    const gap = gapTo(state, planet.x, planet.y, planet.radius);
    if (gap < targetGap) {
      targetGap = gap;
      target = planet;
    }
  }
  if (target === null) return false;
  // Only ask for a scan when this target still needs one: asking while the
  // pilot is closing in to mine a scanned world would flash a false warning.
  if (!target.scanned && targetGap <= RANGE.scan) world.tryScan();
  if (targetGap <= RANGE.mine && target.oreLeft > 0 && !mined.has(target.name)) {
    if (world.tryMine()) mined.add(target.name);
  }
  const keys = steerKeys(state, target.x, target.y);
  world.step(STEP, keys);
  return state.status !== 'playing';
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { up: false, down: false, left: false, right: false });
    }
    return { screen: SCREEN_TITLE, best: 0, now: START_SECONDS };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const mined = new Set();
  for (let i = 0; i < limit / STEP; i += 1) {
    if (autopilotBeat(world, mined)) break;
  }
  const over = state.status === STATUS_COMPLETE || state.status === STATUS_STRANDED;
  const screen = name === 'end' && over ? SCREEN_END : SCREEN_PLAY;
  return { screen, best: state.score, now: state.time };
}
