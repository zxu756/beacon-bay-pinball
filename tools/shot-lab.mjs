// Shot lab: runs the real game code in Node, without a browser, to map where each flipper sends
// the ball. The ball is cradled on a raised flipper, the flipper drops, and after a delay it
// flips again; the lab prints the first scoring switch each delay reaches. Used to check that
// every shot can be aimed, and to aim the autoplay bot.
//   node tools/shot-lab.mjs [left|right]
import { createGame, startGame, tickGame, TICK } from '../game/src/game.js';

const side = process.argv[2] ?? 'left';
const NONE = { left: 0, right: 0, start: 0, pause: 0, mute: 0 };

function settleCradle(game) {
  const ball = game.balls[0];
  const f = side === 'left' ? { x: 150, y: 836 } : { x: 362, y: 836 };
  ball.x = f.x;
  ball.y = f.y;
  ball.vx = 0;
  ball.vy = 0;
  const held = { left: side === 'left', right: side === 'right', plunge: false };
  for (let i = 0; i < 120; i += 1) tickGame(game, held, NONE);
  return ball;
}

function trial(delayTicks) {
  const game = createGame();
  startGame(game);
  game.rules.ballSave = 0;
  game.rules.skillLive = false;
  const ball = settleCradle(game);
  const rest = { x: Math.round(ball.x), y: Math.round(ball.y) };
  const events = [];
  const scoreBefore = game.rules.score;
  // drop the flipper, wait, then flip
  for (let i = 0; i < delayTicks; i += 1) tickGame(game, { left: false, right: false, plunge: false }, NONE);
  const at = { x: Math.round(ball.x), y: Math.round(ball.y) };
  const original = game.sound;
  let first = null;
  const probe = new Proxy(original, { get: (t, k) => (...a) => { if (!first && k !== 'flipper') first = k; return t[k]?.(...a); } });
  game.sound = probe;
  const press = side === 'left' ? { left: true, right: false, plunge: false } : { left: false, right: true, plunge: false };
  const pressCount = side === 'left' ? { ...NONE, left: 1 } : { ...NONE, right: 1 };
  for (let i = 0; i < 18; i += 1) tickGame(game, press, i === 0 ? pressCount : NONE);
  for (let i = 0; i < 240 && !first; i += 1) tickGame(game, { left: false, right: false, plunge: false }, NONE);
  const r = game.rules;
  return { delayTicks, rest, at, first: first ?? 'nothing', ramps: r.gameTally.ramps, orbits: r.gameTally.orbits, gained: r.score - scoreBefore, mode: game.mode };
}

for (let d = 0; d <= 84; d += 3) {
  const t = trial(d);
  console.log(`${side} delay ${String(Math.round(d * TICK * 1000)).padStart(3)} ms  ball at ${t.at.x},${t.at.y}  first: ${t.first}  ramps ${t.ramps} orbits ${t.orbits} +${t.gained}`);
}
