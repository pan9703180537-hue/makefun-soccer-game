// Greenfield Cup — tuning and pitch geometry (original game).
export const CANVAS = { width: 1280, height: 720 };
export const PITCH = { x0: 70, y0: 100, x1: 1210, y1: 650 };
export const PITCH_CY = (PITCH.y0 + PITCH.y1) / 2; // 375
export const GOAL = { half: 60, depth: 26 };
export const MATCH_SECONDS = 120;
export const STEP = 1 / 60;

export const PLAYER = { radius: 13, speed: 215, dribbleFactor: 0.86, pickupRadius: 19 };
export const BALL = { radius: 7, friction: 1.6, shootSpeed: 660, passSpeed: 430 };

export const HOME = {
  name: 'Meadow Foxes',
  short: 'FOXES',
  shirt: '#2fae4e',
  trim: '#e8f5e9',
  attack: 1, // attacks the right-hand goal
};
export const AWAY = {
  name: 'Harbor Gulls',
  short: 'GULLS',
  shirt: '#3a86d8',
  trim: '#eaf2fb',
  attack: -1, // attacks the left-hand goal
};
