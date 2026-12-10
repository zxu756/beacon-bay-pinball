// The rules of Beacon Bay: what every switch scores and what it lights.
//  - T-I-D-E top lanes: roll through all four to raise the bonus multiplier (the flippers move the lit lanes)
//    and raise the harbour post between the flippers for 15 seconds.
//  - L-A-M-P drop targets: knock all four down to light LOCK on the Beacon ramp.
//  - Beacon ramp with LOCK lit locks a lantern; the second lantern starts STORM MULTIBALL (3 balls).
//  - In multiball the lit ramp scores the JACKPOT, which grows with every bumper; both ramps in a row: SUPER JACKPOT.
//  - Ramps and the orbit made within 4 seconds of each other chain a COMBO that multiplies their score.
//  - The skill shot: a plunge that drops through the flashing top lane scores 100,000.
//  - Eight ramps light EXTRA BALL at the orbit. Bonus counts up at the end of every ball.
//  - The Gull orbit starts the Harbor Missions (missions.js); all four light AURORA, the wizard mode.
//  - KICKBACK starts lit and kicks a ball back out of the left outlane once; 15 spinner spins relight it.
//  - Nudging (X, C, V) moves the ball but swings the tilt bob: three warnings and the ball TILTs.
import { RULES } from './config.js';
import { DROP_TARGETS, RAMPS, TOP_LANES } from './table-layout.js';
import { missionShot, startMissionAtOrbit, tickMission } from './missions.js';

export function createRules() {
  return {
    score: 0,
    ball: 1,
    extraBalls: 0,
    bonusX: 1,
    lanes: [false, false, false, false],
    skillLane: 2,
    skillLive: false,
    targetsDown: [false, false, false, false],
    targetReset: 0,
    lampBanks: 0,
    lockLit: false,
    locked: 0,
    multiball: false,
    jackpot: P.jackpotStart,
    jackpotRamp: 'whale',
    jackpots: 0,
    lastJackpotRamp: null,
    superLit: false,
    combo: 0,
    comboTimer: 0,
    extraBallLit: false,
    extraBallGiven: false,
    mission: null,
    missionsDone: [false, false, false, false],
    aurora: 0,
    auroraShots: 0,
    postTimer: 0,
    kickbackLit: true,
    spins: 0,
    tiltBob: 0,
    tiltWarnings: 0,
    tilted: false,
    ballSave: 0,
    tally: { ramps: 0, orbits: 0, lanes: 0, targets: 0, bumpers: 0 },
    gameTally: { ramps: 0, orbits: 0, jackpots: 0, combos: 0, bestCombo: 0 },
    callouts: [],
    popups: [],
    flashes: {},
  };
}

/**
 * Score one switch event from the physics. Returns how many new balls the event adds (multiball),
 * so the game can plunge them.
 */
export function scoreEvent(rules, type, detail) {
  const ball = detail.ball;
  if (rules.tilted) return 0;
  switch (type) {
    case 'bumper': {
      if ((rules.flashes[`bumper${detail.index}`] ?? 0) > 0.25) return 0;
      rules.tally.bumpers += 1;
      award(rules, rules.multiball ? P.bumperMultiball : P.bumper, ball.x, ball.y - 18);
      if (rules.multiball) rules.jackpot += P.jackpotGrow / 5;
      flash(rules, `bumper${detail.index}`, 0.3);
      missionShot(rules, 'bumper', detail.index, FX);
      return 0;
    }
    case 'sling':
      award(rules, P.sling);
      flash(rules, `sling-${detail.side}`, 0.18);
      return 0;
    case 'lane':
      lightLane(rules, detail.index, ball);
      return 0;
    case 'inlane':
      award(rules, P.inlane, ball.x, ball.y - 16);
      flash(rules, `inlane-${detail.side}`, 0.6);
      return 0;
    case 'outlane':
      flash(rules, `outlane-${detail.side}`, 0.8);
      return 0;
    case 'target':
      dropTarget(rules, detail.index);
      return 0;
    case 'spinner': {
      const spins = Math.max(1, Math.round(detail.speed / 90));
      award(rules, P.spinner * spins);
      flash(rules, 'spinner', Math.min(1.2, spins * 0.08));
      rules.spins += spins;
      if (!rules.kickbackLit && rules.spins >= RULES.spinsForKickback) {
        rules.kickbackLit = true;
        rules.spins = 0;
        callout(rules, 'KICKBACK LIT', 'THE LEFT OUTLANE IS COVERED', 2, 'sea');
      }
      return 0;
    }
    case 'orbit':
      makeOrbit(rules, 280, 70);
      return 0;
    case 'rampMade': {
      // the ramp's score floats up from its crest, above the playfield, not over the inlane
      const ramp = detail.ramp;
      const crest = ramp.path[3];
      return makeRamp(rules, ramp, crest[0] + (ramp.id === 'beacon' ? 30 : -30), crest[1] - 34);
    }
    default:
      return 0;
  }
}

