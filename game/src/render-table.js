// Paints the playfield: the night-harbour art (aurora, lighthouse, whale, compass rose, sea), the
// rails and rubbers, the insert lights that show what is lit, the buoy bumpers, slingshots, drop
// targets, lanes, spinner, flippers, ramps and balls. The static art is drawn once to an offscreen
// canvas; everything that moves or lights is drawn every frame.
import { FLIPPER, PHYSICS, TABLE } from './config.js';
import { TABLE_RESOLUTION } from './camera.js';
import {
  BUMPERS, DROP_TARGETS, INLANE_LEFT, INLANE_RIGHT, INLANES, LANE_BOTTOM, LANE_POSTS, LANE_TOP, ORBIT_GUIDE, OUTER_LEFT,
  OUTLANES, RAMPS, SHOOTER, SHOOTER_DIVIDER, SHOOTER_FLOOR, SHOOTER_OUTER, SLING_LEFT, SLING_RIGHT, SPINNER, TOP_LANES, topArc,
} from './table-layout.js';
import { flipperLift, flipperTip } from './flippers.js';
import { pointOnRamp } from './ramps.js';
import { MISSIONS } from './missions.js';

/**
 * Draw the whole playfield for this frame. `game` carries balls, flippers, rules (lights and flashes),
 * the plunger pull and the time, so the lights can blink.
 */
