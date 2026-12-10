// The 3D table in WebGL: the flat playfield as texture, lit models of the physics geometry.
import { FLIPPER, PHYSICS, RAMP, TABLE, VIEW3D } from './config.js';
import { BUMPERS, buildRails, DROP_TARGETS, FLIPPERS, RAMPS, SCENERY, SLING_FACES, SLING_LEFT, SLING_RIGHT } from './table-layout.js';
import { ENTRY_EASE, LIP, pointOnRamp } from './ramps.js';
import { box, cylinder, emptyMesh, extrude, merge, plane, ribbon, sphere, stadium, tube, wallAlong } from './gl/meshes.js';
import { beginFrame, createRenderer, drawMesh, uploadMesh } from './gl/renderer.js';
import { lookAt, multiply, perspective, rotationY, translation } from './gl/mat4.js';

const W = TABLE.width;
const H = TABLE.height;
const RAMP_HEIGHT = RAMP.height;
const wx = (x) => x - W / 2;
const wz = (y) => y - H / 2;
const flat = (points) => points.map(([x, y]) => [wx(x), wz(y)]);

const CHROME = [0.85, 0.88, 0.94];
const RUBBER = [1, 0.33, 0.4];


/** Open WebGL on `canvas` and build every model; null when WebGL is not there. */
export function createTable3d(canvas) {
  const r = createRenderer(canvas);
  if (!r) return null;
  const up = (mesh) => uploadMesh(r, mesh);
  const m = {};
  m.playfield = up(plane(-W / 2, -H / 2, W / 2, H / 2));
  const walls = buildWalls();
  m.rails = up(walls.chrome);
  m.rubbers = up(walls.rubber);
  m.slingBody = up(buildSlingBodies());
  m.bumper = up(buildBumper());
  m.target = up(box(22, 26, 8, [1, 0.8, 0.3]));
  m.flippers = {};
  for (const f of FLIPPERS) {
    const dir = f.side === 'left' ? 1 : -1;
    const length = f.length ?? FLIPPER.length;
    m.flippers[f.side] = { body: up(buildFlipper(dir, length)), rubber: up(buildFlipperRubber(dir, length)) };
  }
  m.ball = up(sphere(PHYSICS.ballRadius, 16, 24));
  const cabinet = buildCabinet();
  m.cabinet = up(cabinet.body);
  m.trim = up(cabinet.trim);
  m.lockdown = up(box(W + 70, 12, 18, CHROME));
  const a = SCENERY.apron;
  m.apronBody = up(merge(box(a.x1 - a.x0, a.top, a.y1 - a.y0, [0.1, 0.13, 0.26]), box(a.x1 - a.x0, 2.5, 3, [1, 0.8, 0.4]), 0, a.top - 2.5, -(a.y1 - a.y0) / 2));
  m.apronTop = up(plane(wx(a.x0), wz(a.y0), wx(a.x1), wz(a.y1), a.top + 0.15, [a.x0 / W, a.y0 / H, a.x1 / W, a.y1 / H]));
  m.lighthouse = up(buildLighthouse());
  m.boat = up(buildBoat());
  m.post = up(merge(cylinder(6, 0, 18, 16, () => RUBBER), cylinder(4, 18, 21, 12, () => CHROME)));
  m.lampPost = up(cylinder(1.6, 0, 30, 8, () => [0.2, 0.22, 0.3]));
  m.lampGlobe = up(sphere(4.5, 8, 12));
  m.compassRim = up(buildCompassRim());
  m.ramps = RAMPS.map((ramp) => {
    const parts = buildRamp(ramp);
    return { id: ramp.id, track: up(parts.track), wire: up(parts.wire), posts: up(parts.posts) };
  });
  return { r, m };
}


