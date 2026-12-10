// Trap finder: drops balls from a grid of points over the whole playfield, with a spread of
// starting speeds, and lets them run for 12 s with the flippers down. Every ball should drain;
// any that comes to rest somewhere else is a trap in the table's geometry, printed with its spot.
//   node tools/trap-finder.mjs
import { createGame, startGame, tickGame } from '../game/src/game.js';
import { SLING_LEFT, SLING_RIGHT } from '../game/src/table-layout.js';

/** True when (x, y) lies inside the triangle: a start point in solid plastic is not a real drop. */
function inside(tri, x, y) {
  const s = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const d = [s(tri[0], tri[1]), s(tri[1], tri[2]), s(tri[2], tri[0])];
  return d.every((v) => v >= 0) || d.every((v) => v <= 0);
}

/** A start that already overlaps a rail or sits inside a slingshot is skipped. */
function clear(game, x, y) {
  if (inside(SLING_LEFT, x, y) || inside(SLING_RIGHT, x, y)) return false;
  return game.rails.every((p) => {
    const dx = p.bx - p.ax;
    const dy = p.by - p.ay;
    const t = Math.max(0, Math.min(1, ((x - p.ax) * dx + (y - p.ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - p.ax - dx * t, y - p.ay - dy * t) > p.radius + 12;
  });
}

const OFF = { left: false, right: false, plunge: false };
const NONE = { left: 0, right: 0, start: 0, pause: 0, mute: 0 };
const traps = new Map();
let runs = 0;
for (let x = 40; x <= 480; x += 20) {
  for (let y = 60; y <= 880; y += 40) {
    for (const [vx, vy] of [[0, 0], [400, -300], [-400, -300], [0, 600]]) {
      const game = createGame();
      startGame(game);
      game.rules.ballSave = 0;
      if (!clear(game, x, y)) continue;
      const ball = game.balls[0];
      Object.assign(ball, { x, y, vx, vy });
      runs += 1;
      for (let t = 0; t < 120 * 12 && game.mode === 'play'; t += 1) tickGame(game, OFF, NONE);
      if (game.mode === 'play' && ball.live && !(ball.x > 494 && ball.y > 900)) {
        const key = `${Math.round(ball.x / 10) * 10},${Math.round(ball.y / 10) * 10}`;
        traps.set(key, (traps.get(key) ?? 0) + 1);
      }
    }
  }
}
console.log(`${runs} drops; resting spots other than the drain and the plunger:`);
for (const [spot, n] of [...traps].sort((a, b) => b[1] - a[1])) console.log(`  ${spot}  x${n}`);
