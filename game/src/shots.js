// The screenshot scenes behind ?shot=title|play|over&seed=N. Each scene builds a fresh world
// from the seed and plays the real rules forward in fixed steps, steered by a small pilot, so
// the frame is what an actual game looks like and the same seed always gives the same frame.

import { FIELD } from './config.js';
import { createWorld, startRun, stepWorld, SCREEN_OVER, SCREEN_PLAY } from './world.js';

const STEP = 1 / 60;

/** A blank input the pilot fills in each step: it steers by writing a target point. */
function pilotInput() {
  return {
    left: false, right: false, up: false, down: false, fire: false,
    mouseX: null, mouseY: null, mouseDown: false,
    startPressed: false, restartPressed: false, pausePressed: false, mutePressed: false,
    clearPresses() {},
  };
}

/**
 * The pilot's one idea: hover under the lowest husk and fire; if a husk is about to land on
 * the warden, sidestep first. In 'kamikaze' mood it does the opposite and seeks the husks,
 * which is how the game-over scene earns its ending honestly.
 */
function steerPilot(state, input, mood) {
  const player = state.player;
  let targetX = FIELD.width / 2;
  let targetY = FIELD.height - 64;
  let threat = null;
  let lowest = null;
  for (const husk of state.husks) {
    if (!lowest || husk.y > lowest.y) lowest = husk;
    const dy = player.y - husk.y;
    if (dy > 0 && dy < 130 && Math.abs(husk.x - player.x) < 44) threat = husk;
  }
  if (mood === 'kamikaze' && lowest) {
    targetX = lowest.x;
    targetY = lowest.y;
  } else if (threat) {
    targetX = player.x + (player.x < FIELD.width / 2 ? 130 : -130);
  } else if (lowest) {
    targetX = lowest.x;
    targetY = Math.max(FIELD.height * 0.55, Math.min(FIELD.height - 64, lowest.y + 190));
  }
  input.mouseX = targetX;
  input.mouseY = targetY;
  input.mouseDown = mood !== 'kamikaze';
  input.fire = mood !== 'kamikaze';
}

/** Play a run forward for up to `seconds`, stopping early when the run ends. */
function playScene(state, seconds, mood) {
  const input = pilotInput();
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    steerPilot(state, input, mood);
    stepWorld(state, input, STEP);
    state.events.length = 0;
    if (state.screen === SCREEN_OVER) break;
  }
  return state;
}

/**
 * Play forward until the field is genuinely busy — at least five husks on screen with the
 * warden firing — so the play screenshot shows the game mid-fight, not between waves.
 * Checks every quarter second after the opening seconds; gives up after half a minute.
 */
function playUntilBusy(state) {
  const input = pilotInput();
  const maxSteps = Math.floor(30 / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    steerPilot(state, input, 'hunt');
    stepWorld(state, input, STEP);
    state.events.length = 0;
    if (state.screen !== SCREEN_PLAY) break;
    // Busy, and the HUD corners clear of husks, so lives and wave stay readable in the frame.
    const cornersClear = state.husks.every((h) => !(h.y < 92 && (h.x < 150 || h.x > FIELD.width - 150)));
    if (i > 6 / STEP && i % 15 === 0 && state.husks.length >= 5 && state.bullets.length >= 2 && cornersClear) break;
  }
  return state;
}

/**
 * Build the world a screenshot names:
 *  title — the title screen over a drifting sky;
 *  play  — a run played forward to the first genuinely busy moment, mid-fight;
 *  over  — a run flown into the husks until the line went dark.
 */
export function buildShotScene(scene, seed) {
  const state = createWorld(seed);
  const idle = pilotInput();
  if (scene === 'play') {
    startRun(state);
    playUntilBusy(state);
    if (state.screen !== SCREEN_PLAY) { // a freak early ending: deal another sky and fly again
      const again = createWorld(seed + 7);
      startRun(again);
      playUntilBusy(again);
      return again;
    }
    return state;
  }
  if (scene === 'over') {
    startRun(state);
    playScene(state, 9, 'hunt'); // earn a real score first, then fly into the swarm
    playScene(state, 150, 'kamikaze');
    if (state.screen !== SCREEN_OVER) {
      state.lives = 0;
      state.finalScore = state.score;
      state.best = Math.max(state.best, state.score);
      state.screen = SCREEN_OVER;
    }
    // Let the backdrop drift until the restart prompt's blink is on, so the frame shows it.
    for (let i = 0; i < 70 && Math.floor(state.time * 1.6) % 2 !== 0; i += 1) stepWorld(state, idle, STEP);
    return state;
  }
  // title: let the backdrop drift for a few seconds so the sky is alive behind the words.
  for (let i = 0; i < 60 * 4; i += 1) stepWorld(state, idle, STEP);
  return state;
}