/** Each wall drawn as the exact capsule the ball hits; boundary walls get a backing on their far side. */
function buildWalls() {
  const chrome = emptyMesh();
  const rubber = emptyMesh();
  const pieces = buildRails().filter((p) => p.kind !== 'gate');
  for (const p of SLING_FACES) pieces.push({ ...p, radius: 4, kind: 'rubber', height: 13 });
  for (const p of pieces) {
    const target = p.kind === 'rubber' ? rubber : chrome;
    const color = p.part === 'ramp' ? [0.75, 0.9, 1] : p.kind === 'rubber' ? RUBBER : CHROME;
    merge(target, extrude(stadium(wx(p.ax), wz(p.ay), wx(p.bx), wz(p.by), p.radius), 0, p.height, color));
    if (!p.inside) continue;
    const len = Math.hypot(p.bx - p.ax, p.by - p.ay) || 1;
    let nx = -(p.by - p.ay) / len;
    let ny = (p.bx - p.ax) / len;
    if ((p.inside[0] - p.ax) * nx + (p.inside[1] - p.ay) * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const near = p.radius * 0.5;
    const far = p.radius + 5;
    const backing = [
      [p.ax + nx * near, p.ay + ny * near], [p.bx + nx * near, p.by + ny * near],
      [p.bx + nx * far, p.by + ny * far], [p.ax + nx * far, p.ay + ny * far],
    ];
    merge(chrome, extrude(flat(backing), 0, p.height, color));
  }
  return { chrome, rubber };
}

/** The white plastic body of each slingshot, inside its rubber ring. */
function buildSlingBodies() {
  const body = emptyMesh();
  for (const tri of [SLING_LEFT, SLING_RIGHT]) merge(body, extrude(flat(tri), 0, 17, [0.86, 0.9, 1], [0.97, 0.98, 1]));
  return body;
}

/** A buoy pop bumper: a red-and-white striped body, a white cap and a dark centre. */
function buildBumper() {
  const stripes = (a) => (Math.floor((a / (Math.PI * 2)) * 8) % 2 === 0 ? [0.86, 0.18, 0.24] : [0.96, 0.96, 0.98]);
  const mesh = cylinder(30, 0, 34, 32, stripes);
  merge(mesh, cylinder(32, 34, 40, 32, () => [0.97, 0.97, 1]));
  merge(mesh, cylinder(12, 40, 45, 16, () => [1, 0.82, 0.4]));
  return mesh;
}

/** The flipper's outline: round at the pivot, tapering to a round tip, pointing along `dir`. */
function flipperOutline(dir, grow = 0, length = FLIPPER.length) {
  const points = [];
  const rp = FLIPPER.pivotRadius + grow;
  const rt = FLIPPER.tipRadius + grow;
  for (let i = 0; i <= 12; i += 1) {
    const a = Math.PI / 2 + (i / 12) * Math.PI;
    points.push([Math.cos(a) * rp, Math.sin(a) * rp]);
  }
  for (let i = 0; i <= 12; i += 1) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    points.push([length + Math.cos(a) * rt, Math.sin(a) * rt]);
  }
  return points.map(([x, z]) => [x * dir, z]);
}

/** The flipper's plastic, a little inside the rubber: the rubber's outline is the one the ball hits. */
function buildFlipper(dir, length) {
  return extrude(flipperOutline(dir, -2.2, length), 0, 15, [0.93, 0.92, 0.88], [1, 1, 0.98]);
}

function buildFlipperRubber(dir, length) {
  return extrude(flipperOutline(dir, 0, length), 3, 11, RUBBER);
}

/** The fishing boat moored at the quay on the apron: hull, wheelhouse, mast. */
function buildBoat() {
  const hull = [[-42, -7], [44, -7], [34, 9], [-30, 9]];
  const mesh = extrude(hull, 0, 12, [0.1, 0.16, 0.34], [0.55, 0.36, 0.2]);
  merge(mesh, box(24, 14, 12, [0.92, 0.9, 0.84]), 8, 12, 0);
  merge(mesh, box(16, 4, 13, [1, 0.82, 0.42]), 8, 19, 0);
  merge(mesh, tube([[-20, 12, 0], [-20, 48, 0]], 1.5, 6, [0.35, 0.25, 0.18]));
  return mesh;
}

/** A brass inlay round the compass rose, flush with the playfield, so a ball rolls straight over it. */
function buildCompassRim() {
  const ring = [];
  for (let i = 0; i <= 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    ring.push([wx(256) + Math.cos(a) * 92, wz(650) + Math.sin(a) * 92]);
  }
  return wallAlong(ring, 5, 0.4, [1, 0.78, 0.36]);
}

/** The cabinet: side walls and back panel (painted by the shader's cabinet mode) and their chrome trim. */
function buildCabinet() {
  const body = emptyMesh();
  merge(body, box(26, 120, H + 60, [1, 1, 1]), -W / 2 - 13, 0, 0);
  merge(body, box(26, 120, H + 60, [1, 1, 1]), W / 2 + 13, 0, 0);
  merge(body, box(W + 52, 170, 26, [1, 1, 1]), 0, 0, -H / 2 - 13);
  const trim = emptyMesh();
  merge(trim, box(6, 6, H + 60, CHROME), -W / 2 - 13, 120, 0);
  merge(trim, box(6, 6, H + 60, CHROME), W / 2 + 13, 120, 0);
  return { body, trim };
}

