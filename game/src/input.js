// Keyboard and mouse input: one small state object the world reads each step.
// Arrows or A/D steer, Space fires, the mouse steers by position and its button fires,
// Enter starts, R restarts, P pauses, M mutes. Nothing here touches the game's rules.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    mouseX: null,
    mouseY: null,
    mouseDown: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
    anyGesture: false,
  };

  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'fire',
  };

  window.addEventListener('keydown', (event) => {
    input.anyGesture = true;
    const field = KEYS[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyP') input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYS[event.code];
    if (field) input[field] = false;
  });

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.anyGesture = true;
    input.mouseDown = true;
    input.startPressed = true;
    const point = toField(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('pointerleave', () => { input.mouseX = null; input.mouseY = null; });

  /** One-shot presses are read once per frame; this clears them after the world has seen them. */
  input.clearPresses = () => {
    input.startPressed = false;
    input.restartPressed = false;
    input.pausePressed = false;
    input.mutePressed = false;
  };
  return input;
}

/** The steering the player asked for this step: -1, 0 or 1 on each axis, mouse taking over when it moves. */
export function steerOf(input) {
  let x = 0;
  let y = 0;
  if (input.left) x -= 1;
  if (input.right) x += 1;
  if (input.up) y -= 1;
  if (input.down) y += 1;
  return { x, y };
}

/** Whether the player is holding fire, by key or by mouse button. */
export function firingOf(input) {
  return input.fire || input.mouseDown;
}
