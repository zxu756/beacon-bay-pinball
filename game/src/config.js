// Beacon Bay: every tuning number of the table in one place, so feel and scoring are tuned here,
// not scattered through the code. Units are table units (the playfield is 560 x 980), seconds and
// table units per second.

/** The canvas is drawn at this logical size and scaled to the window. */
export const VIEW = { width: 1280, height: 800 };

/** The playfield in table units. */
export const TABLE = { width: 560, height: 980 };

/**
 * How the camera shows the table (camera.js): screen rows it spans, its centre line, how much
 * farther the top is than the flippers (0.5: the top lanes look two thirds as large), the extra
 * width of a table seen at a tilt, the offscreen canvas resolution and the band height it draws in.
 */
export const TILT = { top: 8, screenHeight: 776, centerX: 476, depth: 0.5, stretch: 1.6, resolution: 2, band: 2 };

/**
 * The 3D view (table3d.js): the lens, where the player's eye is and what it looks at, in table
 * units centred on the playfield (x right, y up, z toward the player), and the lens shift that
 * puts the table left of the score panel.
 */
export const VIEW3D = { fov: 31, eye: [0, 930, 1080], target: [0, 0, 60], shiftX: -0.27, shiftY: 0 };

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

/** A nudge: how hard the cabinet shoves every ball on the playfield. */
export const NUDGE = { side: 170, up: 210, lift: 70 };

export const PLUNGER = {
  /** Seconds of holding to pull the plunger all the way back. */
  pullTime: 0.9,
  minSpeed: 1150,
  maxSpeed: 2650,
  autoSpeed: 2200,
};

export const RAMP = {
  /** A ball slower than this at a ramp's mouth never gets onto the plastic. */
  minEntrySpeed: 640,
  /** Share of the entry speed the ball keeps on the plastic, its slowing on the climb and gain on the wireform. */
  entryKeep: 0.82,
  climbDrag: 1100,
  descentPull: 650,
  maxSpeed: 1500,
  /** Where the crest is, as a share of the track's length. */
  crest: 0.43,
  exitSpeed: 520,
};

export const RULES = {
  ballsPerGame: 3,
  ballSaveSeconds: 8,
  multiballSaveSeconds: 12,
  comboWindow: 4,
  maxCombo: 5,
  maxBonusX: 6,
  extraBallAtRamps: 8,
  spinsForKickback: 15,
  /** Seconds the harbour post stands between the flippers after T-I-D-E. */
  postSeconds: 15,
  /** Nudges inside about two seconds swing the tilt bob past its limit. */
  tiltLimit: 2.6,
  tiltSettle: 0.9,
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

export const BEST_KEY = 'beacon-bay.highscores.v3';
