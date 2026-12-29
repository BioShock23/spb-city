import { placementState } from '../../player/placement.js';
import { joystick } from './joystick.js';
import { buttonPointers } from './hold-buttons.js';
import { findLostPointers } from './lost-pointers.js';

const BUTTON_KEY_CODES = ['Space', 'Down', 'Gas', 'Brake', 'Horn'];

/** отпускает джойстик, взгляд и кнопки, когда окно потеряло фокус или касание пропало */
export function setupPointerRelease({ joystickControl, lookStick, look }) {
  const touchPointers = new Map();
  const releaseAllPointers = () => {
    joystickControl.release();
    lookStick.off();
    look.drag = null;
    for (const keyCode of BUTTON_KEY_CODES) {
      if (buttonPointers[keyCode]) {
        delete placementState.pressedKeys[keyCode];
      }
    }
    touchPointers.clear();
  };
  addEventListener('blur', releaseAllPointers);
  document.addEventListener('visibilitychange', () => document.hidden && releaseAllPointers());
  addEventListener(
    'pointerdown',
    (pointerEvent) => {
      if (pointerEvent.pointerType != 'mouse') {
        touchPointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
      }
    },
    true,
  );
  addEventListener(
    'pointermove',
    (pointerEvent) => {
      const pointerPosition = touchPointers.get(pointerEvent.pointerId);
      if (pointerPosition) {
        pointerPosition[0] = pointerEvent.clientX;
        pointerPosition[1] = pointerEvent.clientY;
      }
    },
    {
      capture: true,
      passive: true,
    },
  );
  for (const eventName of ['pointerup', 'pointercancel']) {
    addEventListener(eventName, (pointerEvent) => touchPointers.delete(pointerEvent.pointerId), true);
  }
  let activeTouches = null;
  let cleanupTimer = 0;
  const dropLostPointers = () => {
    const touchCount = activeTouches.length;
    if (touchPointers.size <= touchCount) {
      return;
    }
    for (const [pointerId] of findLostPointers(touchPointers, activeTouches)) {
      touchPointers.delete(pointerId);
      if (joystick.id === pointerId) {
        joystickControl.release();
      }
      if (lookStick.id === pointerId) {
        lookStick.off();
      }
      if (look.drag && look.drag[2] === pointerId) {
        look.drag = null;
      }
      for (const keyCode of BUTTON_KEY_CODES) {
        if (buttonPointers[keyCode] === pointerId) {
          delete buttonPointers[keyCode];
          delete placementState.pressedKeys[keyCode];
        }
      }
    }
  };
  for (const eventName of ['touchstart', 'touchend', 'touchcancel']) {
    addEventListener(
      eventName,
      (touchEvent) => {
        activeTouches = touchEvent.touches;
        clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(dropLostPointers, 80);
      },
      {
        capture: true,
        passive: true,
      },
    );
  }
}
