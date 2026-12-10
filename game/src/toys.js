// The things that stand up off the playfield and move or light: slingshots, the buoy pop bumpers,
// the flippers, the ball, the plunger, the two ramps (plastic climb, chrome wireform descent) and
// the lighthouse and whale that stand at the ramps' crests.
import { FLIPPER } from './config.js';
import { SHOOTER } from './table-layout.js';
import { flipperLift, flipperTip } from './flippers.js';
import { pointOnRamp } from './ramps.js';
import { COLORS, path } from './palette.js';

/** A slingshot: a white plastic triangle with a coral rubber on its kicking face. */
export function drawSling(ctx, points, flashing) {
  const lifted = points.map(([x, y]) => [x, y - 10]);
  ctx.save();
  ctx.lineJoin = 'round';
  // shadow and the plastic's side walls, standing 10 units off the playfield
  ctx.fillStyle = 'rgba(0,0,10,0.45)';
  path(ctx, points.map(([x, y]) => [x + 5, y + 6]));
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % 3];
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(b[0], b[1] - 10);
    ctx.lineTo(a[0], a[1] - 10);
    ctx.closePath();
    ctx.fillStyle = flashing ? '#d8a13a' : '#9fa9bf';
    ctx.fill();
  }
  // the top plastic: a lit insert under clear plastic
  path(ctx, lifted);
  ctx.closePath();
  const [a, b, c] = lifted;
  const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
  g.addColorStop(0, flashing ? '#fff7d0' : '#f4f7ff');
  g.addColorStop(1, flashing ? '#ffd36a' : '#c9d3ea');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = flashing ? COLORS.gold : 'rgba(255,93,108,0.55)';
  ctx.beginPath();
  ctx.moveTo(a[0] + (c[0] - a[0]) * 0.22 + 4, a[1] + (c[1] - a[1]) * 0.22);
  ctx.lineTo(a[0] + (c[0] - a[0]) * 0.78 + 4, a[1] + (c[1] - a[1]) * 0.78);
  ctx.lineTo((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3);
  ctx.closePath();
  ctx.fill();
  // the rubber ring around it, its kicking face thicker
  ctx.strokeStyle = '#2a0b12';
  ctx.lineWidth = 9;
  path(ctx, lifted);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = flashing ? '#ffe08a' : COLORS.coral;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/** A buoy pop bumper: red-and-white cap, coral skirt, and a flash when it fires. */
export function drawBumper(ctx, base, flashing, index) {
  const lift = 12;
  const b = { x: base.x, y: base.y - lift, r: base.r };
  ctx.save();
  // the bumper's body: a short cylinder standing on the playfield
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(base.x + 4, base.y + 6, base.r + 2, base.r, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createLinearGradient(base.x - base.r, 0, base.x + base.r, 0);
  body.addColorStop(0, '#7d1f2c');
  body.addColorStop(0.45, flashing ? '#ffcf6a' : '#e2e8f4');
  body.addColorStop(1, '#5b1620');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(base.x, base.y, base.r, 0, Math.PI);
  ctx.lineTo(base.x - base.r, b.y);
  ctx.arc(b.x, b.y, b.r, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flashing ? COLORS.gold : '#c43a4b';
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  // chrome ring round the cap
  const rim = ctx.createLinearGradient(b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r);
  rim.addColorStop(0, '#ffffff');
  rim.addColorStop(0.5, '#8d98ad');
  rim.addColorStop(1, '#e8eef8');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  if (flashing) {
    const halo = ctx.createRadialGradient(b.x, b.y, b.r * 0.5, b.x, b.y, b.r * 2.2);
    halo.addColorStop(0, 'rgba(255,214,110,0.8)');
    halo.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const cap = ctx.createRadialGradient(b.x - 6, b.y - 7, 2, b.x, b.y, b.r * 0.78);
  cap.addColorStop(0, '#ffffff');
  cap.addColorStop(1, flashing ? '#ffe08a' : '#dfe6f2');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 0.74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flashing ? '#ff7a3c' : '#d9414e';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.arc(b.x, b.y, b.r * 0.74, (i * Math.PI) / 2 + 0.2, (i * Math.PI) / 2 + Math.PI / 4 + 0.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#1b2440';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flashing ? COLORS.gold : 'rgba(255,201,74,0.6)';
  ctx.font = 'bold 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(index + 1), b.x, b.y + 0.5);
  ctx.restore();
}

/** A flipper: tapered white bat with a coral rubber that glows while it is raised. */
export function drawFlipper(ctx, f) {
  const tip = flipperTip(f);
  const lift = flipperLift(f);
  const angle = Math.atan2(tip.y - f.py, tip.x - f.px);
  const len = FLIPPER.length;
  const outline = (c) => {
    c.beginPath();
    c.arc(0, 0, FLIPPER.pivotRadius, Math.PI / 2, -Math.PI / 2);
    c.lineTo(len, -FLIPPER.tipRadius);
    c.arc(len, 0, FLIPPER.tipRadius, -Math.PI / 2, Math.PI / 2);
    c.closePath();
  };
  // the flipper's side wall, seen because the table tilts toward the player
  ctx.save();
  ctx.translate(f.px, f.py + 5);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  outline(ctx);
  ctx.fillStyle = '#8c8a83';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(f.px, f.py);
  ctx.rotate(angle);
  outline(ctx);
  const body = ctx.createLinearGradient(0, -FLIPPER.pivotRadius, 0, FLIPPER.pivotRadius);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.55, '#ece6d8');
  body.addColorStop(1, '#bdb6a6');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = lift > 0.5 ? COLORS.gold : COLORS.coral;
  ctx.stroke();
  ctx.fillStyle = '#9aa7c2';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The chrome ball, with its shadow; `height` lifts it toward the viewer on a ramp. */
export function drawBall(ctx, ball, height = 0) {
  const r = ball.r * (1 + height * 0.22);
  ctx.save();
  // a fast ball leaves a short streak behind it
  const speed = Math.hypot(ball.vx, ball.vy);
  if (!ball.ride && speed > 900) {
    for (let k = 1; k <= 3; k += 1) {
      ctx.globalAlpha = 0.16 / k;
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(ball.x - (ball.vx / speed) * k * 9, ball.y - (ball.vy / speed) * k * 9, r * (1 - k * 0.12), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4 + height * 10, ball.y + 5 + height * 12, r, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(ball.x - r * 0.35, ball.y - r * 0.4, r * 0.1, ball.x, ball.y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, '#d8e2f0');
  g.addColorStop(0.8, '#6d7a92');
  g.addColorStop(1, '#2c3446');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, r * 0.62, ball.roll, ball.roll + 1.2);
  ctx.stroke();
  ctx.restore();
}

/** How high a ramp lifts off the playfield at its crest, in table units, as the tilted view sees it. */
export const RAMP_LIFT = 30;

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
  samples.forEach((p, n) => (n ? ctx.lineTo(p.x + 5 + p.h * 8, p.y + 6 + p.h * 6) : ctx.moveTo(p.x + 5, p.y + 6)));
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
  ctx.strokeStyle = 'rgba(220,232,248,0.8)';
  ctx.lineWidth = 1.5;
  const left = offsetPath(rail, -9);
  const right = offsetPath(rail, 9);
  for (let n = 1; n < rail.length; n += 3) {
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

/** The plunger: a spring and knob that draw back while the player holds the launch key. */
export function drawPlunger(ctx, pull) {
  const top = 952 + pull * 30;
  ctx.save();
  ctx.fillStyle = '#c9d4e8';
  ctx.fillRect(SHOOTER.x - 8, top, 16, 8);
  ctx.strokeStyle = '#8994ab';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const coils = 6;
  for (let i = 0; i <= coils * 2; i += 1) {
    const y = top + 8 + (i / (coils * 2)) * (40 - pull * 30);
    ctx.lineTo(SHOOTER.x + (i % 2 === 0 ? -7 : 7), y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The lighthouse that gives the table its name, standing where the Beacon ramp turns. */
export function drawLighthouse(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // rock
  ctx.fillStyle = '#1b2440';
  ctx.beginPath();
  ctx.moveTo(-40, 80);
  ctx.quadraticCurveTo(-10, 56, 0, 60);
  ctx.quadraticCurveTo(30, 52, 44, 80);
  ctx.closePath();
  ctx.fill();
  // tower with red and white bands
  ctx.beginPath();
  ctx.moveTo(-14, 62);
  ctx.lineTo(-9, -20);
  ctx.lineTo(9, -20);
  ctx.lineTo(14, 62);
  ctx.closePath();
  ctx.fillStyle = '#f2efe6';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#d9414e';
  for (let band = -12; band < 62; band += 22) ctx.fillRect(-20, band, 40, 11);
  ctx.restore();
  // gallery and lamp room
  ctx.fillStyle = '#2a2f45';
  ctx.fillRect(-14, -24, 28, 5);
  ctx.fillStyle = '#ffd86a';
  ctx.fillRect(-8, -38, 16, 14);
  ctx.fillStyle = '#2a2f45';
  ctx.beginPath();
  ctx.moveTo(-11, -38);
  ctx.lineTo(0, -50);
  ctx.lineTo(11, -38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A humpback breaching in the right corner, home of the Whale ramp. */
export function drawWhale(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#16365e';
  ctx.strokeStyle = 'rgba(160,220,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-50, 10);
  ctx.bezierCurveTo(-40, -30, 20, -40, 46, -10);
  ctx.quadraticCurveTo(58, 2, 70, -18);
  ctx.quadraticCurveTo(66, 4, 76, 14);
  ctx.quadraticCurveTo(60, 10, 50, 8);
  ctx.bezierCurveTo(30, 26, -20, 30, -50, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,235,255,0.35)';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(-30 + i * 9, 12, 5, 9);
  ctx.fillStyle = '#e9f6ff';
  ctx.beginPath();
  ctx.arc(-30, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The Storm Lantern in the middle of the table: a brass base and a glass dome standing off the
 * compass, glowing violet while Storm Multiball runs and when it flashes.
 */
export function drawStormLantern(ctx, x, y, lit, time) {
  const top = y - 22;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,10,0.45)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 6, 24, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    const halo = ctx.createRadialGradient(x, top, 4, x, top, 70);
    halo.addColorStop(0, 'rgba(190,150,255,0.85)');
    halo.addColorStop(1, 'rgba(190,150,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, top, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  const brass = ctx.createLinearGradient(x - 22, 0, x + 22, 0);
  brass.addColorStop(0, '#7a5718');
  brass.addColorStop(0.45, '#ffe6a0');
  brass.addColorStop(1, '#8a641c');
  ctx.fillStyle = brass;
  ctx.fillRect(x - 21, y - 8, 42, 10);
  ctx.fillRect(x - 15, top - 18, 30, 6);
  const glass = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
  glass.addColorStop(0, lit ? '#8f63ff' : '#2b2260');
  glass.addColorStop(0.5, lit ? '#f1e6ff' : '#6a5aa8');
  glass.addColorStop(1, lit ? '#7a4fe8' : '#221a4e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 8);
  ctx.quadraticCurveTo(x - 19, top, x - 13, top - 12);
  ctx.lineTo(x + 13, top - 12);
  ctx.quadraticCurveTo(x + 19, top, x + 15, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c8932f';
  ctx.lineWidth = 2;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, top - 12);
    ctx.lineTo(x + dx, y - 8);
    ctx.stroke();
  }
  // the flame inside
  const flicker = lit ? 1 + Math.sin(time * 18) * 0.12 : 0.7;
  ctx.fillStyle = lit ? '#fff4c2' : 'rgba(255,220,150,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, top + 2, 4 * flicker, 8 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.moveTo(x - 17, top - 18);
  ctx.lineTo(x, top - 30);
  ctx.lineTo(x + 17, top - 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
