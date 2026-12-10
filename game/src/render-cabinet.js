// Paints the cabinet around the playfield: the backglass on the left (title art, the score display,
// ball and bonus, the score to beat, big call-outs), the Harbor Log on the right (every mission
// with its lights, what each shot is worth now, the high scores and the controls), and the
// screens laid over the table: attract, pause, the end-of-ball bonus count and game over.
import { RULES, TABLE, VIEW } from './config.js';
import { COLORS, lamp, shade } from './render-table.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const fmt = (n) => Math.round(n).toLocaleString('en-US');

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
  g.addColorStop(0, '#111a3c');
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
  ctx.fillStyle = '#120a02';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3a2a10';
  ctx.stroke();
  ctx.clip();
  ctx.shadowColor = 'rgba(255,150,40,0.9)';
  ctx.shadowBlur = 14;
  for (const line of lines) text(ctx, line.text, x + w / 2, y + line.y, line.size, line.color ?? '#ffb347', 'center', line.weight ?? 'bold');
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(18,10,2,0.55)';
  for (let gx = x; gx < x + w; gx += 4) ctx.fillRect(gx, y, 1.2, h);
  for (let gy = y; gy < y + h; gy += 4) ctx.fillRect(x, gy, w, 1.2);
  ctx.restore();
}

