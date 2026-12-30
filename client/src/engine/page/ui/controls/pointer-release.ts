import { placementState } from '../../player/placement.ts';
import { joystick } from './joystick.ts';
import { buttonPointers } from './hold-buttons.ts';
import { findLostPointers } from './lost-pointers.ts';
import type { PointerControls } from './look-pointers.ts';

const BUTTON_KEY_CODES = ['Space', 'Down', 'Gas', 'Brake', 'Horn'];

/** отпускает джойстик, взгляд и кнопки, когда окно потеряло фокус или касание пропало */
export function setupPointerRelease({ joystickControl, lookStick, look }: PointerControls) {
  const touchPointers = new Map<number, number[]>();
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
  for (const eventName of ['pointerup', 'pointercancel'] as const) {
    addEventListener(eventName, (pointerEvent) => touchPointers.delete(pointerEvent.pointerId), true);
  }
  let activeTouches: TouchList = null!;
  let cleanupTimer: number | ReturnType<typeof setTimeout> = 0;
  const dropLostPointers = () => {
    const touchCount: number = activeTouches.length;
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
  for (const eventName of ['touchstart', 'touchend', 'touchcancel'] as const) {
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
