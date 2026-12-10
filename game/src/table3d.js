// The 3D view of the table, in WebGL. The flat playfield (render-table.js in flat mode: art, inserts,
// labels, shadows) becomes a texture on the playfield plane; everything that stands up is a model
// built from the same geometry the physics uses (table-layout.js): chrome rails, rubber lane
// guides, slingshots, the buoy bumpers, the drop targets, the flippers, the ramps (plastic climb
// and chrome wireform on posts), the lighthouse, the Storm Lantern, the cabinet walls and the
// chrome ball. A key light, warm general illumination and a flash light that follows the action.
import { FLIPPER, PHYSICS, TABLE, VIEW3D } from './config.js';
import {
  BUMPERS, DROP_TARGETS, FLIPPERS, INLANE_LEFT, INLANE_RIGHT, LANE_BOTTOM, LANE_POSTS, LANE_TOP, ORBIT_GUIDE, OUTER_LEFT, RAMPS,
  SHOOTER_DIVIDER, SHOOTER_FLOOR, SHOOTER_OUTER, SLING_LEFT, SLING_RIGHT, topArc,
} from './table-layout.js';
import { pointOnRamp } from './ramps.js';
import { box, cylinder, emptyMesh, extrude, merge, plane, ribbon, sphere, tube, wallAlong } from './gl/meshes.js';
import { beginFrame, createRenderer, drawMesh, uploadMesh } from './gl/renderer.js';
import { lookAt, multiply, perspective, rotationY, translation } from './gl/mat4.js';

const W = TABLE.width;
const H = TABLE.height;
/** How high a ramp's crest stands above the playfield, in table units. */
const RAMP_HEIGHT = 80;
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
  m.rails = up(buildRails());
  m.posts = up(buildLanePosts());
  const slings = buildSlingshots();
  m.slingBody = up(slings.body);
  m.slingRubber = up(slings.rubber);
  m.bumper = up(buildBumper());
  m.target = up(box(20, 26, 6, [1, 0.8, 0.3]));
  m.flippers = {};
  for (const f of FLIPPERS) {
    const dir = f.side === 'left' ? 1 : -1;
    const length = f.length ?? FLIPPER.length;
    m.flippers[f.side] = { body: up(buildFlipper(dir, length)), rubber: up(buildFlipperRubber(dir, length)) };
  }
  m.ball = up(sphere(PHYSICS.ballRadius * 1.12, 16, 24));
  m.cabinet = up(buildCabinet());
  m.lockdown = up(box(W + 70, 12, 18, CHROME));
  m.lighthouse = up(buildLighthouse());
  m.boat = up(buildBoat());
  m.post = up(merge(cylinder(6, 0, 18, 16, () => RUBBER), cylinder(4, 18, 21, 12, () => CHROME)));
  m.lampPost = up(cylinder(1.6, 0, 30, 8, () => [0.2, 0.22, 0.3]));
  m.lampGlobe = up(sphere(4.5, 8, 12));
  m.compassRim = up(buildCompassRim());
  m.lanternBase = up(merge(cylinder(18, 0, 7, 24, () => [0.95, 0.72, 0.3]), cylinder(14, 34, 39, 24, () => [0.95, 0.72, 0.3])));
  m.lanternGlass = up(cylinder(12.5, 7, 34, 24, () => [0.75, 0.6, 1], false));
  m.lanternCore = up(sphere(5, 8, 12));
  m.ramps = RAMPS.map((ramp) => {
    const parts = buildRamp(ramp);
    return { id: ramp.id, track: up(parts.track), wire: up(parts.wire), posts: up(parts.posts) };
  });
  return { r, m };
}


/** Chrome rails and guides: every wall of the table, a little taller round the outside. */
function buildRails() {
  const rails = emptyMesh();
  for (const points of [topArc(), OUTER_LEFT, SHOOTER_OUTER]) merge(rails, wallAlong(flat(points), 7, 26, CHROME));
  for (const points of [ORBIT_GUIDE, SHOOTER_DIVIDER, SHOOTER_FLOOR, INLANE_LEFT, INLANE_RIGHT]) merge(rails, wallAlong(flat(points), 7, 16, CHROME));
  for (const ramp of RAMPS) for (const [a, b] of ramp.walls) merge(rails, wallAlong(flat([a, b]), 8, 20, [0.75, 0.9, 1]));
  return rails;
}