export function drawTable(ctx, game) {
  if (!staticArt) staticArt = paintStaticArt();
  const { rules, balls, flippers, time } = game;
  const flashes = rules.flashes;
  const blink = Math.floor(time * 4) % 2 === 0;
  ctx.save();
  ctx.setTransform(TABLE_RESOLUTION, 0, 0, TABLE_RESOLUTION, 0, 0);
  ctx.drawImage(staticArt, 0, 0, TABLE.width, TABLE.height);
  if (rules.aurora > 0) drawAuroraSky(ctx, time);

  // the lighthouse beam sweeps while the game runs
  ctx.save();
  const beam = Math.sin(time * 0.8) * 0.9 + 0.2;
  ctx.translate(LIGHTHOUSE.x, LIGHTHOUSE.y - 38);
  ctx.rotate(beam);
  const bg = ctx.createLinearGradient(0, 0, 260, 0);
  bg.addColorStop(0, 'rgba(255,230,140,0.38)');
  bg.addColorStop(1, 'rgba(255,230,140,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(260, -34);
  ctx.lineTo(260, 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // insert lights: the shots and what they are worth now
  const beaconHot = rules.lockLit || (rules.multiball && rules.jackpotRamp === 'beacon');
  const whaleHot = rules.multiball && rules.jackpotRamp === 'whale';
  const comboHot = rules.comboTimer > 0;
  const orbitReady = !rules.mission && !rules.multiball && rules.aurora === 0;
  const auroraReady = orbitReady && rules.missionsDone.every(Boolean);
  const orbitLabel = rules.extraBallLit ? 'EXTRA' : auroraReady ? 'AURORA' : orbitReady ? 'MISSION' : rules.mission?.id === 'song' ? 'SONG' : 'ORBIT';
  arrowInsert(ctx, 100, 578, -0.32, rules.lockLit ? COLORS.gold : COLORS.aurora, beaconHot ? blink : comboHot || flashes.beacon > 0, rules.multiball && rules.jackpotRamp === 'beacon' ? (rules.superLit ? 'SUPER' : 'JACKPOT') : rules.lockLit ? 'LOCK' : 'BEACON');
  arrowInsert(ctx, 50, 655, -0.5, COLORS.gold, rules.extraBallLit || auroraReady ? blink : orbitReady || comboHot || flashes.orbit > 0, orbitLabel);
  arrowInsert(ctx, 452, 578, 0.12, COLORS.auroraBlue, whaleHot ? blink : comboHot || flashes.whale > 0, whaleHot ? (rules.superLit ? 'SUPER' : 'JACKPOT') : 'WHALE');
  // lanterns locked toward storm multiball
  for (let i = 0; i < 2; i += 1) lamp(ctx, 150 + i * 28, 640, 11, COLORS.gold, rules.locked > i || (rules.multiball && blink), String(i + 1));
  ctx.fillStyle = 'rgba(255,214,120,0.9)';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERNS', 164, 668);
  // bonus multiplier lights around the compass
  for (let i = 2; i <= 6; i += 1) {
    const a = Math.PI + ((i - 2) / 4) * Math.PI;
    lamp(ctx, 256 + Math.cos(a) * 72, 652 + Math.sin(a) * 72, 13, COLORS.aurora, rules.bonusX >= i, `${i}X`);
  }
  lamp(ctx, 256, 652, 19, COLORS.violet, rules.multiball ? blink : !!flashes.storm, '⚡');
  ctx.fillStyle = 'rgba(230,240,255,0.9)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('STORM', 256, 688);
  // the four harbor missions, and AURORA once all four are done
  MISSIONS.forEach((m, i) => {
    const active = rules.mission && rules.mission.index === i;
    lamp(ctx, 214 + i * 28, 538, 11, COLORS.violet, rules.missionsDone[i] || (active && blink), m.letter);
  });
  drawAuroraInsert(ctx, rules.aurora > 0 ? true : auroraReady ? blink : false, time);
  // lamp target letters
  for (let i = 0; i < DROP_TARGETS.length; i += 1) {
    const t = DROP_TARGETS[i];
    lamp(ctx, t.x, t.y + 30, 11, COLORS.gold, rules.targetsDown[i] || (rules.lockLit && blink), t.letter);
  }
  // shoot again and ball save between the flippers
  lamp(ctx, 256, 872, 10, COLORS.coral, rules.ballSave > 0 ? blink || rules.ballSave > 3 : rules.extraBalls > 0, '');
  ctx.fillStyle = rules.ballSave > 0 || rules.extraBalls > 0 ? '#ffd7dc' : 'rgba(255,180,190,0.45)';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.fillText(rules.ballSave > 0 ? 'BALL SAVE' : 'SHOOT AGAIN', 256, 852);

  // top lanes with their letters
  for (let i = 0; i < TOP_LANES.length; i += 1) {
    const lane = TOP_LANES[i];
    const skill = rules.skillLive && rules.skillLane === i && blink;
    lamp(ctx, lane.x, lane.y + 4, 11, skill ? COLORS.violet : COLORS.aurora, rules.lanes[i] || skill || !!flashes[`lane${i}`], lane.letter);
  }
  for (const s of INLANES) lamp(ctx, s.x, s.y + 14, 6, COLORS.auroraBlue, !!flashes[`inlane-${s.side}`], '');
  for (const s of OUTLANES) lamp(ctx, s.x, s.y + 14, 6, COLORS.coral, !!flashes[`outlane-${s.side}`], '');
  lamp(ctx, 41, 912, 8, COLORS.coral, rules.kickbackLit ? (flashes.kickback ? blink : true) : !!flashes.kickback, '');

  // posts, slings, bumpers
  for (const x of LANE_POSTS) {
    ctx.strokeStyle = COLORS.coral;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    path(ctx, [[x, LANE_TOP], [x, LANE_BOTTOM]]);
    ctx.stroke();
    ctx.strokeStyle = '#ffe3e6';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  drawSling(ctx, SLING_LEFT, !!flashes['sling-left']);
  drawSling(ctx, SLING_RIGHT, !!flashes['sling-right']);
  for (let i = 0; i < BUMPERS.length; i += 1) drawBumper(ctx, BUMPERS[i], !!flashes[`bumper${i}`], i);

  // drop targets: up they are tall gold plates, down they are slots in the playfield
  for (let i = 0; i < DROP_TARGETS.length; i += 1) {
    const t = DROP_TARGETS[i];
    if (rules.targetsDown[i]) {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(t.x - t.half, t.y - 3, t.half * 2, 6);
    } else {
      // an upright plate: its face toward the player, its top edge catching the light
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(t.x - t.half + 3, t.y + 2, t.half * 2 - 2, 8);
      ctx.fillStyle = flashes[`target${i}`] ? '#ffffff' : COLORS.gold;
      ctx.fillRect(t.x - t.half + 1, t.y - 20, t.half * 2 - 2, 24);
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(t.x - t.half + 1, t.y - 20, t.half * 2 - 2, 4);
      ctx.fillStyle = '#3b2a06';
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.letter, t.x, t.y - 6);
    }
  }

  // the spinner: a plate that turns as it is passed
  const spin = (flashes.spinner ?? 0) * 30 + time * 0;
  ctx.save();
  ctx.strokeStyle = '#e9f1ff';
  ctx.lineWidth = 3;
  const half = (SPINNER.bx - SPINNER.ax) / 2;
  const sx = (SPINNER.ax + SPINNER.bx) / 2;
  ctx.beginPath();
  ctx.moveTo(sx - half, SPINNER.ay);
  ctx.lineTo(sx + half, SPINNER.ay);
  ctx.stroke();
  ctx.fillStyle = flashes.spinner ? COLORS.gold : '#8fb4d9';
  ctx.fillRect(sx - half + 3, SPINNER.ay - 5 * Math.abs(Math.cos(spin)), half * 2 - 6, 10 * Math.abs(Math.cos(spin)) + 1);
  ctx.restore();

  drawPlunger(ctx, game.plungerPull);
  for (const f of flippers) drawFlipper(ctx, f);
  for (const ball of balls) if (ball.live && !ball.ride) drawBall(ctx, ball);

  // ramp entrances: a plastic plate with chevrons pointing up the ramp
  for (const ramp of RAMPS) {
    const m = ramp.mouth;
    const lit = !!flashes[ramp.id] || (ramp.id === 'beacon' ? beaconHot : whaleHot);
    ctx.save();
    ctx.fillStyle = lit ? 'rgba(255,214,120,0.30)' : 'rgba(120,215,255,0.18)';
    ctx.fillRect(m.ax, m.ay - 30, m.bx - m.ax, 92);
    ctx.strokeStyle = lit ? COLORS.gold : 'rgba(170,235,255,0.75)';
    ctx.lineWidth = 3;
    const cx = (m.ax + m.bx) / 2;
    for (let k = 0; k < 3; k += 1) {
      const y = m.ay + 46 - k * 22;
      ctx.beginPath();
      ctx.moveTo(cx - 14, y + 8);
      ctx.lineTo(cx, y - 4);
      ctx.lineTo(cx + 14, y + 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ramps go over the playfield, and the balls riding them over the ramps
  for (const ramp of RAMPS) {
    const riding = balls.some((b) => b.live && b.ride && b.ride.ramp === ramp);
    drawRamp(ctx, ramp, riding || !!flashes[ramp.id], ramp.id === 'beacon' ? COLORS.gold : COLORS.aurora);
    ctx.save();
    ctx.fillStyle = 'rgba(10,20,45,0.85)';
    const at = pointOnRamp(ramp, 62);
    const label = { x: at.x, y: at.y - at.height * RAMP_LIFT };
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8,16,40,0.9)';
    ctx.fillRect(label.x - 38, label.y - 20, 76, 40);
    ctx.strokeStyle = ramp.id === 'beacon' ? COLORS.gold : COLORS.aurora;
    ctx.lineWidth = 2;
    ctx.strokeRect(label.x - 38, label.y - 20, 76, 40);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ramp.id === 'beacon' ? 'BEACON' : 'WHALE', label.x, label.y - 8);
    ctx.fillText('RAMP', label.x, label.y + 10);
    ctx.restore();
  }
  // the toys standing at the top of each ramp: the lighthouse and the whale
  drawLighthouse(ctx, LIGHTHOUSE.x, LIGHTHOUSE.y, 0.72);
  drawWhale(ctx, WHALE.x, WHALE.y, 0.62);
  for (const ball of balls) if (ball.live && ball.ride) drawBall(ctx, { ...ball, ...liftedOnRamp(ball) }, ball.ride.height);

  // floating scores where they were won
  for (const p of rules.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / 1.1);
    ctx.font = `bold ${p.text.length > 8 ? 15 : 17}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(5,8,20,0.9)';
    const y = p.y - p.age * 40;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.text.includes('JACKPOT') ? COLORS.aurora : COLORS.gold;
    ctx.fillText(p.text, p.x, y);
    ctx.restore();
  }
  ctx.restore();
}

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

/** Where the ramp toys stand: the lighthouse inside the Beacon ramp's turn, the whale on the Whale ramp's. */
const LIGHTHOUSE = { x: 92, y: 196 };
const WHALE = { x: 462, y: 214 };

function path(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
}

/** The playfield outline: the arc over the top, down the right wall, across the bottom and up the left. */
function playfieldOutline() {
  return [...topArc(), [540, 1000], [22, 1000], ...OUTER_LEFT.slice().reverse()];
}

/** A glowing round light: dim when unlit, bright with a halo when lit. */
function lamp(ctx, x, y, r, color, lit, label) {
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

/** The AURORA insert below the compass: dark until all four missions are done, then it glows. */
function drawAuroraInsert(ctx, lit, time) {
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
function drawAuroraSky(ctx, time) {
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

/** An arrow-shaped insert pointing at a shot, lit to say the shot is worth taking now. */
function arrowInsert(ctx, x, y, angle, color, lit, label) {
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

/** Darken a #rrggbb colour to `k` of its brightness. */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

/** The lighthouse that gives the table its name, standing where the Beacon ramp turns. */
function drawLighthouse(ctx, x, y, s) {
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
function drawWhale(ctx, x, y, s) {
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
function paintStaticArt() {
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

let staticArt = null;

/** A slingshot: a white plastic triangle with a coral rubber on its kicking face. */
function drawSling(ctx, points, flashing) {
  ctx.save();
  path(ctx, points);
  ctx.closePath();
  ctx.fillStyle = flashing ? '#fff3c4' : '#e7ecf7';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = COLORS.coral;
  ctx.lineJoin = 'round';
  ctx.stroke();
  const [a, , c] = points;
  ctx.fillStyle = flashing ? COLORS.gold : 'rgba(255,93,108,0.35)';
  ctx.beginPath();
  ctx.moveTo(a[0] + (c[0] - a[0]) * 0.2, a[1] + (c[1] - a[1]) * 0.2);
  ctx.lineTo(a[0] + (c[0] - a[0]) * 0.8, a[1] + (c[1] - a[1]) * 0.8);
  ctx.lineTo((a[0] + points[1][0] + c[0]) / 3, (a[1] + points[1][1] + c[1]) / 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A buoy pop bumper: red-and-white cap, coral skirt, and a flash when it fires. */
function drawBumper(ctx, base, flashing, index) {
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
function drawFlipper(ctx, f) {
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
  ctx.fillStyle = '#f5f2ea';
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
function drawBall(ctx, ball, height = 0) {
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
const RAMP_LIFT = 30;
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
function drawRamp(ctx, ramp, lit, accent) {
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
  ctx.strokeStyle = lit ? 'rgba(40,120,110,0.55)' : 'rgba(30,70,120,0.55)';
  ctx.lineWidth = 28;
  path(ctx, lifted.map(([x, y]) => [x, y + 5]));
  ctx.stroke();
  if (lit) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
  }
  ctx.strokeStyle = lit ? 'rgba(150,255,225,0.42)' : 'rgba(130,215,255,0.26)';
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
  for (const [offset, color, width] of [[-8, '#5d6a80', 4.5], [8, '#5d6a80', 4.5], [-8, lit ? accent : '#e8f0fb', 2.5], [8, lit ? accent : '#e8f0fb', 2.5]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    path(ctx, offsetPath(rail, offset));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,232,248,0.8)';
  ctx.lineWidth = 1.5;
  const left = offsetPath(rail, -8);
  const right = offsetPath(rail, 8);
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
function drawPlunger(ctx, pull) {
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

export { drawBall, lamp, PHYSICS };
