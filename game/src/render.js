// Greenfield Cup — all drawing: pitch, players, ball, HUD and screens.
import { AWAY, BALL, CANVAS, GOAL, HOME, PITCH, PITCH_CY, PLAYER } from './config.js';
import { SCREEN_GOAL, SCREEN_OVER, SCREEN_TITLE } from './world.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function drawPitch(ctx) {
  // Surround + mowing stripes.
  ctx.fillStyle = '#1d5c2e';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  const stripeW = (PITCH.x1 - PITCH.x0) / 10;
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b47' : '#279040';
    ctx.fillRect(PITCH.x0 + i * stripeW, PITCH.y0, stripeW + 1, PITCH.y1 - PITCH.y0);
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x0, PITCH.y0, PITCH.x1 - PITCH.x0, PITCH.y1 - PITCH.y0);
  ctx.beginPath();
  ctx.moveTo((PITCH.x0 + PITCH.x1) / 2, PITCH.y0);
  ctx.lineTo((PITCH.x0 + PITCH.x1) / 2, PITCH.y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc((PITCH.x0 + PITCH.x1) / 2, PITCH_CY, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc((PITCH.x0 + PITCH.x1) / 2, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  ctx.strokeRect(PITCH.x0, PITCH_CY - 110, 130, 220);
  ctx.strokeRect(PITCH.x1 - 130, PITCH_CY - 110, 130, 220);
  ctx.strokeRect(PITCH.x0, PITCH_CY - 60, 55, 120);
  ctx.strokeRect(PITCH.x1 - 55, PITCH_CY - 60, 55, 120);
  // Goals (nets stick out beyond the pitch).
  drawGoal(ctx, PITCH.x0, -1);
  drawGoal(ctx, PITCH.x1, 1);
}

function drawGoal(ctx, lineX, dir) {
  const gx0 = dir < 0 ? lineX - GOAL.depth : lineX;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(gx0, PITCH_CY - GOAL.half, GOAL.depth, GOAL.half * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(gx0, PITCH_CY - GOAL.half, GOAL.depth, GOAL.half * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let y = PITCH_CY - GOAL.half + 15; y < PITCH_CY + GOAL.half; y += 15) {
    ctx.beginPath(); ctx.moveTo(gx0, y); ctx.lineTo(gx0 + GOAL.depth, y); ctx.stroke();
  }
  for (let x = gx0 + 8; x < gx0 + GOAL.depth; x += 8) {
    ctx.beginPath(); ctx.moveTo(x, PITCH_CY - GOAL.half); ctx.lineTo(x, PITCH_CY + GOAL.half); ctx.stroke();
  }
  // Posts.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(lineX, PITCH_CY - GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(lineX, PITCH_CY + GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
}

function drawPlayer(ctx, p, controlled, celebrating) {
  const team = p.team === 0 ? HOME : AWAY;
  const bob = celebrating ? Math.sin(Date.now() / 90 + p.index) * 4 : 0;
  const x = p.x;
  const y = p.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, p.y + PLAYER.radius, PLAYER.radius, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, PLAYER.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), x, y + 0.5);
}

/** Yellow ring + arrow over the human striker, drawn last so no one covers it. */
function drawMarker(ctx, p) {
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - PLAYER.radius - 16);
  ctx.lineTo(p.x - 7, p.y - PLAYER.radius - 26);
  ctx.lineTo(p.x + 7, p.y - PLAYER.radius - 26);
  ctx.closePath(); ctx.fill();
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + BALL.radius + 4, BALL.radius, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#333333';
  ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 1, 2, 0, Math.PI * 2); ctx.fill();
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(10,30,16,0.92)';
  ctx.fillRect(0, 0, CANVAS.width, 84);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(HOME.short + '  ' + world.score[0] + ' – ' + world.score[1] + '  ' + AWAY.short, CANVAS.width / 2, 30);
  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(fmtClock(world.timeLeft), CANVAS.width / 2, 62);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(HOME.name, 24, 30);
  ctx.textAlign = 'right';
  ctx.fillText(AWAY.name, CANVAS.width - 24, 30);
  ctx.textAlign = 'left';
  ctx.fillText('2:00 match · first to lead at full time wins', 24, 62);
  ctx.textAlign = 'right';
  ctx.fillText(world.lastEvent, CANVAS.width - 24, 62);
  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move · SPACE shoot · SHIFT or X pass · click to shoot there · R restart', CANVAS.width / 2, CANVAS.height - 12);
}

function panel(ctx, title, lines, accent) {
  const w = 560;
  const h = 150 + lines.length * 30;
  const x = (CANVAS.width - w) / 2;
  const y = (CANVAS.height - h) / 2;
  ctx.fillStyle = 'rgba(8,24,14,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent || '#ffd23f';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = accent || '#ffd23f';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CANVAS.width / 2, y + 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, CANVAS.width / 2, y + 118 + i * 30));
}

export function render(ctx, world, screen) {
  drawPitch(ctx);
  const celebrating = screen === SCREEN_GOAL;
  for (const p of world.players) {
    drawPlayer(ctx, p, false, celebrating && p.team === world.lastGoalTeam);
  }
  if (screen !== SCREEN_TITLE) {
    const striker = world.players.find((p) => p.team === 0 && p.index === 3);
    if (striker) drawMarker(ctx, striker);
  }
  drawBall(ctx, world.ball);
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    panel(ctx, 'GREENFIELD CUP', [
      'Meadow Foxes vs Harbor Gulls — 5-a-side, 2 minutes',
      'You are Foxes #9, the yellow-ringed striker.',
      'WASD / arrows to run · SPACE to shoot · SHIFT to pass',
      'Press ENTER to kick off',
    ]);
  } else if (screen === SCREEN_GOAL) {
    panel(ctx, 'GOAL!', [
      (world.lastGoalTeam === 0 ? HOME.name : AWAY.name) + ' score — ' + world.score[0] + ' – ' + world.score[1],
      'Kick-off resumes in a moment…',
    ], '#7dff8a');
  } else if (screen === SCREEN_OVER) {
    const winner = world.score[0] === world.score[1] ? 'It is a draw!' : (world.score[0] > world.score[1] ? HOME.name + ' win!' : AWAY.name + ' win!');
    panel(ctx, 'FULL TIME', [
      HOME.short + ' ' + world.score[0] + ' – ' + world.score[1] + ' ' + AWAY.short,
      winner,
      'Press R to play again',
    ]);
  }
}
