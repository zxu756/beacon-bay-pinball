// Clip check: does any part of the 3D table cut through a ball? It plays many games with a bot
// that flips at random, records every spot a free ball's centre reaches, then tests each model that
// is not itself a collision piece (the toys, the compass inlay, the ramps' plastic, wire and
// brackets) against a ball at every reached spot, and the ball riding each ramp against every wall
// and toy it passes over. Walls, rubbers, bumpers, targets and flippers are drawn as their own
// collision shapes (table3d.js), so a ball can only touch them, never sink into them.
//   node tools/clip-check.mjs [games]
import { createGame, startGame, tickGame } from '../game/src/game.js';
import { PHYSICS, RAMP } from '../game/src/config.js';
import { BUMPERS, buildRails, DROP_TARGETS, RAMPS, SCENERY, SLING_LEFT, SLING_RIGHT } from '../game/src/table-layout.js';
import { pointOnRamp } from '../game/src/ramps.js';
import { rampModel } from '../game/src/table3d.js';

const R = PHYSICS.ballRadius;
const GAMES = Number(process.argv[2] ?? 60);
const CELL = 2;
const GW = 300;
const GH = 520;
const reached = new Uint8Array(GW * GH);
let seed = 7;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const NONE = { left: 0, right: 0, start: 0, pause: 0, mute: 0 };

// 1. where free balls go
let ticks = 0;
for (let g = 0; g < GAMES; g += 1) {
  const game = createGame();
  startGame(game);
  const held = { left: false, right: false, plunge: false };
  let plungeFor = 0;
  let holdLeft = 0;
  let holdRight = 0;
  for (let t = 0; t < 120 * 240 && game.mode !== 'over'; t += 1) {
    const onPlunger = game.balls.some((b) => b.live && !b.ride && b.x > 494 && b.y > 900 && Math.abs(b.vy) < 30);
    if (onPlunger && !held.plunge && plungeFor === 0) plungeFor = 20 + Math.floor(rnd() * 90);
    if (plungeFor > 0) {
      plungeFor -= 1;
      held.plunge = plungeFor > 0;
    } else held.plunge = false;
    for (const b of game.balls) {
      if (!b.live || b.ride || b.y < 780) continue;
      if (b.x < 256 && holdLeft === 0 && rnd() < 0.08) holdLeft = 6 + Math.floor(rnd() * 40);
      if (b.x >= 256 && holdRight === 0 && rnd() < 0.08) holdRight = 6 + Math.floor(rnd() * 40);
    }
    if (holdLeft > 0) holdLeft -= 1;
    if (holdRight > 0) holdRight -= 1;
    held.left = holdLeft > 0;
    held.right = holdRight > 0;
    tickGame(game, held, NONE);
    ticks += 1;
    for (const b of game.balls) {
      if (!b.live || b.ride) continue;
      const cx = Math.round(b.x / CELL);
      const cy = Math.round(b.y / CELL);
      if (cx >= 0 && cx < GW && cy >= 0 && cy < GH) reached[cy * GW + cx] = 1;
    }
  }
}
const spots = [];
for (let cy = 0; cy < GH; cy += 1) for (let cx = 0; cx < GW; cx += 1) if (reached[cy * GW + cx]) spots.push([cx * CELL, cy * CELL]);
console.log(`${GAMES} games, ${(ticks / 120 / 60).toFixed(1)} min of play: free balls reached ${spots.length} spots (${CELL}-unit cells)`);