/** The rubber-wrapped guides between the T-I-D-E lanes. */
function buildLanePosts() {
  const posts = emptyMesh();
  for (const x of LANE_POSTS) merge(posts, wallAlong(flat([[x, LANE_TOP], [x, LANE_BOTTOM]]), 10, 18, RUBBER));
  return posts;
}

/** Each slingshot: a white plastic body with a coral rubber ring round it. */
function buildSlingshots() {
  const body = emptyMesh();
  const rubber = emptyMesh();
  for (const tri of [SLING_LEFT, SLING_RIGHT]) {
    const points = flat(tri);
    merge(body, extrude(points, 0, 17, [0.86, 0.9, 1], [0.97, 0.98, 1]));
    merge(rubber, wallAlong([...points, points[0]], 8, 13, RUBBER));
  }
  return { body, rubber };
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

function buildFlipper(dir, length) {
  return extrude(flipperOutline(dir, 0, length), 0, 15, [0.93, 0.92, 0.88], [1, 1, 0.98]);
}

function buildFlipperRubber(dir, length) {
  return extrude(flipperOutline(dir, 2.2, length), 3, 11, RUBBER);
}

/** The fishing boat moored in the harbour between the slingshots: hull, wheelhouse, mast. */
function buildBoat() {
  const hull = [[-42, -7], [44, -7], [34, 9], [-30, 9]];
  const mesh = extrude(hull, 0, 12, [0.1, 0.16, 0.34], [0.55, 0.36, 0.2]);
  merge(mesh, box(24, 14, 12, [0.92, 0.9, 0.84]), 8, 12, 0);
  merge(mesh, box(16, 4, 13, [1, 0.82, 0.42]), 8, 19, 0);
  merge(mesh, tube([[-20, 12, 0], [-20, 48, 0]], 1.5, 6, [0.35, 0.25, 0.18]));
  return mesh;
}

/** A raised brass rim round the compass rose in the middle of the table. */
function buildCompassRim() {
  const ring = [];
  for (let i = 0; i <= 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    ring.push([wx(256) + Math.cos(a) * 92, wz(650) + Math.sin(a) * 92]);
  }
  return wallAlong(ring, 5, 6, [1, 0.78, 0.36]);
}

/** The cabinet: wooden side walls and the back panel, standing round the playfield. */
function buildCabinet() {
  const wood = [0.42, 0.26, 0.15];
  const mesh = emptyMesh();
  merge(mesh, box(26, 120, H + 60, wood), -W / 2 - 13, 0, 0);
  merge(mesh, box(26, 120, H + 60, wood), W / 2 + 13, 0, 0);
  merge(mesh, box(W + 52, 170, 26, [0.06, 0.08, 0.18]), 0, 0, -H / 2 - 13);
  merge(mesh, box(6, 6, H + 60, CHROME), -W / 2 - 13, 120, 0);
  merge(mesh, box(6, 6, H + 60, CHROME), W / 2 + 13, 120, 0);
  return mesh;
}

/** The lighthouse at the Beacon ramp's crest: a rock, a red-and-white tower, a glowing lamp room. */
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

/**
 * A ramp in three parts: the plastic track and its low side walls up to the crest, the chrome
 * wireform (two rails) down from the crest to the inlane, and the posts that hold it up.
 */
function buildRamp(ramp) {
  const total = pointOnRamp(ramp, 0).total;
  const samples = [];
  for (let s = 0; s <= total; s += 8) {
    const p = pointOnRamp(ramp, s);
    samples.push({ p: [wx(p.x), p.height * RAMP_HEIGHT + 1.5, wz(p.y)], along: s / total, h: p.height });
  }
  const crest = samples.findIndex((s) => s.along > 0.45);
  const track = ribbon(samples.slice(0, crest + 1).map((s) => s.p), 28, 11, [1, 1, 1]);
  const descent = samples.slice(crest).map((s) => s.p);
  const wire = emptyMesh();
  for (const offset of [-9, 9]) {
    const rail = descent.map((p, i) => {
      const a = descent[Math.max(0, i - 1)];
      const b = descent[Math.min(descent.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const len = Math.hypot(dx, dz) || 1;
      return [p[0] - (dz / len) * offset, p[1] + 4, p[2] + (dx / len) * offset];
    });
    merge(wire, tube(rail, 3.6, 8, CHROME));
  }
  const posts = emptyMesh();
  for (let i = 4; i < samples.length; i += 9) {
    const s = samples[i];
    if (s.h < 0.2) continue;
    merge(posts, tube([[s.p[0], 0, s.p[2]], [s.p[0], s.p[1], s.p[2]]], 3, 6, CHROME));
  }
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
  drawMesh(r, m.cabinet, id, { shine: 12, spec: 0.12 });
  drawMesh(r, m.lockdown, at(0, 0, H / 2 + 22), { mode: 2 });
  drawMesh(r, m.rails, id, { mode: 2, tint: [0.95, 0.97, 1] });
  drawMesh(r, m.posts, id, { shine: 30, spec: 0.35 });
  drawMesh(r, m.slingBody, id, { shine: 40, spec: 0.5, emissive: rules.flashes['sling-left'] || rules.flashes['sling-right'] ? [0.25, 0.2, 0.05] : [0, 0, 0] });
  drawMesh(r, m.slingRubber, id, { shine: 20, spec: 0.3 });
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
  drawMesh(r, m.lighthouse, at(wx(92), 0, wz(196)), { shine: 30, spec: 0.3, emissive: [0.12, 0.1, 0.04] });
  drawMesh(r, m.compassRim, id, { shine: 60, spec: 0.7 });
  if (rules.postTimer > 0 && !(rules.postTimer < 3 && Math.floor(rules.postTimer * 6) % 2 === 0)) {
    drawMesh(r, m.post, at(wx(256), 0, wz(907)), { shine: 30, spec: 0.4, emissive: [0.15, 0.04, 0.04] });
  }
  drawMesh(r, m.boat, at(wx(219), 0, wz(820)), { shine: 30, spec: 0.3 });
  for (const lx of [292, 312, 332]) {
    drawMesh(r, m.lampPost, at(wx(lx), 0, wz(800)), { shine: 20, spec: 0.2 });
    drawMesh(r, m.lampGlobe, at(wx(lx), 32, wz(800)), { mode: 3, tint: [1.3, 1.05, 0.6] });
  }
  const stormLit = rules.multiball || !!rules.flashes.storm;
  drawMesh(r, m.lanternBase, at(wx(256), 0, wz(664)), { mode: 0, shine: 60, spec: 0.8 });
  drawMesh(r, m.lanternCore, at(wx(256), 20, wz(664)), { mode: 3, tint: stormLit ? [1.4, 1.2, 0.9] : [0.7, 0.55, 0.35] });
  for (const ramp of m.ramps) {
    drawMesh(r, ramp.posts, id, { mode: 2 });
    drawMesh(r, ramp.wire, id, { mode: 2, tint: [1, 1, 1] });
  }
  for (const ball of game.balls) {
    if (!ball.live) continue;
    const lift = ball.ride ? ball.ride.height * RAMP_HEIGHT : 0;
    drawMesh(r, m.ball, at(wx(ball.x), PHYSICS.ballRadius + lift + (ball.ride ? 1.5 : 0), wz(ball.y)), { mode: 2, tint: [1.25, 1.25, 1.3], shine: 80, spec: 1.2 });
  }
  // see-through parts last: the ramps' plastic and the lantern's glass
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
  drawMesh(r, m.lanternGlass, at(wx(256), 0, wz(664)), { tint: stormLit ? [1, 0.8, 1.3] : [0.6, 0.5, 0.9], alpha: 0.55, shine: 80, spec: 1, emissive: stormLit ? [0.35, 0.2, 0.55] : [0.05, 0.03, 0.1] });
}

/**
 * The playfield's lighting for the moment: violet pulses in Storm Multiball, cool green in AURORA,
 * a gold flash on a jackpot, plain white light otherwise.
 */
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
