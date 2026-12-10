// Beacon Bay: every tuning number of the table in one place, so feel and scoring are tuned here,
// not scattered through the code. Units are table units (the playfield is 560 x 980), seconds and
// table units per second.

/** The canvas is drawn at this logical size and scaled to the window. */
export const VIEW = { width: 1280, height: 800 };

/** Where the playfield sits on the canvas: a cabinet view with a backglass left and a rule card right. */
export const TABLE = { width: 560, height: 980, x: 416, y: 8, scale: 0.8 };

export const PHYSICS = {
  /** One physics sub-step: small enough that the fastest ball moves less than half its radius. */
  step: 1 / 480,
  gravity: 1480,
  maxSpeed: 2700,
  ballRadius: 11,
  /** Share of speed kept off a plain rail and off a rubber. */
  railBounce: 0.38,
  rubberBounce: 0.62,
  /** Share of sliding speed lost on each contact: a ball rolls along a rail, it does not skate. */
  contactFriction: 0.015,
  /** A little rolling drag so the ball settles instead of orbiting forever. */
  drag: 0.035,
  bumperKick: 960,
  slingKick: 860,
  slingTrigger: 110,
  drainY: 992,
};

export const FLIPPER = {
  length: 80,
  pivotRadius: 13,
  tipRadius: 7,
  /** Angles below the horizontal, in radians: at rest the flipper hangs, raised it points up-field. */
  restAngle: 0.52,
  upAngle: -0.47,
  /** Raised in about 30 ms, dropped in about 60 ms: the snap the player feels. */
  upSpeed: 34,
  downSpeed: 17,
  bounce: 0.28,
};

export const PLUNGER = {
  /** Seconds of holding to pull the plunger all the way back. */
  pullTime: 0.9,
  minSpeed: 1150,
  maxSpeed: 2650,
  autoSpeed: 2200,
};

export const RAMP = {
  /** A ball slower than this up a ramp's mouth rolls back out. */
  minEntrySpeed: 640,
  rideSpeed: 980,
  exitSpeed: 420,
};

export const RULES = {
  ballsPerGame: 3,
  ballSaveSeconds: 8,
  multiballSaveSeconds: 12,
  comboWindow: 4,
  maxCombo: 5,
  maxBonusX: 6,
  extraBallAtRamps: 8,
  points: {
    bumper: 1000,
    bumperMultiball: 2500,
    sling: 250,
    laneNew: 2000,
    laneLit: 500,
    tideComplete: 25000,
    skillShot: 100000,
    target: 5000,
    lampComplete: 50000,
    spinner: 200,
    ramp: 20000,
    orbit: 15000,
    lock: 75000,
    jackpotStart: 200000,
    jackpotGrow: 25000,
    superJackpot: 1000000,
    inlane: 1000,
  },
  bonus: { ramp: 7500, orbit: 5000, lane: 1000, target: 2500, bumper: 100 },
};

export const BEST_KEY = 'beacon-bay.highscores.v1';
