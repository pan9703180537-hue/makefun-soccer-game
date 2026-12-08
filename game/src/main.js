// Greenfield Cup — entry point. Interactive in a browser; with ?shot= it stages
// one screenshot scene, draws it once and stops.
import { CANVAS, STEP } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');
const world = createWorld(seed);
const input = createInput(canvas);

// Tiny synthesized sounds, made only after the player first presses a key
// (browsers need a gesture); screenshot mode never creates audio.
let audio = null;
function beep(freq, ms) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.start(); o.stop(audio.currentTime + ms / 1000);
  } catch { /* sound is optional */ }
}

if (shot) {
  const screen = stageShot(shot, world);
  render(ctx, world, screen);
  document.title = 'Greenfield Cup — ' + shot;
} else {
  let last = performance.now();
  let acc = 0;
  let prevPhase = world.phase;
  function frame(now) {
    requestAnimationFrame(frame);
    const snap = input.snapshot();
    if (snap.enter && world.phase === SCREEN_TITLE) { world.kickoff(0); beep(880, 180); }
    if (snap.restart && world.phase === SCREEN_OVER) { world.reset(); }
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      world.step(STEP, snap, false);
      acc -= STEP;
      snap.shoot = false; snap.pass = false; snap.clickShoot = false;
    }
    if (world.phase !== prevPhase) {
      if (world.phase === 'goal') beep(660, 320);
      if (world.phase === SCREEN_OVER) { beep(740, 200); setTimeout(() => beep(740, 400), 220); }
      prevPhase = world.phase;
    }
    render(ctx, world, world.phase === SCREEN_TITLE ? SCREEN_TITLE : world.phase);
  }
  render(ctx, world, SCREEN_TITLE);
  requestAnimationFrame(frame);
}