/** The lighthouse outside the top arch: red-and-white tower, glowing lamp room. */
function buildLighthouse() {
  const mesh = cylinder(16, 0, 8, 20, () => [0.16, 0.2, 0.32]);
  for (let i = 0; i < 6; i += 1) {
    const r0 = 10 - i * 0.6;
    merge(mesh, cylinder(r0, 8 + i * 10, 18 + i * 10, 20, () => (i % 2 ? [0.95, 0.94, 0.9] : [0.85, 0.22, 0.28])));
  }
  merge(mesh, cylinder(10, 68, 71, 20, () => [0.18, 0.2, 0.3]));
  merge(mesh, cylinder(6, 71, 82, 16, () => [1, 0.86, 0.45]));
  merge(mesh, cylinder(7.5, 82, 88, 16, () => [0.18, 0.2, 0.3]));
  return mesh;
}

/** A ramp in table points: plastic track, wireform rails, wall brackets. */
export function rampModel(ramp) {
  const total = pointOnRamp(ramp, 0).total;
  const samples = [];
  for (let s = 0; ; s += 8) {
    const p = pointOnRamp(ramp, Math.min(s, total));
    samples.push({ s: Math.min(s, total), x: p.x, y: p.y, h: p.height * RAMP_HEIGHT + 0.5, along: Math.min(s, total) / total });
    if (s >= total) break;
  }
  const crest = samples.findIndex((p) => p.along >= RAMP.crest);
  const side = (list, i) => {
    const a = list[Math.max(0, i - 1)];
    const b = list[Math.min(list.length - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [-(b.y - a.y) / len, (b.x - a.x) / len];
  };
  // the plastic spans the mouth wall to wall, narrowing to 28 as an off-centre ball eases to the middle
  const [nx0, ny0] = side(samples, 0);
  const entry = (sign) => {
    const pieces = buildRails().filter((p) => p.kind !== 'gate');
    for (let t = 14; t < 60; t += 0.5) {
      const x = samples[0].x + nx0 * t * sign;
      const y = samples[0].y + ny0 * t * sign;
      if (nearestWall(pieces, x, y, true) < 0.5) return t - 0.5;
    }
    return 14;
  };
  const plus = entry(1);
  const minus = entry(-1);
  const track = samples.slice(0, crest + 1).map((p) => {
    const k = Math.max(0, 1 - p.s / ENTRY_EASE);
    return { ...p, plus: 14 + (plus - 14) * k, minus: 14 + (minus - 14) * k, walls: p.s >= LIP };
  });
  const descent = samples.slice(crest);
  const rails = [-9, 9].map((offset) => descent.map((p, i) => {
    const [nx, ny] = side(descent, i);
    return { x: p.x + nx * offset, y: p.y + ny * offset, h: p.h - 0.5 };
  }));
  const supports = [];
  const walls = buildRails().filter((p) => p.kind === 'rail' && p.part !== 'ramp' && p.height >= 16);
  let last = -Infinity;
  for (const p of samples) {
    if (p.h < 34 || p.s - last < 64) continue;
    const wall = nearestWall(walls, p.x, p.y);
    if (!wall || wall.d > 42 || wall.d < 16) continue;
    const ux = (wall.x - p.x) / wall.d;
    const uy = (wall.y - p.y) / wall.d;
    const onTrack = p.along < RAMP.crest;
    const reach = onTrack ? 14 : 9;
    const armH = onTrack ? p.h - 1 : p.h - 0.5;
    supports.push([{ x: wall.x, y: wall.y, h: wall.height }, { x: wall.x, y: wall.y, h: armH }]);
    supports.push([{ x: wall.x, y: wall.y, h: armH }, { x: p.x + ux * reach, y: p.y + uy * reach, h: armH }]);
    last = p.s;
  }
  return { track, rails, supports };
}

/** Nearest wall point to (x, y); with `surface`, the gap to the nearest wall. */
function nearestWall(walls, x, y, surface = false) {
  let best = null;
  let gap = Infinity;
  for (const w of walls) {
    const dx = w.bx - w.ax;
    const dy = w.by - w.ay;
    const t = Math.max(0, Math.min(1, ((x - w.ax) * dx + (y - w.ay) * dy) / (dx * dx + dy * dy || 1)));
    const qx = w.ax + dx * t;
    const qy = w.ay + dy * t;
    const d = Math.hypot(x - qx, y - qy);
    gap = Math.min(gap, d - w.radius);
    if (!best || d < best.d) best = { x: qx, y: qy, d, height: w.height };
  }
  return surface ? gap : best;
}

function buildRamp(ramp) {
  const model = rampModel(ramp);
  const world = (p) => [wx(p.x), p.h, wz(p.y)];
  const track = ribbon(model.track.map(world), 28, 11, [1, 1, 1], (i) => model.track[i]);
  const wire = emptyMesh();
  for (const rail of model.rails) merge(wire, tube(rail.map(world), 3.6, 8, CHROME));
  const posts = emptyMesh();
  for (const [a, b] of model.supports) merge(posts, tube([world(a), world(b)], 2.5, 6, CHROME));
  return { track, wire, posts };
}

/** The camera: where the player stands, the lens, and the shift that puts the table left of the panel. */
function viewMatrices(game, width, height) {
  const k = game.shake.time > 0 ? game.shake.time / 0.12 : 0;
  const eye = [VIEW3D.eye[0] - game.shake.x * k * 1.5, VIEW3D.eye[1], VIEW3D.eye[2] + game.shake.y * k];
  const proj = perspective((VIEW3D.fov * Math.PI) / 180, width / height, 10, 5000);
  proj[8] = -VIEW3D.shiftX;
  proj[9] = -VIEW3D.shiftY;
  return { eye, viewProj: multiply(proj, lookAt(eye, VIEW3D.target)) };
}

/** The lights for this frame: key light, warm general illumination, and a flash that follows the action. */
function frameLights(game) {
  const r = game.rules;
  const lights = [
    { pos: [wx(128), 70, wz(780)], color: [0.32, 0.22, 0.1] },
    { pos: [wx(384), 70, wz(780)], color: [0.32, 0.22, 0.1] },
    { pos: [wx(258), 110, wz(260)], color: [0.22, 0.2, 0.18] },
  ];
  const flashing = BUMPERS.findIndex((b, i) => (r.flashes[`bumper${i}`] ?? 0) > 0);
  if (flashing >= 0) lights.push({ pos: [wx(BUMPERS[flashing].x), 60, wz(BUMPERS[flashing].y)], color: [1.4, 1.0, 0.4] });
  else if (r.multiball || r.flashes.storm) lights.push({ pos: [wx(256), 70, wz(660)], color: [0.9, 0.6, 1.4] });
  else if (r.aurora > 0) lights.push({ pos: [0, 140, 0], color: [0.4, 1.1, 0.9] });
  else lights.push({ pos: [0, 200, wz(80)], color: [0.12, 0.18, 0.3] });
  return lights;
}

/** Draw the 3D table for this frame; `texture` is the flat playfield canvas painted just before. */
export function drawTable3d(t3, game, texture, width, height) {
  const { r, m } = t3;
  const rules = game.rules;
  const { eye, viewProj } = viewMatrices(game, width, height);
  beginFrame(r, { width, height, viewProj, eye, keyDir: normalize([-0.3, 1, 0.55]), lights: frameLights(game), textureCanvas: texture, clear: [0.02, 0.03, 0.07] });
  const at = (x, y, z) => translation(x, y, z);
  const id = at(0, 0, 0);
  drawMesh(r, m.playfield, id, { mode: 1, tint: modeTint(game) });
  drawMesh(r, m.cabinet, id, { mode: 4, shine: 12, spec: 0.12 });
  drawMesh(r, m.trim, id, { mode: 2 });
  drawMesh(r, m.lockdown, at(0, 0, H / 2 + 33), { mode: 2 });
  drawMesh(r, m.rails, id, { mode: 2, tint: [0.95, 0.97, 1] });
  drawMesh(r, m.slingBody, id, { shine: 40, spec: 0.5, emissive: rules.flashes['sling-left'] || rules.flashes['sling-right'] ? [0.25, 0.2, 0.05] : [0, 0, 0] });
  drawMesh(r, m.rubbers, id, { shine: 25, spec: 0.35 });
  BUMPERS.forEach((b, i) => {
    const lit = (rules.flashes[`bumper${i}`] ?? 0) > 0;
    drawMesh(r, m.bumper, at(wx(b.x), 0, wz(b.y)), { shine: 40, spec: 0.6, emissive: lit ? [0.55, 0.42, 0.12] : [0.04, 0.02, 0.02] });
  });
  DROP_TARGETS.forEach((t, i) => {
    if (rules.targetsDown[i]) return;
    drawMesh(r, m.target, at(wx(t.x), 0, wz(t.y)), { shine: 30, spec: 0.5, emissive: rules.flashes[`target${i}`] ? [0.5, 0.45, 0.2] : [0.08, 0.06, 0.0] });
  });
  game.flippers.forEach((f) => {
    const model = multiply(at(wx(f.px), 0, wz(f.py)), rotationY(f.dir > 0 ? -f.angle : f.angle));
    drawMesh(r, m.flippers[f.side].body, model, { shine: 50, spec: 0.5 });
    drawMesh(r, m.flippers[f.side].rubber, model, { shine: 20, spec: 0.3, emissive: f.held ? [0.2, 0.08, 0.0] : [0, 0, 0] });
  });
  const lh = SCENERY.lighthouse;
  drawMesh(r, m.lighthouse, at(wx(lh.x), 0, wz(lh.y)), { shine: 30, spec: 0.3, emissive: [0.12, 0.1, 0.04] });
  drawMesh(r, m.compassRim, id, { shine: 60, spec: 0.7 });
  if (rules.postTimer > 0 && !(rules.postTimer < 3 && Math.floor(rules.postTimer * 6) % 2 === 0)) {
    drawMesh(r, m.post, at(wx(256), 0, wz(907)), { shine: 30, spec: 0.4, emissive: [0.15, 0.04, 0.04] });
  }
  const apron = SCENERY.apron;
  drawMesh(r, m.apronBody, at(wx((apron.x0 + apron.x1) / 2), 0, wz((apron.y0 + apron.y1) / 2)), { shine: 20, spec: 0.25 });
  drawMesh(r, m.apronTop, id, { mode: 1, tint: modeTint(game) });
  drawMesh(r, m.boat, at(wx(SCENERY.boat.x), apron.top, wz(SCENERY.boat.y)), { shine: 30, spec: 0.3 });
  for (const lamp of SCENERY.lamps) {
    drawMesh(r, m.lampPost, at(wx(lamp.x), apron.top, wz(lamp.y)), { shine: 20, spec: 0.2 });
    drawMesh(r, m.lampGlobe, at(wx(lamp.x), apron.top + 32, wz(lamp.y)), { mode: 3, tint: [1.3, 1.05, 0.6] });
  }
  for (const ramp of m.ramps) {
    drawMesh(r, ramp.posts, id, { mode: 2 });
    drawMesh(r, ramp.wire, id, { mode: 2, tint: [1, 1, 1] });
  }
  for (const ball of game.balls) {
    if (!ball.live) continue;
    const lift = ball.ride ? ball.ride.height * RAMP_HEIGHT + 0.5 : (ball.drop ?? 0);
    drawMesh(r, m.ball, at(wx(ball.x), PHYSICS.ballRadius + lift, wz(ball.y)), { mode: 2, tint: [1.25, 1.25, 1.3], shine: 80, spec: 1.2 });
  }
  // see-through parts last: the ramps' plastic
  for (const ramp of m.ramps) {
    const riding = game.balls.some((b) => b.live && b.ride && b.ride.ramp.id === ramp.id);
    const lit = riding || !!rules.flashes[ramp.id];
    const amber = ramp.id === 'beacon';
    drawMesh(r, ramp.track, id, {
      tint: lit ? [0.6, 1, 0.9] : amber ? [1, 0.68, 0.25] : [0.35, 0.95, 0.85],
      alpha: 0.78,
      shine: 60,
      spec: 0.8,
      emissive: lit ? [0.1, 0.3, 0.25] : amber ? [0.12, 0.06, 0] : [0, 0.08, 0.07],
    });
  }
}

/** Playfield light: violet pulse in multiball, green in AURORA, gold on a jackpot. */
function modeTint(game) {
  const r = game.rules;
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 6);
  if ((r.flashes.jackpot ?? 0) > 0) return [1.25, 1.12, 0.85];
  if (r.aurora > 0) return [0.9 + 0.1 * pulse, 1.12, 1.08];
  if (r.multiball) return [1.06 + 0.08 * pulse, 0.92, 1.18 + 0.08 * pulse];
  return [1, 1, 1];
}

function normalize(v) {
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
}
