// STARLIGHT SURVEY — keyboard and mouse.
// One file, one job: keep the pressed keys and the last click, and translate
// a click on the page into a point on the 1280x800 chart.

import { VIEW } from './config.js';

/** Keys that steer the ship, by the code the browser reports. */
const THRUST_KEYS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

/** Keys the game answers even when they are not steering: Space/E scan, M mines, Enter docks/starts, R restarts. */
const ACTION_KEYS = ['Space', 'KeyE', 'KeyM', 'Enter', 'KeyR', 'Escape'];

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  const pressed = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0 };

  function chartPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW.width,
      y: ((clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const steer = THRUST_KEYS[event.code];
    if (steer) {
      keys[steer] = true;
      event.preventDefault();
      return;
    }
    if (ACTION_KEYS.includes(event.code)) {
      if (!event.repeat) pressed.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const steer = THRUST_KEYS[event.code];
    if (steer) keys[steer] = false;
  });
  window.addEventListener('blur', () => {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const at = chartPoint(event.clientX, event.clientY);
    mouse.x = at.x;
    mouse.y = at.y;
  });
  canvas.addEventListener('click', (event) => {
    clicks.push(chartPoint(event.clientX, event.clientY));
  });

  return {
    keys,
    mouse,
    /** The clicks since the last call, oldest first. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** True once for a key pressed since the last call. */
    takePressed(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
  };
}