/** The backglass: aurora sky, the title, the lighthouse and the harbour, painted behind the score. */
function drawBackglass(ctx, game) {
  const x = 14;
  const y = 12;
  const w = 388;
  const h = 776;
  panel(ctx, x, y, w, h);
  ctx.save();
  roundRect(ctx, x + 8, y + 8, w - 16, 330, 10);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + 340);
  sky.addColorStop(0, '#060a2a');
  sky.addColorStop(0.6, '#0d2a5c');
  sky.addColorStop(1, '#14457a');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, 340);
  const t = game.time;
  const bands = [['rgba(60,242,184,0.45)', 90, 40], ['rgba(57,198,255,0.35)', 130, 30], ['rgba(154,107,255,0.32)', 170, 36]];
  for (const [color, by, width] of bands) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let px = x - 10; px <= x + w + 10; px += 8) {
      const py = by + Math.sin(px / 60 + t * 0.4) * 18 + Math.sin(px / 19) * 4;
      if (px === x - 10) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // the harbour: hills, the lighthouse on its rock and the beam
  ctx.fillStyle = '#081530';
  ctx.beginPath();
  ctx.moveTo(x, y + 300);
  ctx.quadraticCurveTo(x + 90, y + 250, x + 180, y + 290);
  ctx.quadraticCurveTo(x + 280, y + 240, x + w, y + 285);
  ctx.lineTo(x + w, y + 340);
  ctx.lineTo(x, y + 340);
  ctx.fill();
  const lx = x + 300;
  const ly = y + 190;
  ctx.save();
  ctx.translate(lx, ly - 46);
  ctx.rotate(Math.sin(t * 0.8) * 0.6 + Math.PI);
  const beam = ctx.createLinearGradient(0, 0, 300, 0);
  beam.addColorStop(0, 'rgba(255,232,150,0.55)');
  beam.addColorStop(1, 'rgba(255,232,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(300, -40);
  ctx.lineTo(300, 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2efe6';
  ctx.beginPath();
  ctx.moveTo(lx - 16, ly + 70);
  ctx.lineTo(lx - 10, ly - 34);
  ctx.lineTo(lx + 10, ly - 34);
  ctx.lineTo(lx + 16, ly + 70);
  ctx.fill();
  ctx.fillStyle = '#d9414e';
  for (let b = 0; b < 4; b += 1) ctx.fillRect(lx - 14 + b * 0.7, ly - 20 + b * 24, 28 - b * 1.4, 11);
  ctx.fillStyle = '#ffd86a';
  ctx.fillRect(lx - 9, ly - 52, 18, 16);
  ctx.fillStyle = '#20263d';
  ctx.beginPath();
  ctx.moveTo(lx - 12, ly - 52);
  ctx.lineTo(lx, ly - 66);
  ctx.lineTo(lx + 12, ly - 52);
  ctx.fill();
  ctx.fillStyle = '#0b1c3c';
  ctx.fillRect(x, y + 300, w, 40);
  ctx.strokeStyle = 'rgba(140,210,255,0.35)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 6) ctx.lineTo(px, y + 312 + r * 9 + Math.sin(px / 14 + t + r) * 2);
    ctx.stroke();
  }
  ctx.restore();

  // the title
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,60,0.9)';
  ctx.shadowBlur = 18;
  const title = ctx.createLinearGradient(0, y + 40, 0, y + 100);
  title.addColorStop(0, '#fff3c0');
  title.addColorStop(1, '#ffa531');
  ctx.font = `900 64px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = title;
  ctx.fillText('BEACON', x + 26, y + 88);
  ctx.fillText('BAY', x + 26, y + 150);
  ctx.restore();
  text(ctx, 'PINBALL OF THE NORTH HARBOUR', x + 28, y + 178, 14, 'rgba(220,235,255,0.85)');

  // the score and what goes with it
  const r = game.rules;
  const callout = r.callouts[0];
  const lines = [];
  if (game.mode === 'attract') {
    lines.push({ text: 'PRESS SPACE', y: 62, size: 40 }, { text: 'OR CLICK TO PLAY', y: 104, size: 26 });
  } else if (callout && game.mode === 'play') {
    lines.push({ text: callout.title, y: 62, size: callout.title.length > 13 ? 36 : 44, color: '#ffd47a' }, { text: callout.detail, y: 102, size: callout.detail.length > 24 ? 17 : 22 }, { text: fmt(r.score), y: 122, size: 16, color: '#ff9e3d' });
  } else {
    lines.push({ text: fmt(r.score), y: 78, size: r.score >= 10000000 ? 52 : 60 }, { text: `BALL ${Math.min(r.ball, RULES.ballsPerGame)} OF ${RULES.ballsPerGame}${r.extraBalls ? ' +EB' : ''}`, y: 112, size: 18, color: '#ff9e3d' });
  }
  scoreDisplay(ctx, x + 14, y + 352, w - 28, 128, lines);

  // ball save, bonus and the score to beat
  const best = game.highScores[0];
  text(ctx, 'SCORE TO BEAT', x + 26, y + 516, 14, 'rgba(200,220,255,0.7)');
  text(ctx, `${fmt(best.score)}  ${best.name}`, x + 26, y + 544, 24, COLORS.gold);
  text(ctx, 'BONUS', x + 26, y + 584, 14, 'rgba(200,220,255,0.7)');
  text(ctx, `${r.bonusX}X`, x + 26, y + 614, 30, COLORS.aurora);
  text(ctx, 'COMBO', x + 140, y + 584, 14, 'rgba(200,220,255,0.7)');
  text(ctx, r.combo > 1 ? `${r.combo}X` : '—', x + 140, y + 614, 30, r.combo > 1 ? COLORS.gold : 'rgba(200,220,255,0.4)');
  text(ctx, 'JACKPOT', x + 250, y + 584, 14, 'rgba(200,220,255,0.7)');
  text(ctx, fmt(r.jackpot), x + 250, y + 614, 24, r.multiball ? COLORS.aurora : 'rgba(200,220,255,0.5)');
  const saving = r.ballSave > 0 && game.mode === 'play';
  lamp(ctx, x + 34, y + 650, 9, COLORS.coral, saving, '');
  text(ctx, saving ? `BALL SAVE ${Math.ceil(r.ballSave)}s` : 'BALL SAVE', x + 52, y + 656, 15, saving ? '#ffd7dc' : 'rgba(255,190,200,0.4)');
  lamp(ctx, x + 214, y + 650, 9, COLORS.violet, r.multiball, '');
  text(ctx, r.multiball ? 'STORM MULTIBALL' : 'STORM READY', x + 232, y + 656, 15, r.multiball ? '#e2d4ff' : 'rgba(210,190,255,0.4)');
  text(ctx, 'Original table · art, sounds and rules made for this game', x + 26, y + 756, 11, 'rgba(200,220,255,0.4)', 'left', 'normal');
}

/** One row of the Harbor Log: a mission name, its lights and its note. */
function missionRow(ctx, x, y, title, letters, litFlags, color, note) {
  text(ctx, title, x, y, 14, COLORS.ink);
  for (let i = 0; i < letters.length; i += 1) lamp(ctx, x + 12 + i * 28, y + 20, 11, color, litFlags[i], letters[i]);
  text(ctx, note, x + 12 + letters.length * 28 + 6, y + 25, 12, 'rgba(200,220,255,0.7)', 'left', 'normal');
}

/** The Harbor Log: the rule card, lit as the player progresses. */
function drawHarborLog(ctx, game) {
  const x = 878;
  const y = 12;
  const w = 388;
  const h = 776;
  const r = game.rules;
  panel(ctx, x, y, w, h);
  text(ctx, 'HARBOR LOG', x + 22, y + 42, 26, COLORS.gold);
  text(ctx, 'light it all, then ride the storm', x + 24, y + 62, 13, 'rgba(200,220,255,0.65)', 'left', 'normal');

  let row = y + 92;
  missionRow(ctx, x + 22, row, 'TIDE LANES', ['T', 'I', 'D', 'E'], r.lanes, COLORS.aurora, `→ BONUS ${Math.min(RULES.maxBonusX, r.bonusX + 1)}X`);
  row += 52;
  missionRow(ctx, x + 22, row, 'LAMP TARGETS', ['L', 'A', 'M', 'P'], r.targetsDown, COLORS.gold, r.lockLit ? 'LOCK IS LIT' : '→ LIGHT LOCK');
  row += 52;
  missionRow(ctx, x + 22, row, 'LANTERNS LOCKED', ['1', '2'], [r.locked >= 1 || r.multiball, r.locked >= 2 || r.multiball], COLORS.gold, '→ STORM MULTIBALL');
  row += 52;
  const jpLit = [r.multiball && r.jackpotRamp === 'beacon', r.multiball && r.jackpotRamp === 'whale'];
  missionRow(ctx, x + 22, row, 'JACKPOT  (IN MULTIBALL)', ['B', 'W'], jpLit, COLORS.aurora, `${fmt(r.jackpot)} · 2 = SUPER`);
  row += 52;
  const rampsToEb = Math.max(0, RULES.extraBallAtRamps - r.gameTally.ramps);
  missionRow(ctx, x + 22, row, 'EXTRA BALL', ['EB'], [r.extraBallLit], COLORS.coral, r.extraBallGiven ? 'COLLECTED' : r.extraBallLit ? 'SHOOT THE ORBIT' : `${rampsToEb} MORE RAMPS`);

  // shot values
  row += 58;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 20, row - 6, w - 40, 1);
  text(ctx, 'SHOT VALUES', x + 22, row + 16, 14, COLORS.gold);
  const combo = Math.max(1, r.comboTimer > 0 ? Math.min(RULES.maxCombo, r.combo + 1) : 1);
  const P = RULES.points;
  const values = [
    ['BEACON RAMP', P.ramp * combo],
    ['WHALE RAMP', P.ramp * combo],
    ['GULL ORBIT', P.orbit * combo],
    ['SKILL SHOT', P.skillShot],
    ['SUPER JACKPOT', P.superJackpot],
  ];
  values.forEach(([name, v], i) => {
    text(ctx, name, x + 22, row + 40 + i * 20, 13, 'rgba(230,240,255,0.85)', 'left', 'normal');
    text(ctx, fmt(v), x + w - 22, row + 40 + i * 20, 13, i < 3 && combo > 1 ? COLORS.gold : COLORS.ink, 'right');
  });

  // high scores
  row += 140;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 20, row - 6, w - 40, 1);
  text(ctx, 'HIGH SCORES', x + 22, row + 16, 14, COLORS.gold);
  game.highScores.slice(0, 5).forEach((entry, i) => {
    const mine = game.lastRank === i && game.mode === 'over';
    text(ctx, `${i + 1}. ${entry.name}`, x + 22, row + 40 + i * 20, 13, mine ? COLORS.aurora : 'rgba(230,240,255,0.85)', 'left', mine ? 'bold' : 'normal');
    text(ctx, fmt(entry.score), x + w - 22, row + 40 + i * 20, 13, mine ? COLORS.aurora : COLORS.ink, 'right');
  });

  // controls
  row += 138;
  ctx.fillStyle = 'rgba(160,190,240,0.18)';
  ctx.fillRect(x + 20, row - 6, w - 40, 1);
  text(ctx, 'CONTROLS', x + 22, row + 16, 14, COLORS.gold);
  const keys = [
    ['Z  ·  ←  ·  LEFT CLICK', 'LEFT FLIPPER'],
    ['/  ·  →  ·  RIGHT CLICK', 'RIGHT FLIPPER'],
    ['HOLD SPACE, LET GO', 'PLUNGER'],
    ['P  ·  M', 'PAUSE  ·  SOUND'],
  ];
  keys.forEach(([k, what], i) => {
    text(ctx, k, x + 22, row + 40 + i * 20, 13, COLORS.ink);
    text(ctx, what, x + w - 22, row + 40 + i * 20, 12, 'rgba(200,220,255,0.7)', 'right', 'normal');
  });
}

/** A dark card in the middle of the table for attract, pause, bonus and game over. */
function tableCard(ctx, h) {
  const w = 380;
  const x = TABLE.x + (TABLE.width * TABLE.scale - w) / 2;
  const y = 250;
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(6,10,28,0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,201,74,0.7)';
  ctx.stroke();
  ctx.restore();
  return { x, y, w };
}

function drawOverlay(ctx, game) {
  const r = game.rules;
  if (game.mode === 'attract') {
    const c = tableCard(ctx, 230);
    text(ctx, 'BEACON BAY', c.x + c.w / 2, c.y + 56, 38, COLORS.gold, 'center');
    text(ctx, 'Light the LAMP, lock two lanterns,', c.x + c.w / 2, c.y + 96, 16, COLORS.ink, 'center', 'normal');
    text(ctx, 'ride the storm for jackpots.', c.x + c.w / 2, c.y + 118, 16, COLORS.ink, 'center', 'normal');
    text(ctx, 'HOLD SPACE, LET GO TO LAUNCH', c.x + c.w / 2, c.y + 166, 18, COLORS.aurora, 'center');
    text(ctx, 'Z and / flip  ·  or click left and right', c.x + c.w / 2, c.y + 196, 14, 'rgba(200,220,255,0.75)', 'center', 'normal');
  } else if (game.mode === 'paused') {
    const c = tableCard(ctx, 120);
    text(ctx, 'PAUSED', c.x + c.w / 2, c.y + 58, 38, COLORS.gold, 'center');
    text(ctx, 'press P to play on', c.x + c.w / 2, c.y + 92, 16, COLORS.ink, 'center', 'normal');
  } else if (game.mode === 'bonus') {
    const bonus = game.bonus;
    const c = tableCard(ctx, 290);
    text(ctx, `END OF BALL ${r.ball}`, c.x + c.w / 2, c.y + 44, 26, COLORS.gold, 'center');
    bonus.lines.forEach(([name, count, value], i) => {
      const shown = game.bonusShown > i;
      text(ctx, `${name} × ${count}`, c.x + 34, c.y + 86 + i * 26, 17, shown ? COLORS.ink : 'rgba(200,220,255,0.3)');
      text(ctx, fmt(value), c.x + c.w - 34, c.y + 86 + i * 26, 17, shown ? COLORS.ink : 'rgba(200,220,255,0.3)', 'right');
    });
    text(ctx, `× ${bonus.multiplier} BONUS MULTIPLIER`, c.x + c.w / 2, c.y + 230, 17, COLORS.aurora, 'center');
    text(ctx, `BONUS ${fmt(game.bonusShown > bonus.lines.length ? bonus.total : 0)}`, c.x + c.w / 2, c.y + 268, 26, COLORS.gold, 'center');
  } else if (game.mode === 'over') {
    const c = tableCard(ctx, 330);
    text(ctx, 'GAME OVER', c.x + c.w / 2, c.y + 50, 38, COLORS.gold, 'center');
    text(ctx, fmt(r.score), c.x + c.w / 2, c.y + 104, 44, '#ffb347', 'center');
    text(ctx, game.lastRank === 0 ? 'NEW HARBOR RECORD!' : game.lastRank !== null ? `HIGH SCORE #${game.lastRank + 1}` : `${fmt(game.highScores[0].score - r.score)} SHORT OF THE RECORD`, c.x + c.w / 2, c.y + 136, 17, COLORS.aurora, 'center');
    const g = r.gameTally;
    const stats = [['RAMPS', g.ramps], ['ORBITS', g.orbits], ['JACKPOTS', g.jackpots], ['BEST COMBO', g.bestCombo ? `${g.bestCombo}X` : '—']];
    stats.forEach(([name, v], i) => {
      text(ctx, name, c.x + 60, c.y + 178 + i * 24, 16, 'rgba(220,235,255,0.85)', 'left', 'normal');
      text(ctx, String(v), c.x + c.w - 60, c.y + 178 + i * 24, 16, COLORS.ink, 'right');
    });
    text(ctx, 'PRESS SPACE TO PLAY AGAIN', c.x + c.w / 2, c.y + 306, 17, COLORS.gold, 'center');
  }
}

/** Draw the whole cabinet for this frame, around a playfield already drawn by drawTable. */
export function drawCabinetBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
  g.addColorStop(0, '#050816');
  g.addColorStop(1, '#0a0f24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // the cabinet's side rails beside the playfield
  ctx.fillStyle = shade('#3a4a7a', 0.8);
  ctx.fillRect(TABLE.x - 8, 4, 6, VIEW.height - 8);
  ctx.fillRect(TABLE.x + TABLE.width * TABLE.scale + 2, 4, 6, VIEW.height - 8);
}

export function drawCabinet(ctx, game) {
  drawBackglass(ctx, game);
  drawHarborLog(ctx, game);
  drawOverlay(ctx, game);
}
