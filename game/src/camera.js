// The tilted cabinet view. The playfield is painted flat, in table units, onto an offscreen canvas;
// the camera then lays it onto the screen as a player standing at the cabinet sees it: the far end
// (the top lanes) smaller, the flippers nearer and larger, the whole table wider than it is tall.
// It draws the flat canvas row band by row band, each band scaled for its distance.
import { TABLE, TILT } from './config.js';

const { width: W, height: H } = TABLE;
const { top: TOP, screenHeight: SH, centerX: CX, depth: K, stretch: STRETCH, resolution: RES, band: BAND } = TILT;
/** The scale of the nearest row, chosen so the whole table spans the screen height. */
const S0 = (SH * K) / (H * Math.log(1 + K));

export function createCamera() {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * RES);
  canvas.height = Math.round(H * RES);
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

/** Distance factor of table row v: 1 at the flippers' end, 1 + depth at the top. */
const depthAt = (v) => 1 + K * (1 - v / H);

/** Screen position and scale of the table point (u, v). */
export function project(u, v) {
  const z = depthAt(v);
  const s = S0 / z;
  return { x: CX + (u - W / 2) * s * STRETCH, y: TOP + S0 * (H / K) * Math.log((1 + K) / z), s };
}

/** The table row shown at screen row y. */
function rowAt(y) {
  const z = (1 + K) * Math.exp(-((y - TOP) * K) / (S0 * H));
  return H * (1 - (z - 1) / K);
}

/** Paint the flat table canvas onto the screen in perspective, band by band. */
export function blitTable(ctx, camera) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (let y = TOP; y < TOP + SH; y += BAND) {
    const v0 = rowAt(y);
    const v1 = Math.min(H, rowAt(y + BAND));
    const s = S0 / depthAt((v0 + v1) / 2);
    const w = W * s * STRETCH;
    ctx.drawImage(camera.canvas, 0, v0 * RES, W * RES, Math.max(0.5, (v1 - v0) * RES), CX - w / 2, y, w, BAND + 0.6);
  }
  ctx.restore();
}

/** The four screen corners of the table, for the cabinet's side rails. */
export function tableCorners() {
  return { topLeft: project(0, 0), topRight: project(W, 0), bottomLeft: project(0, H), bottomRight: project(W, H) };
}

export { RES as TABLE_RESOLUTION };
