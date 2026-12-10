// Paints one frame of the playfield, flat in table units: art, inserts, toys, ramps, ball, popups.
import { TABLE } from './config.js';
import { TABLE_RESOLUTION } from './camera.js';
import { BUMPERS, DROP_TARGETS, INLANES, LANE_BOTTOM, LANE_POSTS, LANE_TOP, OUTLANES, RAMPS, SCENERY, SLING_LEFT, SLING_RIGHT, SPINNER, TOP_LANES } from './table-layout.js';
import { pointOnRamp } from './ramps.js';
import { MISSIONS } from './missions.js';
import { COLORS, path } from './palette.js';
import { arrowInsert, drawAuroraInsert, drawAuroraSky, lamp, laneArrows } from './inserts.js';
import { paintStaticArt } from './playfield-art.js';
import { drawBall, drawBumper, drawFlipper, drawLighthouse, drawPlunger, drawSlingshot, drawStormLantern, drawWhale } from './toys.js';
import { RAMP_LIFT, drawRamp, liftedOnRamp } from './ramp-art.js';

/** Paint the playfield for this frame; with `flat`, only what lies on it (the 3D view's texture). */
export function drawTable(ctx, game, flat = false) {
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
  // in 3D the beam starts at the modelled lighthouse
  if (flat) ctx.translate(SCENERY.lighthouse.x, SCENERY.lighthouse.y);
  else ctx.translate(LIGHTHOUSE.x, LIGHTHOUSE.y - 38);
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
  // the two locked lanterns, in the compass's lower rim
  for (let i = 0; i < 2; i += 1) lamp(ctx, 238 + i * 36, 724, 11, COLORS.gold, rules.locked > i || (rules.multiball && blink), String(i + 1));
  ctx.textAlign = 'center';
  // bonus multiplier lights around the compass
  for (let i = 2; i <= 6; i += 1) {
    const a = Math.PI + ((i - 2) / 4) * Math.PI;
    lamp(ctx, 256 + Math.cos(a) * 72, 652 + Math.sin(a) * 72, 13, COLORS.aurora, rules.bonusX >= i, `${i}X`);
  }
  if (flat) drawLanternInsert(ctx, 256, 660, rules.multiball || !!flashes.storm, time);
  else drawStormLantern(ctx, 256, 660, rules.multiball || !!flashes.storm, time);
  ctx.fillStyle = 'rgba(230,240,255,0.9)';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('STORM', 256, 690);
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
  // lane inserts: arrows down each inlane to the flipper, and the red outlane lights
  for (const s of INLANES) laneArrows(ctx, s.x, s.y - 30, COLORS.auroraBlue, !!flashes[`inlane-${s.side}`] || rules.comboTimer > 0);
  for (const s of OUTLANES) laneArrows(ctx, s.x, s.y - 30, COLORS.coral, !!flashes[`outlane-${s.side}`]);
  lamp(ctx, 41, 912, 8, COLORS.coral, rules.kickbackLit ? (flashes.kickback ? blink : true) : !!flashes.kickback, '');

  // general illumination: warm light pooling behind the slingshots and round the bumpers
  drawGeneralIllumination(ctx);

  // posts, slings, bumpers
  if (flat) drawContactShadows(ctx, game);
  else {
    for (const x of LANE_POSTS) {
      // a lane guide: a rubber-wrapped wall with a chrome cap at each end
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,10,0.45)';
      ctx.lineWidth = 11;
      path(ctx, [[x + 4, LANE_TOP + 6], [x + 4, LANE_BOTTOM + 6]]);
      ctx.stroke();
      ctx.strokeStyle = '#7a1d2a';
      ctx.lineWidth = 11;
      path(ctx, [[x, LANE_TOP], [x, LANE_BOTTOM]]);
      ctx.stroke();
      ctx.strokeStyle = COLORS.coral;
      ctx.lineWidth = 7;
      path(ctx, [[x - 1, LANE_TOP - 2], [x - 1, LANE_BOTTOM - 2]]);
      ctx.stroke();
      for (const y of [LANE_TOP - 2, LANE_BOTTOM - 2]) {
        ctx.fillStyle = '#e8eef8';
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawSlingshot(ctx, SLING_LEFT, !!flashes['sling-left']);
    drawSlingshot(ctx, SLING_RIGHT, !!flashes['sling-right']);
    for (let i = 0; i < BUMPERS.length; i += 1) drawBumper(ctx, BUMPERS[i], !!flashes[`bumper${i}`], i);
  }

  // drop targets: up they are tall gold plates, down they are slots in the playfield
  for (let i = 0; i < DROP_TARGETS.length; i += 1) {
    const t = DROP_TARGETS[i];
    if (rules.targetsDown[i]) {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(t.x - t.half, t.y - 3, t.half * 2, 6);
    } else if (!flat) {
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
  if (!flat && rules.postTimer > 0) drawHarbourPost(ctx, rules.postTimer);
  if (!flat) {
    for (const f of flippers) drawFlipper(ctx, f);
    for (const ball of balls) if (ball.live && !ball.ride) drawBall(ctx, ball);
  }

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
    if (!flat) drawRamp(ctx, ramp, riding || !!flashes[ramp.id], ramp.id === 'beacon' ? COLORS.gold : COLORS.aurora);
    ctx.save();
    ctx.fillStyle = 'rgba(10,20,45,0.85)';
    const at = pointOnRamp(ramp, flat ? 96 : 62);
    const label = { x: at.x + (flat ? (ramp.id === 'beacon' ? 30 : -30) : 0), y: flat ? at.y : at.y - at.height * RAMP_LIFT };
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
  if (!flat) drawLighthouse(ctx, LIGHTHOUSE.x, LIGHTHOUSE.y, 0.72);
  drawWhale(ctx, WHALE.x, WHALE.y, 0.62);
  if (!flat) for (const ball of balls) if (ball.live && ball.ride) drawBall(ctx, { ...ball, ...liftedOnRamp(ball) }, ball.ride.height);

  // the playfield's edges fall into shadow under the cabinet walls
  const vignette = ctx.createRadialGradient(256, 560, 220, 256, 560, 720);
  vignette.addColorStop(0, 'rgba(0,0,15,0)');
  vignette.addColorStop(1, 'rgba(0,0,15,0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);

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


/** Where the ramp toys stand: the lighthouse inside the Beacon ramp's turn, the whale on the Whale ramp's. */
const LIGHTHOUSE = { x: 92, y: 196 };
const WHALE = { x: 462, y: 214 };

let staticArt = null;

/** Warm pools of light from the lamps under the playfield: behind each slingshot and the bumpers. */
function drawGeneralIllumination(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, a] of [[128, 770, 90, 0.16], [384, 770, 90, 0.16], [258, 270, 150, 0.12], [256, 900, 120, 0.1]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, r);
    glow.addColorStop(0, `rgba(255,190,110,${a})`);
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The 3D view's soft shadows of the standing toys, painted into the playfield texture. */
function drawContactShadows(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,12,0.42)';
  const blob = (x, y, rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const b of BUMPERS) blob(b.x + 6, b.y + 10, b.r + 6, b.r + 2);
  blob(SCENERY.lighthouse.x + 8, SCENERY.lighthouse.y + 12, 22, 15);
  // the apron's toys stand on the apron's top, which shows this part of the texture
  blob(SCENERY.boat.x + 6, SCENERY.boat.y + 6, 46, 11);
  for (const l of SCENERY.lamps) blob(l.x + 5, l.y + 5, 6, 4);
  for (const sling of [SLING_LEFT, SLING_RIGHT]) {
    path(ctx, sling.map(([x, y]) => [x + 5, y + 8]));
    ctx.closePath();
    ctx.fill();
  }
  for (const x of LANE_POSTS) {
    ctx.fillRect(x - 3, LANE_TOP + 4, 10, LANE_BOTTOM - LANE_TOP + 6);
  }
  for (const ball of game.balls) {
    // a ball under the apron casts no shadow on top of it
    if (!ball.live || ball.y > SCENERY.apron.y0 - 4) continue;
    const lift = ball.ride ? ball.ride.height * RAMP_LIFT : 0;
    blob(ball.x + 4 + lift * 0.3, ball.y + 6 + lift * 0.4, ball.r * (1 + lift / 60), ball.r * 0.8 * (1 + lift / 60));
  }
  ctx.restore();
}

/** The Storm Lantern for the 3D view: a lamp flush with the playfield, flaring in multiball. */
function drawLanternInsert(ctx, x, y, lit, time) {
  ctx.save();
  if (lit) {
    const halo = ctx.createRadialGradient(x, y, 6, x, y, 64);
    halo.addColorStop(0, `rgba(200,160,255,${0.7 + 0.2 * Math.sin(time * 8)})`);
    halo.addColorStop(1, 'rgba(200,160,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 64, 0, Math.PI * 2);
    ctx.fill();
  }
  const brass = ctx.createLinearGradient(x - 22, y - 22, x + 22, y + 22);
  brass.addColorStop(0, '#ffe6a0');
  brass.addColorStop(0.5, '#b8862a');
  brass.addColorStop(1, '#ffe0a0');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  const glass = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 18);
  glass.addColorStop(0, lit ? '#ffffff' : '#c9b8ff');
  glass.addColorStop(0.35, lit ? '#d9c2ff' : '#6a55c8');
  glass.addColorStop(1, lit ? '#7a4fe8' : '#241a58');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,20,0.9)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    ctx.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
    ctx.stroke();
  }
  ctx.restore();
}

/** The harbour post between the flippers in the 2D view: a coral rubber post, blinking near its end. */
function drawHarbourPost(ctx, timeLeft) {
  if (timeLeft < 3 && Math.floor(timeLeft * 6) % 2 === 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,10,0.4)';
  ctx.beginPath();
  ctx.ellipse(260, 914, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath();
  ctx.arc(256, 904, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe3e6';
  ctx.beginPath();
  ctx.arc(254, 901, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
