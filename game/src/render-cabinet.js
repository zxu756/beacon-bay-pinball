// Paints the cabinet around the tilted playfield: the side rails along the table, the poster panel
// on the left (aurora, lighthouse, title), and on the right the score display with its call-outs,
// the ball / bonus / combo / jackpot / tilt readouts, the Harbor Log (every mission with its lights),
// the score to beat and the controls. It also lays the attract, pause, bonus-count and game-over
// cards over the table.
import { RULES, TABLE, VIEW } from './config.js';
import { COLORS, lamp } from './render-table.js';
import { project, tableCorners } from './camera.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const PANEL = { x: 884, y: 10, w: 386, h: 780 };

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

/** The cabinet behind everything: the floor, the side rails that frame the tilted table, the lockdown bar. */
export function drawCabinetBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#04060f');
  g.addColorStop(1, '#0b1124');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const c = tableCorners();
  // side rails: walnut-dark wood with a chrome cap, wider nearer the player
  for (const side of [-1, 1]) {
    const top = side < 0 ? c.topLeft : c.topRight;
    const bottom = side < 0 ? c.bottomLeft : c.bottomRight;
    const wTop = 16;
    const wBottom = 30;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + side * wTop, top.y);
    ctx.lineTo(bottom.x + side * wBottom, bottom.y + 10);
    ctx.lineTo(bottom.x, bottom.y + 10);
    ctx.closePath();
    const wood = ctx.createLinearGradient(bottom.x, 0, bottom.x + side * wBottom, 0);
    wood.addColorStop(0, '#2a1a12');
    wood.addColorStop(1, '#5a3a24');
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,230,245,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(top.x + side * wTop, top.y);
    ctx.lineTo(bottom.x + side * wBottom, bottom.y + 10);
    ctx.stroke();
  }
}

