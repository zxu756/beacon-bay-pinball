// The playfield geometry (x right, y toward the drain): physics hits it, renderers draw it.
import { PHYSICS } from './config.js';

/** Every fixed collision piece; drop targets and flippers move, so they live elsewhere. */
export function buildRails() {
  const pieces = [
    ...rail(topArc(), 2, 'rail', 26, [280, 270]),
    ...rail(OUTER_LEFT, 2, 'rail', 26, [256, 600]),
    ...rail(ORBIT_GUIDE, 5, 'rail', 16),
    ...rail(SHOOTER_OUTER, 2, 'rail', 26, [256, 600]),
    ...rail(SHOOTER_DIVIDER, 3, 'rail', 16),
    ...rail(SHOOTER_FLOOR, 2, 'rail', 16, [516, 900]),
    ...rail(INLANE_LEFT, 4, 'rail', 16),
    ...rail(INLANE_RIGHT, 4, 'rail', 16),
    ...rail([SLING_LEFT[0], SLING_LEFT[1], SLING_LEFT[2]], 4, 'rubber', 13, null, 'sling'),
    ...rail([SLING_RIGHT[0], SLING_RIGHT[1], SLING_RIGHT[2]], 4, 'rubber', 13, null, 'sling'),
  ];
  // a ramp's first wall, under its plastic, stands lower
  for (const ramp of RAMPS) ramp.walls.forEach(([a, b], i) => pieces.push(...rail([a, b], 4, 'rail', i === 0 ? 12 : 20, null, 'ramp')));
  for (const x of LANE_POSTS) pieces.push(...rail([[x, LANE_TOP], [x, LANE_BOTTOM]], 5, 'rubber', 18));
  const gate = SHOOTER.gate;
  pieces.push({ ax: gate.ax, ay: gate.ay, bx: gate.bx, by: gate.by, radius: 2, kind: 'gate', bounce: 0.2, passIfMovingUp: true });
  return pieces;
}

/** The playfield's centre line: left and right halves mirror around it below the ramps. */
export const CENTER_X = 256;

const mirror = (points) => points.map(([x, y]) => [2 * CENTER_X - x, y]);

/** Capsules along the points, one per run; the 3D view draws each as itself, `height` tall. */
function rail(points, radius, kind, height, inside = null, part = null) {
  const pieces = [];
  for (let i = 0; i + 1 < points.length; i += 1) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    pieces.push({ ax, ay, bx, by, radius, kind, height, inside, part, bounce: kind === 'rubber' ? PHYSICS.rubberBounce : PHYSICS.railBounce });
  }
  return pieces;
}

/** The top of the cabinet: a half circle from the left wall over to the shooter lane. */
function topArc() {
  const points = [];
  const cx = 280;
  const cy = 270;
  const r = 260;
  for (let i = 0; i <= 28; i += 1) {
    const t = (Math.PI * i) / 28;
    points.push([cx - r * Math.cos(t), cy - r * Math.sin(t)]);
  }
  return points;
}

export const OUTER_LEFT = [[20, 270], [20, 500], [22, 560], [40, 600], [84, 626], [30, 700], [22, 730], [22, 1000]];
export const ORBIT_GUIDE = [[62, 300], [62, 500]];
export const SHOOTER_OUTER = [[540, 270], [540, 1000]];
export const SHOOTER_DIVIDER = [[492, 342], [492, 1000]];
export const SHOOTER_FLOOR = [[494, 950], [540, 950]];
export const INLANE_LEFT = [[60, 735], [60, 800], [160, 850]];
export const INLANE_RIGHT = mirror(INLANE_LEFT);
export const SLING_LEFT = [[104, 700], [104, 782], [150, 806]];
export const SLING_RIGHT = mirror(SLING_LEFT);
export const LANE_POSTS = [166, 212, 258, 304, 350];
export const LANE_TOP = 92;
export const LANE_BOTTOM = 148;

