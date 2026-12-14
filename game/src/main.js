// Boot: one canvas, a fixed logical size, the simulation stepped with a
// clamped dt and painted every frame. ?seed= stocks a different lake;
// ?shot=cover|catch|bite|dusk opens a screenshot state.

import { W, H } from './config.js';
import { newGame } from './state.js';
import { step } from './sim.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { unlockAudio, playEvent } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('lake');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const state = newGame(seed);
if (params.get('shot')) applyShot(state, params.get('shot'));

const input = makeInput(canvas);
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

let last = performance.now();
const pending = { bait: false, rod: false, spot: -1 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const frameInput = input.poll();
  // Tackle keys pressed mid-cast or mid-fight are remembered and applied
  // when the angler is back on the dock, not silently dropped.
  if (state.mode !== 'ready') {
    pending.bait ||= frameInput.bait;
    pending.rod ||= frameInput.rod;
    if (frameInput.spot >= 0) pending.spot = frameInput.spot;
    frameInput.bait = frameInput.rod = false;
    frameInput.spot = -1;
  } else {
    frameInput.bait ||= pending.bait;
    frameInput.rod ||= pending.rod;
    if (frameInput.spot < 0) frameInput.spot = pending.spot;
    pending.bait = pending.rod = false;
    pending.spot = -1;
  }
  step(state, dt, frameInput);
  for (const event of state.events.splice(0)) playEvent(event);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
