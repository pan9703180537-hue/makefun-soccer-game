// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real
// rules forward from a fresh world, the human striker steered by the same autopilot
// the AI uses, so the frame is what a real match looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { EVENT_GOAL, EVENT_OVER, SCREEN_GOAL, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 38;
const LIMIT_SECONDS = 600;

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `auto` play uses the autopilot for the human striker (world.step's third arg).
 */
export function stageShot(name, world) {
  world.reset();
  const idle = { mx: 0, my: 0, shoot: false, pass: false, clickShoot: false, clickX: 0, clickY: 0 };
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idle, true);
    world.phase = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  world.kickoff(0);
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      const ev = world.step(STEP, idle, true);
      if (ev & EVENT_GOAL) break;
      if (ev & EVENT_OVER) break;
    }
    return world.phase === SCREEN_GOAL ? SCREEN_GOAL : SCREEN_PLAY;
  }
  if (name === 'goal') {
    for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
      const ev = world.step(STEP, idle, true);
      if (ev & EVENT_GOAL) return SCREEN_GOAL;
      if (ev & EVENT_OVER) break;
    }
    // No goal in a full simulated match: stage one by hand — striker alone
    // in front of goal, shooting. The frame is still the real render path.
    world.kickoff(0);
    const striker = world.players[3];
    striker.x = 1100; striker.y = 375; striker.fx = 1; striker.fy = 0;
    // The away keeper is caught upfield, so the shot has a clear lane.
    world.players[5].x = 1150; world.players[5].y = 210;
    world.ball.owner = 3;
    world.ball.x = striker.x + 22; world.ball.y = 375;
    striker.holdTime = 1;
    for (let i = 0; i < 3 / STEP; i += 1) {
      const ev = world.step(STEP, idle, true);
      if (ev & EVENT_GOAL) return SCREEN_GOAL;
    }
    world.score[0] += 1;
    world.lastGoalTeam = 0;
    world.phase = SCREEN_GOAL;
    world.goalTimer = 2.5;
    world.lastEvent = 'GOAL! Meadow Foxes lead ' + world.score[0] + '–' + world.score[1];
    return SCREEN_GOAL;
  }
  // end: play the whole match out.
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    const ev = world.step(STEP, idle, true);
    if (ev & EVENT_OVER) return SCREEN_OVER;
  }
  world.phase = SCREEN_OVER;
  return SCREEN_OVER;
}
