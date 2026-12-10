// Inspect the 3D table up close (Playwright MCP, run_code with this file): a sharp page at twice the
// pixel density, the game paused with balls placed where clipping used to show (riding each
// wireform over the walls it crosses, at a ramp mouth, on the lantern, under the apron), then a
// cropped close-up of each area saved under ~/Projects/.playwright-mcp/beacon/.
async (page) => {
  const out = '/Users/xu/Projects/.playwright-mcp/beacon';
  const context = await page.context().browser().newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const p = await context.newPage();
  await p.goto('http://localhost:8093/');
  await p.waitForTimeout(800);
  await p.keyboard.press('Space');
  await p.waitForTimeout(400);
  await p.keyboard.down('Space');
  await p.waitForTimeout(500);
  await p.keyboard.up('Space');
  await p.waitForTimeout(1500);
  await p.keyboard.press('p');
  await p.waitForTimeout(200);
  const placed = await p.evaluate(async () => {
    const { game } = window.beaconBay;
    const { pointOnRamp } = await import('/src/ramps.js');
    const { RAMPS } = await import('/src/table-layout.js');
    const { createBall } = await import('/src/physics.js');
    const ride = (ramp, along) => {
      const total = pointOnRamp(ramp, 0).total;
      const s = along * total;
      const pt = pointOnRamp(ramp, s);
      const b = createBall(pt.x, pt.y);
      b.ride = { ramp, s, speed: 0, height: pt.height, back: false, ox: 0, oy: 0 };
      return b;
    };
    game.balls = [
      ride(RAMPS[0], 0.84),
      ride(RAMPS[1], 0.7),
      ride(RAMPS[0], 0.06),
      createBall(452, 436),
      createBall(256, 662),
      createBall(44, 948),
      createBall(150, 760),
    ];
    game.paused = true;
    return game.balls.length;
  });
  await p.waitForTimeout(300);
  const shots = {
    'inspect-full': null,
    'inspect-top-left': { x: 200, y: 0, width: 260, height: 230 },
    'inspect-left': { x: 150, y: 200, width: 260, height: 420 },
    'inspect-right': { x: 560, y: 180, width: 300, height: 440 },
    'inspect-bottom': { x: 180, y: 520, width: 620, height: 280 },
    'inspect-top-right': { x: 520, y: 0, width: 300, height: 230 },
  };
  for (const [name, clip] of Object.entries(shots)) {
    await p.screenshot({ path: `${out}/${name}.png`, ...(clip ? { clip } : {}) });
  }
  await context.close();
  return { placed };
}
