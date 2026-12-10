// The game itself: one table, its balls and flippers, and the flow of a game from the attract
// screen through three balls (plunge, play, drain, bonus count) to game over. It advances in fixed
// 1/120 s ticks, each split into four physics sub-steps, and turns the physics' switch events into
// score with rules.js and into sound with audio.js.
import { NUDGE, PHYSICS, PLUNGER, RULES } from './config.js';
import { buildRails, SHOOTER } from './table-layout.js';
import { createFlippers, swingFlippers } from './flippers.js';
import { createBall, stepBalls } from './physics.js';
import { enterRamp, rollAlongRamp } from './ramps.js';
import { bonusLines, callout, createRules, endMultiball, nudgeTiltBob, rotateLanes, scoreEvent, startBallRules, tickRules } from './rules.js';
import { loadHighScores, recordHighScore } from './highscores.js';
import { sounds } from './audio.js';

export function createGame() {
  return {
    mode: 'attract',
    time: 0,
    rules: createRules(),
    balls: [],
    flippers: createFlippers(),
    rails: buildRails(),
    targetsDown: [false, false, false, false],
    plungerPull: 0,
    pulling: false,
    autoPlunge: 0,
    shake: { x: 0, y: 0, time: 0 },
    bonus: null,
    bonusShown: 0,
    bonusClock: 0,
    highScores: loadHighScores(),
    lastRank: null,
    sound: sounds,
  };
}

/** Advance the whole game by one fixed tick. */
export function tickGame(game, held, presses) {
  game.time += TICK;
  if (presses.pause > 0 && (game.mode === 'play' || game.mode === 'paused')) game.mode = game.mode === 'play' ? 'paused' : 'play';
  if (game.mode === 'attract' || game.mode === 'over') {
    if (presses.start > 0) startGame(game);
    tickRules(game.rules, TICK);
    swingFlippers(game.flippers, TICK);
    for (const f of game.flippers) f.held = f.side === 'left' ? held.left : held.right;
    return;
  }
  if (game.mode === 'paused') return;
  if (game.mode === 'bonus') {
    game.bonusClock += TICK;
    swingFlippers(game.flippers, TICK);
    if (game.bonusClock > 0.45) {
      game.bonusClock = 0;
      game.bonusShown += 1;
      game.sound.lane();
      if (game.bonusShown > game.bonus.lines.length + 2) finishBonus(game);
    }
    return;
  }
  tickPlay(game, held, presses);
}

export function startGame(game) {
  game.rules = createRules();
  game.balls = [];
  game.autoPlunge = 0;
  game.lastRank = null;
  game.mode = 'play';
  startBallRules(game.rules);
  serveBall(game);
  callout(game.rules, 'BALL 1', 'HOLD SPACE, LET GO TO LAUNCH', 2.4, 'sea');
}

export const TICK = 1 / 120;
const SUBSTEPS = Math.round(TICK / PHYSICS.step);

/** Put a ball on the plunger, waiting for the player (or launch it at once for multiball). */
function serveBall(game, auto = false) {
  const ball = createBall(SHOOTER.x, SHOOTER.restY);
  game.balls.push(ball);
  if (auto) game.autoPlunge += 1;
  return ball;
}

/** The ball resting on the plunger, if there is one. */
function ballOnPlunger(game) {
  return game.balls.find((b) => b.live && !b.ride && b.x > 494 && b.y > SHOOTER.restY - 30 && Math.abs(b.vy) < 60);
}

function launch(game, speed) {
  const ball = ballOnPlunger(game);
  if (!ball) return false;
  ball.vy = -speed;
  ball.vx = 0;
  return true;
}

/**
 * Ball search, as real machines do it: a ball that has sat still for 2.5 s anywhere but the
 * plunger or a raised flipper gets a small kick, so the table can never hold a ball for good.
 */
function searchForStillBalls(game) {
  for (const ball of game.balls) {
    if (!ball.live || ball.ride) continue;
    const onPlunger = ball.x > 494 && ball.y > 900;
    const cradled = ball.y > 800 && ball.y < 880 && game.flippers.some((f) => f.held && Math.abs(ball.x - f.px) < 90);
    if (onPlunger || cradled || Math.hypot(ball.vx, ball.vy) > 8) {
      ball.still = 0;
      continue;
    }
    ball.still = (ball.still ?? 0) + TICK;
    if (ball.still > 2.5) {
      ball.vy = -420;
      ball.vx = ball.x < 256 ? 140 : -140;
      ball.still = 0;
    }
  }
}

/** End of a ball: count the bonus, then serve the next ball or end the game. */
function endBall(game) {
  game.mode = 'bonus';
  game.bonus = bonusLines(game.rules);
  game.bonusShown = 0;
  game.bonusClock = 0;
  for (const f of game.flippers) f.held = false;
}

function finishBonus(game) {
  const r = game.rules;
  r.score += game.bonus.total;
  if (r.extraBalls > 0) {
    r.extraBalls -= 1;
    callout(r, 'SHOOT AGAIN', 'SAME PLAYER', 2.2, 'aurora');
  } else {
    r.ball += 1;
  }
  if (r.ball > RULES.ballsPerGame) {
    game.mode = 'over';
    game.lastRank = recordHighScore(game.highScores, r.score);
    return;
  }
  game.mode = 'play';
  game.balls = [];
  game.autoPlunge = 0;
  startBallRules(r);
  serveBall(game);
  callout(r, `BALL ${r.ball}`, 'HOLD SPACE, LET GO TO LAUNCH', 2.2, 'sea');
}

