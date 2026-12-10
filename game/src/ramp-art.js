// The two ramps as they stand off the playfield: a shadow cast at the ramp's footprint, support
// posts, the plastic climb lifted by its height with a side wall and chrome edges, and the chrome
// wireform that carries the ball back down to an inlane. A riding ball is drawn at the same lift.
import { pointOnRamp } from './ramps.js';
import { COLORS, path } from './palette.js';

/** How high a ramp lifts off the playfield at its crest, in table units, as the tilted view sees it. */
export const RAMP_LIFT = 58;

const rampSampleCache = new Map();

/** Points along a ramp every 8 units: its footprint, its height (0 to 1) and how far along it is. */
function rampSamples(ramp) {
  if (rampSampleCache.has(ramp)) return rampSampleCache.get(ramp);
  const total = pointOnRamp(ramp, 0).total;
  const samples = [];
  for (let s = 0; s <= total; s += 8) {
    const p = pointOnRamp(ramp, s);
    samples.push({ x: p.x, y: p.y, h: p.height, along: s / total, lx: p.x, ly: p.y - p.height * RAMP_LIFT });
  }
  rampSampleCache.set(ramp, samples);
  return samples;
}

/** Where a ball riding a ramp is drawn: lifted with the ramp's surface. */
export function liftedOnRamp(ball) {
  return { x: ball.x, y: ball.y - ball.ride.height * RAMP_LIFT };
}

/**
 * A ramp standing off the playfield: its shadow on the playfield, support posts, the clear plastic
 * climb with chrome edges up to the crest, then the descent as a chrome wireform to the inlane.
 * Bright while a ball rides it or a shot was just made.
 */
export function drawRamp(ctx, ramp, lit, accent) {
  const samples = rampSamples(ramp);
  const crest = samples.findIndex((p) => p.along > 0.45);
  const climb = samples.slice(0, crest + 1);
  const wire = samples.slice(crest);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the shadow it casts on the playfield, longer where it stands higher
  ctx.strokeStyle = 'rgba(0,0,10,0.32)';
  ctx.lineWidth = 24;
  ctx.beginPath();
  samples.forEach((p, n) => (n ? ctx.lineTo(p.x + 6 + p.h * 14, p.y + 8 + p.h * 10) : ctx.moveTo(p.x + 6, p.y + 8)));
  ctx.stroke();
  // support posts from the playfield up to the track
  ctx.strokeStyle = 'rgba(200,215,235,0.75)';
  ctx.lineWidth = 2.5;
  for (let n = 6; n < samples.length; n += 9) {
    const p = samples[n];
    if (p.h < 0.25) continue;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y);
    ctx.lineTo(p.lx - 10, p.ly);
    ctx.moveTo(p.x + 10, p.y);
    ctx.lineTo(p.lx + 10, p.ly);
    ctx.stroke();
  }
  // the climb: clear plastic with a raised side wall and chrome edges
  const lifted = climb.map((p) => [p.lx, p.ly]);
  // its two side walls, from the track down to the playfield, so the ramp stands up
  const foot = climb.map((p) => [p.x, p.y]);
  for (const offset of [-13, 13]) {
    const top = offsetPath(lifted, offset);
    const bottom = offsetPath(foot, offset);
    ctx.fillStyle = lit ? 'rgba(120,255,220,0.22)' : accent === COLORS.gold ? 'rgba(255,170,60,0.2)' : 'rgba(80,230,205,0.2)';
    ctx.beginPath();
    top.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let n = bottom.length - 1; n >= 0; n -= 1) ctx.lineTo(bottom[n][0], bottom[n][1]);
    ctx.closePath();
    ctx.fill();
  }
  const amber = accent === COLORS.gold;
  ctx.strokeStyle = lit ? 'rgba(40,120,110,0.95)' : amber ? 'rgba(120,64,10,0.92)' : 'rgba(8,78,84,0.92)';
  ctx.lineWidth = 30;
  path(ctx, lifted.map(([x, y]) => [x, y + 5]));
  ctx.stroke();
  if (lit) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
  }
  ctx.strokeStyle = lit ? 'rgba(150,255,225,0.7)' : amber ? 'rgba(255,178,64,0.72)' : 'rgba(80,230,205,0.6)';
  ctx.lineWidth = 26;
  path(ctx, lifted);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  path(ctx, offsetPath(lifted, -4));
  ctx.stroke();
  ctx.strokeStyle = lit ? accent : 'rgba(215,240,255,0.95)';
  ctx.lineWidth = 3.5;
  for (const offset of [-12, 12]) {
    path(ctx, offsetPath(lifted, offset));
    ctx.stroke();
  }
  // the descent: a chrome wireform, two rails with ties
  const rail = wire.map((p) => [p.lx, p.ly]);
  for (const [offset, color, width] of [[-9, '#3a4458', 6.5], [9, '#3a4458', 6.5], [-9, lit ? accent : '#f4f8ff', 3.5], [9, lit ? accent : '#f4f8ff', 3.5]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    path(ctx, offsetPath(rail, offset));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,165,190,0.75)';
  ctx.lineWidth = 1.2;
  const left = offsetPath(rail, -9);
  const right = offsetPath(rail, 9);
  for (let n = 2; n < rail.length; n += 6) {
    ctx.beginPath();
    ctx.moveTo(left[n][0], left[n][1]);
    ctx.lineTo(right[n][0], right[n][1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** A polyline shifted sideways by `d`, for the ramp's two edges. */
function offsetPath(points, d) {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const n = Math.hypot(dx, dy) || 1;
    return [p[0] - (dy / n) * d, p[1] + (dx / n) * d];
  });
}
