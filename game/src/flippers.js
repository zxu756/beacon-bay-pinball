// The two flippers: each swings about its pivot between a resting and a raised angle at a fixed
// angular speed, so a press snaps it up in about 30 ms and a release lets it fall back. The
// physics reads each flipper's current tip and angular speed to throw the ball.
import { FLIPPER } from './config.js';
import { FLIPPERS } from './table-layout.js';

/** A fresh flipper pair at rest. `dir` is +1 for the left flipper (tip to the right) and -1 for the right. */
export function createFlippers() {
  return FLIPPERS.map((f) => ({
    side: f.side,
    px: f.x,
    py: f.y,
    dir: f.side === 'left' ? 1 : -1,
    length: f.length ?? FLIPPER.length,
    angle: FLIPPER.restAngle,
    omega: 0,
    held: false,
  }));
}

/** Swing each flipper toward its raised or resting angle for one sub-step. */
export function swingFlippers(flippers, h) {
  for (const f of flippers) {
    const target = f.held ? FLIPPER.upAngle : FLIPPER.restAngle;
    const speed = f.held ? FLIPPER.upSpeed : FLIPPER.downSpeed;
    const before = f.angle;
    if (f.angle > target) f.angle = Math.max(target, f.angle - speed * h);
    else if (f.angle < target) f.angle = Math.min(target, f.angle + speed * h);
    // Angular speed in screen terms: a left flipper raising turns counter-clockwise.
    f.omega = (((f.angle - before) / h) * f.dir);
  }
}

/** The flipper's tip in table units. */
export function flipperTip(f) {
  return { x: f.px + f.dir * Math.cos(f.angle) * f.length, y: f.py + Math.sin(f.angle) * f.length };
}

/** How far up the flipper is, 0 at rest and 1 fully raised: the renderer lights the rubber with it. */
export function flipperLift(f) {
  return (FLIPPER.restAngle - f.angle) / (FLIPPER.restAngle - FLIPPER.upAngle);
}
