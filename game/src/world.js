// Greenfield Cup — match rules: players, ball, goals, clock. No rendering here.
import { BALL, GOAL, HOME, MATCH_SECONDS, PITCH, PITCH_CY, PLAYER, STEP } from './config.js';
import { makeRng, range } from './random.js';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_GOAL = 'goal';
export const SCREEN_OVER = 'over';

// Formation spots (home attacks right, away is the mirror image).
const SPOTS = [
  { role: 'GK', num: 1, x: PITCH.x0 + 28, y: PITCH_CY },
  { role: 'DF', num: 4, x: PITCH.x0 + 230, y: PITCH_CY },
  { role: 'MF', num: 8, x: PITCH.x0 + 450, y: PITCH.y0 + 130 },
  { role: 'FW', num: 9, x: PITCH.x0 + 630, y: PITCH.y0 + 200 },
  { role: 'FW', num: 11, x: PITCH.x0 + 630, y: PITCH.y1 - 200 },
];

function mirrorX(x) {
  return PITCH.x0 + PITCH.x1 - x;
}

function makePlayer(team, index) {
  const spot = SPOTS[index];
  // The away team wears different numbers from the home team.
  const awayNums = [1, 5, 6, 10, 7];
  const x = team === 0 ? spot.x : mirrorX(spot.x);
  return {
    team, index, role: spot.role, num: team === 0 ? spot.num : awayNums[index],
    x, y: spot.y, hx: x, hy: spot.y,
    fx: 0, fy: -1, // facing
    cool: 0, holdTime: 0, bob: 0,
  };
}

