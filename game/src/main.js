// Kebun Teras Senja — main.js
// Wiring: canvas setup, the fixed-timestep loop (one STEP per animation
// frame, no wall-clock time in the simulation), input, sound effects for
// the world's events, and the ?shot= staging hook for screenshots.
import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';
import {
  EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_LEVEL, EVENT_OVER,
  EVENT_PEST, EVENT_PLANT, EVENT_WATER, createWorld, resetWorld, stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;

const world = createWorld(seed);
const audio = createAudio();
const input = createInput(world, audio, () => {
  resetWorld(world, seed);
  audio.play('day');
});

let shotMode = null;
if (params.get('shot')) {
  shotMode = stageShot(params.get('shot'), world);
}

function drainEvents() {
  for (let i = 0; i < world.events.length; i += 1) {
    const e = world.events[i];
    if (e & EVENT_PLANT) audio.play('plant');
    if (e & EVENT_WATER) audio.play('water');
    if (e & EVENT_HARVEST) audio.play('harvest');
    if (e & EVENT_PEST) audio.play('pest');
    if (e & EVENT_DAY) audio.play('day');
    if (e & EVENT_LEVEL) audio.play('level');
    if (e & EVENT_ERROR) audio.play('error');
    if (e & EVENT_OVER) audio.play('over');
  }
  world.events.length = 0;
}

function frame() {
  if (!shotMode) stepWorld(world, STEP);
  drainEvents();
  renderGame(ctx, world, input.mouse, input.hoverPlot, input.hoverSeed);
  if (statusEl) {
    statusEl.textContent = 'Hari ' + world.day + ' dari 28, ' + world.coins + ' koin, level ' + world.level + ', energi ' + world.energy + '. ' + world.message;
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', (event) => {
  audio.ensure();
  audio.startPad();
  const p = input.toView(canvas, event.clientX, event.clientY);
  input.handleClick(p.x, p.y);
});
canvas.addEventListener('pointermove', (event) => {
  const p = input.toView(canvas, event.clientX, event.clientY);
  input.handleMove(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  audio.ensure();
  audio.startPad();
  input.handleKey(event.key);
});

renderGame(ctx, world, input.mouse, -1, -1);
requestAnimationFrame(frame);
