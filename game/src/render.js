// STARLIGHT SURVEY — everything the eye sees.
// One file, one job: turn a world state into a canvas frame — chart, ship,
// HUD, discovery log, buttons, and the title / end screens. No rules live here.

import { MISSION, RANGE, STATION, VIEW } from './config.js';
import { STATUS_COMPLETE, STATUS_STRANDED } from './world.js';

/** The three screens the game can show. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** On-screen buttons, in chart coordinates, shared with main.js hit-testing. */
export const BUTTONS = {
  start: { x: 490, y: 618, w: 300, h: 64 },
  scan: { x: 872, y: 736, w: 122, h: 46 },
  mine: { x: 1004, y: 736, w: 122, h: 46 },
  dock: { x: 1136, y: 736, w: 122, h: 46 },
  restart: { x: 490, y: 596, w: 300, h: 60 },
};

/** True when a chart point falls inside a button. */
export function hitButton(button, x, y) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
function font(size, weight) {
  return `${weight} ${size}px ${FONT}`;
}

/** T+MM:SS for the mission clock. */
export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `T+${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(6, 14, 34, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(55, 200, 232, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, weight) {
  ctx.font = font(size, weight || 700);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(3, 8, 20, 0.9)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Gap from the ship to a world's edge. */
function gapTo(state, world) {
  return distance(state.ship.x, state.ship.y, world.x, world.y) - world.radius;
}

/** The whole frame: chart underneath, then the screen that sits on top. */
export function drawScene(ctx, state, screen, now) {
  drawBackdrop(ctx, state, now);
  drawWorlds(ctx, state, now);
  drawStation(ctx, state, now);
  drawShip(ctx, state, now);
  if (screen === SCREEN_PLAY || screen === SCREEN_END) {
    drawHud(ctx, state);
    drawLog(ctx, state);
    drawButtons(ctx, state);
    drawTargetInfo(ctx, state);
    drawHint(ctx);
    drawToast(ctx, state);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_END) drawEnd(ctx, state);
}

function drawBackdrop(ctx, state, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#070d24');
  grad.addColorStop(0.55, '#0a1230');
  grad.addColorStop(1, '#050914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const nebula of state.chart.nebulae) {
    const glow = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
    glow.addColorStop(0, nebula.color);
    glow.addColorStop(1, 'rgba(5, 9, 20, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
  }
  for (const star of state.chart.stars) {
    const alpha = 0.45 + 0.45 * Math.sin(now * 1.6 + star.tw);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfeaff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorlds(ctx, state, now) {
  for (let i = 0; i < state.chart.worlds.length; i += 1) {
    const world = state.chart.worlds[i];
    const selected = state.selectedIndex === i;
    if (selected) {
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(55, 200, 232, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(world.x, world.y, world.radius + RANGE.scan, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 200, 87, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.ship.x, state.ship.y);
      ctx.lineTo(world.x, world.y);
      ctx.stroke();
    }
    drawWorldBody(ctx, world, now);
    if (world.scanned) {
      ctx.fillStyle = '#37e08a';
      ctx.beginPath();
      ctx.arc(world.x + world.radius * 0.7, world.y - world.radius * 0.7, 12, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, '✓', world.x + world.radius * 0.7 - 7, world.y - world.radius * 0.7 + 6, 16, '#062014', 800);
    } else {
      const pulse = 0.6 + 0.4 * Math.sin(now * 3);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffc857';
      ctx.font = font(20, 800);
      ctx.textAlign = 'center';
      ctx.fillText('◇', world.x, world.y - world.radius - 14);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    label(ctx, world.name, world.x - world.radius, world.y + world.radius + 22, 17, world.scanned ? '#8ff0b8' : '#eaf6ff', 700);
    ctx.font = font(13, 600);
    ctx.fillStyle = '#9db8d8';
    ctx.fillText(world.kind.label, world.x - world.radius, world.y + world.radius + 40);
  }
}

function drawWorldBody(ctx, world, now) {
  const kind = world.kind;
  const glow = ctx.createRadialGradient(
    world.x - world.radius * 0.35, world.y - world.radius * 0.35, world.radius * 0.1,
    world.x, world.y, world.radius,
  );
  glow.addColorStop(0, kind.light);
  glow.addColorStop(0.45, kind.base);
  glow.addColorStop(1, kind.dark);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(world.x, world.y, world.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(world.x, world.y, world.radius, 0, Math.PI * 2);
  ctx.clip();
  if (kind.key === 'gas') {
    for (let i = 0; i < world.detail.bands.length; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 200, 0.35)' : 'rgba(120, 70, 20, 0.35)';
      ctx.fillRect(world.x - world.radius, world.y + world.detail.bands[i] - 7, world.radius * 2, 14);
    }
  } else if (kind.key === 'ice') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.beginPath();
    ctx.ellipse(world.x, world.y - world.radius * 0.78, world.radius * 0.62, world.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(world.x, world.y + world.radius * 0.78, world.radius * 0.62, world.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(world.x - world.radius * 0.7, world.y - 6);
    ctx.lineTo(world.x + world.radius * 0.6, world.y + 10);
    ctx.stroke();
  } else if (kind.key === 'lava') {
    for (const spot of world.detail.spots) {
      ctx.fillStyle = '#ff8a30';
      ctx.beginPath();
      ctx.arc(world.x + spot.dx, world.y + spot.dy, spot.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind.key === 'ocean') {
    for (const spot of world.detail.spots) {
      ctx.fillStyle = 'rgba(90, 200, 120, 0.8)';
      ctx.beginPath();
      ctx.arc(world.x + spot.dx, world.y + spot.dy, spot.r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind.key === 'ruins') {
    for (const spot of world.detail.spots) {
      ctx.fillStyle = 'rgba(220, 200, 255, 0.85)';
      ctx.fillRect(world.x + spot.dx - 4, world.y + spot.dy - 4, 8, 8);
    }
  } else {
    for (const spot of world.detail.spots) {
      ctx.fillStyle = kind.dark;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(world.x + spot.dx, world.y + spot.dy, spot.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  if (kind.key === 'gas') {
    ctx.strokeStyle = 'rgba(240, 208, 144, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(world.x, world.y, world.radius * 1.45, world.radius * 0.34, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(10, 18, 48, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(world.x, world.y, world.radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawStation(ctx, state, now) {
  const blink = 0.5 + 0.5 * Math.sin(now * 4);
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#123a5e';
  ctx.beginPath();
  ctx.arc(STATION.x, STATION.y, STATION.radius - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fd8f0';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(STATION.x + Math.cos(angle) * (STATION.radius - 6), STATION.y + Math.sin(angle) * (STATION.radius - 6));
    ctx.lineTo(STATION.x + Math.cos(angle) * (STATION.radius + 12), STATION.y + Math.sin(angle) * (STATION.radius + 12));
    ctx.stroke();
  }
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffc857';
  ctx.beginPath();
  ctx.arc(STATION.x, STATION.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  label(ctx, 'HAVEN STATION', STATION.x - 62, STATION.y + STATION.radius + 24, 16, '#eaf6ff', 800);
  ctx.font = font(13, 600);
  ctx.fillStyle = '#9db8d8';
  ctx.fillText('home · refuel · dock', STATION.x - 62, STATION.y + STATION.radius + 42);
}

function drawShip(ctx, state, now) {
  const ship = state.ship;
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ship.trail.length; i += 1) {
    const point = ship.trail[i];
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 12 + Math.sin(now * 40) * 4;
    ctx.fillStyle = '#ff9a30';
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.lineTo(-10 - flicker, 0);
    ctx.lineTo(-10, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.lineTo(-10 - flicker * 0.6, 0);
    ctx.lineTo(-10, -3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, 9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  label(ctx, 'LANTERN', ship.x - 30, ship.y - 20, 14, '#bfe8ff', 700);
}

function drawHud(ctx, state) {
  panel(ctx, 12, 10, 1256, 58);
  ctx.fillStyle = '#9db8d8';
  ctx.font = font(14, 700);
  ctx.fillText('FUEL', 28, 30);
  const fuelW = 200;
  roundRect(ctx, 28, 38, fuelW, 14, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  const fuelFrac = Math.max(0, state.fuel / 100);
  roundRect(ctx, 28, 38, fuelW * fuelFrac, 14, 7);
  ctx.fillStyle = state.fuel > 25 ? '#37e08a' : '#ff5a4a';
  ctx.fill();
  ctx.font = font(20, 800);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`${Math.ceil(state.fuel)}`, 238, 52);
  ctx.font = font(20, 800);
  ctx.fillStyle = '#ffc857';
  ctx.fillText(`CREDITS ${state.credits}`, 300, 46);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`ORE ${state.ore}`, 500, 46);
  ctx.fillStyle = '#8fd8f0';
  ctx.fillText(formatClock(state.time), 610, 46);
  ctx.fillStyle = state.surveyed === MISSION.worlds ? '#37e08a' : '#eaf6ff';
  ctx.fillText(`SURVEY ${state.surveyed}/${MISSION.worlds}`, 740, 46);
  ctx.font = font(15, 700);
  ctx.fillStyle = state.surveyed === MISSION.worlds ? '#37e08a' : '#9db8d8';
  ctx.textAlign = 'right';
  ctx.fillText(
    state.surveyed === MISSION.worlds ? 'ALL SURVEYED — DOCK AT HAVEN!' : 'Survey 6 worlds, then dock at Haven',
    1252, 46,
  );
  ctx.textAlign = 'left';
  if (state.fuel <= 0 && state.status !== STATUS_STRANDED) {
    ctx.font = font(18, 800);
    ctx.fillStyle = '#ff5a4a';
    ctx.textAlign = 'center';
    ctx.fillText(`FUEL EMPTY — STRANDED IN ${Math.max(0, Math.ceil(8 - state.strandedTimer))}s`, 640, 96);
    ctx.textAlign = 'left';
  }
}

function drawLog(ctx, state) {
  panel(ctx, 916, 78, 352, 300);
  ctx.font = font(15, 800);
  ctx.fillStyle = '#37c8e8';
  ctx.fillText('DISCOVERY LOG', 934, 104);
  ctx.strokeStyle = 'rgba(55, 200, 232, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(934, 114);
  ctx.lineTo(1250, 114);
  ctx.stroke();
  const entries = state.log.slice(-6);
  ctx.font = font(15, 600);
  let y = 138;
  for (const entry of entries) {
    const stamp = formatClock(entry.time);
    const wrapped = wrapText(ctx, `${stamp}  ${entry.text}`, 316);
    for (const line of wrapped.slice(0, 3)) {
      ctx.fillStyle = '#cfe4f8';
      ctx.fillText(line, 934, y);
      y += 19;
    }
    y += 6;
    if (y > 360) break;
  }
  if (entries.length === 0) {
    ctx.fillStyle = '#9db8d8';
    ctx.fillText('Nothing found yet — fly out and scan.', 934, 140);
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawButtons(ctx, state) {
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  const nearScan = speed <= 70 && state.chart.worlds.some((w) => !w.scanned && gapTo(state, w) <= RANGE.scan);
  const nearMine = speed <= 50 && state.chart.worlds.some((w) => w.oreLeft > 0 && gapTo(state, w) <= RANGE.mine);
  const nearDock = distance(state.ship.x, state.ship.y, STATION.x, STATION.y) - STATION.radius <= RANGE.dock;
  drawOneButton(ctx, BUTTONS.scan, 'SCAN  [E]', nearScan);
  drawOneButton(ctx, BUTTONS.mine, 'MINE  [M]', nearMine);
  drawOneButton(ctx, BUTTONS.dock, 'DOCK  [⏎]', nearDock);
}

function drawOneButton(ctx, box, text, enabled) {
  roundRect(ctx, box.x, box.y, box.w, box.h, 9);
  ctx.fillStyle = enabled ? '#1a6a8a' : 'rgba(20, 34, 64, 0.85)';
  ctx.fill();
  ctx.strokeStyle = enabled ? '#37c8e8' : 'rgba(120, 150, 190, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = font(18, 800);
  ctx.fillStyle = enabled ? '#ffffff' : '#8fa8c0';
  ctx.textAlign = 'center';
  ctx.fillText(text, box.x + box.w / 2, box.y + 30);
  ctx.textAlign = 'left';
}

function drawTargetInfo(ctx, state) {
  if (state.selectedIndex < 0) return;
  const panelY = 700;
  panel(ctx, 16, panelY, 420, 78);
  if (state.selectedIndex === -2) {
    ctx.font = font(18, 800);
    ctx.fillStyle = '#eaf6ff';
    ctx.fillText('HAVEN STATION', 32, panelY + 30);
    ctx.font = font(15, 600);
    ctx.fillStyle = '#9db8d8';
    ctx.fillText('Refuel here · dock here when all 6 worlds are surveyed.', 32, panelY + 56);
    return;
  }
  const world = state.chart.worlds[state.selectedIndex];
  const dist = Math.round(distance(state.ship.x, state.ship.y, world.x, world.y));
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  ctx.font = font(18, 800);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`${world.name} — ${world.kind.label}`, 32, panelY + 30);
  ctx.font = font(15, 600);
  ctx.fillStyle = world.scanned ? '#37e08a' : '#ffc857';
  let status;
  if (world.scanned) status = `Surveyed ✓ · ore left ${world.oreLeft}`;
  else if (gapTo(state, world) > RANGE.scan) status = `${dist} px away — fly closer to scan`;
  else if (speed > 70) status = 'In scan range — slow down, then press E';
  else status = 'SCAN READY — press E or click SCAN';
  ctx.fillText(status, 32, panelY + 56);
}

function drawHint(ctx) {
  ctx.font = font(15, 600);
  ctx.fillStyle = 'rgba(157, 184, 216, 0.9)';
  ctx.fillText('WASD / arrows — thrust · E — scan · M — mine · ENTER — dock · click a world to target it', 16, 784);
}

function drawToast(ctx, state) {
  if (state.messageTimer <= 0 || state.message === '') return;
  ctx.font = font(19, 800);
  const width = ctx.measureText(state.message).width + 36;
  panel(ctx, (VIEW.width - width) / 2, 78, width, 40);
  ctx.fillStyle = '#ffc857';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.width / 2, 105);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 7, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = font(78, 900);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('STARLIGHT SURVEY', 640, 168);
  ctx.font = font(26, 700);
  ctx.fillStyle = '#37c8e8';
  ctx.fillText('Chart six worlds. Mind your fuel. Come home.', 640, 214);
  panel(ctx, 290, 252, 700, 330);
  ctx.textAlign = 'left';
  ctx.font = font(20, 800);
  ctx.fillStyle = '#ffc857';
  ctx.fillText('HOW TO FLY', 320, 292);
  const lines = [
    'You are the survey ship LANTERN, alone in a new sector.',
    'Thrust with WASD or the arrow keys — the ship drifts, so',
    'brake early. Fuel burns while you thrust.',
    '',
    'Fly close to a world, slow down, and press E (or SCAN) to survey it.',
    'Hold steady over a world and press M (or MINE) to dig ore for credits.',
    'Dock at HAVEN STATION to refuel — it costs credits.',
    '',
    'Survey all 6 worlds, then dock at Haven to finish.',
    'Run out of fuel far from home and the Lantern is stranded.',
  ];
  ctx.font = font(19, 600);
  ctx.fillStyle = '#dfeaff';
  let y = 326;
  for (const line of lines) {
    ctx.fillText(line, 320, y);
    y += 27;
  }
  ctx.textAlign = 'center';
  roundRect(ctx, BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.w, BUTTONS.start.h, 12);
  ctx.fillStyle = '#1a6a8a';
  ctx.fill();
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = font(26, 900);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('▶  START THE SURVEY', 640, BUTTONS.start.y + 42);
  ctx.font = font(17, 600);
  ctx.fillStyle = '#9db8d8';
  ctx.fillText('or press ENTER — click a world on the chart to target it', 640, BUTTONS.start.y + 92);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(3, 7, 18, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const complete = state.status === STATUS_COMPLETE;
  ctx.textAlign = 'center';
  ctx.font = font(54, 900);
  ctx.fillStyle = complete ? '#37e08a' : '#ff5a4a';
  ctx.fillText(complete ? 'MISSION COMPLETE' : 'STRANDED', 640, 190);
  ctx.font = font(22, 700);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(
    complete
      ? 'The Lantern is home, and the sector is charted.'
      : 'The fuel ran out far from home. The stars keep your log.',
    640, 238,
  );
  panel(ctx, 390, 280, 500, 280);
  ctx.textAlign = 'left';
  const rows = [
    ['SCORE', `${state.score}`],
    ['CREDITS', `${state.credits}`],
    ['ORE MINED', `${state.ore}`],
    ['WORLDS SURVEYED', `${state.surveyed} / ${MISSION.worlds}`],
    ['MISSION TIME', formatClock(state.time)],
  ];
  ctx.font = font(22, 700);
  let y = 330;
  for (const [name, value] of rows) {
    ctx.fillStyle = '#9db8d8';
    ctx.fillText(name, 430, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(value, 850, y);
    ctx.textAlign = 'left';
    y += 44;
  }
  ctx.textAlign = 'center';
  roundRect(ctx, BUTTONS.restart.x, BUTTONS.restart.y, BUTTONS.restart.w, BUTTONS.restart.h, 12);
  ctx.fillStyle = '#1a6a8a';
  ctx.fill();
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = font(24, 900);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('↻  FLY AGAIN', 640, BUTTONS.restart.y + 40);
  ctx.font = font(17, 600);
  ctx.fillStyle = '#9db8d8';
  ctx.fillText('or press R for a new chart', 640, BUTTONS.restart.y + 88);
  ctx.textAlign = 'left';
}
