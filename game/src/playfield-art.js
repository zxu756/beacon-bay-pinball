// The playfield art that never changes, painted once onto its own canvas: the night sky with the
// aurora and stars, the sea, the compass rose, the apron with the drain plaque, the painted labels
// that name every part of the table, and the chrome rails.
import { TABLE } from './config.js';
import {
  INLANE_LEFT, INLANE_RIGHT, LANE_BOTTOM, LANE_POSTS, LANE_TOP, ORBIT_GUIDE, OUTER_LEFT, RAMPS, SHOOTER_DIVIDER, SHOOTER_FLOOR, SHOOTER_OUTER, topArc,
} from './table-layout.js';
import { COLORS, path } from './palette.js';

/** The playfield outline: the arc over the top, down the right wall, across the bottom and up the left. */
function playfieldOutline() {
  return [...topArc(), [540, 1000], [22, 1000], ...OUTER_LEFT.slice().reverse()];
}

/** The compass rose painted in the middle of the table, under the bonus-multiplier lights. */
function drawCompass(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(150,210,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const long = i % 2 === 0 ? r * 0.98 : r * 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * long, Math.sin(a) * long);
    ctx.lineTo(Math.cos(a + 0.22) * r * 0.16, Math.sin(a + 0.22) * r * 0.16);
    ctx.lineTo(Math.cos(a - 0.22) * r * 0.16, Math.sin(a - 0.22) * r * 0.16);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,214,120,0.55)' : 'rgba(120,200,255,0.4)';
    ctx.fill();
  }
  ctx.restore();
}

/** Painted words that name every part of the table, as the plastics and inserts of a real one do. */
function paintLabels(ctx) {
  const label = (words, x, y, size, color, angle = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(5,10,30,0.85)';
    ctx.strokeText(words, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(words, 0, 0);
    ctx.restore();
  };
  label('TIDE LANES · SKILL SHOT', 258, 76, 15, '#9ff7dc');
  label('BUOY BUMPERS', 258, 368, 16, '#ffd0d6');
  label('LAMP TARGETS', 258, 494, 14, '#ffe3a0');
  label('GULL ORBIT', 41, 380, 14, '#ffe3a0', -Math.PI / 2);
  label('SPINNER', 41, 476, 11, '#dbe9ff');
  label('OUTLANE', 41, 870, 12, '#ff9aa5', -Math.PI / 2);
  label('OUTLANE', 472, 870, 12, '#ff9aa5', -Math.PI / 2);
  label('INLANE', 80, 812, 10, '#bfe9ff', -Math.PI / 2);
  label('INLANE', 432, 812, 10, '#bfe9ff', -Math.PI / 2);
  label('PLUNGE', 516, 900, 12, '#dbe9ff', -Math.PI / 2);
  label('KICKBACK', 41, 952, 11, '#ffd7dc', -Math.PI / 2);
  label('HARBOR MISSIONS', 258, 516, 12, '#e2d4ff');
}

/** Everything that never changes, painted once at table resolution. */
export function paintStaticArt() {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(TABLE.width * 2);
  canvas.height = Math.ceil(TABLE.height * 2);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  // cabinet wood around the playfield
  ctx.fillStyle = '#121a33';
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);

  ctx.save();
  path(ctx, playfieldOutline());
  ctx.closePath();
  ctx.clip();

  const sky = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  sky.addColorStop(0, '#111a55');
  sky.addColorStop(0.3, '#15357a');
  sky.addColorStop(0.62, '#145094');
  sky.addColorStop(1, '#0c2b5c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);

  // aurora ribbons across the top
  const ribbons = [
    { y: 60, amp: 26, color: 'rgba(60,242,184,0.42)', width: 50 },
    { y: 104, amp: 20, color: 'rgba(57,198,255,0.30)', width: 38 },
    { y: 146, amp: 30, color: 'rgba(154,107,255,0.30)', width: 42 },
  ];
  for (const r of ribbons) {
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 0; x <= TABLE.width; x += 10) {
      const y = r.y + Math.sin(x / 70) * r.amp + Math.sin(x / 23) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // stars, placed by a fixed sequence so the sky never changes
  let seed = 7;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = (seed % 1000) / 1000 * TABLE.width;
    seed = (seed * 16807) % 2147483647;
    const y = (seed % 1000) / 1000 * 420;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 14;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;

  // the sea: rolling wave lines down the lower table
  for (let row = 0; row < 16; row += 1) {
    const y = 470 + row * 34;
    ctx.strokeStyle = `rgba(120,200,255,${0.05 + (row % 3) * 0.03})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= TABLE.width; x += 8) {
      const wy = y + Math.sin((x + row * 40) / 28) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  drawCompass(ctx, 256, 640, 92);

  // lane guide paint under the top lanes
  ctx.fillStyle = 'rgba(10,20,50,0.55)';
  ctx.fillRect(LANE_POSTS[0], LANE_TOP - 6, LANE_POSTS[4] - LANE_POSTS[0], LANE_BOTTOM - LANE_TOP + 22);

  // the shooter lane floor
  ctx.fillStyle = '#0a1530';
  ctx.fillRect(494, 330, 46, 670);
  ctx.restore();

  // apron: the panel the flippers sit above
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, 1000);
  ctx.lineTo(22, 900);
  ctx.lineTo(60, 800);
  ctx.lineTo(156, 858);
  ctx.lineTo(160, 930);
  ctx.lineTo(352, 930);
  ctx.lineTo(356, 858);
  ctx.lineTo(452, 800);
  ctx.lineTo(492, 900);
  ctx.lineTo(492, 1000);
  ctx.closePath();
  const apron = ctx.createLinearGradient(0, 800, 0, 1000);
  apron.addColorStop(0, '#1a2347');
  apron.addColorStop(1, '#0c1226');
  ctx.fillStyle = apron;
  ctx.fill();
  ctx.restore();
  // the drain: a red plaque under the gap between the flippers
  ctx.fillStyle = '#3a0c14';
  ctx.fillRect(206, 932, 100, 20);
  ctx.strokeStyle = COLORS.coral;
  ctx.lineWidth = 2;
  ctx.strokeRect(206, 932, 100, 20);
  ctx.fillStyle = '#ff8a96';
  ctx.font = 'bold 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼ DRAIN ▼', 256, 947);
  ctx.fillStyle = 'rgba(255,201,74,0.9)';
  ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('BEACON  BAY', 256, 969);
  paintLabels(ctx);

  // rails and guides
  const rails = [topArc(), OUTER_LEFT, ORBIT_GUIDE, SHOOTER_OUTER, SHOOTER_DIVIDER, SHOOTER_FLOOR, INLANE_LEFT, INLANE_RIGHT];
  for (const r of rails) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#3c4a6e';
    ctx.lineWidth = 9;
    path(ctx, r);
    ctx.stroke();
    ctx.strokeStyle = COLORS.rail;
    ctx.lineWidth = 3.5;
    path(ctx, r);
    ctx.stroke();
  }
  // ramp mouths: the plastic entrance walls
  for (const ramp of RAMPS) {
    for (const [a, b] of ramp.walls) {
      ctx.strokeStyle = '#3c4a6e';
      ctx.lineWidth = 10;
      path(ctx, [a, b]);
      ctx.stroke();
      ctx.strokeStyle = '#9feaff';
      ctx.lineWidth = 4;
      path(ctx, [a, b]);
      ctx.stroke();
    }
  }
  return canvas;
}
