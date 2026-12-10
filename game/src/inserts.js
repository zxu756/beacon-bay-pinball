// Insert lights: the round lamps, the arrows that point at each shot (with their trailing chevrons),
// the AURORA insert and the aurora that sweeps the playfield in the wizard mode. Lit means the
// shot or goal is live; dark means it is not.
import { TABLE } from './config.js';
import { shade } from './palette.js';

/** A glowing round light: dim when unlit, bright with a halo when lit. */
export function lamp(ctx, x, y, r, color, lit, label) {
  ctx.save();
  if (lit) {
    const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, lit ? '#ffffff' : 'rgba(255,255,255,0.25)');
  g.addColorStop(0.35, lit ? color : shade(color, 0.32));
  g.addColorStop(1, lit ? shade(color, 0.6) : shade(color, 0.18));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.stroke();
  if (label) {
    ctx.fillStyle = lit ? '#10142a' : 'rgba(230,240,255,0.55)';
    ctx.font = `bold ${Math.round(r * 1.15)}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
  ctx.restore();
}

/** An arrow-shaped insert pointing at a shot, lit to say the shot is worth taking now. */
export function arrowInsert(ctx, x, y, angle, color, lit, label) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // two chevrons trailing behind the arrow, the way a shot lane is lit on a real playfield
  for (let k = 2; k >= 1; k -= 1) {
    ctx.beginPath();
    ctx.moveTo(-14, 38 + k * 16);
    ctx.lineTo(0, 26 + k * 16);
    ctx.lineTo(14, 38 + k * 16);
    ctx.lineTo(14, 44 + k * 16);
    ctx.lineTo(0, 32 + k * 16);
    ctx.lineTo(-14, 44 + k * 16);
    ctx.closePath();
    ctx.fillStyle = lit ? color : shade(color, 0.3);
    ctx.globalAlpha = lit ? 1 - k * 0.22 : 1;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (lit) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
  }
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(19, 5);
  ctx.lineTo(8, 3);
  ctx.lineTo(8, 26);
  ctx.lineTo(-8, 26);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-19, 5);
  ctx.closePath();
  ctx.fillStyle = lit ? color : shade(color, 0.3);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.stroke();
  ctx.restore();
  if (label) {
    ctx.save();
    ctx.font = 'bold 13px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(5,10,30,0.85)';
    ctx.strokeText(label, x, y - 36);
    ctx.fillStyle = lit ? '#ffffff' : 'rgba(220,235,255,0.62)';
    ctx.fillText(label, x, y - 36);
    ctx.restore();
  }
}

/** The AURORA insert below the compass: dark until all four missions are done, then it glows. */
export function drawAuroraInsert(ctx, lit, time) {
  ctx.save();
  const x = 196;
  const y = 752;
  const w = 120;
  const h = 30;
  ctx.beginPath();
  ctx.moveTo(x + 15, y);
  ctx.lineTo(x + w - 15, y);
  ctx.quadraticCurveTo(x + w, y + h / 2, x + w - 15, y + h);
  ctx.lineTo(x + 15, y + h);
  ctx.quadraticCurveTo(x, y + h / 2, x + 15, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  const k = lit ? 1 : 0.28;
  g.addColorStop(0, shade('#3cf2b8', k));
  g.addColorStop(0.5, shade('#39c6ff', k));
  g.addColorStop(1, shade('#9a6bff', k));
  if (lit) {
    ctx.shadowColor = '#3cf2b8';
    ctx.shadowBlur = 22;
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.stroke();
  ctx.fillStyle = lit ? '#06122a' : 'rgba(220,240,255,0.55)';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AURORA', x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

/** While AURORA runs, bright ribbons of light sweep down the whole playfield. */
export function drawAuroraSky(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [['rgba(60,242,184,0.16)', 0], ['rgba(57,198,255,0.13)', 2], ['rgba(154,107,255,0.13)', 4]];
  for (const [color, phase] of ribbons) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 70;
    ctx.beginPath();
    for (let y = 0; y <= TABLE.height; y += 20) {
      const x = 256 + Math.sin(y / 120 + time * 1.3 + phase) * 170;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Three chevron inserts stacked down a lane, pointing the way the ball runs; bright when lit. */
export function laneArrows(ctx, x, y, color, lit) {
  ctx.save();
  for (let k = 0; k < 3; k += 1) {
    const cy = y + k * 15;
    ctx.beginPath();
    ctx.moveTo(x - 10, cy);
    ctx.lineTo(x, cy + 9);
    ctx.lineTo(x + 10, cy);
    ctx.lineTo(x + 10, cy + 5);
    ctx.lineTo(x, cy + 14);
    ctx.lineTo(x - 10, cy + 5);
    ctx.closePath();
    if (lit) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
    }
    ctx.fillStyle = lit ? color : shade(color, 0.32);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
