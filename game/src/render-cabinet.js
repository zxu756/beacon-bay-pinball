// Paints the cabinet around the tilted playfield: the side art and wooden rails beside the table,
// and on the right the score display with its call-outs,
// the ball / bonus / combo / jackpot / tilt readouts, the Harbor Log (every mission with its lights),
// the score to beat and the controls. It also lays the attract, pause, bonus-count and game-over
// cards over the table.
import { RULES, TABLE, VIEW } from './config.js';
import { COLORS } from './palette.js';
import { lamp } from './inserts.js';
import { project, tableCorners } from './camera.js';
import { MISSIONS, missionStatus } from './missions.js';

/** Everything of the cabinet drawn over and around the playfield for this frame. */
export function drawCabinet(ctx, game) {
  drawScorePanel(ctx, game);
  drawOverlay(ctx, game);
}

/**
 * The cabinet behind everything: the floor, the two inner side walls of the cabinet seen in
 * perspective (walnut with grain running toward the back, lit from above, a chrome side rail on
 * top) and the lockdown bar across the front. The playfield is laid between the walls.
 */
export function drawCabinetBackground(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#05070f');
  g.addColorStop(1, '#0d1222');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const c = tableCorners();
  const walls = [
    { edgeTop: c.topLeft, edgeBottom: c.bottomLeft, railTop: { x: c.topLeft.x - 70, y: -6 }, railBottom: { x: -60, y: VIEW.height + 40 }, side: -1 },
    { edgeTop: c.topRight, edgeBottom: c.bottomRight, railTop: { x: c.topRight.x + 70, y: -6 }, railBottom: { x: PANEL.x + 60, y: VIEW.height + 40 }, side: 1 },
  ];
  for (const w of walls) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w.edgeTop.x, w.edgeTop.y);
    ctx.lineTo(w.railTop.x, w.railTop.y);
    ctx.lineTo(w.railBottom.x, w.railBottom.y);
    ctx.lineTo(w.edgeBottom.x, w.edgeBottom.y + 12);
    ctx.closePath();
    const wood = ctx.createLinearGradient(w.edgeBottom.x, 0, w.railBottom.x * 0.5 + w.edgeBottom.x * 0.5, 0);
    wood.addColorStop(0, '#24140c');
    wood.addColorStop(1, '#6b4426');
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.clip();
    // the grain runs from the front of the cabinet toward the back
    ctx.strokeStyle = 'rgba(255,214,160,0.07)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 14; k += 1) {
      const u = k / 13;
      ctx.beginPath();
      ctx.moveTo(w.edgeTop.x + (w.railTop.x - w.edgeTop.x) * u, w.edgeTop.y + (w.railTop.y - w.edgeTop.y) * u);
      ctx.lineTo(w.edgeBottom.x + (w.railBottom.x - w.edgeBottom.x) * u, w.edgeBottom.y + (w.railBottom.y - w.edgeBottom.y) * u);
      ctx.stroke();
    }
    // light from the playfield spills onto the wall near the glass
    const spill = ctx.createLinearGradient(w.edgeBottom.x, 0, w.edgeBottom.x - w.side * -120, 0);
    spill.addColorStop(0, 'rgba(90,170,255,0.18)');
    spill.addColorStop(1, 'rgba(90,170,255,0)');
    ctx.fillStyle = spill;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    // the chrome side rail along the top of the wall
    for (const [width, color] of [[16, '#2a2f3a'], [10, '#aeb8c8'], [3, '#ffffff']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(w.railTop.x, w.railTop.y);
      ctx.lineTo(w.railBottom.x, w.railBottom.y);
      ctx.stroke();
    }
    // the playfield's own edge: a dark seam where wood meets the glass
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w.edgeTop.x, w.edgeTop.y);
    ctx.lineTo(w.edgeBottom.x, w.edgeBottom.y + 12);
    ctx.stroke();
  }
}