/** Switch events from the physics: score them, sound them, and act on ramps and drains. */
function onEvent(game, type, detail) {
  const r = game.rules;
  const s = game.sound;
  if (type === 'rampEnter') {
    enterRamp(detail.ball, detail.ramp, detail.speed);
    s.rampUp();
    return;
  }
  if (type === 'outlane' && detail.side === 'left' && r.kickbackLit && !r.tilted) {
    // the kickback fires the ball straight back up the outlane
    detail.ball.vx = 30;
    detail.ball.vy = -1650;
    r.kickbackLit = false;
    r.spins = 0;
    r.flashes.kickback = 1.2;
    callout(r, 'KICKBACK', '15 SPINS TO RELIGHT', 1.6, 'sea');
    s.sling();
    return;
  }
  if (type === 'drain') {
    const live = game.balls.filter((b) => b.live).length;
    if (r.ballSave > 0 && !r.tilted) {
      callout(r, 'BALL SAVED', 'HERE IT COMES', 1.6, 'aurora');
      s.save();
      serveBall(game, true);
      return;
    }
    if (live === 1 && r.multiball) endMultiball(r);
    if (live === 0) {
      s.drain();
      endBall(game);
    }
    return;
  }
  const added = scoreEvent(r, type, detail);
  if (type === 'bumper') s.bumper(detail.index);
  else if (type === 'sling' || type === 'post') s.sling();
  else if (type === 'lane') s.lane();
  else if (type === 'target') s.target();
  else if (type === 'spinner') s.spinner();
  else if (type === 'flipperHit') s.flipper();
  else if (type === 'rampMade') {
    if (r.multiball && r.flashes.jackpot > 1.3) s.jackpot();
    else if (added > 0 || r.callouts.some((c) => c.title === 'LANTERN LOCKED' && c.age === 0)) s.lock();
    else s.rampMade();
  } else if (type === 'orbit') s.rampMade();
  if (r.flashes.skill > 1.1) s.skill();
  for (let i = 0; i < added; i += 1) serveBall(game, true);
}

/** Shove the cabinet: every ball on the playfield gets a push, the view shakes, the tilt bob swings. */
function nudge(game, dx, dy) {
  for (const ball of game.balls) {
    if (!ball.live || ball.ride || (ball.x > 494 && ball.y > 600)) continue;
    ball.vx += dx;
    ball.vy += dy;
  }
  game.shake = { x: Math.sign(dx) * 6, y: dy < 0 ? -5 : -2, time: 0.12 };
  if (nudgeTiltBob(game.rules)) game.sound.tilt();
}

/** One fixed tick of play: flippers, plunger, physics sub-steps, ramp rides and the rule timers. */
function tickPlay(game, held, presses) {
  const r = game.rules;
  const emit = (type, detail) => onEvent(game, type, detail);
  if (!r.tilted) {
    if (presses.nudgeLeft > 0) nudge(game, NUDGE.side, -NUDGE.lift);
    if (presses.nudgeRight > 0) nudge(game, -NUDGE.side, -NUDGE.lift);
    if (presses.nudgeUp > 0) nudge(game, 0, -NUDGE.up);
  }
  game.shake.time = Math.max(0, game.shake.time - TICK);
  // a tilted ball plays on with dead flippers until it drains
  for (const f of game.flippers) f.held = (f.side === 'left' ? held.left : held.right) && !r.tilted;
  if (presses.left > 0) {
    rotateLanes(r, -1);
    game.sound.flipper();
  }
  if (presses.right > 0) {
    rotateLanes(r, 1);
    game.sound.flipper();
  }
  // the plunger: pull while held, launch on release
  const waiting = ballOnPlunger(game);
  if (held.plunge && waiting) {
    game.pulling = true;
    game.plungerPull = Math.min(1, game.plungerPull + TICK / PLUNGER.pullTime);
  } else if (game.pulling) {
    const power = game.plungerPull;
    if (launch(game, PLUNGER.minSpeed + (PLUNGER.maxSpeed - PLUNGER.minSpeed) * power)) {
      game.sound.plunge(power);
      game.autoPlunge = Math.max(0, game.autoPlunge - 1);
      // the ball save starts with the launch, not while the ball waits on the plunger
      if (r.saveOnLaunch) {
        r.ballSave = RULES.ballSaveSeconds;
        r.saveOnLaunch = false;
      }
    }
    game.pulling = false;
    game.plungerPull = 0;
  }
  if (game.autoPlunge > 0 && waiting && !game.pulling) {
    if (launch(game, PLUNGER.autoSpeed)) {
      game.autoPlunge -= 1;
      game.sound.plunge(0.7);
    }
  }
  const world = { balls: game.balls, rails: game.rails, flippers: game.flippers, targetsDown: r.targetsDown, postUp: r.postTimer > 0 };
  const h = TICK / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i += 1) {
    swingFlippers(game.flippers, h);
    stepBalls(world, h, emit);
    for (const ball of game.balls) {
      if (ball.live && ball.ride) {
        const ramp = ball.ride.ramp;
        const result = rollAlongRamp(ball, h);
        if (result === 'made') emit('rampMade', { ball, ramp });
        else if (result === 'rolledBack') emit('rampReject', { ball, ramp });
      }
    }
  }
  game.balls = game.balls.filter((b) => b.live);
  searchForStillBalls(game);
  tickRules(r, TICK);
}
