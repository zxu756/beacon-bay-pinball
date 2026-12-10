// Ramps: a ball in a mouth rides the track, slowing on the climb; too weak and it rolls back out.
import { RAMP } from './config.js';

/** Put the ball on the ramp: from now on its speed along the track moves it, not the free physics. */
export function enterRamp(ball, ramp, entrySpeed) {
  // an off-centre ball eases onto the track's middle
  const [x0, y0] = ramp.path[0];
  ball.ride = { ramp, s: 0, speed: entrySpeed * RAMP.entryKeep, height: 0, back: false, ox: ball.x - x0, oy: ball.y - y0 };
}

/** How far up the track a ball that came in off-centre has eased onto its middle. */
export const ENTRY_EASE = 40;

/** Roll a riding ball one sub-step: 'made' into the inlane, 'rolledBack' out of the mouth, else null. */
export function rollAlongRamp(ball, h) {
  const ride = ball.ride;
  const before = pointOnRamp(ride.ramp, ride.s);
  const climbing = ride.s / before.total < RAMP.crest;
  if (ride.back) {
    ride.speed = Math.min(RAMP.maxSpeed, ride.speed + RAMP.climbDrag * h);
    ride.s -= ride.speed * h;
  } else {
    ride.speed += (climbing ? -RAMP.climbDrag : RAMP.descentPull) * h;
    ride.speed = Math.min(RAMP.maxSpeed, ride.speed);
    if (ride.speed <= 0) {
      ride.back = true;
      ride.speed = 0;
    }
    ride.s += ride.speed * h;
  }
  const p = pointOnRamp(ride.ramp, ride.s);
  const off = Math.max(0, 1 - ride.s / ENTRY_EASE);
  ball.px = ball.x;
  ball.py = ball.y;
  ball.x = p.x + ride.ox * off;
  ball.y = p.y + ride.oy * off;
  ride.height = p.height;
  ball.roll += (ride.speed * h) / ball.r;
  if (ride.back && ride.s <= 0) {
    ball.vx = 0;
    ball.vy = Math.min(ride.speed, RAMP.exitSpeed);
    ball.ride = null;
    return 'rolledBack';
  }
  if (!p.done) return null;
  const [ex, ey] = ride.ramp.exit;
  const n = Math.hypot(ex, ey);
  const out = Math.min(ride.speed * 0.5, RAMP.exitSpeed);
  ball.vx = (ex / n) * out;
  ball.vy = (ey / n) * out;
  ball.ride = null;
  // the wireform ends above the inlane: the ball falls the last bit onto the playfield
  ball.drop = RAMP.endHeight;
  ball.dropSpeed = 0;
  return 'made';
}

/** The point `s` along the ramp, with its height (share of the crest). */
export function pointOnRamp(ramp, s) {
  if (!measured.has(ramp)) measured.set(ramp, measure(ramp.path));
  const lengths = measured.get(ramp);
  const total = lengths[lengths.length - 1];
  const clamped = Math.max(0, Math.min(total, s));
  let i = 1;
  while (i < lengths.length - 1 && lengths[i] < clamped) i += 1;
  const span = lengths[i] - lengths[i - 1] || 1;
  const u = (clamped - lengths[i - 1]) / span;
  const [ax, ay] = ramp.path[i - 1];
  const [bx, by] = ramp.path[i];
  const along = clamped / total;
  return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, height: trackHeight(clamped, total), done: clamped >= total, total };
}

/** Track height at `s`: a flat lip, a quick lift over free play, a slow descent. */
export const LIP = 12;
function trackHeight(s, total) {
  const crest = RAMP.crest * total;
  if (s <= crest) return 1 - (1 - Math.max(0, s - LIP) / (crest - LIP)) ** 3.5;
  const d = (s - crest) / (total - crest);
  const end = RAMP.endHeight / RAMP.height;
  return end + (1 - end) * (1 - d * d);
}

/** Total length of a polyline, and the length up to each point. */
function measure(path) {
  const lengths = [0];
  for (let i = 1; i < path.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  return lengths;
}

const measured = new WeakMap();
