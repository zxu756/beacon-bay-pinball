// Ball physics for Beacon Bay: gravity down the tilted table, fixed 1/480 s sub-steps, and every
// contact resolved as a push out plus a bounce: rails and rubbers (capsules), pop bumpers and
// slingshots that kick, drop targets, the flippers (whose surface speed throws the ball) and the
// other balls in multiball. It never rolls dice: the same inputs always give the same ball.
// It reports what the ball touched (bumper, lane, ramp mouth...) through `emit`; rules.js scores it.
import { FLIPPER, PHYSICS, RAMP } from './config.js';
import { BUMPERS, DROP_TARGETS, HARBOUR_POST, INLANES, ORBIT_SENSOR, OUTLANES, RAMPS, SLING_FACES, SPINNER, TOP_LANES } from './table-layout.js';
import { flipperTip } from './flippers.js';

/**
 * Advance every ball on the table by one sub-step of `h` seconds and resolve its contacts.
 * `world` holds rails, flippers, the drop-target states and the bumper flash timers.
 */
export function stepBalls(world, h, emit) {
  const balls = world.balls;
  for (const ball of balls) {
    if (!ball.live || ball.ride) continue;
    ball.px = ball.x;
    ball.py = ball.y;
    ball.vy += PHYSICS.gravity * h;
    const drag = 1 - PHYSICS.drag * h;
    ball.vx *= drag;
    ball.vy *= drag;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > PHYSICS.maxSpeed) {
      ball.vx *= PHYSICS.maxSpeed / speed;
      ball.vy *= PHYSICS.maxSpeed / speed;
    }
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    ball.roll += (speed * h) / ball.r;

    for (const piece of world.rails) {
      if (piece.passIfMovingUp && ball.vy < 0) continue;
      collideCapsule(ball, piece.ax, piece.ay, piece.bx, piece.by, piece.radius, piece.bounce);
    }
    for (let i = 0; i < BUMPERS.length; i += 1) {
      const b = BUMPERS[i];
      if (resolveContact(ball, b.x, b.y, b.r, PHYSICS.rubberBounce)) {
        kick(ball, PHYSICS.bumperKick);
        emit('bumper', { index: i, ball });
      }
    }
    for (const face of SLING_FACES) {
      if (collideCapsule(ball, face.ax, face.ay, face.bx, face.by, 4, PHYSICS.rubberBounce) && hit.speed > PHYSICS.slingTrigger) {
        kick(ball, PHYSICS.slingKick);
        emit('sling', { side: face.side, ball });
      }
    }
    for (let i = 0; i < DROP_TARGETS.length; i += 1) {
      if (world.targetsDown[i]) continue;
      const t = DROP_TARGETS[i];
      if (collideCapsule(ball, t.x - t.half, t.y, t.x + t.half, t.y, 4, 0.3) && hit.speed > 60) {
        emit('target', { index: i, ball });
      }
    }
    if (world.postUp) {
      const post = HARBOUR_POST;
      if (collideCapsule(ball, post.x, post.top, post.x, post.bottom, post.radius, PHYSICS.rubberBounce) && hit.speed > 150) emit('post', { ball });
    }
    for (const f of world.flippers) {
      if (collideFlipper(ball, f) && hit.speed > 260) emit('flipperHit', { side: f.side, speed: hit.speed });
    }
    senseSwitches(ball, world, emit);
    if (ball.y > PHYSICS.drainY) {
      ball.live = false;
      emit('drain', { ball });
    }
  }
  for (let i = 0; i < balls.length; i += 1) {
    for (let j = i + 1; j < balls.length; j += 1) {
      if (balls[i].live && balls[j].live && !balls[i].ride && !balls[j].ride) collideBalls(balls[i], balls[j]);
    }
  }
}

export function createBall(x, y, vx = 0, vy = 0) {
  return { x, y, vx, vy, r: PHYSICS.ballRadius, px: x, py: y, ride: null, live: true, touching: new Set(), roll: 0 };
}

const hit = { speed: 0, nx: 0, ny: 0 };

/** The point of segment ab nearest p, as its fraction t along ab. */
function nearestT(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return 0;
  return Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
}

/**
 * Resolve the ball against a round surface at (cx, cy) of `radius`, moving at (svx, svy): push it out
 * along the normal and reflect the closing speed with `bounce`, trimming the sliding speed a little.
 * Fills `hit` with the closing speed and normal; returns false when they do not touch.
 */
