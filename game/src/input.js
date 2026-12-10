// Keyboard and mouse: hold Z / Left Shift / Left Arrow (or the left mouse button) for the left
// flipper, / / Right Shift / Right Arrow (or the right mouse button) for the right one, hold
// Space / Down Arrow / Enter (or the middle button, or both buttons) to pull the plunger and let go
// to launch. X, C and V nudge the cabinet (mind the tilt). P pauses, M mutes. Presses are
// counted, so a tap that starts and ends inside one frame still flips.

const LEFT_KEYS = new Set(['KeyZ', 'ShiftLeft', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['Slash', 'ShiftRight', 'ArrowRight']);
const PLUNGE_KEYS = new Set(['Space', 'ArrowDown', 'Enter']);
/** Nudge the cabinet: X shoves from the left, V from the right, C from the front. */
const NUDGE_KEYS = { KeyX: 'nudgeLeft', KeyC: 'nudgeUp', KeyV: 'nudgeRight' };

export function createInput(target) {
  const keys = { left: false, right: false, plunge: false };
  const mouse = { left: false, right: false, middle: false };
  const presses = { left: 0, right: 0, start: 0, pause: 0, mute: 0, nudgeLeft: 0, nudgeUp: 0, nudgeRight: 0 };

  const held = {
    get left() {
      return keys.left || mouse.left;
    },
    get right() {
      return keys.right || mouse.right;
    },
    get plunge() {
      return keys.plunge || mouse.middle || (mouse.left && mouse.right);
    },
  };

  function onKey(e, down) {
    const code = e.code;
    let side = null;
    if (LEFT_KEYS.has(code)) side = 'left';
    else if (RIGHT_KEYS.has(code)) side = 'right';
    else if (PLUNGE_KEYS.has(code)) side = 'plunge';
    if (side) {
      e.preventDefault();
      if (e.repeat) return;
      if (down && !keys[side]) presses[side === 'plunge' ? 'start' : side] += 1;
      keys[side] = down;
      return;
    }
    if (down && !e.repeat && code === 'KeyP') presses.pause += 1;
    if (down && !e.repeat && code === 'KeyM') presses.mute += 1;
    if (down && !e.repeat && NUDGE_KEYS[code]) {
      e.preventDefault();
      presses[NUDGE_KEYS[code]] += 1;
    }
  }

  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', () => {
    keys.left = keys.right = keys.plunge = false;
    mouse.left = mouse.right = mouse.middle = false;
  });

  const BUTTONS = { 0: 'left', 1: 'middle', 2: 'right' };
  target.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const name = BUTTONS[e.button];
    if (!name) return;
    if (!mouse[name]) {
      if (name === 'middle') presses.start += 1;
      else presses[name] += 1;
    }
    mouse[name] = true;
    if (mouse.left && mouse.right) presses.start += 1;
  });
  window.addEventListener('mouseup', (e) => {
    const name = BUTTONS[e.button];
    if (name) mouse[name] = false;
  });
  target.addEventListener('contextmenu', (e) => e.preventDefault());

  /** Read and clear the presses counted since the last frame. */
  function takePresses() {
    const taken = { ...presses };
    for (const key of Object.keys(presses)) presses[key] = 0;
    return taken;
  }

  return { held, takePresses };
}