const P = RULES.points;

/** Add points (times nothing: multipliers are applied by the caller) and float them where they were won. */
function award(rules, points, x, y, label) {
  rules.score += points;
  // only scores worth reading float up: small switch points would only hide the shots
  if (x === undefined || (points < 10000 && label === undefined)) return;
  // a popup landing on a fresh one stacks above it, so two scores never print over each other
  let top = y;
  for (let pass = 0; pass < 3; pass += 1) {
    for (const p of rules.popups) {
      const shown = p.y - p.age * 40;
      if (Math.abs(p.x - x) < 70 && Math.abs(shown - top) < 24) top = shown - 26;
    }
  }
  rules.popups.push({ text: label ?? points.toLocaleString('en-US'), x, y: top, age: 0 });
}

/** Call-outs that cut in at once: the moments a player must not miss. */
const URGENT = new Set(['STORM MULTIBALL', 'JACKPOT', 'SUPER JACKPOT', 'EXTRA BALL', 'TILT', 'DANGER', 'BALL SAVED', 'SKILL SHOT']);

/**
 * A message for the score display, shown for `seconds`. Urgent ones replace whatever is showing;
 * the rest queue, at most three deep, so the display never runs behind the game.
 */
export function callout(rules, title, detail = '', seconds = 2.2, tone = 'gold') {
  const message = { title, detail, seconds, age: 0, tone };
  if (URGENT.has(title)) {
    rules.callouts = [message, ...rules.callouts.slice(1).filter((c) => URGENT.has(c.title))];
    return;
  }
  rules.callouts.push(message);
  while (rules.callouts.length > 3) rules.callouts.splice(1, 1);
}

function flash(rules, key, seconds = 0.35) {
  rules.flashes[key] = seconds;
}

/** The helpers missions.js scores and announces with. */
const FX = { award, callout, flash };

/** A ramp or the orbit made: chain the combo and return its multiplier. */
function chainCombo(rules) {
  rules.combo = rules.comboTimer > 0 ? Math.min(RULES.maxCombo, rules.combo + 1) : 1;
  rules.comboTimer = RULES.comboWindow;
  if (rules.combo > 1) {
    rules.gameTally.combos += 1;
    rules.gameTally.bestCombo = Math.max(rules.gameTally.bestCombo, rules.combo);
  }
  return rules.combo;
}

/** Each flipper press slides the lit top lanes one place, so a player can line up the gaps. */
export function rotateLanes(rules, direction) {
  const lanes = rules.lanes;
  if (direction < 0) lanes.push(lanes.shift());
  else lanes.unshift(lanes.pop());
}

function lightLane(rules, index, ball) {
  const lane = TOP_LANES[index];
  if (rules.skillLive) {
    rules.skillLive = false;
    if (index === rules.skillLane) {
      award(rules, P.skillShot, lane.x, lane.y + 30, 'SKILL SHOT 100,000');
      callout(rules, 'SKILL SHOT', '100,000', 2.4, 'aurora');
      flash(rules, 'skill', 1.2);
    }
  }
  if (rules.lanes[index]) {
    award(rules, P.laneLit, lane.x, lane.y + 26);
  } else {
    rules.lanes[index] = true;
    rules.tally.lanes += 1;
    award(rules, P.laneNew, lane.x, lane.y + 26);
  }
  flash(rules, `lane${index}`);
  if (rules.lanes.every(Boolean)) {
    rules.lanes = [false, false, false, false];
    rules.bonusX = Math.min(RULES.maxBonusX, rules.bonusX + 1);
    award(rules, P.tideComplete * rules.bonusX, 258, 170, `TIDE ${rules.bonusX}X`);
    callout(rules, 'HIGH TIDE', `BONUS ${rules.bonusX}X · HARBOUR POST UP`, 2.2, 'sea');
    flash(rules, 'tide', 1);
    rules.postTimer = RULES.postSeconds;
  }
  return ball;
}