/** Beacon ramp on the left and Whale ramp on the right: mouth walls, the sensor line and the ride. */
export const RAMPS = [
  {
    id: 'beacon',
    name: 'BEACON RAMP',
    walls: [[[62, 378], [126, 398]], [[126, 398], [152, 522]]],
    mouth: { ax: 64, ay: 432, bx: 131, by: 432 },
    path: [[90, 430], [88, 320], [100, 232], [128, 172], [110, 136], [72, 150], [46, 222], [40, 400], [40, 620], [56, 700], [80, 746]],
    exit: [0.28, 1],
  },
  {
    id: 'whale',
    name: 'WHALE RAMP',
    walls: [[[490, 378], [436, 398]], [[436, 398], [436, 522]]],
    mouth: { ax: 438, ay: 432, bx: 490, by: 432 },
    path: [[463, 430], [462, 330], [450, 246], [420, 190], [446, 150], [498, 168], [516, 250], [516, 640], [492, 702], [432, 746]],
    exit: [-0.28, 1],
  },
];

export const BUMPERS = [
  { x: 204, y: 234, r: 30 },
  { x: 312, y: 234, r: 30 },
  { x: 258, y: 316, r: 30 },
];

/** L-A-M-P: four drop targets across the centre, below the buoy bumpers. */
export const DROP_TARGETS = ['L', 'A', 'M', 'P'].map((letter, i) => ({ letter, x: 222 + i * 24, y: 440, half: 11 }));

/** T-I-D-E: the four rollover lanes at the top, between the lane posts. */
export const TOP_LANES = ['T', 'I', 'D', 'E'].map((letter, i) => ({ letter, x: (LANE_POSTS[i] + LANE_POSTS[i + 1]) / 2, y: 122, r: 12 }));

export const INLANES = [{ side: 'left', x: 80, y: 770, r: 12 }, { side: 'right', x: 432, y: 770, r: 12 }];
export const OUTLANES = [{ side: 'left', x: 41, y: 820, r: 13 }, { side: 'right', x: 472, y: 820, r: 13 }];

/** The spinner hangs across the orbit lane; the orbit is made when a ball crosses the top going right. */
export const SPINNER = { ax: 22, ay: 452, bx: 60, by: 452 };
export const ORBIT_SENSOR = { x: 280, top: 6, bottom: 84 };

export const FLIPPERS = [
  { side: 'left', x: 168, y: 866 },
  { side: 'right', x: 2 * CENTER_X - 168, y: 866 },
];

/** The harbour post: a rubber post that rises between the flippers for a while after T-I-D-E. */
export const HARBOUR_POST = { x: 256, top: 896, bottom: 918, radius: 6 };

/** The plunger lane: where a new ball waits and the one-way gate that keeps play out of it. */
export const SHOOTER = { x: 516, restY: 950 - PHYSICS.ballRadius, gate: { ax: 540, ay: 298, bx: 492, by: 342 } };

/** The kicking face of each slingshot: the long side that faces up-field toward the flippers. */
export const SLING_FACES = [
  { side: 'left', ax: SLING_LEFT[0][0], ay: SLING_LEFT[0][1], bx: SLING_LEFT[2][0], by: SLING_LEFT[2][1] },
  { side: 'right', ax: SLING_RIGHT[0][0], ay: SLING_RIGHT[0][1], bx: SLING_RIGHT[2][0], by: SLING_RIGHT[2][1] },
];

/** Toys stand only where no ball goes: the lighthouse outside the arch, the boat and lamps on the apron. */
export const SCENERY = {
  lighthouse: { x: 42, y: 92, r: 16, top: 88 },
  apron: { x0: 24, x1: 489, y0: 935, y1: 1003, top: 24 },
  boat: { x: 96, y: 970 },
  lamps: [394, 420, 446].map((x) => ({ x, y: 966 })),
};

export { topArc };
