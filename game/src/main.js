// STARLIGHT SURVEY — boot, the frame loop, and the screen machine.
// One file, one job: own the canvas, run the fixed-step loop, turn keys and
// clicks into world calls, and move between title, play and end.

import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { BUTTONS, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, drawScene, hitButton } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0
  ? seedParam
  : (Date.now() % 2147483646) + 1;
const world = createWorld(seed);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let clock = 0;
let last = performance.now();

function restart() {
  world.reset((Date.now() % 2147483646) + 1);
  screen = SCREEN_TITLE;
}

/** One frame of the live game: read input, step the world, draw. */
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += elapsed;
  for (const click of input.takeClicks()) handleClick(click.x, click.y);
  if (screen === SCREEN_TITLE) {
    if (input.takePressed('Enter')) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_PLAY) {
    if (input.takePressed('Space') || input.takePressed('KeyE')) world.tryScan();
    if (input.takePressed('KeyM')) world.tryMine();
    if (input.takePressed('Enter')) world.tryDock();
    let acc = elapsed;
    while (acc > 0) {
      const dt = Math.min(STEP, acc);
      world.step(dt, input.keys);
      acc -= dt;
    }
    if (world.state.status !== 'playing') screen = SCREEN_END;
  } else if (screen === SCREEN_END) {
    if (input.takePressed('KeyR') || input.takePressed('Enter')) {
      restart();
    }
  }
  drawScene(ctx, world.state, screen, clock);
  requestAnimationFrame(frame);
}

function handleClick(x, y) {
  if (screen === SCREEN_TITLE) {
    if (hitButton(BUTTONS.start, x, y)) screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_END) {
    if (hitButton(BUTTONS.restart, x, y)) restart();
    return;
  }
  if (hitButton(BUTTONS.scan, x, y)) {
    world.tryScan();
    return;
  }
  if (hitButton(BUTTONS.mine, x, y)) {
    world.tryMine();
    return;
  }
  if (hitButton(BUTTONS.dock, x, y)) {
    world.tryDock();
    return;
  }
  world.selectAt(x, y);
}

// Let a play-tester (and the screenshot harness) see the live state.
window.__game = { world, get screen() { return screen; }, get clock() { return clock; } };

if (shotName !== null) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  drawScene(ctx, world.state, screen, staged.now);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
