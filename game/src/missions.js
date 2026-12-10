// Harbor Missions: timed goals started by shooting the Gull orbit, one after another, each with its
// own shot to master. Finish all four and the orbit lights AURORA, the wizard mode, where every
// ramp and orbit scores big while the sky lights up.
//  - FOG BANK: a hurry-up that counts down from 300,000; collect it at either ramp.
//  - NIGHT FERRY: three ramps, alternating Beacon and Whale.
//  - WHALE SONG: three more Gull orbits.
//  - GALE WARNING: 10 bumper hits, each worth 5,000 while it runs.
// rules.js calls these hooks; `fx` carries its award, callout and flash helpers.

export const MISSIONS = [
  { id: 'fog', letter: 'F', name: 'FOG BANK', seconds: 25, goal: 1, value: 300000, task: 'COLLECT AT EITHER RAMP' },
  { id: 'ferry', letter: 'N', name: 'NIGHT FERRY', seconds: 30, goal: 3, value: 400000, task: 'ALTERNATE THE RAMPS' },
  { id: 'song', letter: 'W', name: 'WHALE SONG', seconds: 30, goal: 3, value: 350000, task: 'SHOOT THE ORBIT' },
  { id: 'gale', letter: 'G', name: 'GALE WARNING', seconds: 30, goal: 10, value: 250000, task: 'HIT THE BUOYS' },
];

const AURORA = { seconds: 30, shotValue: 100000, finish: 2000000 };

/** The orbit starts the next unfinished mission, or AURORA once all four are done. */
export function startMissionAtOrbit(rules, fx) {
  if (rules.mission || rules.aurora > 0 || rules.multiball) return false;
  if (rules.missionsDone.every(Boolean)) {
    rules.aurora = AURORA.seconds;
    rules.auroraShots = 0;
    fx.callout(rules, 'AURORA', 'EVERY SHOT 100,000', 3, 'aurora');
    fx.flash(rules, 'aurora', AURORA.seconds);
    return true;
  }
  const index = rules.missionsDone.findIndex((done) => !done);
  const m = MISSIONS[index];
  rules.mission = { index, id: m.id, timer: m.seconds, progress: 0, lastRamp: null, hurry: m.value };
  fx.callout(rules, m.name, m.task, 2.4, 'sea');
  return true;
}

/** A shot during a mission or AURORA: count it toward the goal and pay out when the goal is met. */
export function missionShot(rules, kind, id, fx, x, y) {
  if (rules.aurora > 0 && (kind === 'ramp' || kind === 'orbit')) {
    rules.auroraShots += 1;
    fx.award(rules, AURORA.shotValue, x, y, 'AURORA 100,000');
    fx.flash(rules, 'aurora-hit', 0.6);
    return;
  }
  const mission = rules.mission;
  if (!mission) return;
  const m = MISSIONS[mission.index];
  let counts = false;
  if (m.id === 'fog' && kind === 'ramp') counts = true;
  if (m.id === 'ferry' && kind === 'ramp' && id !== mission.lastRamp) {
    counts = true;
    mission.lastRamp = id;
  }
  if (m.id === 'song' && kind === 'orbit') counts = true;
  if (m.id === 'gale' && kind === 'bumper') {
    counts = true;
    fx.award(rules, 5000);
  }
  if (!counts) return;
  mission.progress += 1;
  if (mission.progress < m.goal) {
    if (kind !== 'bumper') fx.callout(rules, m.name, `${mission.progress} OF ${m.goal}`, 1.4, 'sea');
    return;
  }
  const value = m.id === 'fog' ? Math.round(mission.hurry / 1000) * 1000 : m.value;
  fx.award(rules, value, x, y, `${m.name} ${value.toLocaleString('en-US')}`);
  rules.missionsDone[mission.index] = true;
  rules.mission = null;
  const left = rules.missionsDone.filter((done) => !done).length;
  fx.callout(rules, 'MISSION COMPLETE', left ? `${left} TO GO FOR AURORA` : 'AURORA IS LIT AT THE ORBIT', 2.6, 'aurora');
  fx.flash(rules, 'mission', 1.4);
}

/** Run the clocks: the mission timer and the fog hurry-up, and AURORA's own countdown. */
export function tickMission(rules, dt, fx) {
  if (rules.aurora > 0) {
    rules.aurora = Math.max(0, rules.aurora - dt);
    if (rules.aurora === 0) {
      fx.award(rules, AURORA.finish);
      rules.missionsDone = [false, false, false, false];
      fx.callout(rules, 'AURORA COMPLETE', `${rules.auroraShots} SHOTS · 2,000,000 BONUS`, 3, 'aurora');
    }
  }
  const mission = rules.mission;
  if (!mission) return;
  mission.timer -= dt;
  if (mission.id === 'fog') mission.hurry = Math.max(50000, mission.hurry - 9000 * dt);
  if (mission.timer <= 0) {
    fx.callout(rules, 'MISSION LOST', `${MISSIONS[mission.index].name} · TRY AGAIN AT THE ORBIT`, 2.2, 'storm');
    rules.mission = null;
  }
}

/** One line for the score panel: what is running and how long is left. */
export function missionStatus(rules) {
  if (rules.aurora > 0) return { title: 'AURORA', detail: `${Math.ceil(rules.aurora)}s · every shot 100,000` };
  const mission = rules.mission;
  if (!mission) return null;
  const m = MISSIONS[mission.index];
  const detail = m.id === 'fog' ? `${(Math.round(mission.hurry / 1000) * 1000).toLocaleString('en-US')} · ${Math.ceil(mission.timer)}s` : `${mission.progress} of ${m.goal} · ${Math.ceil(mission.timer)}s`;
  return { title: m.name, detail };
}
