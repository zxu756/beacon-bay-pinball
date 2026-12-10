// Ramps lift the ball off the playfield. A ball that enters a ramp's mouth follows the ramp's
// track (up the plastic to the lighthouse or the whale, then down the chrome wireform), losing
// speed as it climbs and gaining it as it falls: a strong shot makes it into the inlane, a weak one
// stalls short of the crest and rolls back out of the mouth.
import { RAMP } from './config.js';

/** Put the ball on the ramp: from now on its speed along the track moves it, not the free physics. */
export function enterRamp(ball, ramp, entrySpeed) {
  ball.ride = { ramp, s: 0, speed: entrySpeed * RAMP.entryKeep, height: 0, back: false };
}

/**
 * Roll a ball along its ramp for one sub-step. Gravity slows it on the climb and speeds it on the
 * wireform; a ball that stalls before the crest rolls back out of the mouth. Returns 'made' when it
 * drops into the inlane, 'rolledBack' when it falls back out, else null.
 */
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
  ball.px = ball.x;
  ball.py = ball.y;
  ball.x = p.x;
  ball.y = p.y;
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
  return 'made';
}

/** The point `s` table units along the ramp's track, with its height above the playfield (0 to 1). */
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
  return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, height: Math.sin(Math.PI * Math.min(1, along * 1.15)), done: clamped >= total, total };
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