/** Laid over the table: the lockdown bar across the front and a faint reflection on the glass. */
export function drawGlassAndLockdown(ctx) {
  const c = tableCorners();
  ctx.save();
  const glare = ctx.createLinearGradient(c.topLeft.x, 0, c.topRight.x, VIEW.height);
  glare.addColorStop(0.3, 'rgba(255,255,255,0)');
  glare.addColorStop(0.42, 'rgba(255,255,255,0.05)');
  glare.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = glare;
  ctx.beginPath();
  ctx.moveTo(c.topLeft.x, c.topLeft.y);
  ctx.lineTo(c.topRight.x, c.topRight.y);
  ctx.lineTo(c.bottomRight.x, c.bottomRight.y);
  ctx.lineTo(c.bottomLeft.x, c.bottomLeft.y);
  ctx.closePath();
  ctx.fill();
  const bar = ctx.createLinearGradient(0, VIEW.height - 14, 0, VIEW.height);
  bar.addColorStop(0, '#f2f5fa');
  bar.addColorStop(0.5, '#8a94a6');
  bar.addColorStop(1, '#2c313c');
  ctx.fillStyle = bar;
  ctx.fillRect(0, VIEW.height - 12, PANEL.x - 6, 12);
  ctx.restore();
}



const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const PANEL = { x: 944, y: 10, w: 326, h: 780 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

/** A panel of the cabinet: dark glass with a chrome edge. */
function panel(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#121c42');
  g.addColorStop(1, '#0a1029');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(160,190,240,0.35)';
  ctx.stroke();
  ctx.restore();
}

/** The score display: amber digits behind a dot-matrix screen, the way a pinball display glows. */
function scoreDisplay(ctx, x, y, w, h, lines) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#140b02';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#4a3410';
  ctx.stroke();
  ctx.clip();
  ctx.shadowColor = 'rgba(255,150,40,0.9)';
  ctx.shadowBlur = 14;
  for (const line of lines) text(ctx, line.text, x + w / 2, y + line.y, line.size, line.color ?? '#ffb347', 'center', line.weight ?? 'bold');
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(20,11,2,0.55)';
  for (let gx = x; gx < x + w; gx += 4) ctx.fillRect(gx, y, 1.2, h);
  for (let gy = y; gy < y + h; gy += 4) ctx.fillRect(x, gy, w, 1.2);
  ctx.restore();
}

/** One row of the Harbor Log: a mission name, its lights and what it leads to. */
function missionRow(ctx, x, y, title, letters, litFlags, color, note) {
  text(ctx, title, x, y, 13, COLORS.ink);
  for (let i = 0; i < letters.length; i += 1) lamp(ctx, x + 11 + i * 25, y + 16, 10, color, litFlags[i], letters[i]);
  text(ctx, note, x + 11 + letters.length * 25 + 2, y + 21, 12, 'rgba(210,228,255,0.85)', 'left', 'normal');
}

