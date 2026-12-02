// The shell: owns the canvas, the clock and the wiring. It feeds input to the world, plays
// the world's events as sound, and hands each frame to the renderer. With ?shot=<scene> in
// the address it instead builds that deterministic scene and draws one frame, for screenshots.

import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawFrame } from './render.js';
import { buildShotScene } from './shots.js';
import { createWorld, startRun, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotScene = params.get('shot');

if (shotScene) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  const state = buildShotScene(shotScene, seed);
  drawFrame(ctx, state);
  window.__lumenfallShotReady = true;
} else {
  const input = createInput(canvas);
  const audio = createAudio();
  let state = createWorld((Date.now() % 2147483647) || 1);
  let paused = false;
  let last = performance.now();
  let announced = '';

  function announce(message) {
    if (message !== announced) {
      announced = message;
      if (status) status.textContent = message;
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.anyGesture) audio.wake();
    if (input.mutePressed) audio.toggleMute();
    if (input.pausePressed && state.screen === SCREEN_PLAY) paused = !paused;

    if (state.screen === SCREEN_TITLE && input.startPressed) startRun(state);
    else if (state.screen === SCREEN_OVER && (input.restartPressed || input.startPressed)) startRun(state);
    else if (state.screen === SCREEN_PLAY && input.restartPressed) startRun(state);

    if (!paused) {
      stepWorld(state, input, dt);
      for (const event of state.events) audio.play(event);
      state.events.length = 0;
      audio.tickPulse(dt, state.screen === SCREEN_PLAY && state.overTimer <= 0);
    }
    drawFrame(ctx, state);
    if (paused) {
      ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8fbff';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    }
    announce(
      state.screen === SCREEN_TITLE ? 'LUMENFALL. Press Enter or click to play.'
        : state.screen === SCREEN_OVER ? `Game over. Final score ${state.finalScore}. Press R to restart.`
          : `Wave ${state.wave}. Score ${state.score}. Lives ${state.lives}.`,
    );
    input.clearPresses();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