function dropTarget(rules, index) {
  if (rules.targetsDown[index]) return;
  rules.targetsDown[index] = true;
  rules.tally.targets += 1;
  const t = DROP_TARGETS[index];
  award(rules, P.target, t.x, t.y + 24);
  flash(rules, `target${index}`);
  if (rules.targetsDown.every(Boolean)) {
    rules.lampBanks += 1;
    award(rules, P.lampComplete * rules.lampBanks, 258, 470, `LAMP ${(P.lampComplete * rules.lampBanks).toLocaleString('en-US')}`);
    if (!rules.multiball) {
      rules.lockLit = true;
      callout(rules, 'LAMP LIT', 'SHOOT THE BEACON RAMP TO LOCK', 2.6, 'gold');
    }
    rules.targetReset = 1.6;
    flash(rules, 'lamp', 1.2);
  }
}

/** What a made ramp is worth, and what it starts: locks, multiball, jackpots. Returns balls to add. */
function makeRamp(rules, ramp, x, y) {
  rules.tally.ramps += 1;
  rules.gameTally.ramps += 1;
  const combo = chainCombo(rules);
  let added = 0;
  flash(rules, ramp.id, 0.9);
  missionShot(rules, 'ramp', ramp.id, FX, x, y - 26);
  if (rules.multiball) {
    const value = rules.jackpot;
    if (ramp.id === rules.jackpotRamp) {
      if (rules.superLit) {
        award(rules, P.superJackpot, x, y, 'SUPER JACKPOT');
        callout(rules, 'SUPER JACKPOT', P.superJackpot.toLocaleString('en-US'), 3, 'aurora');
        rules.superLit = false;
      } else {
        award(rules, value, x, y, `JACKPOT ${value.toLocaleString('en-US')}`);
        callout(rules, 'JACKPOT', value.toLocaleString('en-US'), 2.6, 'aurora');
      }
      rules.jackpots += 1;
      rules.gameTally.jackpots += 1;
      rules.superLit = rules.jackpots % 2 === 0;
      rules.jackpotRamp = ramp.id === 'whale' ? 'beacon' : 'whale';
      rules.jackpot += P.jackpotGrow * 2;
      flash(rules, 'jackpot', 1.4);
      return 0;
    }
  }
  award(rules, P.ramp * combo, x, y, combo > 1 ? `${combo}X COMBO ${(P.ramp * combo).toLocaleString('en-US')}` : undefined);
  if (combo > 1) callout(rules, `${combo}X COMBO`, ramp.name, 1.6, 'sea');
  if (ramp.id === 'beacon' && rules.lockLit && !rules.multiball) {
    rules.locked += 1;
    rules.lockLit = false;
    rules.targetsDown = [false, false, false, false];
    award(rules, P.lock * rules.locked, x, y + 28);
    if (rules.locked >= 2) {
      rules.multiball = true;
      rules.locked = 0;
      rules.jackpotRamp = 'whale';
      rules.ballSave = RULES.multiballSaveSeconds;
      callout(rules, 'STORM MULTIBALL', 'JACKPOTS ARE LIT', 3.2, 'storm');
      flash(rules, 'storm', 3);
      added = 2;
    } else {
      callout(rules, 'LANTERN LOCKED', 'ONE MORE FOR STORM MULTIBALL', 2.4, 'gold');
    }
  }
  if (!rules.extraBallGiven && !rules.extraBallLit && rules.gameTally.ramps >= RULES.extraBallAtRamps) {
    rules.extraBallLit = true;
    callout(rules, 'EXTRA BALL LIT', 'SHOOT THE GULL ORBIT', 2.4, 'gold');
  }
  return added;
}