/** The right-hand panel: title, score display, readouts, the Harbor Log, score to beat, controls. */
function drawScorePanel(ctx, game) {
  const { x, y, w, h } = PANEL;
  const r = game.rules;
  const blink = Math.floor(game.time * 4) % 2 === 0;
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.85)';
  ctx.shadowBlur = 12;
  text(ctx, 'BEACON BAY', x + 18, y + 40, 31, COLORS.gold, 'left', '900');
  ctx.restore();
  text(ctx, 'NIGHT HARBOUR PINBALL', x + 20, y + 58, 11, 'rgba(210,225,255,0.75)');
  if (game.mode !== 'attract') text(ctx, `BALL ${Math.min(r.ball, RULES.ballsPerGame)} / ${RULES.ballsPerGame}`, x + w - 18, y + 58, 13, COLORS.gold, 'right');

  // the score display: the score, labelled, or a call-out as it happens
  const callout = r.callouts[0];
  const status = missionStatus(r);
  const lines = [];
  if (game.mode === 'attract') {
    lines.push({ text: 'PRESS SPACE', y: 52, size: 34 }, { text: 'OR CLICK TO PLAY', y: 88, size: 20 });
  } else if (callout && game.mode === 'play') {
    lines.push({ text: callout.title, y: 48, size: callout.title.length > 12 ? 28 : 36, color: '#ffd47a' }, { text: callout.detail, y: 80, size: callout.detail.length > 22 ? 13 : 17 }, { text: `SCORE ${fmt(r.score)}`, y: 106, size: 15, color: '#ff9e3d' });
  } else {
    lines.push({ text: 'SCORE', y: 22, size: 12, color: '#ff9e3d' }, { text: fmt(r.score), y: 70, size: r.score >= 10000000 ? 44 : 50 });
    const under = status ? `${status.title} · ${status.detail}` : `BALL ${Math.min(r.ball, RULES.ballsPerGame)} OF ${RULES.ballsPerGame}${r.extraBalls ? '  +EXTRA' : ''}`;
    lines.push({ text: under.toUpperCase(), y: 102, size: under.length > 26 ? 13 : 16, color: '#ff9e3d' });
  }
  scoreDisplay(ctx, x + 12, y + 70, w - 24, 116, lines);

  // readouts
  const row = y + 208;
  const cells = [
    ['BONUS', `${r.bonusX}X`, COLORS.aurora],
    ['COMBO', r.combo > 1 ? `${r.combo}X` : '—', r.combo > 1 ? COLORS.gold : 'rgba(200,220,255,0.4)'],
    ['NEXT JACKPOT', fmt(r.jackpot), r.multiball ? COLORS.aurora : 'rgba(200,220,255,0.55)'],
  ];
  cells.forEach(([label, value, color], k) => {
    const cx = x + 18 + k * 92;
    text(ctx, label, cx, row, 11, 'rgba(200,220,255,0.7)');
    text(ctx, value, cx, row + 24, k === 2 ? 18 : 22, color);
  });
  const saving = r.ballSave > 0 && game.mode === 'play';
  lamp(ctx, x + 26, row + 46, 7, COLORS.coral, saving, '');
  text(ctx, saving ? `BALL SAVE ${Math.ceil(r.ballSave)}s` : 'BALL SAVE', x + 38, row + 51, 12, saving ? '#ffd7dc' : 'rgba(255,190,200,0.45)');
  lamp(ctx, x + 150, row + 46, 7, COLORS.violet, r.multiball, '');
  text(ctx, r.multiball ? 'STORM MULTIBALL' : 'STORM READY', x + 162, row + 51, 12, r.multiball ? '#e2d4ff' : 'rgba(210,190,255,0.45)');
  const warnings = r.tiltWarnings ?? 0;
  text(ctx, 'TILT', x + 18, row + 76, 11, 'rgba(200,220,255,0.7)');
  for (let k = 0; k < 3; k += 1) lamp(ctx, x + 58 + k * 18, row + 72, 6, COLORS.coral, warnings > k, '');
  text(ctx, r.tilted ? 'TILT!' : warnings > 0 ? 'CAREFUL' : 'NUDGE X · C · V', x + 118, row + 77, 11, r.tilted ? COLORS.coral : 'rgba(200,220,255,0.6)', 'left', 'normal');

  // the Harbor Log: every goal and its lights
  let m = y + 312;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 16, m - 18, w - 32, 1);
  text(ctx, 'HARBOR LOG', x + 18, m, 14, COLORS.gold);
  m += 20;
  missionRow(ctx, x + 18, m, 'TIDE LANES', ['T', 'I', 'D', 'E'], r.lanes, COLORS.aurora, r.postTimer > 0 ? `POST UP ${Math.ceil(r.postTimer)}s` : `→ ${Math.min(RULES.maxBonusX, r.bonusX + 1)}X + POST`);
  m += 40;
  missionRow(ctx, x + 18, m, 'LAMP TARGETS', ['L', 'A', 'M', 'P'], r.targetsDown, COLORS.gold, r.lockLit ? 'LOCK IS LIT' : '→ LIGHT LOCK');
  m += 40;
  missionRow(ctx, x + 18, m, 'LANTERNS', ['1', '2'], [r.locked >= 1 || r.multiball, r.locked >= 2 || r.multiball], COLORS.gold, '→ STORM MULTIBALL');
  m += 40;
  const jp = [r.multiball && r.jackpotRamp === 'beacon', r.multiball && r.jackpotRamp === 'whale'];
  missionRow(ctx, x + 18, m, 'JACKPOTS', ['B', 'W'], jp, COLORS.aurora, r.superLit ? 'SUPER IS LIT' : 'TWO LIGHT SUPER 1M');
  m += 40;
  const active = r.mission ? r.mission.index : -1;
  const lit = MISSIONS.map((mm, k) => r.missionsDone[k] || (active === k && blink));
  const missionNote = r.aurora > 0 ? 'AURORA IS ON' : r.missionsDone.every(Boolean) ? 'AURORA LIT: ORBIT' : status ? status.title : 'ORBIT STARTS NEXT';
  missionRow(ctx, x + 18, m, 'HARBOR MISSIONS', MISSIONS.map((mm) => mm.letter), lit, COLORS.violet, missionNote);
  m += 40;
  const rampsToEb = Math.max(0, RULES.extraBallAtRamps - r.gameTally.ramps);
  missionRow(ctx, x + 18, m, 'EXTRA BALL · KICKBACK', ['EB', 'KB'], [r.extraBallLit, !!r.kickbackLit], COLORS.coral, r.extraBallLit ? 'SHOOT THE ORBIT' : r.extraBallGiven ? 'EB COLLECTED' : `EB IN ${rampsToEb} RAMPS`);

  // the score to beat
  m += 60;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 16, m - 18, w - 32, 1);
  text(ctx, 'HIGH SCORES', x + 18, m, 14, COLORS.gold);
  game.highScores.slice(0, 3).forEach((entry, k) => {
    const mine = game.lastRank === k && game.mode === 'over';
    text(ctx, `${k + 1}. ${entry.name}`, x + 18, m + 20 + k * 18, 12, mine ? COLORS.aurora : 'rgba(230,240,255,0.85)', 'left', mine ? 'bold' : 'normal');
    text(ctx, fmt(entry.score), x + w - 18, m + 20 + k * 18, 12, mine ? COLORS.aurora : COLORS.ink, 'right');
  });

  // controls
  m += 84;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 16, m - 16, w - 32, 1);
  const keys = [
    ['Z / ← / LEFT CLICK', 'LEFT FLIPPER'],
    ['/ / → / RIGHT CLICK', 'RIGHT FLIPPER'],
    ['HOLD SPACE, LET GO', 'PLUNGER'],
    ['X C V · P · M', 'NUDGE · PAUSE · SOUND'],
  ];
  keys.forEach(([k, what], n) => {
    text(ctx, k, x + 18, m + n * 17, 11, COLORS.ink);
    text(ctx, what, x + w - 18, m + n * 17, 10, 'rgba(200,220,255,0.7)', 'right', 'normal');
  });
}

