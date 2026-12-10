// Geometry for the 3D table, built from code; `merge` joins many meshes into one draw call.

/** An empty mesh to append to. */
export function emptyMesh() {
  return { positions: [], normals: [], colors: [], uvs: [], indices: [] };
}

function pushVertex(mesh, p, n, color = [1, 1, 1], uv = [0, 0]) {
  mesh.positions.push(p[0], p[1], p[2]);
  mesh.normals.push(n[0], n[1], n[2]);
  mesh.colors.push(color[0], color[1], color[2]);
  mesh.uvs.push(uv[0], uv[1]);
  return mesh.positions.length / 3 - 1;
}

function quad(mesh, a, b, c, d, n, color) {
  const i = pushVertex(mesh, a, n, color);
  pushVertex(mesh, b, n, color);
  pushVertex(mesh, c, n, color);
  pushVertex(mesh, d, n, color);
  mesh.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
}

/** A flat plane at height y; `uv` gives the texture corners. */
export function plane(x0, z0, x1, z1, y = 0, uv = [0, 0, 1, 1]) {
  const m = emptyMesh();
  const n = [0, 1, 0];
  const [u0, v0, u1, v1] = uv;
  const i = pushVertex(m, [x0, y, z0], n, [1, 1, 1], [u0, v0]);
  pushVertex(m, [x1, y, z0], n, [1, 1, 1], [u1, v0]);
  pushVertex(m, [x1, y, z1], n, [1, 1, 1], [u1, v1]);
  pushVertex(m, [x0, y, z1], n, [1, 1, 1], [u0, v1]);
  m.indices.push(i, i + 2, i + 1, i, i + 3, i + 2);
  return m;
}

/** A capsule outline round segment a-b, inside the true capsule: walls drawn no fatter than they collide. */
export function stadium(ax, az, bx, bz, r, steps = 6) {
  const a = Math.atan2(bz - az, bx - ax);
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = a + Math.PI / 2 + (i / steps) * Math.PI;
    points.push([ax + Math.cos(t) * r, az + Math.sin(t) * r]);
  }
  for (let i = 0; i <= steps; i += 1) {
    const t = a - Math.PI / 2 + (i / steps) * Math.PI;
    points.push([bx + Math.cos(t) * r, bz + Math.sin(t) * r]);
  }
  return points;
}

/** A box from y = 0 up to h, centred on x and z. */
export function box(w, h, d, color) {
  const m = emptyMesh();
  const x = w / 2;
  const z = d / 2;
  quad(m, [-x, h, -z], [-x, h, z], [x, h, z], [x, h, -z], [0, 1, 0], color);
  quad(m, [-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], [0, 0, 1], color);
  quad(m, [x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z], [0, 0, -1], color);
  quad(m, [x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z], [1, 0, 0], color);
  quad(m, [-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z], [-1, 0, 0], color);
  return m;
}

/** A cylinder on the y axis from y0 to y1; `colorAt(angle)` paints stripes when given. */
export function cylinder(r, y0, y1, segments = 28, colorAt = () => [1, 1, 1], cap = true) {
  const m = emptyMesh();
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const c = colorAt((a0 + a1) / 2);
    const p = (a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const n0 = [Math.cos(a0), 0, Math.sin(a0)];
    const n1 = [Math.cos(a1), 0, Math.sin(a1)];
    const v = m.positions.length / 3;
    pushVertex(m, p(a0, y0), n0, c);
    pushVertex(m, p(a1, y0), n1, c);
    pushVertex(m, p(a1, y1), n1, c);
    pushVertex(m, p(a0, y1), n0, c);
    m.indices.push(v, v + 2, v + 1, v, v + 3, v + 2);
    if (cap) {
      const t = m.positions.length / 3;
      pushVertex(m, [0, y1, 0], [0, 1, 0], c);
      pushVertex(m, p(a0, y1), [0, 1, 0], c);
      pushVertex(m, p(a1, y1), [0, 1, 0], c);
      m.indices.push(t, t + 2, t + 1);
    }
  }
  return m;
}

/** A sphere of radius r centred on the origin. */
export function sphere(r, rings = 16, segments = 24) {
  const m = emptyMesh();
  for (let i = 0; i <= rings; i += 1) {
    const v = i / rings;
    const phi = v * Math.PI;
    for (let j = 0; j <= segments; j += 1) {
      const u = j / segments;
      const theta = u * Math.PI * 2;
      const n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      pushVertex(m, [n[0] * r, n[1] * r, n[2] * r], n, [1, 1, 1], [u, v]);
    }
  }
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < segments; j += 1) {
      const a = i * (segments + 1) + j;
      const b = a + segments + 1;
      m.indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return m;
}