function makeOrbit(rules, x, y) {
  rules.tally.orbits += 1;
  rules.gameTally.orbits += 1;
  const combo = chainCombo(rules);
  award(rules, P.orbit * combo, x, y, combo > 1 ? `${combo}X COMBO ${(P.orbit * combo).toLocaleString('en-US')}` : undefined);
  flash(rules, 'orbit', 0.9);
  if (rules.extraBallLit) {
    rules.extraBallLit = false;
    rules.extraBallGiven = true;
    rules.extraBalls += 1;
    callout(rules, 'EXTRA BALL', 'SHOOT AGAIN', 2.6, 'aurora');
  } else if (combo > 1) {
    callout(rules, `${combo}X COMBO`, 'GULL ORBIT', 1.6, 'sea');
  }
  if (!startMissionAtOrbit(rules, FX)) missionShot(rules, 'orbit', 'orbit', FX, x, y + 26);
}

/** Timers that run down every frame: combo window, ball save, flashes, popups and callouts. */
export function tickRules(rules, dt) {
  tickMission(rules, dt, FX);
  rules.tiltBob = Math.max(0, rules.tiltBob - dt * RULES.tiltSettle);
  rules.comboTimer = Math.max(0, rules.comboTimer - dt);
  if (rules.comboTimer === 0) rules.combo = 0;
  rules.ballSave = Math.max(0, rules.ballSave - dt);
  rules.postTimer = Math.max(0, rules.postTimer - dt);
  if (rules.targetReset > 0) {
    rules.targetReset -= dt;
    if (rules.targetReset <= 0) rules.targetsDown = [false, false, false, false];
  }
  for (const key of Object.keys(rules.flashes)) {
    rules.flashes[key] -= dt;
    if (rules.flashes[key] <= 0) delete rules.flashes[key];
  }
  for (const p of rules.popups) p.age += dt;
  rules.popups = rules.popups.filter((p) => p.age < 1.1);
  if (rules.callouts.length > 0) {
    rules.callouts[0].age += dt;
    if (rules.callouts[0].age > rules.callouts[0].seconds) rules.callouts.shift();
  }
}

/** Multiball ends when one ball is left: the jackpots go dark and the lanterns must be lit again. */
export function endMultiball(rules) {
  rules.multiball = false;
  rules.superLit = false;
  rules.jackpot = P.jackpotStart;
  callout(rules, 'THE STORM PASSES', `${rules.jackpots} JACKPOTS`, 2.2, 'sea');
}

/** The end-of-ball bonus, line by line, already multiplied. */
export function bonusLines(rules) {
  const b = RULES.bonus;
  const t = rules.tally;
  const lines = [
    ['RAMPS', t.ramps, t.ramps * b.ramp],
    ['ORBITS', t.orbits, t.orbits * b.orbit],
    ['LANES', t.lanes, t.lanes * b.lane],
    ['TARGETS', t.targets, t.targets * b.target],
    ['BUOYS', t.bumpers, t.bumpers * b.bumper],
  ];
  const base = lines.reduce((sum, line) => sum + line[2], 0);
  return { lines, base, multiplier: rules.bonusX, total: rules.tilted ? 0 : base * rules.bonusX };
}

/**
 * A nudge swings the tilt bob; it settles back over time. A swing past the limit is a warning,
 * and the third warning tilts the ball: flippers dead, no more scoring, no bonus.
 */
export function nudgeTiltBob(rules) {
  rules.tiltBob += 1;
  if (rules.tiltBob < RULES.tiltLimit) return false;
  rules.tiltBob = 0.6;
  rules.tiltWarnings += 1;
  if (rules.tiltWarnings >= 3) {
    rules.tilted = true;
    rules.multiball = false;
    rules.mission = null;
    rules.aurora = 0;
    callout(rules, 'TILT', 'BALL LOST, NO BONUS', 3, 'storm');
    return true;
  }
  callout(rules, 'DANGER', `TILT WARNING ${rules.tiltWarnings} OF 2`, 1.4, 'storm');
  return false;
}

/** Reset what a new ball starts with; the score, locks and extra balls carry over. */
export function startBallRules(rules) {
  rules.postTimer = 0;
  rules.mission = null;
  rules.aurora = 0;
  rules.tiltBob = 0;
  rules.tiltWarnings = 0;
  rules.tilted = false;
  rules.tally = { ramps: 0, orbits: 0, lanes: 0, targets: 0, bumpers: 0 };
  rules.bonusX = 1;
  rules.combo = 0;
  rules.comboTimer = 0;
  rules.ballSave = 0;
  rules.saveOnLaunch = true;
  rules.skillLive = true;
  rules.skillLane = (rules.ball * 3 + rules.score) % TOP_LANES.length;
}

export { RAMPS };
