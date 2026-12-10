# beacon-bay-pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/zxu756/beacon-bay-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/zxu756/beacon-bay-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Beacon Bay** is an original pinball table set in a northern harbour at night: two flippers, three
buoy pop bumpers, two slingshots, the Beacon and Whale ramps, the Gull orbit with its spinner,
T-I-D-E rollover lanes, L-A-M-P drop targets, a kickback, outlanes and a centre drain, in 3D:
the table is drawn with WebGL by the game's own small renderer, as seen standing at the cabinet. Light the lamp, lock two lanterns on the Beacon ramp and ride
Storm Multiball for jackpots. It runs in a desktop browser
from plain files, with no library, no build step and no network request; the models, the art and
the sound are all made by the game's own code. Without WebGL (or with `?view=2d`) it draws the same
table in a painted 2D perspective instead.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## How to play

| Control | Keyboard | Mouse |
|---|---|---|
| Left flipper | Z, Left Shift or ← | left button |
| Right flipper | /, Right Shift or → | right button |
| Plunger | hold Space (or ↓ / Enter), let go to launch | hold both buttons, or the middle one |
| Nudge the cabinet | X (from the left), C (from the front), V (from the right) | |
| Pause, sound | P, M | |

Each flipper press also slides the lit top lanes, so you can line up the gaps. Nudging moves every
ball on the table but swings the tilt bob: two warnings, and the third nudge too many tilts the ball
(dead flippers, no bonus).

## Rules

| Shot | Score | What it does |
|---|---|---|
| T-I-D-E top lanes | 2,000 each | all four raise the bonus multiplier (up to 6X) and raise the harbour post between the flippers for 15 seconds |
| L-A-M-P drop targets | 5,000 each | all four light LOCK on the Beacon ramp |
| Beacon ramp (from the right flipper) | 20,000 × combo | with LOCK lit, locks a lantern; the second starts Storm Multiball |
| Whale ramp (from the left flipper) | 20,000 × combo | the Storm Multiball jackpot starts here |
| Gull orbit | 15,000 × combo | collects Extra Ball once eight ramps have lit it |
| Skill shot | 100,000 | plunge into the flashing top lane |
| Spinner | 200 a spin | 15 spins relight the kickback |
| Kickback | | starts lit; fires a ball back out of the left outlane once |
| Harbor Missions | 250,000 to 400,000 each | the Gull orbit starts them in turn: Fog Bank (a hurry-up collected at a ramp), Night Ferry (alternate the ramps), Whale Song (three orbits), Gale Warning (10 bumper hits) |
| AURORA | 100,000 a shot, 2,000,000 at the end | the wizard mode, lit at the orbit once all four missions are done |
| Storm Multiball | jackpot 200,000 and growing | three balls; the jackpot alternates between the ramps and grows with every bumper; two jackpots light a 1,000,000 Super Jackpot |

Ramps and the orbit made within four seconds of each other chain a combo, up to 5X. The bonus
counts ramps, orbits, lanes, targets and bumpers at the end of each ball, times the multiplier.
Every ball has an 8 second ball save from its launch. High scores stay in the browser.

## How it is built

`game/` is the whole game: `index.html` and ES modules under `game/src/`, each with one job.

| File | Job |
|---|---|
| `config.js` | every tuning number: physics, flipper speeds, plunger, scoring |
| `table-layout.js` | the playfield geometry the ball hits and the renderer paints |
| `physics.js` | ball motion in 1/480 s sub-steps; rails, bumpers, slingshots, targets, flippers, switches |
| `flippers.js` | flipper swing: snaps up in about 30 ms |
| `ramps.js` | rolls a ball up a ramp (it slows on the climb and rolls back if too weak) and drops it into an inlane |
| `rules.js` | scoring, lanes, targets, locks, multiball, jackpots, combos, bonus, kickback, tilt |
| `missions.js` | the four Harbor Missions and the AURORA wizard mode |
| `game.js` | the flow of a game: plunge, play, nudge and tilt, kickback, drain, ball save, bonus count, game over |
| `render-table.js` | paints one frame of the playfield, flat in table units (the 3D view's playfield texture) |
| `playfield-art.js` | the art that never changes: sky, sea, compass, apron, labels, rails |
| `inserts.js` | the insert lights: lamps, shot arrows, the AURORA insert |
| `toys.js` | what stands up off the playfield: bumpers, slingshots, flippers, ball, plunger, Storm Lantern |
| `ramp-art.js` | the ramps standing off the playfield: shadow, posts, plastic climb, chrome wireform |
| `palette.js` | the colours and shared drawing helpers |
| `table3d.js` | the 3D table: every wall drawn as the exact capsule the ball hits, ramps on brackets standing on the walls, toys only where no ball goes |
| `gl/renderer.js`, `gl/meshes.js`, `gl/mat4.js` | the small WebGL renderer: shader and lights (a glossy playfield, night-harbour art on the cabinet walls), geometry builders, matrix maths |
| `camera.js` | the 2D view's perspective, used when WebGL is not available |
| `render-cabinet.js` | the side rails, the poster, the score display, the Harbor Log rule card, the overlays |
| `input.js`, `audio.js`, `highscores.js`, `main.js` | keyboard and mouse, synthesised sound, the score table, the loop and its glow layer (a small blurred copy of the table's brightest parts, screened over it) |

`tools/judge-view.py` builds an approximation of the judge's view of a dossier (the contact sheet
and a short outline) for local mock judging. `tools/shot-lab.mjs` runs the game code in Node and maps which flipper timing makes which shot;
`tools/trap-finder.mjs` drops balls across the whole table to prove none can get stuck.
`tools/clip-check.mjs` plays many games, records every spot a ball reaches, and checks that no 3D
part (toy, ramp plastic, wireform, bracket) cuts into a ball there, nor into a ball riding a ramp;
`tools/inspect-3d.js` takes sharp close-ups of the 3D table with balls placed on the ramps.

## Screenshots

The screenshots in `screenshots/` are real frames of the game in Chrome, taken while it was being
played through Playwright with real key presses (`tools/autoplay.js`, which catches the ball on a
raised flipper and flips after a delay to aim, as a player does).

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output folder and writes
the `dossier.json` the make.fun judge reads.

## License

MIT