export function createWorld(seed) {
  const rng = makeRng(seed || 7);
  const world = {
    rng,
    players: [],
    ball: { x: (PITCH.x0 + PITCH.x1) / 2, y: PITCH_CY, vx: 0, vy: 0, owner: -1, noPickup: 0 },
    score: [0, 0],
    timeLeft: MATCH_SECONDS,
    phase: SCREEN_TITLE,
    goalTimer: 0,
    lastGoalTeam: -1,
    lastEvent: 'Welcome to Greenfield Cup',
    kickoffTeam: 0,
  };
  for (let i = 0; i < 5; i += 1) world.players.push(makePlayer(0, i));
  for (let i = 0; i < 5; i += 1) world.players.push(makePlayer(1, i));
  world.reset = function reset() {
    world.players.forEach((p) => { p.x = p.hx; p.y = p.hy; p.cool = 0; p.holdTime = 0; });
    world.ball.x = (PITCH.x0 + PITCH.x1) / 2;
    world.ball.y = PITCH_CY;
    world.ball.vx = 0; world.ball.vy = 0; world.ball.owner = -1; world.ball.noPickup = 0;
    world.score = [0, 0];
    world.timeLeft = MATCH_SECONDS;
    world.phase = SCREEN_TITLE;
    world.goalTimer = 0;
    world.lastGoalTeam = -1;
    world.lastEvent = 'Welcome to Greenfield Cup';
    world.kickoffTeam = 0;
  };
  world.kickoff = function kickoff(team) {
    world.players.forEach((p) => { p.x = p.hx; p.y = p.hy; p.cool = 0; p.holdTime = 0; });
    world.ball.x = (PITCH.x0 + PITCH.x1) / 2;
    world.ball.y = PITCH_CY;
    world.ball.vx = 0; world.ball.vy = 0; world.ball.noPickup = 0;
    // The kicking team's centre-forward takes the ball at the spot.
    const fw = world.players[team * 5 + 3];
    fw.x = world.ball.x - (team === 0 ? 18 : -18);
    fw.y = world.ball.y;
    fw.fx = team === 0 ? 1 : -1;
    fw.fy = 0;
    world.ball.owner = team * 5 + 3;
    world.kickoffTeam = team;
    world.phase = SCREEN_PLAY;
    world.lastEvent = (team === 0 ? HOME.name : 'Harbor Gulls') + ' kick off';
  };
  world.step = function step(dt, input, auto) {
    let events = 0;
    if (world.phase === SCREEN_GOAL) {
      world.goalTimer -= dt;
      if (world.goalTimer <= 0) world.kickoff(1 - world.lastGoalTeam);
      return events;
    }
    if (world.phase !== SCREEN_PLAY) return events;
    world.timeLeft -= dt;
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.phase = SCREEN_OVER;
      world.lastEvent = 'Full time';
      return events | EVENT_OVER;
    }
    const ball = world.ball;
    if (ball.noPickup > 0) ball.noPickup -= dt;
    world.players.forEach((p) => { if (p.cool > 0) p.cool -= dt; });

    const owner = ball.owner >= 0 ? world.players[ball.owner] : null;
    const attackDir = (team) => (team === 0 ? 1 : -1);

    // --- decide where every player wants to go ---
    for (const p of world.players) {
      let tx = p.hx;
      let ty = p.hy;
      let speed = PLAYER.speed;
      const isControlled = p.team === 0 && p.index === 3;
      if (isControlled && !auto) {
        // Human player: input steers; handled below in the move pass.
        p.tx = null;
        continue;
      }
      if (p.role === 'GK') {
        const goalX = p.team === 0 ? PITCH.x0 + 24 : PITCH.x1 - 24;
        tx = goalX;
        ty = Math.max(PITCH_CY - 70, Math.min(PITCH_CY + 70, PITCH_CY + (ball.y - PITCH_CY) * 0.8));
        // Rush a loose ball that is close to our goal.
        const dGoal = Math.abs(ball.x - goalX);
        if (ball.owner < 0 && dGoal < 150 && Math.abs(ball.y - PITCH_CY) < 120) { tx = ball.x; ty = ball.y; speed = PLAYER.speed * 1.05; }
      } else if (owner && owner.team === p.team) {
        // Our team has the ball: carrier dribbles, others spread forward.
        if (owner === p) {
          const gx = p.team === 0 ? PITCH.x1 : PITCH.x0;
          tx = gx; ty = PITCH_CY + range(rng, -30, 30);
          // Steer around the nearest defender.
          const opp = nearestOpponent(p, world.players);
          if (opp && dist(p, opp) < 70) ty = p.y + (p.y < opp.y ? -90 : 90);
          speed = PLAYER.speed * PLAYER.dribbleFactor;
        } else {
          tx = p.hx + attackDir(p.team) * 110;
          ty = p.hy;
        }
      } else {
        // Defending or loose ball: nearest outfielder chases, the rest hold shape.
        const chaser = nearestOutfielder(p.team, ball, world.players);
        if (chaser === p) { tx = ball.x; ty = ball.y; speed = PLAYER.speed * 1.02; }
        else { tx = p.hx - attackDir(p.team) * 60; ty = p.hy; }
      }
      p.tx = tx; p.ty = ty; p.tspeed = speed;
    }

    // --- move players ---
    for (const p of world.players) {
      const isControlled = p.team === 0 && p.index === 3;
      let mx = 0;
      let my = 0;
      let speed = PLAYER.speed;
      if (isControlled && !auto) {
        mx = input.mx || 0; my = input.my || 0;
        const len = Math.hypot(mx, my);
        if (len > 1) { mx /= len; my /= len; }
        if (ball.owner === world.players.indexOf(p)) speed *= PLAYER.dribbleFactor;
      } else if (isControlled && auto) {
        const mv = autopilotMove(world, p);
        mx = mv.x; my = mv.y;
        if (ball.owner === world.players.indexOf(p)) speed *= PLAYER.dribbleFactor;
      } else if (p.tx !== null && p.tx !== undefined) {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) { mx = dx / d; my = dy / d; speed = p.tspeed || speed; }
      }
      p.x += mx * speed * dt;
      p.y += my * speed * dt;
      p.x = Math.max(PITCH.x0 - 20, Math.min(PITCH.x1 + 20, p.x));
      p.y = Math.max(PITCH.y0 - 20, Math.min(PITCH.y1 + 20, p.y));
      if (mx !== 0 || my !== 0) { p.fx = mx; p.fy = my; }
      if (ball.owner === world.players.indexOf(p)) p.holdTime += dt;
    }

    // --- keep players from stacking on one spot ---
    for (let i = 0; i < world.players.length; i += 1) {
      for (let j = i + 1; j < world.players.length; j += 1) {
        const a = world.players[i];
        const b = world.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER.radius * 2;
        if (d < min && d > 0.01) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }

    // --- carrier decisions: shoot / pass (AI + autopilot) ---
    if (owner) {
      const oi = world.players.indexOf(owner);
      const isControlled = owner.team === 0 && owner.index === 3;
      const goalX = owner.team === 0 ? PITCH.x1 : PITCH.x0;
      const dGoal = Math.hypot(goalX - owner.x, PITCH_CY - owner.y);
      let shoot = false;
      let shootAimY = PITCH_CY;
      let pass = false;
      if (isControlled && !auto) {
        shoot = !!input.shoot;
        pass = !!input.pass;
        if (input.clickShoot) { shoot = true; shootAimY = input.clickY; }
        else if (input.my) shootAimY = PITCH_CY + input.my * 45;
      } else {
        // AI carrier (and the autopilot's controlled player): shoot in range, pass when pressed.
        const presser = nearestOpponent(owner, world.players);
        if (dGoal < 250 && owner.holdTime > 0.25) { shoot = true; shootAimY = PITCH_CY + range(rng, -42, 42); }
        else if (presser && dist(owner, presser) < 30 && owner.holdTime > 0.4 && rng() < 0.5) pass = true;
      }
      if (shoot) {
        shootBall(world, owner, goalX, shootAimY);
      } else if (pass) {
        const mate = bestPassTarget(world, owner);
        if (mate) passBall(world, owner, mate);
      }
    }

    // --- tackle: a close defender can knock a loose ball free ---
    if (owner) {
      const opp = nearestOpponent(owner, world.players);
      if (opp && dist(owner, opp) < 16 && owner.holdTime > 0.35 && rng() < dt * 0.9) {
        const dx = owner.x - opp.x;
        const dy = owner.y - opp.y;
        const d = Math.hypot(dx, dy) || 1;
        ball.owner = -1;
        ball.vx = (dx / d) * 150 + range(rng, -30, 30);
        ball.vy = (dy / d) * 150 + range(rng, -30, 30);
        ball.noPickup = 0.15;
        owner.cool = 0.3;
        world.lastEvent = 'Tackle! The ball is loose';
      }
    }

    // --- ball physics ---
    if (ball.owner >= 0) {
      const o = world.players[ball.owner];
      ball.x = o.x + o.fx * (PLAYER.radius + BALL.radius + 2);
      ball.y = o.y + o.fy * (PLAYER.radius + BALL.radius + 2);
      ball.vx = 0; ball.vy = 0;
    } else {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const fr = Math.max(0, 1 - BALL.friction * dt);
      ball.vx *= fr; ball.vy *= fr;
      // Top / bottom walls bounce.
      if (ball.y < PITCH.y0 + BALL.radius) { ball.y = PITCH.y0 + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.6; }
      if (ball.y > PITCH.y1 - BALL.radius) { ball.y = PITCH.y1 - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.6; }
      // Left / right: a goal when the ball crosses inside the mouth, else bounce.
      if (ball.x < PITCH.x0 + BALL.radius) {
        if (ball.y > PITCH_CY - GOAL.half && ball.y < PITCH_CY + GOAL.half && ball.vx < 0) {
          return goalScored(world, 1);
        }
        ball.x = PITCH.x0 + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.6;
      }
      if (ball.x > PITCH.x1 - BALL.radius) {
        if (ball.y > PITCH_CY - GOAL.half && ball.y < PITCH_CY + GOAL.half && ball.vx > 0) {
          return goalScored(world, 0);
        }
        ball.x = PITCH.x1 - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.6;
      }
      // Pickup: the nearest player in reach takes a loose ball.
      if (ball.noPickup <= 0) {
        let best = null;
        let bestD = PLAYER.pickupRadius;
        for (const p of world.players) {
          if (p.cool > 0) continue;
          const d = dist(ball, p);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (best) {
          ball.owner = world.players.indexOf(best);
          best.holdTime = 0;
          best.fx = best.fx || 1;
        }
      }
    }
    return events;
  };
  return world;
}

