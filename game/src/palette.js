// The colours of Beacon Bay and the drawing helpers every painter shares.

export const COLORS = {
  night: '#070b22',
  deep: '#0b1f45',
  sea: '#0e3a66',
  aurora: '#3cf2b8',
  auroraBlue: '#39c6ff',
  violet: '#9a6bff',
  gold: '#ffc94a',
  amber: '#ff9a3c',
  coral: '#ff5d6c',
  rail: '#d7e3f4',
  ink: '#e9f1ff',
};

/** Darken a #rrggbb colour to `k` of its brightness. */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

export function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
}
