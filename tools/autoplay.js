// Play-tests Beacon Bay through Playwright with real key presses, the way a player does: it
// watches the balls (read-only, through window.beaconBay), raises a flipper to catch a ball coming
// down an inlane (a cradle), lets it roll and flips after a set delay to aim at a shot (the delays
// come from tools/shot-lab.mjs), flips at anything else falling onto a flipper, holds Space to
// plunge and starts a new game when one ends. Settings come from window.__autoplay, set before
// running: seconds to play, aim delays, cradle: false to only flip at falling balls (a shorter
// game), and screenshots to take, each when its condition first holds.
// Run with the Playwright MCP's browser_run_code (filename: tools/autoplay.js).
async (page) => {
  const opts = await page.evaluate(() => window.__autoplay ?? {});
  const seconds = opts.seconds ?? 30;
  const shots = opts.shots ?? [];
  const aim = { whale: 560, targetsLeft: 370, lanes: 490, beacon: 522, orbit: 485, targetsRight: 370, ...(opts.aim ?? {}) };
  const taken = new Set();
  const log = [];
  const sides = {
    left: { key: 'z', state: 'idle', until: 0, restSince: 0, shot: '' },
    right: { key: '/', state: 'idle', until: 0, restSince: 0, shot: '' },
  };
  let plungeUntil = 0;
  let flips = 0;
  let turn = 0;
  const start = Date.now();
  const read = () => page.evaluate(() => {
    const g = window.beaconBay.game;
    const r = g.rules;
    return {
      mode: g.mode,
      score: r.score,
      ball: r.ball,
      multiball: r.multiball,
      locked: r.locked,
      lockLit: r.lockLit,
      jackpotRamp: r.jackpotRamp,
      jackpots: r.jackpots,
      combo: r.combo,
      lanes: r.lanes.filter(Boolean).length,
      targetsDown: r.targetsDown.filter(Boolean).length,
      popups: r.popups.length,
      callout: r.callouts[0]?.title ?? '',
      ramps: r.gameTally.ramps,
      mission: r.mission ? r.mission.id : r.aurora > 0 ? 'aurora' : null,
      missionsDone: r.missionsDone.filter(Boolean).length,
      balls: g.balls.filter((b) => b.live).map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, ride: b.ride ? b.ride.ramp.id : null, s: b.ride ? b.ride.s : 0 })),
      waiting: g.balls.some((b) => b.live && !b.ride && b.x > 494 && b.y > 900 && Math.abs(b.vy) < 60),
    };
  });
  /** Which shot to take from a cradle on this side. */
  function chooseShot(side, s) {
    turn += 1;
    // a running mission names its shot: the bot plays for it, as a player would
    if (s.mission === 'gale' && side === 'left') return 'lanes';
    if (s.mission === 'song' && side === 'right') return 'orbit';
    if (!s.mission && !s.multiball && side === 'right' && turn % 2 === 0) return 'orbit';
    if (side === 'left') {
      if (s.multiball || s.lockLit || s.combo > 0) return 'whale';
      if (s.targetsDown < 4 && turn % 3 !== 0) return 'targetsLeft';
      return turn % 2 ? 'whale' : 'lanes';
    }
    if (s.lockLit || (s.multiball && s.jackpotRamp === 'beacon')) return 'beacon';
    if (s.targetsDown < 4 && turn % 3 === 1) return 'targetsRight';
    return turn % 2 ? 'beacon' : 'orbit';
  }
  const down = async (side) => page.keyboard.down(sides[side].key);
  const up = async (side) => page.keyboard.up(sides[side].key);

  while (Date.now() - start < seconds * 1000) {
    const now = Date.now();
    const s = await read();
    for (const shot of shots) {
      if (taken.has(shot.name)) continue;
      let ok = false;
      try {
        ok = new Function('s', `return (${shot.when});`)(s);
      } catch {
        ok = false;
      }
      if (ok) {
        if (shot.delay) await page.waitForTimeout(shot.delay);
        await page.screenshot({ path: shot.path, type: shot.path.endsWith('.jpg') ? 'jpeg' : 'png', quality: shot.path.endsWith('.jpg') ? 90 : undefined });
        taken.add(shot.name);
        log.push(`shot ${shot.name} at ${((now - start) / 1000).toFixed(1)}s score ${s.score}`);
      }
    }
    if (s.mode === 'attract' || s.mode === 'over') {
      if (opts.restart !== false || s.mode === 'attract') {
        if (s.mode === 'over') await page.waitForTimeout(1500);
        await page.keyboard.press('Space');
        await page.waitForTimeout(200);
      }
      continue;
    }
    if (s.mode === 'play') {
      const inPlay = s.balls.filter((b) => !b.ride && !(b.x > 494 && b.y > 600));
      if (s.waiting && plungeUntil === 0 && inPlay.length === 0) {
        await page.keyboard.down('Space');
        plungeUntil = now + (opts.plungeMs ?? 260 + ((s.score / 250) % 5) * 60);
      }
      if (plungeUntil && now > plungeUntil) {
        await page.keyboard.up('Space');
        plungeUntil = 0;
      }
      for (const side of ['left', 'right']) {
        const me = sides[side];
        const mine = inPlay.filter((b) => (side === 'left' ? b.x < 256 : b.x >= 256));
        const inlane = mine.some((b) => (side === 'left' ? b.x < 102 : b.x > 410) && b.y > 700 && b.y < 860 && b.vy > 0);
        const cradled = mine.find((b) => Math.hypot(b.vx, b.vy) < 45 && b.y > 815 && b.y < 852 && (side === 'left' ? b.x > 140 && b.x < 185 : b.x > 327 && b.x < 372));
        const falling = mine.some((b) => b.y > 800 + (flips % 4) * 9 && b.y < 912 && b.vy > 120 && b.x > 125 && b.x < 387);
        if (me.state === 'idle') {
          if (inlane && inPlay.length === 1 && opts.cradle !== false) {
            await down(side);
            me.state = 'cradle';
            me.restSince = 0;
          } else if (falling) {
            await down(side);
            me.state = 'flip';
            me.until = now + 140;
            flips += 1;
          }
        } else if (me.state === 'cradle') {
          if (cradled) {
            if (!me.restSince) me.restSince = now;
            if (now - me.restSince > 260) {
              me.shot = chooseShot(side, s);
              await up(side);
              me.state = 'aim';
              me.until = now + aim[me.shot];
            }
          } else if (!inlane && !mine.some((b) => b.y > 760)) {
            await up(side);
            me.state = 'idle';
          } else if (me.restSince && now - me.restSince > 3000) {
            await up(side);
            me.state = 'idle';
          }
        } else if (me.state === 'aim' && now >= me.until) {
          await down(side);
          me.state = 'flip';
          me.until = now + 150;
          flips += 1;
          log.push(`aim ${me.shot}`);
        } else if (me.state === 'flip' && now > me.until) {
          await up(side);
          me.state = 'idle';
        }
      }
    }
    if (s.callout && !log.includes(`callout ${s.callout} b${s.ball}`)) log.push(`callout ${s.callout} b${s.ball}`);
    await page.waitForTimeout(4);
  }
  for (const side of ['left', 'right']) await up(side);
  await page.keyboard.up('Space');
  const end = await read();
  return { flips, end: { mode: end.mode, score: end.score, ball: end.ball, ramps: end.ramps, jackpots: end.jackpots }, log: log.slice(-80) };
}