function goalScored(world, team) {
  world.score[team] += 1;
  world.lastGoalTeam = team;
  world.phase = SCREEN_GOAL;
  world.goalTimer = 2.5;
  world.ball.owner = -1;
  world.ball.vx = 0; world.ball.vy = 0;
  const name = team === 0 ? HOME.name : 'Harbor Gulls';
  world.lastEvent = 'GOAL! ' + name + ' lead ' + world.score[0] + '–' + world.score[1];
  return EVENT_GOAL;
}

function shootBall(world, owner, goalX, aimY) {
  const ball = world.ball;
  const dx = goalX - owner.x;
  const dy = aimY - owner.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = -1;
  ball.vx = (dx / d) * BALL.shootSpeed;
  ball.vy = (dy / d) * BALL.shootSpeed;
  ball.x = owner.x + (dx / d) * (PLAYER.radius + BALL.radius + 3);
  ball.y = owner.y + (dy / d) * (PLAYER.radius + BALL.radius + 3);
  ball.noPickup = 0.35;
  owner.cool = 0.4;
  owner.holdTime = 0;
}

function passBall(world, owner, mate) {
  const ball = world.ball;
  const dx = mate.x - owner.x;
  const dy = mate.y - owner.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = -1;
  ball.vx = (dx / d) * BALL.passSpeed;
  ball.vy = (dy / d) * BALL.passSpeed;
  ball.noPickup = 0.12;
  owner.cool = 0.25;
  owner.holdTime = 0;
}

function bestPassTarget(world, owner) {
  const dir = owner.team === 0 ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const p of world.players) {
    if (p.team !== owner.team || p === owner) continue;
    const forward = (p.x - owner.x) * dir;
    let nearestOpp = Infinity;
    for (const o of world.players) if (o.team !== owner.team) nearestOpp = Math.min(nearestOpp, dist(p, o));
    const s = forward * 0.6 + nearestOpp * 1.5;
    if (s > bestScore) { bestScore = s; best = p; }
  }
  return best;
}

function nearestOpponent(p, players) {
  let best = null;
  let bestD = Infinity;
  for (const o of players) {
    if (o.team === p.team) continue;
    const d = dist(p, o);
    if (d < bestD) { bestD = d; best = o; }
  }
  return best;
}

function nearestOutfielder(team, ball, players) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = dist(ball, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function autopilotMove(world, p) {
  const ball = world.ball;
  if (ball.owner === world.players.indexOf(p)) {
    const gx = PITCH.x1;
    const dx = gx - p.x;
    const dy = PITCH_CY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 4) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