function resolveContact(ball, cx, cy, radius, bounce, svx = 0, svy = 0) {
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  const reach = ball.r + radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return false;
  const d = Math.sqrt(d2) || 1e-6;
  dx /= d;
  dy /= d;
  ball.x = cx + dx * reach;
  ball.y = cy + dy * reach;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * dx + rvy * dy;
  hit.nx = dx;
  hit.ny = dy;
  hit.speed = 0;
  if (vn >= 0) return true;
  const tx = (rvx - vn * dx) * (1 - PHYSICS.contactFriction);
  const ty = (rvy - vn * dy) * (1 - PHYSICS.contactFriction);
  ball.vx = tx - vn * bounce * dx + svx;
  ball.vy = ty - vn * bounce * dy + svy;
  hit.speed = -vn;
  return true;
}

/** Ball against a capsule (a segment with a radius): a rail, a rubber, a post or a target face. */
export function collideCapsule(ball, ax, ay, bx, by, radius, bounce) {
  const t = nearestT(ball.x, ball.y, ax, ay, bx, by);
  return resolveContact(ball, ax + (bx - ax) * t, ay + (by - ay) * t, radius, bounce);
}

/** Give the ball at least `speed` away from the surface it just touched: bumpers and slingshots fire. */
function kick(ball, speed) {
  const vn = ball.vx * hit.nx + ball.vy * hit.ny;
  if (vn < speed) {
    ball.vx += (speed - vn) * hit.nx;
    ball.vy += (speed - vn) * hit.ny;
  }
}

/** Ball against a flipper: a tapered capsule whose surface moves with the swing, so a snap throws the ball. */
function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const t = nearestT(ball.x, ball.y, f.px, f.py, tip.x, tip.y);
  const cx = f.px + (tip.x - f.px) * t;
  const cy = f.py + (tip.y - f.py) * t;
  const radius = FLIPPER.pivotRadius + (FLIPPER.tipRadius - FLIPPER.pivotRadius) * t;
  const svx = -f.omega * (cy - f.py);
  const svy = f.omega * (cx - f.px);
  return resolveContact(ball, cx, cy, radius, FLIPPER.bounce, svx, svy);
}

/** Two balls in multiball trade their closing speed, as equal masses do. */
function collideBalls(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach || d2 === 0) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const push = (reach - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn >= 0) return;
  const j = -vn * 0.92;
  a.vx -= j * nx;
  a.vy -= j * ny;
  b.vx += j * nx;
  b.vy += j * ny;
}

/** Report each rollover sensor once per pass, as a real switch closes once under the ball. */
function sense(ball, id, inside, emit, detail) {
  if (inside && !ball.touching.has(id)) {
    ball.touching.add(id);
    emit(detail.type, detail);
  } else if (!inside) ball.touching.delete(id);
}

/** Sensors the ball can roll over: top lanes, inlanes, outlanes, the spinner, the orbit and the ramp mouths. */
function senseSwitches(ball, world, emit) {
  for (let i = 0; i < TOP_LANES.length; i += 1) {
    const lane = TOP_LANES[i];
    sense(ball, `lane${i}`, Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r, emit, { type: 'lane', index: i, ball });
  }
  for (const s of INLANES) sense(ball, `in-${s.side}`, Math.hypot(ball.x - s.x, ball.y - s.y) < s.r, emit, { type: 'inlane', side: s.side, ball });
  for (const s of OUTLANES) sense(ball, `out-${s.side}`, Math.hypot(ball.x - s.x, ball.y - s.y) < s.r, emit, { type: 'outlane', side: s.side, ball });

  const crossedY = (y) => (ball.py - y) * (ball.y - y) <= 0 && ball.py !== ball.y;
  if (crossedY(SPINNER.ay) && ball.x > SPINNER.ax && ball.x < SPINNER.bx) {
    emit('spinner', { ball, speed: Math.abs(ball.vy) });
  }
  if ((ball.px - ORBIT_SENSOR.x) * (ball.x - ORBIT_SENSOR.x) <= 0 && ball.px !== ball.x && ball.y > ORBIT_SENSOR.top && ball.y < ORBIT_SENSOR.bottom) {
    emit(ball.vx > 0 ? 'orbit' : 'plungeOver', { ball });
  }
  for (const ramp of RAMPS) {
    const m = ramp.mouth;
    if (ball.py > m.ay && ball.y <= m.ay && ball.x > m.ax && ball.x < m.bx) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed >= RAMP.minEntrySpeed) {
        emit('rampEnter', { ball, ramp, speed });
      } else {
        ball.y = m.ay + 1;
        ball.vy = Math.abs(ball.vy) * 0.45;
        emit('rampReject', { ball, ramp });
      }
    }
  }
}
