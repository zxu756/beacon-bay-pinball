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
 * The cabinet behind everything: the floor, the side art painted beside the tilted table (aurora
 * and lighthouse on the left, moon and whale on the right) and the wooden side rails framing it.
 */
export function drawCabinetBackground(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#04060f');
  g.addColorStop(1, '#0b1124');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const c = tableCorners();
  const t = game ? game.time : 0;
  // the side art, clipped to the wedges between the table and the frame
  const wedges = [
    [[0, 0], [c.topLeft.x - 18, 0], [c.bottomLeft.x - 34, VIEW.height], [0, VIEW.height]],
    [[c.topRight.x + 18, 0], [PANEL.x - 8, 0], [PANEL.x - 8, VIEW.height], [c.bottomRight.x + 34, VIEW.height]],
  ];
  wedges.forEach((wedge, side) => {
    ctx.save();
    ctx.beginPath();
    wedge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    const x0 = Math.min(...wedge.map((p) => p[0]));
    const x1 = Math.max(...wedge.map((p) => p[0]));
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#0a1140');
    sky.addColorStop(0.55, '#173c78');
    sky.addColorStop(1, '#0b2246');
    ctx.fillStyle = sky;
    ctx.fillRect(x0, 0, x1 - x0, VIEW.height);
    // soft aurora curtains: broad glows that fade toward the horizon
    const curtains = [['60,242,184', 0.34, 0.3], ['57,198,255', 0.26, 0.6], ['154,107,255', 0.26, 0.85]];
    for (const [rgb, alpha, at] of curtains) {
      const cx = x0 + (x1 - x0) * at + Math.sin(t * 0.3 + at * 5) * 8;
      const glow = ctx.createLinearGradient(0, 20, 0, 440);
      glow.addColorStop(0, `rgba(${rgb},${alpha})`);
      glow.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, 210, Math.max(30, (x1 - x0) * 0.3), 230, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 26; i += 1) ctx.fillRect(x0 + ((i * 53 + side * 17) % Math.max(1, x1 - x0)), (i * 97) % 520, 1.6, 1.6);
    if (side === 0) drawSideLighthouse(ctx, 50, 470, t);
    else drawSideMoon(ctx, x0 + (x1 - x0) * 0.5, 150);
    // a dark glaze keeps the side art behind the playfield, never competing with it
    ctx.fillStyle = 'rgba(3,6,18,0.42)';
    ctx.fillRect(x0, 0, x1 - x0, VIEW.height);
    ctx.fillStyle = '#081a36';
    ctx.beginPath();
    ctx.moveTo(x0, 640);
    ctx.quadraticCurveTo((x0 + x1) / 2, 600, x1, 650);
    ctx.lineTo(x1, VIEW.height);
    ctx.lineTo(x0, VIEW.height);
    ctx.fill();
    ctx.restore();
  });
  // side rails: walnut-dark wood with a chrome cap, wider nearer the player
  for (const side of [-1, 1]) {
    const top = side < 0 ? c.topLeft : c.topRight;
    const bottom = side < 0 ? c.bottomLeft : c.bottomRight;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + side * 18, top.y);
    ctx.lineTo(bottom.x + side * 34, bottom.y + 10);
    ctx.lineTo(bottom.x, bottom.y + 10);
    ctx.closePath();
    const wood = ctx.createLinearGradient(bottom.x, 0, bottom.x + side * 34, 0);
    wood.addColorStop(0, '#2a1a12');
    wood.addColorStop(1, '#6a4428');
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.strokeStyle = 'rgba(225,232,245,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(top.x + side * 18, top.y);
    ctx.lineTo(bottom.x + side * 34, bottom.y + 10);
    ctx.stroke();
  }
}

