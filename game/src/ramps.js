// Ramps lift the ball off the playfield: once a ball enters a ramp's mouth fast enough it rides
// the ramp's track (up to the lighthouse or the whale, then down the wireform) at a steady speed,
// drawn above everything else, and drops into an inlane to feed a flipper.
import { RAMP } from './config.js';

/** Total length of a polyline, and the length up to each point. */
function measure(path) {
  const lengths = [0];
  for (let i = 1; i < path.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  return lengths;
}

const measured = new WeakMap();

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

/** Put the ball on the ramp: from now on the ride moves it, not the physics. */
export function startRide(ball, ramp, entrySpeed) {
  ball.ride = { ramp, s: 0, speed: Math.max(RAMP.rideSpeed, entrySpeed * 0.7), height: 0 };
}

/** Move a riding ball along its track; when it reaches the end, drop it into the inlane. Returns true on the drop. */
export function advanceRide(ball, h) {
  const ride = ball.ride;
  ride.s += ride.speed * h;
  const p = pointOnRamp(ride.ramp, ride.s);
  ball.px = ball.x;
  ball.py = ball.y;
  ball.x = p.x;
  ball.y = p.y;
  ride.height = p.height;
  ball.roll += (ride.speed * h) / ball.r;
  if (!p.done) return false;
  const [ex, ey] = ride.ramp.exit;
  const n = Math.hypot(ex, ey);
  ball.vx = (ex / n) * RAMP.exitSpeed;
  ball.vy = (ey / n) * RAMP.exitSpeed;
  ball.ride = null;
  return true;
}