/** The poster beside the table: aurora sky, the lighthouse and its beam, the title down the side. */
function drawPoster(ctx, game) {
  const c = tableCorners();
  const right = c.bottomLeft.x - 40;
  const x = 10;
  const y = 10;
  const w = right - x;
  const h = 780;
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#070b2e');
  sky.addColorStop(0.5, '#123063');
  sky.addColorStop(1, '#0a2448');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  const t = game.time;
  const bands = [['rgba(60,242,184,0.5)', 120, 26], ['rgba(57,198,255,0.4)', 170, 22], ['rgba(154,107,255,0.38)', 220, 24]];
  for (const [color, by, width] of bands) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let py = y; py <= y + 420; py += 8) {
      const px = x + w / 2 + Math.sin(py / 40 + t * 0.5 + by) * (w * 0.35);
      if (py === y) ctx.moveTo(px, py + by - 120);
      else ctx.lineTo(px, py + by - 120);
    }
    ctx.stroke();
  }
  // the lighthouse at the foot of the poster
  const lx = x + w / 2;
  const ly = y + 640;
  ctx.save();
  ctx.translate(lx, ly - 70);
  ctx.rotate(Math.sin(t * 0.8) * 0.5 - Math.PI / 2 - 0.3);
  const beam = ctx.createLinearGradient(0, 0, 320, 0);
  beam.addColorStop(0, 'rgba(255,232,150,0.6)');
  beam.addColorStop(1, 'rgba(255,232,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(320, -46);
  ctx.lineTo(320, 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0b1832';
  ctx.beginPath();
  ctx.moveTo(x, ly + 40);
  ctx.quadraticCurveTo(lx, ly - 10, x + w, ly + 30);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();
  ctx.fillStyle = '#f2efe6';
  ctx.beginPath();
  ctx.moveTo(lx - 14, ly + 20);
  ctx.lineTo(lx - 9, ly - 60);
  ctx.lineTo(lx + 9, ly - 60);
  ctx.lineTo(lx + 14, ly + 20);
  ctx.fill();
  ctx.fillStyle = '#d9414e';
  for (let b = 0; b < 3; b += 1) ctx.fillRect(lx - 12 + b, ly - 46 + b * 24, 24 - b * 2, 10);
  ctx.fillStyle = '#ffd86a';
  ctx.fillRect(lx - 8, ly - 76, 16, 14);
  ctx.fillStyle = '#20263d';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 76);
  ctx.lineTo(lx, ly - 88);
  ctx.lineTo(lx + 11, ly - 76);
  ctx.fill();
  // the title down the poster
  ctx.save();
  ctx.translate(x + w / 2 + 14, y + 400);
  ctx.rotate(-Math.PI / 2);
  ctx.shadowColor = 'rgba(255,170,60,0.9)';
  ctx.shadowBlur = 16;
  const title = ctx.createLinearGradient(0, -40, 0, 10);
  title.addColorStop(0, '#fff3c0');
  title.addColorStop(1, '#ffa531');
  ctx.fillStyle = title;
  ctx.font = `900 46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BEACON BAY', 0, 0);
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,190,240,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

/** One row of the Harbor Log: a mission name, its lights and what it leads to. */
function missionRow(ctx, x, y, title, letters, litFlags, color, note) {
  text(ctx, title, x, y, 13, COLORS.ink);
  for (let i = 0; i < letters.length; i += 1) lamp(ctx, x + 11 + i * 26, y + 18, 10, color, litFlags[i], letters[i]);
  text(ctx, note, x + 11 + letters.length * 26 + 4, y + 23, 12, 'rgba(200,220,255,0.75)', 'left', 'normal');
}

/** The right-hand panel: title, score display, readouts, missions, score to beat, controls. */
function drawScorePanel(ctx, game) {
  const { x, y, w, h } = PANEL;
  const r = game.rules;
  panel(ctx, x, y, w, h);
  // title
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.85)';
  ctx.shadowBlur = 12;
  text(ctx, 'BEACON BAY', x + 20, y + 44, 34, COLORS.gold, 'left', '900');
  ctx.restore();
  text(ctx, 'NIGHT HARBOUR PINBALL', x + 22, y + 64, 12, 'rgba(210,225,255,0.75)');

  // the score display, which shows the call-outs as they happen
  const callout = r.callouts[0];
  const lines = [];
  if (game.mode === 'attract') {
    lines.push({ text: 'PRESS SPACE', y: 52, size: 38 }, { text: 'OR CLICK TO PLAY', y: 90, size: 22 });
  } else if (callout && game.mode === 'play') {
    lines.push({ text: callout.title, y: 50, size: callout.title.length > 13 ? 32 : 40, color: '#ffd47a' }, { text: callout.detail, y: 84, size: callout.detail.length > 24 ? 15 : 20 }, { text: fmt(r.score), y: 108, size: 16, color: '#ff9e3d' });
  } else {
    lines.push({ text: fmt(r.score), y: 70, size: r.score >= 10000000 ? 50 : 56 }, { text: `BALL ${Math.min(r.ball, RULES.ballsPerGame)} OF ${RULES.ballsPerGame}${r.extraBalls ? '  +EXTRA' : ''}`, y: 102, size: 17, color: '#ff9e3d' });
  }
  scoreDisplay(ctx, x + 14, y + 78, w - 28, 118, lines);

  // readouts
  const row = y + 222;
  const cells = [
    ['BONUS', `${r.bonusX}X`, COLORS.aurora],
    ['COMBO', r.combo > 1 ? `${r.combo}X` : '—', r.combo > 1 ? COLORS.gold : 'rgba(200,220,255,0.4)'],
    ['JACKPOT', fmt(r.jackpot), r.multiball ? COLORS.aurora : 'rgba(200,220,255,0.55)'],
  ];
  cells.forEach(([label, value, color], i) => {
    const cx = x + 22 + i * 112;
    text(ctx, label, cx, row, 12, 'rgba(200,220,255,0.7)');
    text(ctx, value, cx, row + 26, i === 2 ? 20 : 24, color);
  });
  const saving = r.ballSave > 0 && game.mode === 'play';
  lamp(ctx, x + 30, row + 50, 8, COLORS.coral, saving, '');
  text(ctx, saving ? `BALL SAVE ${Math.ceil(r.ballSave)}s` : 'BALL SAVE', x + 44, row + 55, 13, saving ? '#ffd7dc' : 'rgba(255,190,200,0.45)');
  lamp(ctx, x + 160, row + 50, 8, COLORS.violet, r.multiball, '');
  text(ctx, r.multiball ? 'STORM MULTIBALL' : 'STORM READY', x + 174, row + 55, 13, r.multiball ? '#e2d4ff' : 'rgba(210,190,255,0.45)');
  const warnings = r.tiltWarnings ?? 0;
  text(ctx, 'TILT', x + 22, row + 82, 12, 'rgba(200,220,255,0.7)');
  for (let i = 0; i < 3; i += 1) lamp(ctx, x + 66 + i * 20, row + 78, 7, COLORS.coral, warnings > i, '');
  text(ctx, r.tilted ? 'TILT!' : warnings > 0 ? 'CAREFUL' : 'NUDGE X · C · V', x + 136, row + 83, 12, r.tilted ? COLORS.coral : 'rgba(200,220,255,0.6)', 'left', 'normal');

  // the Harbor Log
  let m = y + 334;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 18, m - 18, w - 36, 1);
  text(ctx, 'HARBOR LOG', x + 20, m, 15, COLORS.gold);
  text(ctx, 'light it all, then ride the storm', x + 136, m, 12, 'rgba(200,220,255,0.6)', 'left', 'normal');
  m += 24;
  missionRow(ctx, x + 20, m, 'TIDE LANES', ['T', 'I', 'D', 'E'], r.lanes, COLORS.aurora, `→ BONUS ${Math.min(RULES.maxBonusX, r.bonusX + 1)}X`);
  m += 44;
  missionRow(ctx, x + 20, m, 'LAMP TARGETS', ['L', 'A', 'M', 'P'], r.targetsDown, COLORS.gold, r.lockLit ? 'LOCK IS LIT' : '→ LIGHT LOCK');
  m += 44;
  missionRow(ctx, x + 20, m, 'LANTERNS LOCKED', ['1', '2'], [r.locked >= 1 || r.multiball, r.locked >= 2 || r.multiball], COLORS.gold, '→ STORM MULTIBALL');
  m += 44;
  const jp = [r.multiball && r.jackpotRamp === 'beacon', r.multiball && r.jackpotRamp === 'whale'];
  missionRow(ctx, x + 20, m, 'JACKPOTS (IN MULTIBALL)', ['B', 'W'], jp, COLORS.aurora, r.superLit ? 'SUPER IS LIT' : '2 LIGHT SUPER 1,000,000');
  m += 44;
  const rampsToEb = Math.max(0, RULES.extraBallAtRamps - r.gameTally.ramps);
  missionRow(ctx, x + 20, m, 'EXTRA BALL  ·  KICKBACK', ['EB', 'KB'], [r.extraBallLit, !!r.kickbackLit], COLORS.coral, r.extraBallLit ? 'SHOOT THE ORBIT' : r.extraBallGiven ? 'EB COLLECTED' : `EB IN ${rampsToEb} RAMPS`);

  // the score to beat
  m += 64;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 18, m - 20, w - 36, 1);
  text(ctx, 'HIGH SCORES', x + 20, m, 15, COLORS.gold);
  game.highScores.slice(0, 3).forEach((entry, i) => {
    const mine = game.lastRank === i && game.mode === 'over';
    text(ctx, `${i + 1}. ${entry.name}`, x + 20, m + 22 + i * 19, 13, mine ? COLORS.aurora : 'rgba(230,240,255,0.85)', 'left', mine ? 'bold' : 'normal');
    text(ctx, fmt(entry.score), x + w - 20, m + 22 + i * 19, 13, mine ? COLORS.aurora : COLORS.ink, 'right');
  });

  // controls
  m += 92;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 18, m - 20, w - 36, 1);
  const keys = [
    ['Z / ← / LEFT CLICK', 'LEFT FLIPPER'],
    ['/ / → / RIGHT CLICK', 'RIGHT FLIPPER'],
    ['HOLD SPACE, LET GO', 'PLUNGER'],
    ['X · C · V   P   M', 'NUDGE · PAUSE · SOUND'],
  ];
  keys.forEach(([k, what], i) => {
    text(ctx, k, x + 20, m + i * 19, 12, COLORS.ink);
    text(ctx, what, x + w - 20, m + i * 19, 11, 'rgba(200,220,255,0.7)', 'right', 'normal');
  });
}

/** A dark card over the middle of the table for attract, pause, bonus and game over. */
function tableCard(ctx, h) {
  const centre = project(TABLE.width / 2 - 24, 470);
  const w = 400;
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
    const c = tableCard(ctx, 330);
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

/** Everything of the cabinet drawn over and around the playfield for this frame. */
export function drawCabinet(ctx, game) {
  drawPoster(ctx, game);
  drawScorePanel(ctx, game);
  drawOverlay(ctx, game);
}