/** The lighthouse painted on the left side art, its beam sweeping over the aurora. */
function drawSideLighthouse(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y - 150);
  ctx.rotate(Math.sin(t * 0.8) * 0.45 - Math.PI / 2 - 0.25);
  const beam = ctx.createLinearGradient(0, 0, 420, 0);
  beam.addColorStop(0, 'rgba(255,232,150,0.6)');
  beam.addColorStop(1, 'rgba(255,232,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(420, -60);
  ctx.lineTo(420, 60);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0d1a36';
  ctx.beginPath();
  ctx.ellipse(x, y + 40, 70, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2efe6';
  ctx.beginPath();
  ctx.moveTo(x - 20, y + 30);
  ctx.lineTo(x - 12, y - 130);
  ctx.lineTo(x + 12, y - 130);
  ctx.lineTo(x + 20, y + 30);
  ctx.fill();
  ctx.fillStyle = '#d9414e';
  for (let b = 0; b < 4; b += 1) ctx.fillRect(x - 18 + b * 1.6, y - 108 + b * 36, 36 - b * 3.2, 16);
  ctx.fillStyle = '#2a2f45';
  ctx.fillRect(x - 18, y - 136, 36, 7);
  ctx.fillStyle = '#ffd86a';
  ctx.fillRect(x - 11, y - 158, 22, 22);
  ctx.fillStyle = '#20263d';
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 158);
  ctx.lineTo(x, y - 176);
  ctx.lineTo(x + 15, y - 158);
  ctx.fill();
}

/** The moon over the right side art, with the whale's tail below it. */
function drawSideMoon(ctx, x, y) {
  const halo = ctx.createRadialGradient(x, y, 10, x, y, 90);
  halo.addColorStop(0, 'rgba(255,244,210,0.5)');
  halo.addColorStop(1, 'rgba(255,244,210,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff4d6';
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16365e';
  ctx.beginPath();
  ctx.moveTo(x - 10, 560);
  ctx.quadraticCurveTo(x - 4, 520, x - 34, 500);
  ctx.quadraticCurveTo(x, 505, x + 2, 530);
  ctx.quadraticCurveTo(x + 4, 505, x + 38, 498);
  ctx.quadraticCurveTo(x + 8, 520, x + 12, 560);
  ctx.closePath();
  ctx.fill();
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
    ['JACKPOT', fmt(r.jackpot), r.multiball ? COLORS.aurora : 'rgba(200,220,255,0.55)'],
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
  missionRow(ctx, x + 18, m, 'TIDE LANES', ['T', 'I', 'D', 'E'], r.lanes, COLORS.aurora, `→ BONUS ${Math.min(RULES.maxBonusX, r.bonusX + 1)}X`);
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
function tableCard(ctx, h, w = 400) {
  const centre = project(TABLE.width / 2 - 24, 470);
  const x = centre.x - w / 2;
  const y = centre.y - h / 2;
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(6,10,28,0.9)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,201,74,0.75)';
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
    const c = tableCard(ctx, 330, 360);
    text(ctx, 'GAME OVER', c.x + c.w / 2, c.y + 50, 38, COLORS.gold, 'center', '900');
    text(ctx, fmt(r.score), c.x + c.w / 2, c.y + 104, 44, '#ffb347', 'center');
    const record = game.lastRank === 0 ? 'NEW HARBOR RECORD!' : game.lastRank !== null ? `HIGH SCORE #${game.lastRank + 1}` : `${fmt(game.highScores[0].score - r.score)} SHORT OF THE RECORD`;
    text(ctx, record, c.x + c.w / 2, c.y + 136, 17, COLORS.aurora, 'center');
    const g = r.gameTally;
    const stats = [['RAMPS', g.ramps], ['ORBITS', g.orbits], ['JACKPOTS', g.jackpots], ['BEST COMBO', g.bestCombo ? `${g.bestCombo}X` : '—']];
    stats.forEach(([name, v], i) => {
      text(ctx, name, c.x + 70, c.y + 178 + i * 24, 16, 'rgba(220,235,255,0.85)', 'left', 'normal');
      text(ctx, String(v), c.x + c.w - 70, c.y + 178 + i * 24, 16, COLORS.ink, 'right');
    });
    text(ctx, 'PRESS SPACE TO PLAY AGAIN', c.x + c.w / 2, c.y + 306, 17, COLORS.gold, 'center');
  }
}