// 2. what stands off the playfield: vertical cylinders (x, y, r, from h0 to h1) and 3D segments with a radius
const cylinders = [];
const segments = [];
const lh = SCENERY.lighthouse;
cylinders.push({ name: 'lighthouse', x: lh.x, y: lh.y, r: lh.r, h0: 0, h1: lh.top });
cylinders.push({ name: 'boat (on the apron)', x: SCENERY.boat.x, y: SCENERY.boat.y, r: 44, h0: SCENERY.apron.top, h1: SCENERY.apron.top + 48 });
for (const l of SCENERY.lamps) cylinders.push({ name: 'quay lamp (on the apron)', x: l.x, y: l.y, r: 4.5, h0: SCENERY.apron.top, h1: SCENERY.apron.top + 37 });
for (const b of BUMPERS) cylinders.push({ name: 'bumper cap', x: b.x, y: b.y, r: 32, h0: 34, h1: 40 });
// the compass inlay: a ring 5 wide and 0.4 high, as short cylinders round the circle
for (let i = 0; i < 96; i += 1) {
  const a = (i / 96) * Math.PI * 2;
  cylinders.push({ name: 'compass inlay', x: 256 + Math.cos(a) * 92, y: 650 + Math.sin(a) * 92, r: 3, h0: 0, h1: 0.4 });
}
for (const ramp of RAMPS) {
  const model = rampModel(ramp);
  for (let i = 0; i + 1 < model.track.length; i += 1) {
    const a = model.track[i];
    const b = model.track[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [nx, ny] = [-(b.y - a.y) / len, (b.x - a.x) / len];
    for (let k = 0; k < 4; k += 1) {
      const u = k / 4;
      const x = a.x + (b.x - a.x) * u;
      const y = a.y + (b.y - a.y) * u;
      const h = a.h + (b.h - a.h) * u;
      const plus = a.plus + (b.plus - a.plus) * u;
      const minus = a.minus + (b.minus - a.minus) * u;
      // the plastic as small discs across its width, and a side wall 11 high on each edge past the lip
      for (let e = -minus; e <= plus; e += 3) cylinders.push({ name: `${ramp.id} ramp plastic`, x: x + nx * e, y: y + ny * e, r: 2, h0: h - 0.3, h1: h });
      if (a.walls) for (const e of [-minus, plus]) cylinders.push({ name: `${ramp.id} ramp side wall`, x: x + nx * e, y: y + ny * e, r: 1, h0: h, h1: h + 11 });
    }
  }
  for (const rail of model.rails) for (let i = 0; i + 1 < rail.length; i += 1) segments.push({ name: `${ramp.id} wireform`, a: rail[i], b: rail[i + 1], r: 3.6 });
  for (const [a, b] of model.supports) segments.push({ name: `${ramp.id} bracket`, a, b, r: 2.5 });
}

/** How deep a ball centred at (x, y, z) sinks into a vertical cylinder: R less its distance to the solid (0 when clear). */
function intoCylinder(c, x, y, z) {
  const d = Math.hypot(x - c.x, y - c.y);
  const dz = z < c.h0 ? c.h0 - z : z > c.h1 ? z - c.h1 : 0;
  if (d < c.r && dz === 0) return R + Math.min(c.r - d, z - c.h0, c.h1 - z);
  return Math.max(0, R - Math.hypot(Math.max(0, d - c.r), dz));
}

/** How deep a ball centred at p sinks into a tube from s.a to s.b. */
function intoSegment(s, p) {
  const ax = s.a.x, ay = s.a.y, az = s.a.h;
  const dx = s.b.x - ax, dy = s.b.y - ay, dz = s.b.h - az;
  const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy + (p.h - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  const d = Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t, p.h - az - dz * t);
  return Math.max(0, R + s.r - d);
}

const worst = new Map();
const note = (name, depth, where) => {
  if (depth <= 0) return;
  const w = worst.get(name) ?? { depth: 0, count: 0, where: '' };
  w.count += 1;
  if (depth > w.depth) Object.assign(w, { depth, where });
  worst.set(name, w);
};

// 3. a free ball at every reached spot (resting on the playfield, centre R high)
for (const [x, y] of spots) {
  if (y > SCENERY.apron.y0 + R) continue; // under the apron: hidden, and nothing hangs below its top
  for (const c of cylinders) if (Math.abs(x - c.x) < c.r + R + 1 && Math.abs(y - c.y) < c.r + R + 1) note(c.name, intoCylinder(c, x, y, R), `free ball at ${x},${y}`);
  for (const s of segments) {
    if (Math.min(s.a.h, s.b.h) > 2 * R + s.r + 1) continue;
    note(s.name, intoSegment(s, { x, y, h: R }), `free ball at ${x},${y}`);
  }
}

// 4. a ball riding each ramp, against every wall, rubber, toy and bracket it passes
const walls = buildRails().filter((p) => p.kind !== 'gate');
const solids = [
  ...BUMPERS.map((b) => ({ name: 'bumper', x: b.x, y: b.y, r: 32, h0: 0, h1: 45 })),
  ...DROP_TARGETS.map((t) => ({ name: 'drop target', x: t.x, y: t.y, r: 15, h0: 0, h1: 26 })),
  ...[...SLING_LEFT, ...SLING_RIGHT].map(([x, y]) => ({ name: 'slingshot', x, y, r: 4, h0: 0, h1: 17 })),
  { name: 'lighthouse', x: lh.x, y: lh.y, r: lh.r, h0: 0, h1: lh.top },
];
for (const ramp of RAMPS) {
  const total = pointOnRamp(ramp, 0).total;
  const others = segments.filter((s) => !s.name.startsWith(ramp.id));
  for (let s = 0; s <= total; s += 2) {
    const p = pointOnRamp(ramp, s);
    const ball = { x: p.x, y: p.y, h: p.height * RAMP.height + 0.5 + R };
    for (const w of walls) {
      const dx = w.bx - w.ax;
      const dy = w.by - w.ay;
      const t = Math.max(0, Math.min(1, ((ball.x - w.ax) * dx + (ball.y - w.ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(ball.x - w.ax - dx * t, ball.y - w.ay - dy * t);
      const dz = Math.max(0, ball.h - w.height);
      if (dz >= R) continue;
      note(`riding ${ramp.id}: ${w.part ?? w.kind} wall`, Math.max(0, w.radius + Math.sqrt(R * R - dz * dz) - d), `at ${p.x.toFixed(0)},${p.y.toFixed(0)} height ${(ball.h - R).toFixed(0)}`);
    }
    for (const c of solids) note(`riding ${ramp.id}: ${c.name}`, intoCylinder(c, ball.x, ball.y, ball.h), `at ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
    for (const sg of others) note(`riding ${ramp.id}: ${sg.name}`, intoSegment(sg, ball), `at ${p.x.toFixed(0)},${p.y.toFixed(0)}`);
  }
}

const LIMIT = 0.5;
let bad = 0;
console.log(`\nparts a ball sinks into by more than ${LIMIT} table units (ball radius ${R}):`);
for (const [name, w] of [...worst].sort((a, b) => b[1].depth - a[1].depth)) {
  const flag = w.depth > LIMIT;
  if (flag) bad += 1;
  console.log(`  ${flag ? 'CLIP' : 'ok  '}  ${name}: ${w.depth.toFixed(1)} deep, ${w.count} spots (worst ${w.where})`);
}
if (!worst.size) console.log('  none');
console.log(bad ? `\n${bad} part(s) clip` : '\nno part clips');
process.exitCode = bad ? 1 : 0;