/** A convex outline on the x/z plane extruded from y0 to y1: side walls and a top. */
export function extrude(outline, y0, y1, color, topColor = color) {
  const m = emptyMesh();
  const k = outline.length;
  let area = 0;
  for (let i = 0; i < k; i += 1) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[(i + 1) % k];
    area += ax * bz - bx * az;
  }
  const sign = area > 0 ? 1 : -1;
  for (let i = 0; i < k; i += 1) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[(i + 1) % k];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const n = [(-(bz - az) / len) * -sign, 0, ((bx - ax) / len) * -sign];
    quad(m, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], n, color);
  }
  const c = m.positions.length / 3;
  for (const [x, z] of outline) pushVertex(m, [x, y1, z], [0, 1, 0], topColor);
  for (let i = 1; i + 1 < k; i += 1) {
    if (sign > 0) m.indices.push(c, c + i + 1, c + i);
    else m.indices.push(c, c + i, c + i + 1);
  }
  return m;
}

/** A wall of thickness t and height h along a 2D polyline on the playfield. */
export function wallAlong(points, t, h, color) {
  const m = emptyMesh();
  for (let i = 0; i + 1 < points.length; i += 1) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.01) continue;
    const nx = (-(bz - az) / len) * (t / 2);
    const nz = ((bx - ax) / len) * (t / 2);
    const outline = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]];
    merge(m, extrude(outline, 0, h, color));
  }
  return m;
}

/** A flat strip of width w following a 3D path, with low side walls: a ramp's track. */
export function ribbon(path3d, w, wallH, color, shape = null) {
  const m = emptyMesh();
  const side = (i) => {
    const a = path3d[Math.max(0, i - 1)];
    const b = path3d[Math.min(path3d.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dz) || 1;
    return [-dz / len, dx / len];
  };
  for (let i = 0; i + 1 < path3d.length; i += 1) {
    const [ax, ay, az] = path3d[i];
    const [bx, by, bz] = path3d[i + 1];
    const sa = side(i);
    const sb = side(i + 1);
    // `shape(i)` gives point i its half widths ({ plus, minus }) and whether it has side walls
    const wa = shape ? shape(i) : { plus: w / 2, minus: w / 2, walls: true };
    const wb = shape ? shape(i + 1) : wa;
    const la = [ax + sa[0] * wa.plus, ay, az + sa[1] * wa.plus];
    const ra = [ax - sa[0] * wa.minus, ay, az - sa[1] * wa.minus];
    const lb = [bx + sb[0] * wb.plus, by, bz + sb[1] * wb.plus];
    const rb = [bx - sb[0] * wb.minus, by, bz - sb[1] * wb.minus];
    quad(m, la, lb, rb, ra, [0, 1, 0], color);
    if (!wa.walls) continue;
    quad(m, la, [la[0], la[1] + wallH, la[2]], [lb[0], lb[1] + wallH, lb[2]], lb, [sa[0], 0, sa[1]], color);
    quad(m, ra, rb, [rb[0], rb[1] + wallH, rb[2]], [ra[0], ra[1] + wallH, ra[2]], [-sa[0], 0, -sa[1]], color);
  }
  return m;
}

/** A round tube of radius r along a 3D path: wireform rails and support posts. */
export function tube(path3d, r, sides = 8, color = [1, 1, 1]) {
  const m = emptyMesh();
  const frames = path3d.map((p, i) => {
    const a = path3d[Math.max(0, i - 1)];
    const b = path3d[Math.min(path3d.length - 1, i + 1)];
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const tl = Math.hypot(...t) || 1;
    t = t.map((v) => v / tl);
    let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let n = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
    const nl = Math.hypot(...n) || 1;
    n = n.map((v) => v / nl);
    const bnorm = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    up = bnorm;
    return { n, b: up };
  });
  const ring = (i, k) => {
    const a = (k / sides) * Math.PI * 2;
    const { n, b } = frames[i];
    const d = [n[0] * Math.cos(a) + b[0] * Math.sin(a), n[1] * Math.cos(a) + b[1] * Math.sin(a), n[2] * Math.cos(a) + b[2] * Math.sin(a)];
    const p = path3d[i];
    return { p: [p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r], d };
  };
  for (let i = 0; i + 1 < path3d.length; i += 1) {
    for (let k = 0; k < sides; k += 1) {
      const a = ring(i, k);
      const b = ring(i, k + 1);
      const c = ring(i + 1, k + 1);
      const d = ring(i + 1, k);
      const v = m.positions.length / 3;
      pushVertex(m, a.p, a.d, color);
      pushVertex(m, b.p, b.d, color);
      pushVertex(m, c.p, c.d, color);
      pushVertex(m, d.p, d.d, color);
      m.indices.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
  }
  return m;
}

/** Append mesh b to mesh a, optionally moved by (dx, dy, dz). */
export function merge(a, b, dx = 0, dy = 0, dz = 0) {
  const base = a.positions.length / 3;
  for (let i = 0; i < b.positions.length; i += 3) a.positions.push(b.positions[i] + dx, b.positions[i + 1] + dy, b.positions[i + 2] + dz);
  a.normals.push(...b.normals);
  a.colors.push(...b.colors);
  a.uvs.push(...b.uvs);
  for (const i of b.indices) a.indices.push(i + base);
  return a;
}