/** A dark card over the middle of the table for attract, pause, bonus and game over. */
function tableCard(ctx, h, w = 400, glow = false) {
  const centre = project(TABLE.width / 2 - 24, 470);
  const x = centre.x - w / 2;
  const y = centre.y - h / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  const fill = ctx.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, 'rgba(18,28,70,0.94)');
  fill.addColorStop(1, 'rgba(6,10,28,0.94)');
  ctx.fillStyle = fill;
  if (glow) {
    ctx.shadowColor = 'rgba(255,190,80,0.8)';
    ctx.shadowBlur = 26;
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = glow ? 3 : 2;
  ctx.strokeStyle = 'rgba(255,201,74,0.85)';
  ctx.stroke();
  ctx.restore();
  return { x, y, w };
}

function drawOverlay(ctx, game) {
  const r = game.rules;
  if (game.mode === 'attract') {
    const c = tableCard(ctx, 236);
    text(ctx, 'BEACON BAY', c.x + c.w / 2, c.y + 56, 38, COLORS.gold, 'center', '900');
    text(ctx, 'Light the LAMP, lock two lanterns,', c.x + c.w / 2, c.y + 96, 16, COLORS.ink, 'center', 'normal');
    text(ctx, 'ride the storm for jackpots.', c.x + c.w / 2, c.y + 118, 16, COLORS.ink, 'center', 'normal');
    text(ctx, 'HOLD SPACE, LET GO TO LAUNCH', c.x + c.w / 2, c.y + 166, 18, COLORS.aurora, 'center');
    text(ctx, 'Z and / flip  ·  or click left and right', c.x + c.w / 2, c.y + 198, 14, 'rgba(200,220,255,0.75)', 'center', 'normal');
  } else if (game.mode === 'paused') {
    const c = tableCard(ctx, 120);
    text(ctx, 'PAUSED', c.x + c.w / 2, c.y + 58, 38, COLORS.gold, 'center');
    text(ctx, 'press P to play on', c.x + c.w / 2, c.y + 92, 16, COLORS.ink, 'center', 'normal');
  } else if (game.mode === 'bonus') {
    const bonus = game.bonus;
    const c = tableCard(ctx, 290);
    text(ctx, r.tilted ? 'TILT — NO BONUS' : `END OF BALL ${r.ball}`, c.x + c.w / 2, c.y + 44, 26, r.tilted ? COLORS.coral : COLORS.gold, 'center');
    bonus.lines.forEach(([name, count, value], i) => {
      const shown = game.bonusShown > i;
      text(ctx, `${name} × ${count}`, c.x + 36, c.y + 86 + i * 26, 17, shown ? COLORS.ink : 'rgba(200,220,255,0.3)');
      text(ctx, fmt(value), c.x + c.w - 36, c.y + 86 + i * 26, 17, shown ? COLORS.ink : 'rgba(200,220,255,0.3)', 'right');
    });
    text(ctx, `× ${bonus.multiplier} BONUS MULTIPLIER`, c.x + c.w / 2, c.y + 230, 17, COLORS.aurora, 'center');
    text(ctx, `BONUS ${fmt(game.bonusShown > bonus.lines.length ? bonus.total : 0)}`, c.x + c.w / 2, c.y + 268, 26, COLORS.gold, 'center');
  } else if (game.mode === 'over') {
    const c = tableCard(ctx, 380, 400, true);
    ctx.save();
    ctx.shadowColor = 'rgba(255,170,60,0.9)';
    ctx.shadowBlur = 18;
    text(ctx, 'GAME OVER', c.x + c.w / 2, c.y + 50, 40, COLORS.gold, 'center', '900');
    ctx.restore();
    text(ctx, fmt(r.score), c.x + c.w / 2, c.y + 102, 44, '#ffb347', 'center');
    const record = game.lastRank === 0 ? 'NEW HARBOR RECORD!' : game.lastRank !== null ? `HIGH SCORE #${game.lastRank + 1}` : `${fmt(game.highScores[0].score - r.score)} SHORT OF THE RECORD`;
    text(ctx, record, c.x + c.w / 2, c.y + 132, 17, COLORS.aurora, 'center');
    const g = r.gameTally;
    const stats = [['RAMPS', g.ramps], ['ORBITS', g.orbits], ['JACKPOTS', g.jackpots], ['BEST COMBO', g.bestCombo ? `${g.bestCombo}X` : '—']];
    stats.forEach(([name, v], i) => {
      const sx = c.x + 40 + (i % 2) * 170;
      const sy = c.y + 168 + Math.floor(i / 2) * 26;
      text(ctx, name, sx, sy, 14, 'rgba(220,235,255,0.85)', 'left', 'normal');
      text(ctx, String(v), sx + 150, sy, 15, COLORS.ink, 'right');
    });
    ctx.fillStyle = 'rgba(255,201,74,0.35)';
    ctx.fillRect(c.x + 30, c.y + 214, c.w - 60, 1);
    text(ctx, 'HIGH SCORES', c.x + c.w / 2, c.y + 238, 14, COLORS.gold, 'center');
    game.highScores.slice(0, 4).forEach((entry, i) => {
      const mine = game.lastRank === i;
      const color = mine ? COLORS.aurora : 'rgba(230,240,255,0.9)';
      text(ctx, `${i + 1}. ${entry.name}`, c.x + 70, c.y + 262 + i * 21, 15, color, 'left', mine ? 'bold' : 'normal');
      text(ctx, fmt(entry.score), c.x + c.w - 70, c.y + 262 + i * 21, 15, color, 'right', mine ? 'bold' : 'normal');
    });
    text(ctx, 'PRESS SPACE TO PLAY AGAIN', c.x + c.w / 2, c.y + 362, 16, COLORS.gold, 'center');
  }
}
