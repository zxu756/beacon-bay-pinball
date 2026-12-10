// Boot and the loop: input, 1/120 s ticks, paint (3D with WebGL, else 2D).
import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createGame, TICK, tickGame } from './game.js';
import { drawTable } from './render-table.js';
import { drawCabinet, drawCabinetBackground, drawGlassAndLockdown } from './render-cabinet.js';
import { blitTable, createCamera } from './camera.js';
import { createTable3d, drawTable3d } from './table3d.js';
import { toggleMute, wakeAudio } from './audio.js';

/** Fit the cabinet to the window at the screen's pixel density, letterboxed. */
function fitCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = Math.floor(VIEW.width * scale * ratio);
  canvas.height = Math.floor(VIEW.height * scale * ratio);
  canvas.dataset.scale = String(scale * ratio);
  glCanvas.style.width = canvas.style.width;
  glCanvas.style.height = canvas.style.height;
  glCanvas.width = canvas.width;
  glCanvas.height = canvas.height;
  glCanvas.style.display = table3d ? 'block' : 'none';
  // the glow layer: a small blurred copy of the table's brightest parts, screened over it
  glow.style.width = canvas.style.width;
  glow.style.height = canvas.style.height;
  glow.width = Math.ceil(canvas.width / 4);
  glow.height = Math.ceil(canvas.height / 4);
  glow.style.display = glCanvas.style.display;
}

function paint() {
  const s = Number(canvas.dataset.scale);
  if (table3d) {
    // the playfield's texture, then the 3D table, then the score panel and cards over it
    drawTable(camera.ctx, game, true);
    drawTable3d(table3d, game, camera.canvas, glCanvas.width, glCanvas.height);
    glowCtx.filter = 'brightness(0.62) contrast(6) blur(2px)';
    glowCtx.drawImage(glCanvas, 0, 0, glow.width, glow.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawCabinet(ctx, game);
    return;
  }
  ctx.setTransform(s, 0, 0, s, 0, 0);
  drawCabinetBackground(ctx, game);
  drawTable(camera.ctx, game);
  // a nudge shakes the whole table for a moment
  const k = game.shake.time > 0 ? game.shake.time / 0.12 : 0;
  ctx.translate(game.shake.x * k, game.shake.y * k);
  blitTable(ctx, camera);
  ctx.setTransform(s, 0, 0, s, 0, 0);
  drawGlassAndLockdown(ctx);
  drawCabinet(ctx, game);
}

function frame(now) {
  if (last === null) last = now;
  lag = Math.min(lag + (now - last) / 1000, 0.25);
  last = now;
  const presses = input.takePresses();
  if (presses.left + presses.right + presses.start > 0) wakeAudio();
  if (presses.mute > 0) toggleMute();
  // Presses wait for the next tick, so a tap between two ticks is never lost.
  for (const key of Object.keys(pending)) pending[key] += presses[key];
  while (lag >= TICK) {
    tickGame(game, input.held, pending);
    pending = { ...NO_PRESSES };
    lag -= TICK;
  }
  paint();
  requestAnimationFrame(frame);
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const game = createGame();
const camera = createCamera();
const glCanvas = document.getElementById('table3d');
const glow = document.getElementById('glow');
const glowCtx = glow.getContext('2d');
/** The 3D table when WebGL is there (?view=2d forces the flat painted view); null means 2D. */
const table3d = new URLSearchParams(window.location.search).get('view') === '2d' ? null : safely(() => createTable3d(glCanvas));

function safely(make) {
  try {
    return make();
  } catch (error) {
    console.warn('3D view unavailable, using the 2D view:', error);
    return null;
  }
}

const NO_PRESSES = { left: 0, right: 0, start: 0, pause: 0, mute: 0, nudgeLeft: 0, nudgeUp: 0, nudgeRight: 0 };
let pending = { ...NO_PRESSES };
let last = null;
let lag = 0;

window.addEventListener('resize', fitCanvas);
fitCanvas();
/** Read-only window onto the running game, for automated play-testing. */
window.beaconBay = { game };
requestAnimationFrame(frame);
